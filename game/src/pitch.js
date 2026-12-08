// VOLTA STORM — pitch drawing: the marked night pitch, floodlight glow,
// goals with nets, and the crowd stands ringing all four sides.
// One job: draw the pitch and stands. No game logic.

import { COLORS, PITCH, VIEW_H, VIEW_W } from './config.js';

export function drawStands(ctx, excitement) {
  // Four stands packed with a waving crowd; excitement lifts the wave.
  const wave = Math.sin(Date.now() / 240) * 2 * excitement;
  ctx.save();
  ctx.fillStyle = '#141a33';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Top and bottom stands.
  for (const [y0, h] of [[8, 96], [VIEW_H - 104, 96]]) {
    ctx.fillStyle = '#1b2242';
    ctx.fillRect(0, y0, VIEW_W, h);
    drawCrowdRow(ctx, 0, y0, VIEW_W, h, wave, 0);
  }
  // Left and right stands.
  for (const [x0, w] of [[8, 128], [VIEW_W - 136, 128]]) {
    ctx.fillStyle = '#1b2242';
    ctx.fillRect(x0, 112, w, VIEW_H - 224);
    drawCrowdColumn(ctx, x0, 112, w, VIEW_H - 224, wave, 1);
  }
  ctx.restore();
}

function crowdDotColor(i) {
  // Restrained crowd: mostly dark slate tones a shade above the stand
  // background, with sparse muted accents — the stands stay full, but the
  // pitch, not confetti noise, dominates the frame at thumbnail size.
  const palette = ['#2b3355', '#343d63', '#232a47', '#2b3355', '#8a6d3b', '#3f6d6b', '#343d63', '#7c4a5a', '#232a47', '#5b5f7a'];
  return palette[i % palette.length];
}

function drawCrowdRow(ctx, x0, y0, w, h, wave, phase) {
  const cols = Math.floor(w / 14);
  const rows = Math.floor(h / 12);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c + phase * 7;
      const lift = Math.sin((c + r * 3) / 4 + Date.now() / 500) * wave * 0.4;
      ctx.fillStyle = crowdDotColor(i);
      ctx.fillRect(x0 + c * 14 + 4, y0 + r * 12 + 3 + lift, 7, 7);
    }
  }
}

function drawCrowdColumn(ctx, x0, y0, w, h, wave, phase) {
  const cols = Math.floor(w / 14);
  const rows = Math.floor(h / 12);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c + phase * 11;
      const lift = Math.sin((r + c * 2) / 4 + Date.now() / 500) * wave * 0.4;
      ctx.fillStyle = crowdDotColor(i);
      ctx.fillRect(x0 + c * 14 + 4, y0 + r * 12 + 3 + lift, 7, 7);
    }
  }
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  ctx.save();
  // Floodlight glow: bright centre, darker edges.
  const glow = ctx.createRadialGradient(
    x + w / 2, y + h / 2, 80,
    x + w / 2, y + h / 2, Math.max(w, h) * 0.72,
  );
  glow.addColorStop(0, 'rgba(190,255,210,0.20)');
  glow.addColorStop(1, 'rgba(5,10,30,0.55)');
  ctx.fillStyle = COLORS.pitch;
  ctx.fillRect(x, y, w, h);
  // Mowing stripes.
  ctx.fillStyle = COLORS.pitchAlt;
  const stripes = 10;
  for (let i = 0; i < stripes; i += 2) {
    ctx.fillRect(x + (i * w) / stripes, y, w / stripes, h);
  }
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = COLORS.pitchLine;
  ctx.fillStyle = COLORS.pitchLine;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes, penalty arcs and corner arcs, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    const boxX = side === 0 ? x : x + w - PITCH.boxW;
    ctx.strokeRect(boxX, y + (h - PITCH.boxH) / 2, PITCH.boxW, PITCH.boxH);
    const sixX = side === 0 ? x : x + w - PITCH.sixYardW;
    ctx.strokeRect(sixX, y + (h - PITCH.sixYardH) / 2, PITCH.sixYardW, PITCH.sixYardH);
    // Penalty spot and arc.
    const spotX = gx + dir * 104;
    ctx.beginPath();
    ctx.arc(spotX, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, y + h / 2, 74, side === 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, side === 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(side === 0 ? x : x + w, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Goals with nets: white frame, net mesh behind the line.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x - PITCH.goalDepth : x + w;
    const gy = y + h / 2 - PITCH.goalHalf;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(gx, gy, PITCH.goalDepth, PITCH.goalHalf * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, gy, PITCH.goalDepth, PITCH.goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (i * PITCH.goalDepth) / 5, gy);
      ctx.lineTo(gx + (i * PITCH.goalDepth) / 5, gy + PITCH.goalHalf * 2);
      ctx.stroke();
    }
    for (let i = 1; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, gy + (i * PITCH.goalHalf * 2) / 9);
      ctx.lineTo(gx + PITCH.goalDepth, gy + (i * PITCH.goalHalf * 2) / 9);
      ctx.stroke();
    }
  }
  ctx.restore();
}
