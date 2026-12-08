// VOLTA STORM — staged screenshot scenes: the `scene` page parameter
// freezes a reproducible moment so every screenshot is deterministic.
// One job: set up each of the four scenes. No live gameplay here.

import { PITCH } from './config.js';
import { createMatch, logEvent, resetKickoff } from './state.js';
import { giveBall } from './ball.js';

export const SCENES = ['cover', 'tactics', 'goal', 'trophy'];

/**
 * Build the frozen state for a scene. Returns { screen, match, formationId }.
 * The live game calls this too, so a scene is a real render of the game.
 */
export function buildScene(name) {
  if (name === 'tactics') {
    const match = createMatch(2, 'volt-2-1-1');
    match.home.players.forEach((p, i) => { p.stamina = [92, 84, 76, 88, 95][i]; });
    return { screen: 'tactics', match, formationId: 'volt-2-1-1' };
  }

  if (name === 'goal') {
    const match = createMatch(1, 'volt-2-1-1');
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.clockMinutes = 67;
    match.clockSeconds = 12;
    // Ball inside the net, right goal.
    match.ball.owner = null;
    match.ball.x = PITCH.x + PITCH.w + 14;
    match.ball.y = PITCH.y + PITCH.h / 2 - 8;
    match.ball.z = 0;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.ball.trail = [];
    match.crowd = 100;
    match.flash = 0.9;
    match.banner = { text: 'GOAL!', sub: 'Dara Spark scores for Volta FC!', t: 2.2 };
    match.phase = 'goal';
    logEvent(match, 'GOAL! Dara Spark scores for Volta FC!');
    logEvent(match, 'Lena Bolt threads the pass through.');
    // Scorer celebrating near the goal, keeper beaten on the ground.
    const scorer = match.home.players[4];
    scorer.x = PITCH.x + PITCH.w - 120;
    scorer.y = PITCH.y + PITCH.h / 2 - 60;
    const keeper = match.away.players[0];
    keeper.x = PITCH.x + PITCH.w - 30;
    keeper.y = PITCH.y + PITCH.h / 2 + 40;
    keeper.dive = 1;
    keeper.diveT = 0.5;
    return { screen: 'match', match, formationId: 'volt-2-1-1' };
  }

  if (name === 'trophy') {
    const match = createMatch(2, 'volt-2-1-1');
    match.scoreHome = 3;
    match.scoreAway = 1;
    match.clockMinutes = 90;
    match.clockSeconds = 0;
    match.winner = 'home';
    match.phase = 'fulltime';
    match.crowd = 100;
    match.flash = 0.4;
    logEvent(match, 'Full time — Volta FC win the Storm Cup!');
    logEvent(match, 'GOAL! Dara Spark scores for Volta FC!');
    return { screen: 'trophy', match, formationId: 'volt-2-1-1', cupWon: true };
  }

  // Cover: mid-match, a through-pass rolling to the striker whose shot
  // on goal is already away with its trail, the keeper diving, 2-1 to
  // Volta FC at 78:41, rain and floodlights, stands full.
  const match = createMatch(0, 'volt-2-1-1');
  match.scoreHome = 2;
  match.scoreAway = 1;
  match.clockMinutes = 78;
  match.clockSeconds = 41;
  match.phase = 'play';
  resetKickoff(match, 'home');
  const shooter = match.home.players[4];
  shooter.stamina = 62;
  // (The shooter's position is set after the formation spread below —
  // the spread overwrites players[4], so placing him here would lose
  // the striking position the shot is staged from.)
  const keeper = match.away.players[0];
  keeper.x = PITCH.x + PITCH.w - 24;
  keeper.y = PITCH.y + PITCH.h / 2 + 10;
  keeper.dive = -1;
  keeper.diveT = 0.5;
  keeper.stamina = 88;
  // The shot itself: fast, rising, struck from further out so the trail
  // streaks across open pitch and the action cluster spans the middle
  // of the frame instead of hugging the goal edge — at thumbnail size
  // the V2 streak was a short dash in the far corner.
  match.ball.owner = null;
  shooter.hasBall = false;
  match.ball.x = PITCH.x + PITCH.w - 250;
  match.ball.y = PITCH.y + PITCH.h / 2 - 10;
  match.ball.z = 36;
  match.ball.vx = 640;
  match.ball.vy = 60;
  match.ball.vz = 40;
  match.ball.trail = [
    { x: PITCH.x + PITCH.w - 462, y: PITCH.y + PITCH.h / 2 - 46, z: 16, t: 0.22 },
    { x: PITCH.x + PITCH.w - 436, y: PITCH.y + PITCH.h / 2 - 42, z: 19, t: 0.21 },
    { x: PITCH.x + PITCH.w - 410, y: PITCH.y + PITCH.h / 2 - 38, z: 22, t: 0.2 },
    { x: PITCH.x + PITCH.w - 384, y: PITCH.y + PITCH.h / 2 - 34, z: 25, t: 0.18 },
    { x: PITCH.x + PITCH.w - 358, y: PITCH.y + PITCH.h / 2 - 30, z: 28, t: 0.17 },
    { x: PITCH.x + PITCH.w - 332, y: PITCH.y + PITCH.h / 2 - 26, z: 30, t: 0.16 },
    { x: PITCH.x + PITCH.w - 306, y: PITCH.y + PITCH.h / 2 - 22, z: 32, t: 0.15 },
    { x: PITCH.x + PITCH.w - 280, y: PITCH.y + PITCH.h / 2 - 18, z: 34, t: 0.14 },
  ];
  match.ball.shotBy = shooter;
  match.crowd = 82;
  match.gust = 1;
  logEvent(match, 'GOAL! Lena Bolt scores for Volta FC!');
  logEvent(match, 'Dara Spark shoots — the keeper dives!');
  logEvent(match, 'Lena Bolt threads the pass through!');
  // Spread the outfield players into a believable mid-match shape.
  const spots = [
    [0.42, 0.30], [0.46, 0.72], [0.55, 0.62], [0.70, 0.60],
  ];
  match.home.players.slice(1).forEach((p, i) => {
    p.x = PITCH.x + spots[i][0] * PITCH.w;
    p.y = PITCH.y + spots[i][1] * PITCH.h;
    p.stamina = [78, 84, 71, 66][i];
  });
  const awaySpots = [
    [0.62, 0.30], [0.66, 0.68], [0.68, 0.24], [0.82, 0.66],
  ];
  match.away.players.slice(1).forEach((p, i) => {
    p.x = PITCH.x + awaySpots[i][0] * PITCH.w;
    p.y = PITCH.y + awaySpots[i][1] * PITCH.h;
    p.stamina = [80, 76, 69, 58][i];
  });
  // The striker who just hit the shot, placed last so the spread above
  // cannot move him: he stands at the start of the ball's trail, so
  // shooter + streak + ball + diving keeper read as one action.
  shooter.x = PITCH.x + PITCH.w - 470;
  shooter.y = PITCH.y + PITCH.h / 2 - 50;
  // The move's first beat (V4): Lena Bolt, the midfield playmaker, has
  // just threaded the through-ball the shot came from. She is placed
  // after the spread too, in open pitch left of the centre circle and
  // ringed as the controlled player; a ground ball is frozen mid-pass
  // between her and the shooter, who wears the white receiver ring, so
  // pass -> shot reads as one sequence across the frame.
  const passer = match.home.players[3];
  passer.x = PITCH.x + 320;
  passer.y = PITCH.y + PITCH.h / 2 + 50;
  match.controlled = passer;
  match.passBall = {
    x: PITCH.x + 424, y: PITCH.y + PITCH.h / 2 - 5, z: 0,
    vx: 319, vy: -168, vz: 0,
    trail: [
      { x: PITCH.x + 358, y: PITCH.y + PITCH.h / 2 + 30, z: 0, t: 0.22 },
      { x: PITCH.x + 381, y: PITCH.y + PITCH.h / 2 + 18, z: 0, t: 0.2 },
      { x: PITCH.x + 402, y: PITCH.y + PITCH.h / 2 + 7, z: 0, t: 0.18 },
      { x: PITCH.x + 415, y: PITCH.y + PITCH.h / 2, z: 0, t: 0.16 },
    ],
    target: shooter,
  };
  // The pressure on the pass (V5): the nearest Ember midfielder steps
  // up to close Lena down as she releases the ball, so the pass is
  // played under pressure. He is placed after the away spread in the
  // open pitch below-right of her — clear of the pass streak — and
  // lunges toward her (the press field drawPlayer renders as a
  // stretched body with a smear, the keeper-dive language). The
  // pass -> shot sequence itself is untouched.
  const presser = match.away.players[2];
  presser.x = PITCH.x + 375;
  presser.y = PITCH.y + PITCH.h / 2 + 80;
  presser.press = { x: passer.x, y: passer.y };
  return { screen: 'match', match, formationId: 'volt-2-1-1' };
}

export { giveBall };
