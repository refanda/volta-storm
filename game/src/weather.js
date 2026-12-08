// VOLTA STORM — crowd and weather: rain streaks, gusts, lightning and
// the crowd meter that fills as chances build and erupts on a goal.
// One job: the storm and the stands. No match logic.

import { GUST_DURATION_SECONDS, GUST_EVERY_SECONDS, RAIN_DROPS, VIEW_H, VIEW_W } from './config.js';
import { logEvent } from './state.js';

export function createWeather() {
  const drops = [];
  for (let i = 0; i < RAIN_DROPS; i++) {
    drops.push({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      len: 10 + Math.random() * 14,
      speed: 520 + Math.random() * 260,
    });
  }
  return { drops, gustClock: GUST_EVERY_SECONDS * 0.5, gustLeft: 0 };
}

export function updateWeather(match, weather, dt) {
  // Rain always falls.
  for (const d of weather.drops) {
    d.y += d.speed * dt;
    d.x += match.gust * 60 * dt;
    if (d.y > VIEW_H) {
      d.y = -20;
      d.x = Math.random() * VIEW_W;
    }
    if (d.x < -20) d.x = VIEW_W;
    if (d.x > VIEW_W + 20) d.x = -20;
  }
  // Gusts arrive on a timer and bend long balls.
  weather.gustClock -= dt;
  if (weather.gustClock <= 0) {
    weather.gustClock = GUST_EVERY_SECONDS + Math.random() * 4;
    weather.gustLeft = GUST_DURATION_SECONDS;
    match.gust = Math.random() < 0.5 ? -1 : 1;
    logEvent(match, match.gust < 0 ? 'A gust blows across the pitch!' : 'The wind gusts toward the far goal!');
  }
  if (weather.gustLeft > 0) {
    weather.gustLeft -= dt;
    if (weather.gustLeft <= 0) match.gust = 0;
  }
  // Lightning flash fades.
  if (match.flash > 0) match.flash = Math.max(0, match.flash - dt * 0.8);
  // Goal banner fades.
  if (match.banner) {
    match.banner.t -= dt;
    if (match.banner.t <= 0) match.banner = null;
  }
  // Crowd meter eases back toward its resting level.
  match.crowd += (35 - match.crowd) * dt * 0.1;
}

export function drawRain(ctx, weather) {
  ctx.save();
  ctx.strokeStyle = 'rgba(180,210,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const d of weather.drops) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 4, d.y + d.len);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawLightning(ctx, match) {
  if (match.flash <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(220,235,255,${match.flash * 0.22})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A jagged bolt in the sky above the pitch.
  ctx.strokeStyle = `rgba(255,255,220,${match.flash})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  let bx = VIEW_W * 0.72;
  let by = 0;
  ctx.moveTo(bx, by);
  while (by < 108) {
    bx += (Math.random() - 0.5) * 36;
    by += 18 + Math.random() * 14;
    ctx.lineTo(bx, by);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawGustArrow(ctx, match) {
  if (match.gust === 0) return;
  const dir = match.gust;
  const x0 = dir > 0 ? 190 : VIEW_W - 190;
  const y = 66;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = '#bae6fd';
  ctx.fillStyle = '#bae6fd';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x0 + dir * 90, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + dir * 90, y);
  ctx.lineTo(x0 + dir * 72, y - 9);
  ctx.lineTo(x0 + dir * 72, y + 9);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = dir > 0 ? 'left' : 'right';
  ctx.fillText('WIND', dir > 0 ? x0 + 4 : x0 - 4, y - 12);
  ctx.restore();
}

/** Confetti burst for a goal, drawn over the pitch. */
export function drawConfetti(ctx, match, t) {
  if (!match.banner) return;
  const strength = Math.min(1, match.banner.t);
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const seed = i * 37.7;
    const x = (seed * 13.3) % VIEW_W;
    const fall = ((t * 260 + seed * 7) % (VIEW_H + 40)) - 20;
    const colors = ['#fbbf24', '#14b8a6', '#f472b6', '#60a5fa', '#ffffff'];
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = strength;
    ctx.fillRect(x, fall, 7, 5);
  }
  ctx.restore();
}
