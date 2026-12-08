// VOLTA STORM — on-screen display: the scoreboard, crowd meter, control
// diagram, match log, goal banner, menus, tactics screen and trophy screen.
// One job: everything drawn on top of the pitch. No match logic.

import { COLORS, PITCH, VIEW_H, VIEW_W } from './config.js';
import { CLUBS, FORMATIONS, ROUNDS } from './clubs.js';
import { formatClock, scoreText } from './state.js';

export function drawScoreboard(ctx, match) {
  const w = 640;
  const x = (VIEW_W - w) / 2;
  const y = 12;
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,30,0.88)';
  roundRect(ctx, x, y, w, 60, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, 60, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const home = match.home.club;
  const away = match.away.club;
  ctx.fillText(home.short, x + 82, y + 30);
  ctx.fillText(away.short, x + w - 82, y + 30);
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText(scoreText(match), x + w / 2, y + 28);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#fbbf24';
  const clockLabel = match.goldenGoal ? `${formatClock(match)}  GOLDEN GOAL` : formatClock(match);
  ctx.fillText(clockLabel, x + w / 2, y + 52);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(match.round.name, x + w / 2, y + 9);
  // Club colour chips.
  ctx.fillStyle = home.color;
  ctx.fillRect(x + 20, y + 21, 18, 18);
  ctx.fillStyle = away.color;
  ctx.fillRect(x + w - 38, y + 21, 18, 18);
  // Crowd meter.
  const meterX = x + w + 14;
  ctx.fillStyle = 'rgba(8,12,30,0.88)';
  roundRect(ctx, meterX, y, 120, 60, 10);
  ctx.fill();
  ctx.fillStyle = '#334155';
  roundRect(ctx, meterX + 10, y + 30, 100, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#f472b6';
  const cw = 100 * Math.max(0, Math.min(100, match.crowd)) / 100;
  roundRect(ctx, meterX + 10, y + 30, cw, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CROWD', meterX + 10, y + 17);
  ctx.restore();
}

export function drawControlsDiagram(ctx) {
  const lines = [
    'MOVE  Arrows / WASD',
    'PASS  X or J',
    'SHOOT  hold Z or K',
    'SPRINT  Shift / L',
    'PRESS  Space',
  ];
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,30,0.78)';
  roundRect(ctx, 16, VIEW_H - 138, 218, 122, 10);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CONTROLS', 30, VIEW_H - 118);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '13px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 30, VIEW_H - 94 + i * 18));
  ctx.restore();
}

export function drawMatchLog(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,30,0.78)';
  roundRect(ctx, VIEW_W - 304, VIEW_H - 138, 288, 122, 10);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MATCH LOG', VIEW_W - 290, VIEW_H - 118);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px system-ui, sans-serif';
  match.log.slice(0, 5).forEach((line, i) => {
    ctx.fillText(truncate(line, 42), VIEW_W - 290, VIEW_H - 96 + i * 18);
  });
  ctx.restore();
}

export function drawGoalBanner(ctx, match) {
  if (!match.banner) return;
  const alpha = Math.min(1, match.banner.t);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#0f172a';
  ctx.strokeText(match.banner.text, VIEW_W / 2, 330);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(match.banner.text, VIEW_W / 2, 330);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.strokeText(match.banner.sub, VIEW_W / 2, 392);
  ctx.fillText(match.banner.sub, VIEW_W / 2, 392);
  ctx.restore();
}

