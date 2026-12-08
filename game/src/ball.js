// VOLTA STORM — ball physics: rolling and flying balls, passes, powered
// shots, goal detection and the keeper's dive. One job: the ball only.

import {
  AIR_FRICTION,
  BALL_FRICTION,
  BALL_RADIUS,
  GRAVITY,
  GUST_FORCE,
  PASS_SPEED,
  PITCH,
  SHOT_SPEED_MAX,
  SHOT_SPEED_MIN,
} from './config.js';
import { logEvent } from './state.js';

export function ballOwner(match) {
  return match.ball.owner;
}

export function giveBall(match, player) {
  if (match.ball.owner) match.ball.owner.hasBall = false;
  match.ball.owner = player;
  if (player) player.hasBall = true;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
}

/** A pass from `from` toward the best-placed teammate in facing direction. */
export function passBall(match, from, teammates) {
  const facing = facingOf(from);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === from) continue;
    const dx = mate.x - from.x;
    const dy = mate.y - from.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30 || dist > 620) continue;
    const dot = (dx * facing.x + dy * facing.y) / (dist || 1);
    const score = dot * 2 - dist / 600;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return null;
  const dx = best.x - from.x;
  const dy = best.y - from.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.min(PASS_SPEED, 260 + dist * 0.55);
  match.ball.owner = null;
  from.hasBall = false;
  match.ball.vx = (dx / dist) * speed;
  match.ball.vy = (dy / dist) * speed;
  match.ball.vz = 0;
  match.ball.target = best;
  return best;
}

export function facingOf(player) {
  if (Math.abs(player.vx) + Math.abs(player.vy) < 1) {
    return player.club === 'volta' ? { x: 1, y: 0 } : { x: -1, y: 0 };
  }
  const len = Math.hypot(player.vx, player.vy);
  return { x: player.vx / len, y: player.vy / len };
}

/** A shot toward the opposing goal. `power` 0..1; strong shots rise. */
export function shootBall(match, shooter, power) {
  const goalX = shooter.club === 'volta' ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2 + (Math.random() - 0.5) * 56;
  const dx = goalX - shooter.x;
  const dy = goalY - shooter.y;
  const dist = Math.hypot(dx, dy);
  const speed = SHOT_SPEED_MIN + (SHOT_SPEED_MAX - SHOT_SPEED_MIN) * power;
  match.ball.owner = null;
  shooter.hasBall = false;
  match.ball.vx = (dx / dist) * speed;
  match.ball.vy = (dy / dist) * speed;
  match.ball.vz = 200 * power; // powered shots arc up, then drop
  match.ball.target = null;
  match.ball.shotBy = shooter;
  return speed;
}

export function updateBall(match, dt) {
  const ball = match.ball;
  // A carried ball rides with its owner.
  if (ball.owner) {
    ball.x = ball.owner.x;
    ball.y = ball.owner.y;
    ball.z = 0;
    ball.trail.length = 0;
    return null;
  }
  // Wind bends long balls sideways.
  if (match.gust !== 0 && Math.abs(ball.vx) > 200) {
    ball.vy += match.gust * GUST_FORCE * dt;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) {
    ball.vz -= GRAVITY * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  const friction = ball.z > 0 ? AIR_FRICTION : BALL_FRICTION;
  const decay = Math.max(0, 1 - friction * dt);
  ball.vx *= decay;
  ball.vy *= decay;

  // Trail for fast balls.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z, t: 0.22 });
  }
  for (const t of ball.trail) t.t -= dt;
  ball.trail = ball.trail.filter((t) => t.t > 0);
  if (ball.trail.length > 14) ball.trail.shift();

  // Keeper save: a saveable shot (not a full-power rocket) passing close to
  // the defending keeper is parried away. The keeper dives as he saves.
  if (ball.saveCooldown > 0) ball.saveCooldown -= dt;
  if (speed > 300 && speed < 850 && ball.z < 40 && ball.saveCooldown <= 0) {
    for (const keeper of [match.home.players[0], match.away.players[0]]) {
      const towardGoal = keeper.club === 'volta' ? ball.vx < 0 : ball.vx > 0;
      if (!towardGoal) continue;
      const d = Math.hypot(keeper.x - ball.x, keeper.y - ball.y);
      if (d < 36) {
        // One roll per approach: a failed roll still starts the cooldown, so
        // a shot is not re-rolled on every frame it spends near the keeper.
        ball.saveCooldown = 0.8;
        if (Math.random() < 0.5) {
          ball.vx = -ball.vx * 0.45;
          ball.vy = (Math.random() - 0.5) * 320;
          ball.vz = 60;
          keeper.dive = ball.y > keeper.y ? 1 : -1;
          keeper.diveT = 0.5;
          match.crowd = Math.min(100, match.crowd + 15);
          logEvent(match, `${keeper.name} makes a huge save!`);
        }
        break;
      }
    }
  }

  // Goal? The ball must cross a goal line inside the mouth, low enough.
  const goal = checkGoal(match);
  if (goal) return goal;

  // A ball that sails past a goal mouth too high to count hits the back of
  // the net area and comes back, instead of drifting off the pitch.
  const netLimit = PITCH.goalDepth + 30;
  if (ball.x < PITCH.x - netLimit) {
    ball.x = PITCH.x - netLimit;
    ball.vx = Math.abs(ball.vx) * 0.5;
  }
  if (ball.x > PITCH.x + PITCH.w + netLimit) {
    ball.x = PITCH.x + PITCH.w + netLimit;
    ball.vx = -Math.abs(ball.vx) * 0.5;
  }

  // Bounce off the pitch edges (outside the goal mouths).
  const top = PITCH.y;
  const bottom = PITCH.y + PITCH.h;
  const left = PITCH.x;
  const right = PITCH.x + PITCH.w;
  const inMouthY = Math.abs(ball.y - (PITCH.y + PITCH.h / 2)) < PITCH.goalHalf;
  if (ball.y < top + BALL_RADIUS) { ball.y = top + BALL_RADIUS; ball.vy = Math.abs(ball.vy) * 0.6; }
  if (ball.y > bottom - BALL_RADIUS) { ball.y = bottom - BALL_RADIUS; ball.vy = -Math.abs(ball.vy) * 0.6; }
  if (ball.x < left + BALL_RADIUS && !inMouthY) { ball.x = left + BALL_RADIUS; ball.vx = Math.abs(ball.vx) * 0.6; }
  if (ball.x > right - BALL_RADIUS && !inMouthY) { ball.x = right - BALL_RADIUS; ball.vx = -Math.abs(ball.vx) * 0.6; }

  // A slow loose ball near a player is trapped.
  if (speed < 130 && ball.z === 0) {
    for (const p of [...match.home.players, ...match.away.players]) {
      if (Math.hypot(p.x - ball.x, p.y - ball.y) < 20) {
        giveBall(match, p);
        return null;
      }
    }
  }
  // A pass arriving at its target is received.
  if (ball.target) {
    const t = ball.target;
    if (Math.hypot(t.x - ball.x, t.y - ball.y) < 26) {
      ball.target = null;
      giveBall(match, t);
    }
  }
  return null;
}

