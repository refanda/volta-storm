// VOLTA STORM — player movement and team logic: the human's controlled
// player, stamina and sprinting, pressing, teammate support, marking and
// the opposing team's AI. One job: how players move and decide.

import {
  AI_REACTION_SECONDS,
  KEEPER_LINE,
  PITCH,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  SPRINT_MULTIPLIER,
  STAMINA_DRAIN_PER_SECOND,
  STAMINA_RECOVER_PER_SECOND,
  TIRED_BELOW,
  TIRED_MULTIPLIER,
} from './config.js';
import { giveBall, passBall, shootBall } from './ball.js';
import { logEvent } from './state.js';

export function speedOf(player) {
  let speed = PLAYER_SPEED;
  if (player.sprinting && player.stamina > 0) speed *= SPRINT_MULTIPLIER;
  if (player.stamina < TIRED_BELOW) speed *= TIRED_MULTIPLIER;
  return speed;
}

export function movePlayer(player, dx, dy, dt) {
  const len = Math.hypot(dx, dy);
  if (len < 0.01) return;
  const speed = speedOf(player);
  player.x += (dx / len) * speed * dt;
  player.y += (dy / len) * speed * dt;
  player.vx = (dx / len) * speed;
  player.vy = (dy / len) * speed;
  clampToPitch(player);
}

export function clampToPitch(player) {
  player.x = Math.max(PITCH.x + PLAYER_RADIUS, Math.min(PITCH.x + PITCH.w - PLAYER_RADIUS, player.x));
  player.y = Math.max(PITCH.y + PLAYER_RADIUS, Math.min(PITCH.y + PITCH.h - PLAYER_RADIUS, player.y));
}

export function updateStamina(player, dt) {
  if (player.sprinting && (Math.abs(player.vx) + Math.abs(player.vy)) > 10) {
    player.stamina = Math.max(0, player.stamina - STAMINA_DRAIN_PER_SECOND * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + STAMINA_RECOVER_PER_SECOND * dt);
  }
}

/** Pick the controlled player: the home outfield player nearest the ball. */
export function pickControlled(match) {
  const ball = match.ball;
  let best = null;
  let bestDist = Infinity;
  for (const p of match.home.players) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (ball.owner && ball.owner.club === 'volta' && ball.owner.role !== 'GK') best = ball.owner;
  match.controlled = best;
  return best;
}

