// VOLTA STORM — match state: one match's score, clock, teams, ball,
// phases (kickoff, play, goal, full time, golden goal, penalties, trophy)
// and the match log. One job: state only; no drawing, no input.

import { MATCH_MINUTES, OVERTIME_MINUTES, PITCH, SECONDS_PER_MINUTE, TEAM_SIZE } from './config.js';
import { ROUNDS, baseSpots, clubById, squadFor } from './clubs.js';

export function makePlayer(club, squadEntry, spot, attackingRight) {
  const x = PITCH.x + (attackingRight ? spot.x : 1 - spot.x) * PITCH.w;
  const y = PITCH.y + spot.y * PITCH.h;
  return {
    name: squadEntry.name,
    number: squadEntry.number,
    role: squadEntry.role,
    club: club.id,
    color: club.color,
    x,
    y,
    homeX: x,
    homeY: y,
    vx: 0,
    vy: 0,
    stamina: 100,
    sprinting: false,
    hasBall: false,
    dive: 0, // goalkeeper dive animation, -1 / 0 / +1
    diveT: 0,
    press: null, // staged pressing lunge toward a point {x, y}; live play never sets it
  };
}

export function makeTeam(clubId, formationId, attackingRight) {
  const club = clubById(clubId);
  const squad = squadFor(clubId);
  const spots = baseSpots(formationId);
  const players = squad.map((entry, i) => makePlayer(club, entry, spots[i], attackingRight));
  return { club, players, attackingRight };
}

export function createMatch(roundIndex, formationId) {
  const round = ROUNDS[roundIndex];
  const home = makeTeam('volta', formationId, true);
  const away = makeTeam(round.opponentId, 'volt-2-1-1', false);
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  return {
    roundIndex,
    round,
    formationId,
    home,
    away,
    ball: { x: cx, y: cy, z: 0, vx: 0, vy: 0, vz: 0, owner: null, trail: [] },
    scoreHome: 0,
    scoreAway: 0,
    clockMinutes: 0,
    clockSeconds: 0,
    phase: 'kickoff', // kickoff | play | goal | fulltime | goldengoal | penalties | trophy
    phaseT: 0,
    goldenGoal: false,
    overtimeMinutes: 0,
    winner: null,
    log: [],
    crowd: 35,
    gust: 0, // -1, 0, +1 wind direction on the x axis
    gustT: 0,
    flash: 0, // lightning flash strength 0..1
    banner: null, // { text, sub, t }
    shootout: null,
    controlled: null, // the home player the human drives
    passBall: null, // a second ball mid-pass, staged scenes only (null in play)
    kickoffTeam: 'home',
  };
}

export function logEvent(match, text) {
  match.log.unshift(text);
  if (match.log.length > 6) match.log.length = 6;
}

export function formatClock(match) {
  const total = Math.floor(match.clockMinutes);
  const min = String(total).padStart(2, '0');
  const sec = String(Math.floor(match.clockSeconds)).padStart(2, '0');
  return `${min}:${sec}`;
}

export function scoreText(match) {
  return `${match.scoreHome} - ${match.scoreAway}`;
}

export function allPlayers(match) {
  return [...match.home.players, ...match.away.players];
}

export function teamOf(match, player) {
  return player.club === 'volta' ? match.home : match.away;
}

export function otherTeam(match, player) {
  return player.club === 'volta' ? match.away : match.home;
}

export function resetKickoff(match, teamId) {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  const spotsHome = baseSpots(match.formationId);
  const spotsAway = baseSpots('volt-2-1-1');
  match.home.players.forEach((p, i) => {
    p.x = PITCH.x + spotsHome[i].x * PITCH.w;
    p.y = PITCH.y + spotsHome[i].y * PITCH.h;
    p.vx = 0; p.vy = 0; p.hasBall = false; p.dive = 0; p.diveT = 0; p.press = null;
  });
  match.away.players.forEach((p, i) => {
    p.x = PITCH.x + (1 - spotsAway[i].x) * PITCH.w;
    p.y = PITCH.y + spotsAway[i].y * PITCH.h;
    p.vx = 0; p.vy = 0; p.hasBall = false; p.dive = 0; p.diveT = 0; p.press = null;
  });
  const striker = teamId === 'home' ? match.home.players[4] : match.away.players[4];
  striker.x = cx - (teamId === 'home' ? 14 : -14);
  striker.y = cy;
  match.ball.x = cx;
  match.ball.y = cy;
  match.ball.z = 0;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
  match.ball.owner = striker;
  striker.hasBall = true;
  match.ball.trail = [];
  match.kickoffTeam = teamId;
  match.phase = 'kickoff';
  match.phaseT = 0;
}

/** Advance the match clock. Returns true when full time (or overtime) ends. */
export function advanceClock(match, dt) {
  if (match.phase !== 'play' && match.phase !== 'goldengoal') return false;
  match.clockSeconds += dt / SECONDS_PER_MINUTE;
  while (match.clockSeconds >= 60) {
    match.clockSeconds -= 60;
    match.clockMinutes += 1;
  }
  const limit = match.goldenGoal ? MATCH_MINUTES + OVERTIME_MINUTES : MATCH_MINUTES;
  if (match.clockMinutes >= limit) {
    match.clockMinutes = limit;
    match.clockSeconds = 0;
    return true;
  }
  return false;
}

export function endMatch(match) {
  if (match.scoreHome > match.scoreAway) {
    match.winner = 'home';
    match.phase = 'fulltime';
  } else if (match.scoreAway > match.scoreHome) {
    match.winner = 'away';
    match.phase = 'fulltime';
  } else if (!match.goldenGoal) {
    match.goldenGoal = true;
    match.phase = 'goldengoal';
    match.phaseT = 0;
    logEvent(match, 'Draw at full time — GOLDEN GOAL overtime!');
    resetKickoff(match, 'home');
    return;
  } else {
    match.phase = 'penalties';
    match.phaseT = 0;
    startShootout(match);
    return;
  }
  match.phaseT = 0;
  logEvent(match, match.winner === 'home' ? 'Full time — Volta FC win!' : 'Full time — Volta FC lose the tie.');
}

export function startShootout(match) {
  match.shootout = {
    round: 0,
    homeKicks: 0,
    awayKicks: 0,
    homeScored: 0,
    awayScored: 0,
    message: 'Penalty shootout — first to lead after five kicks each wins.',
  };
  logEvent(match, 'Penalties! Five kicks each.');
}

/** One shootout kick. `scored` is decided by the caller (human aim or AI). */
export function takeShootoutKick(match, isHome, scored) {
  const s = match.shootout;
  if (!s) return;
  if (isHome) {
    s.homeKicks += 1;
    if (scored) s.homeScored += 1;
    logEvent(match, scored ? `${match.home.players[4].name} scores from the spot!` : 'Volta FC miss the penalty!');
  } else {
    s.awayKicks += 1;
    if (scored) s.awayScored += 1;
    logEvent(match, scored ? `${match.away.club.name} score their penalty.` : `${match.away.club.name} miss!`);
  }
  s.round += 1;
  const remaining = 5 - Math.min(s.homeKicks, s.awayKicks);
  const homeAhead = s.homeScored - s.awayScored;
  if (s.homeKicks === 5 && s.awayKicks === 5) {
    match.winner = s.homeScored > s.awayScored ? 'home' : 'away';
    match.phase = 'fulltime';
    match.phaseT = 0;
  } else if (homeAhead > remaining || -homeAhead > remaining) {
    match.winner = homeAhead > 0 ? 'home' : 'away';
    match.phase = 'fulltime';
    match.phaseT = 0;
  }
}

export { TEAM_SIZE };