function checkGoal(match) {
  const ball = match.ball;
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < PITCH.goalHalf - 4;
  if (!inMouth || ball.z > 40) return null; // above the crossbar: no goal
  if (ball.x < PITCH.x - PITCH.goalDepth * 0.7 && ball.vx < 0) {
    return { team: 'away' }; // ball entered the left (home) goal: away scores
  }
  if (ball.x > PITCH.x + PITCH.w + PITCH.goalDepth * 0.7 && ball.vx > 0) {
    return { team: 'home' };
  }
  return null;
}

/** Keeper dive: the keeper on the threatened goal lunges toward the ball. */
export function keeperDive(match, defendingTeam) {
  const keeper = defendingTeam.players[0];
  keeper.dive = match.ball.y > PITCH.y + PITCH.h / 2 ? 1 : -1;
  keeper.diveT = 0.55;
  keeper.y += keeper.dive * 34;
}

export function scoreGoal(match, team) {
  if (team === 'home') {
    match.scoreHome += 1;
    logEvent(match, `GOAL! ${match.ball.shotBy ? match.ball.shotBy.name : 'Volta FC'} scores for Volta FC!`);
  } else {
    match.scoreAway += 1;
    const scorer = match.ball.shotBy ? match.ball.shotBy.name : match.away.club.name;
    logEvent(match, `Goal for ${match.away.club.name} — ${scorer}.`);
  }
  match.crowd = 100;
  match.flash = 1;
  match.banner = {
    text: 'GOAL!',
    sub: team === 'home' ? 'Volta FC strike in the storm!' : `${match.away.club.name} score.`,
    t: 2.2,
  };
  match.phase = 'goal';
  match.phaseT = 0;
  match.ball.owner = null;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
}

export function drawBall(ctx, match) {
  // A staged through-ball (screenshot scenes only) is drawn first, in the
  // same visual language as the real ball, so a pass that travels reads
  // as the first beat of the move the shot finishes.
  if (match.passBall) drawBallSprite(ctx, match.passBall);
  drawBallSprite(ctx, match.ball);
}

function drawBallSprite(ctx, ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  const fast = speed > 260 || ball.z > 0;
  // Trail: one connected streak from the oldest trail point to the ball,
  // widening and brightening toward the ball — a fast ball must read as a
  // shot at thumbnail size, not as a speck.
  const pts = [...ball.trail, { x: ball.x, y: ball.y - ball.z, z: ball.z, t: 0.22 }];
  if (pts.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < pts.length; i++) {
      const f = i / pts.length; // 0 = oldest, 1 = the ball
      ctx.strokeStyle = `rgba(255,255,255,${(0.15 + 0.6 * f).toFixed(3)})`;
      ctx.lineWidth = 2 + 6 * f;
      ctx.beginPath();
      ctx.moveTo(pts[i - 1].x, pts[i - 1].y - pts[i - 1].z);
      ctx.lineTo(pts[i].x, pts[i].y - pts[i].z);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Soft glow around a fast or rising ball so it reads at speed.
  if (fast) {
    const glow = ctx.createRadialGradient(ball.x, ball.y - ball.z, 2, ball.x, ball.y - ball.z, 26);
    glow.addColorStop(0, 'rgba(255,255,255,0.5)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - ball.z, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow shrinks as the ball rises.
  const shadowR = 9 - Math.min(5, ball.z / 22);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, shadowR, shadowR * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: drawn a touch larger when fast so it reads at speed.
  const r = fast ? 11 : BALL_RADIUS;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - ball.z, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(ball.x - 2, ball.y - ball.z - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
}