/** Press: the nearest home player lunges at the ball carrier to win it back. */
export function pressForBall(match) {
  const carrier = match.ball.owner;
  if (!carrier || carrier.club === 'volta') return false;
  let best = null;
  let bestDist = Infinity;
  for (const p of match.home.players) {
    const d = Math.hypot(p.x - carrier.x, p.y - carrier.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (!best || bestDist > 130) return false;
  const dx = carrier.x - best.x;
  const dy = carrier.y - best.y;
  const len = Math.hypot(dx, dy) || 1;
  best.x += (dx / len) * 42;
  best.y += (dy / len) * 42;
  clampToPitch(best);
  if (bestDist < 46 && Math.random() < 0.55) {
    giveBall(match, best);
    logEvent(match, `${best.name} wins it back with a press!`);
    return true;
  }
  return false;
}

/** Teammate logic: support the carrier, hold formation, mark opponents. */
export function updateTeammates(match, dt) {
  const ball = match.ball;
  for (const p of match.home.players) {
    if (p === match.controlled) continue;
    updateOutfieldAi(match, p, match.home, match.away, dt, 1);
  }
  for (const p of match.away.players) {
    updateOutfieldAi(match, p, match.away, match.home, dt, match.round.difficulty);
  }
  void ball;
}

function updateOutfieldAi(match, p, ownTeam, oppTeam, dt, difficulty) {
  if (p.role === 'GK') {
    updateKeeper(match, p, ownTeam.attackingRight);
    return;
  }
  const ball = match.ball;
  const carrier = ball.owner;
  const myTeamHasIt = carrier && carrier.club === p.club;
  let tx;
  let ty;
  if (carrier === p) {
    // Carrier dribbles toward the opposing goal.
    const goalX = p.club === 'volta' ? PITCH.x + PITCH.w - 60 : PITCH.x + 60;
    tx = goalX;
    ty = PITCH.y + PITCH.h / 2 + (p.y > PITCH.y + PITCH.h / 2 ? -70 : 70);
    // Any carrier the human is not driving decides with the ball: shoot
    // close in, pass when crowded, dribble otherwise.
    if (p !== match.controlled) {
      aiDecideWithBall(match, p, difficulty);
    }
  } else if (myTeamHasIt) {
    // Support: push up into space ahead of the ball.
    tx = p.homeX + (ball.x - PITCH.x - PITCH.w / 2) * 0.35;
    ty = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.3;
  } else if (carrier) {
    // Defending: the nearest player closes down, the rest mark.
    const nearest = nearestTo(ownTeam.players, carrier, p.role);
    if (nearest === p) {
      tx = carrier.x;
      ty = carrier.y;
    } else {
      const opp = nearestOpponent(p, oppTeam);
      tx = opp ? (p.homeX + opp.x) / 2 : p.homeX;
      ty = opp ? (p.homeY + opp.y) / 2 : p.homeY;
    }
  } else {
    // Loose ball: nearest player chases it.
    const nearest = nearestTo(ownTeam.players, ball, p.role);
    if (nearest === p) {
      tx = ball.x;
      ty = ball.y;
    } else {
      tx = p.homeX;
      ty = p.homeY;
    }
  }
  steerToward(p, tx, ty, dt, 0.8);
  updateStamina(p, dt);
}

function updateKeeper(match, keeper, attackingRight) {
  const ball = match.ball;
  const goalX = attackingRight ? PITCH.x + 18 : PITCH.x + PITCH.w - 18;
  const goalY = PITCH.y + PITCH.h / 2;
  const follow = Math.max(-PITCH.goalHalf + 16, Math.min(PITCH.goalHalf - 16, ball.y - goalY));
  keeper.x += (goalX - keeper.x) * 0.12;
  keeper.y += (goalY + follow * 0.55 - keeper.y) * 0.12;
  if (keeper.diveT > 0) {
    keeper.diveT -= 1 / 60;
    if (keeper.diveT <= 0) keeper.dive = 0;
  }
  keeper.vx = 0;
  keeper.vy = 0;
}

function nearestTo(players, target, selfRole) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - target.x, p.y - target.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function nearestOpponent(p, oppTeam) {
  let best = null;
  let bestDist = Infinity;
  for (const o of oppTeam.players) {
    const d = Math.hypot(o.x - p.homeX, o.y - p.homeY);
    if (d < bestDist) {
      bestDist = d;
      best = o;
    }
  }
  return best;
}

function steerToward(p, tx, ty, dt, eagerness) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const speed = speedOf(p) * eagerness;
  p.x += (dx / dist) * speed * dt;
  p.y += (dy / dist) * speed * dt;
  p.vx = (dx / dist) * speed;
  p.vy = (dy / dist) * speed;
  clampToPitch(p);
}

/** AI with the ball: shoot close in, pass when crowded, dribble otherwise. */
function aiDecideWithBall(match, p, difficulty) {
  const ball = match.ball;
  const goalX = p.club === 'volta' ? PITCH.x + PITCH.w : PITCH.x;
  const distToGoal = Math.abs(goalX - p.x);
  const oppTeam = p.club === 'volta' ? match.away : match.home;
  const pressers = oppTeam.players.filter(
    (h) => Math.hypot(h.x - p.x, h.y - p.y) < 70,
  ).length;
  const think = AI_REACTION_SECONDS * (4 - difficulty) * 0.5;
  p.thinkT = (p.thinkT || 0) + 1 / 60;
  if (p.thinkT < think) return;
  p.thinkT = 0;
  if (distToGoal < 260 && Math.random() < 0.35 + difficulty * 0.15) {
    shootBall(match, p, 0.45 + Math.random() * 0.4);
    logEvent(match, `${p.name} shoots!`);
  } else if (pressers >= 2 && Math.random() < 0.7) {
    const team = p.club === 'volta' ? match.home : match.away;
    passBall(match, p, team.players);
  }
}

export { KEEPER_LINE };