export function drawChargeBar(ctx, power) {
  if (power <= 0.01) return;
  const w = 120;
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H - 160;
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,30,0.85)';
  roundRect(ctx, x - 6, y - 6, w + 12, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#334155';
  roundRect(ctx, x, y, w, 14, 7);
  ctx.fill();
  ctx.fillStyle = power > 0.75 ? '#ef4444' : '#fbbf24';
  roundRect(ctx, x, y, w * power, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOT POWER', VIEW_W / 2, y + 26);
  ctx.restore();
}

export function drawPlayers(ctx, match) {
  for (const p of [...match.home.players, ...match.away.players]) {
    drawPlayer(ctx, match, p);
  }
}

function drawPlayer(ctx, match, p) {
  const isControlled = match.controlled === p;
  const isReceiver = match.ball.target === p
    || (match.passBall && match.passBall.target === p);
  ctx.save();
  // Selection ring.
  if (isControlled || isReceiver) {
    ctx.strokeStyle = isControlled ? '#fbbf24' : '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Keeper dive: stretch the disc into a lunge toward the ball, with a
  // faint smear behind it, so the dive reads at a glance instead of a
  // small sideways shift nobody can see.
  const diving = p.dive !== 0;
  const dx = diving ? p.dive * 24 : 0;
  const dy = diving ? 12 : 0;
  // Pressing lunge: a staged presser closing down the player he is
  // pressing — the body shifts and stretches toward the target with a
  // smear behind it, the same motion language as the keeper's dive,
  // so the press reads at a glance. Live play never sets press.
  const pressing = !diving && !!p.press;
  let ux = 0;
  let uy = 0;
  let pressAngle = 0;
  if (pressing) {
    const vx = p.press.x - p.x;
    const vy = p.press.y - p.y;
    const len = Math.hypot(vx, vy) || 1;
    ux = vx / len;
    uy = vy / len;
    pressAngle = Math.atan2(uy, ux);
  }
  const cx = p.x + dx + (pressing ? ux * 7 : 0);
  const cy = p.y + dy + (pressing ? uy * 7 : 0);
  // Shadow under the body.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, diving ? 20 : pressing ? 16 : 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Motion smear behind a diving keeper.
  if (diving) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(p.x + p.dive * 6, p.y + 4, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Motion smear behind a lunging presser.
  if (pressing) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(p.x - ux * 10, p.y - uy * 10 + 3, 15, 7, pressAngle, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Disc (stretched when diving, lunging when pressing) with number.
  ctx.fillStyle = p.color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (diving) ctx.ellipse(cx, cy, 24, 10, 0, 0, Math.PI * 2);
  else if (pressing) ctx.ellipse(cx, cy, 17, 11, pressAngle, 0, Math.PI * 2);
  else ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), cx, cy + 0.5);
  // Stamina bar beneath (follows the body).
  const bw = 26;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(cx - bw / 2, cy + 17, bw, 4);
  ctx.fillStyle = p.stamina < 30 ? '#ef4444' : '#4ade80';
  ctx.fillRect(cx - bw / 2, cy + 17, bw * (p.stamina / 100), 4);
  // Name tag for the ball carrier.
  if (p.hasBall) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(p.name, cx, cy - 26);
  }
  ctx.restore();
}

export function drawTitleScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,20,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText('VOLTA STORM', VIEW_W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('A three-round Storm Cup under the floodlights', VIEW_W / 2, 262);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Volta FC vs Ember Rovers  ·  Tidehollow United  ·  the Storm Kings', VIEW_W / 2, 300);
  ctx.fillText('Rain, wind and lightning bend every long ball. Pass, shoot, sprint — lift the cup.', VIEW_W / 2, 330);
  ctx.fillStyle = '#14b8a6';
  roundRect(ctx, VIEW_W / 2 - 190, 380, 380, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('KICK OFF  —  press Enter or click', VIEW_W / 2, 412);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('Move: Arrows / WASD   ·   Pass: X   ·   Shoot: hold Z   ·   Sprint: Shift   ·   Press: Space', VIEW_W / 2, 490);
  ctx.fillText('Five players a side. 90 minutes in about 90 seconds. Draws go to golden goal, then penalties.', VIEW_W / 2, 520);
  ctx.restore();
}

/** Tactics screen between rounds. Returns the button rects for clicks. */
export function drawTacticsScreen(ctx, match, formationId) {
  const round = match.round;
  const opp = round.opponentId;
  const oppClub = CLUBS.find((c) => c.id === opp);
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,20,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('STORM CUP', VIEW_W / 2, 84);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${round.name}  —  Volta FC vs ${oppClub.name}`, VIEW_W / 2, 126);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(round.blurb, VIEW_W / 2, 156);

  // Bracket: all five clubs, three rounds.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('THE BRACKET', 120, 200);
  const bracket = [
    { label: 'Quarter-Final', a: 'Volta FC', b: 'Ember Rovers', done: match.roundIndex > 0 },
    { label: 'Semi-Final', a: 'Volta FC', b: 'Tidehollow United', done: match.roundIndex > 1 },
    { label: 'The Final', a: 'Volta FC', b: 'Storm Kings', done: false },
  ];
  bracket.forEach((row, i) => {
    const y = 226 + i * 58;
    ctx.fillStyle = i === match.roundIndex ? 'rgba(20,184,166,0.25)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, 120, y, 520, 46, 8);
    ctx.fill();
    ctx.fillStyle = row.done ? '#4ade80' : '#ffffff';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(`${row.done ? '✓ ' : ''}${row.label}:  ${row.a} vs ${row.b}`, 136, y + 30);
  });
  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Also in the cup: Harbour Lights', 120, 226 + 3 * 58 + 10);

  // Formation choice.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('CHOOSE YOUR FORMATION', 700, 200);
  const buttons = [];
  FORMATIONS.forEach((f, i) => {
    const y = 226 + i * 84;
    const selected = f.id === formationId;
    ctx.fillStyle = selected ? '#14b8a6' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, 700, y, 440, 72, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#fbbf24' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = selected ? 3 : 1;
    roundRect(ctx, 700, y, 440, 72, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(f.name, 720, y + 30);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(f.blurb, 720, y + 54);
    buttons.push({ id: f.id, x: 700, y, w: 440, h: 72 });
  });

  // Squad stamina.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('VOLTA FC — STAMINA', 700, 500);
  match.home.players.forEach((p, i) => {
    const y = 522 + i * 29;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(`${p.number}  ${p.name}  (${p.role})`, 700, y);
    ctx.fillStyle = '#334155';
    ctx.fillRect(960, y - 9, 120, 9);
    ctx.fillStyle = p.stamina < 30 ? '#ef4444' : '#4ade80';
    ctx.fillRect(960, y - 9, 120 * (p.stamina / 100), 9);
  });

  // Next opponent card + start button.
  ctx.fillStyle = oppClub.color;
  roundRect(ctx, 120, 500, 460, 96, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText(`NEXT: ${oppClub.name}`, 140, 534);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`"${oppClub.motto}" — difficulty ${'★'.repeat(round.difficulty)}`, 140, 564);
  ctx.fillStyle = '#fbbf24';
  roundRect(ctx, 120, 620, 460, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START MATCH  —  Enter or click', 350, 655);
  ctx.restore();
  return { formationButtons: buttons, startButton: { x: 120, y: 620, w: 460, h: 56 } };
}

export function drawEndScreen(ctx, match, cupWon) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,20,0.85)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  if (cupWon) {
    // Deterministic confetti over the dimmed pitch, so the win screen
    // celebrates instead of sitting in empty dark space. Seeded
    // positions (no Math.random), so staged screenshots reproduce.
    const confettiColors = ['#fbbf24', '#14b8a6', '#f472b6', '#60a5fa', '#ffffff'];
    for (let i = 0; i < 130; i++) {
      const seed = i * 37.7;
      ctx.fillStyle = confettiColors[i % confettiColors.length];
      ctx.globalAlpha = 0.5;
      ctx.fillRect((seed * 13.3) % VIEW_W, (seed * 7.9) % VIEW_H, 7, 5);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText('🏆  STORM CUP WON!', VIEW_W / 2, 220);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('Volta FC lift the Storm Cup!', VIEW_W / 2, 272);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(`Final: Volta FC ${match.scoreHome} - ${match.scoreAway} ${match.away.club.name}`, VIEW_W / 2, 312);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Three rounds. Three wins. The storm is yours.', VIEW_W / 2, 348);
  } else if (match.winner === 'home') {
    ctx.fillStyle = '#4ade80';
    ctx.font = '900 56px system-ui, sans-serif';
    ctx.fillText('VOLTA FC WIN!', VIEW_W / 2, 220);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`Volta FC ${match.scoreHome} - ${match.scoreAway} ${match.away.club.name}  ·  ${match.round.name}`, VIEW_W / 2, 272);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Through to the next round of the Storm Cup.', VIEW_W / 2, 312);
  } else {
    ctx.fillStyle = '#f87171';
    ctx.font = '900 56px system-ui, sans-serif';
    ctx.fillText('KNOCKED OUT', VIEW_W / 2, 220);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`Volta FC ${match.scoreHome} - ${match.scoreAway} ${match.away.club.name}  ·  ${match.round.name}`, VIEW_W / 2, 272);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('The cup run ends here. Press Enter to try the cup again.', VIEW_W / 2, 312);
  }
  ctx.fillStyle = '#14b8a6';
  roundRect(ctx, VIEW_W / 2 - 210, 400, 420, 60, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(cupWon ? 'PLAY AGAIN  —  Enter' : 'CONTINUE  —  Enter or click', VIEW_W / 2, 437);
  ctx.restore();
}

export function drawShootout(ctx, match) {
  const s = match.shootout;
  if (!s) return;
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,20,0.8)';
  roundRect(ctx, VIEW_W / 2 - 300, 250, 600, 150, 12);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('PENALTY SHOOTOUT', VIEW_W / 2, 296);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`Volta FC ${s.homeScored} - ${s.awayScored} ${match.away.club.name}`, VIEW_W / 2, 336);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(s.message, VIEW_W / 2, 368);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

export { PITCH, ROUNDS };
