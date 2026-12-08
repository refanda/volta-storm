// VOLTA STORM — main loop: screens, input wiring, the match tick and the
// render pass. One job: tie the modules together and run the game.

import { VIEW_H, VIEW_W } from './config.js';
import { createMatch, advanceClock, endMatch, logEvent, resetKickoff, takeShootoutKick } from './state.js';
import { createInput, moveDirection } from './input.js';
import { drawPitch, drawStands } from './pitch.js';
import { drawBall, giveBall, keeperDive, passBall, scoreGoal, shootBall, updateBall } from './ball.js';
import { movePlayer, pickControlled, pressForBall, updateStamina, updateTeammates } from './players.js';
import { createWeather, drawConfetti, drawGustArrow, drawLightning, drawRain, updateWeather } from './weather.js';
import { createSound } from './sound.js';
import { buildScene } from './scenes.js';
import {
  drawChargeBar,
  drawControlsDiagram,
  drawEndScreen,
  drawGoalBanner,
  drawMatchLog,
  drawPlayers,
  drawScoreboard,
  drawShootout,
  drawTacticsScreen,
  drawTitleScreen,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const sceneName = params.get('scene') || params.get('shot');
const fastClock = params.get('fast') === '1';

const input = createInput();
input.attach(canvas);
const sound = createSound();
const weather = createWeather();

let screen = 'title'; // title | tactics | match | end
let match = createMatch(0, 'volt-2-1-1');
let formationId = 'volt-2-1-1';
let cupWon = false;
let shootPower = 0;
let tacticsButtons = null;
let lastTime = performance.now();

// A staged scene freezes the game for a deterministic screenshot.
if (sceneName) {
  const staged = buildScene(sceneName);
  // The trophy scene is the end screen with the cup won.
  screen = staged.screen === 'trophy' ? 'end' : staged.screen;
  match = staged.match;
  formationId = staged.formationId;
  cupWon = staged.cupWon || false;
  if (staged.screen === 'tactics') {
    tacticsButtons = null; // drawn fresh each frame; clicks disabled in scenes
  }
}

function startCup() {
  match = createMatch(0, formationId);
  cupWon = false;
  screen = 'tactics';
  sound.click();
}

function startMatch() {
  match = createMatch(match.roundIndex, formationId);
  resetKickoff(match, 'home');
  pickControlled(match);
  screen = 'match';
  sound.whistle(1);
  logEvent(match, `Kick off! ${match.round.name} — Volta FC vs ${match.away.club.name}.`);
}

function advanceRound() {
  if (match.winner !== 'home') {
    // Knocked out: the cup restarts.
    startCup();
    return;
  }
  if (match.roundIndex >= 2) {
    cupWon = true;
    screen = 'end';
    sound.roar();
    return;
  }
  match = createMatch(match.roundIndex + 1, formationId);
  screen = 'tactics';
  sound.click();
}

function tick(dt) {
  if (sceneName) {
    // Frozen scene: only the weather animates for the render.
    updateWeather(match, weather, 0);
    return;
  }
  if (screen === 'title') {
    if (input.wasPressed('start') || input.consumeClick()) startCup();
    return;
  }
  if (screen === 'tactics') {
    const click = input.consumeClick();
    if (click && tacticsButtons) {
      for (const b of tacticsButtons.formationButtons) {
        if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
          formationId = b.id;
          sound.click();
        }
      }
      const s = tacticsButtons.startButton;
      if (click.x >= s.x && click.x <= s.x + s.w && click.y >= s.y && click.y <= s.y + s.h) startMatch();
    }
    if (input.wasPressed('start')) startMatch();
    return;
  }
  if (screen === 'end') {
    if (input.wasPressed('start') || input.consumeClick()) advanceRound();
    return;
  }

  // Match screens: play / goal / goldengoal / penalties / fulltime.
  updateWeather(match, weather, dt);

  if (match.phase === 'goal') {
    match.phaseT += dt;
    if (match.phaseT > 2.4) {
      if (match.goldenGoal) {
        endMatch(match);
        if (match.phase === 'fulltime') screen = 'end';
        return;
      }
      resetKickoff(match, match.scoreHome > match.scoreAway ? 'away' : 'home');
      pickControlled(match);
      match.phase = 'play';
    }
    updateBall(match, dt);
    updateTeammates(match, dt);
    return;
  }

  if (match.phase === 'fulltime') {
    screen = 'end';
    sound.whistle(2);
    return;
  }

  if (match.phase === 'penalties') {
    // Human kicks with the shoot key; the keeper guesses. AI kicks resolve.
    if (input.wasPressed('shoot')) {
      const scored = Math.random() < 0.72;
      takeShootoutKick(match, true, scored);
      if (scored) sound.roar();
      if (match.phase === 'fulltime') { screen = 'end'; return; }
      const awayScored = Math.random() < 0.62;
      takeShootoutKick(match, false, awayScored);
      if (match.phase === 'fulltime') { screen = 'end'; return; }
    }
    return;
  }

  if (match.phase === 'kickoff') {
    match.phaseT += dt;
    if (match.phaseT > 0.8) match.phase = 'play';
  }

  // Clock (fast mode is for the automated playtest only).
  const clockDt = fastClock ? dt * 30 : dt;
  if (match.phase === 'play' || match.phase === 'goldengoal') {
    if (advanceClock(match, clockDt)) {
      endMatch(match);
      if (match.phase === 'fulltime') {
        screen = 'end';
        sound.whistle(2);
      } else if (match.phase === 'penalties') {
        logEvent(match, 'Still level after golden goal — penalties!');
      }
      return;
    }
  }

  // Human control.
  const controlled = match.controlled || pickControlled(match);
  const dir = moveDirection(input);
  controlled.sprinting = input.sprint;
  if (dir) movePlayer(controlled, dir.x, dir.y, dt);
  else { controlled.vx = 0; controlled.vy = 0; }
  updateStamina(controlled, dt);

  // Shoot: hold to charge, release to fire.
  if (input.shoot && match.ball.owner === controlled) {
    shootPower = Math.min(1, shootPower + dt / 0.9);
  } else if (shootPower > 0) {
    shootBall(match, controlled, shootPower);
    sound.kick();
    shootPower = 0;
  }

  if (input.wasPressed('pass') && match.ball.owner === controlled) {
    const receiver = passBall(match, controlled, match.home.players);
    if (receiver) {
      sound.kick();
      logEvent(match, `${controlled.name} passes to ${receiver.name}.`);
    }
  }
  if (input.wasPressed('press')) pressForBall(match);

  // AI teammates and opponents.
  updateTeammates(match, dt);

  // Ball physics and goals.
  const goal = updateBall(match, dt);
  if (goal) {
    const defending = goal.team === 'home' ? match.away : match.home;
    keeperDive(match, defending);
    scoreGoal(match, goal.team);
    sound.roar();
    if (match.goldenGoal) {
      match.winner = goal.team;
      match.phase = 'fulltime';
      match.phaseT = 0;
    }
    return;
  }

  // Control switches to whoever has the ball, or the nearest player.
  if (match.ball.owner && match.ball.owner.club === 'volta') {
    match.controlled = match.ball.owner;
  } else if (!match.ball.owner) {
    pickControlled(match);
  }
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (screen === 'title' && !sceneName) {
    drawStands(ctx, 0.4);
    drawPitch(ctx);
    drawTitleScreen(ctx);
    return;
  }
  if (screen === 'tactics') {
    drawStands(ctx, 0.4);
    drawPitch(ctx);
    tacticsButtons = drawTacticsScreen(ctx, match, formationId);
    return;
  }
  if (screen === 'end') {
    drawStands(ctx, match.crowd / 100);
    drawPitch(ctx);
    drawPlayers(ctx, match);
    drawBall(ctx, match);
    drawScoreboard(ctx, match);
    drawEndScreen(ctx, match, cupWon);
    return;
  }

  // Match render.
  const excitement = match.crowd / 100;
  drawStands(ctx, excitement);
  drawPitch(ctx);
  drawGustArrow(ctx, match);
  drawPlayers(ctx, match);
  drawBall(ctx, match);
  drawRain(ctx, weather);
  drawConfetti(ctx, match, performance.now() / 1000);
  drawScoreboard(ctx, match);
  drawControlsDiagram(ctx);
  drawMatchLog(ctx, match);
  drawGoalBanner(ctx, match);
  drawChargeBar(ctx, shootPower);
  if (match.phase === 'penalties') drawShootout(ctx, match);
  drawLightning(ctx, match);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  tick(dt);
  render();
  requestAnimationFrame(frame);
}

// Playtest hook: the automated headless check drives the game through this.
window.__volta = {
  get screen() { return screen; },
  get match() { return match; },
  get formationId() { return formationId; },
  get cupWon() { return cupWon; },
  startCup,
  startMatch,
  advanceRound,
  setFormation(id) { formationId = id; },
  /** Advance the simulation by `seconds` in 1/60s steps (playtest hook). */
  step(seconds) {
    const n = Math.ceil(seconds * 60);
    for (let i = 0; i < n; i++) tick(1 / 60);
    render();
    return { screen, clock: match.clockMinutes, phase: match.phase };
  },
  dispatchKey(code, down) {
    const e = new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true });
    window.dispatchEvent(e);
  },
};

requestAnimationFrame(frame);
