/**
 * Cozy Grove-inspired hand-inked watercolor & pen-crosshatching Canvas2D primitives.
 */

export const SKETCH_INK = '#2d211b';
export const SKETCH_INK_SOFT = '#4b3b31';

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return [canvas, ctx];
}

export function seededRand(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function hash2D(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function sketchLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  amp = 1.3,
  seed = 1,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const steps = Math.max(2, Math.min(18, Math.ceil(len / 14)));
  const nx = -dy / len;
  const ny = dx / len;
  const rnd = seededRand(seed + Math.round(x1 * 7 + y1 * 13));

  ctx.moveTo(x1, y1);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const edgeFade = Math.sin(t * Math.PI);
    const jitter = (rnd() - 0.5) * 2 * amp * (0.35 + 0.65 * edgeFade);
    ctx.lineTo(x1 + dx * t + nx * jitter, y1 + dy * t + ny * jitter);
  }
}

export function traceWobblyPoly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  amp = 1.3,
  seed = 7,
) {
  if (pts.length < 3) return;
  const rnd = seededRand(seed);
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const segs = Math.max(2, Math.min(12, Math.ceil(len / 16)));
    const nx = len > 0.1 ? -dy / len : 0;
    const ny = len > 0.1 ? dx / len : 0;
    if (i === 0) ctx.moveTo(x1, y1);
    for (let s = 1; s <= segs; s++) {
      const t = s / segs;
      const mid = Math.sin(t * Math.PI);
      const off = (rnd() - 0.5) * 2 * amp * mid;
      ctx.lineTo(x1 + dx * t + nx * off, y1 + dy * t + ny * off);
    }
  }
  ctx.closePath();
}

export function traceWobblyRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  amp = 1.2,
  seed = 3,
) {
  const rnd = seededRand(seed);
  const j = () => (rnd() - 0.5) * 2 * amp;
  traceWobblyPoly(
    ctx,
    [
      [x + j() * 0.5, y + j() * 0.5],
      [x + w + j() * 0.5, y + j() * 0.5],
      [x + w + j() * 0.5, y + h + j() * 0.5],
      [x + j() * 0.5, y + h + j() * 0.5],
    ],
    amp,
    seed + 19,
  );
}

export function traceWobblyEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  wobble = 0.08,
  seed = 11,
  points = 18,
) {
  const rnd = seededRand(seed);
  const verts: [number, number][] = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const rScale = 1 + (rnd() - 0.5) * 2 * wobble;
    verts.push([cx + Math.cos(a) * rx * rScale, cy + Math.sin(a) * ry * rScale]);
  }
  ctx.beginPath();
  const last = verts[verts.length - 1];
  const first = verts[0];
  ctx.moveTo((last[0] + first[0]) / 2, (last[1] + first[1]) / 2);
  for (let i = 0; i < verts.length; i++) {
    const curr = verts[i];
    const next = verts[(i + 1) % verts.length];
    ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) / 2, (curr[1] + next[1]) / 2);
  }
  ctx.closePath();
}

export function strokeSketch(
  ctx: CanvasRenderingContext2D,
  color = SKETCH_INK,
  width = 2.0,
  softSecond = true,
) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  if (softSecond) {
    ctx.translate(0.5, 0.45);
    ctx.globalAlpha *= 0.22;
    ctx.lineWidth = Math.max(0.8, width * 0.65);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHatching(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spacing = 6,
  angle = -0.55,
  color = 'rgba(45,33,27,0.14)',
  lineWidth = 1.0,
) {
  ctx.save();
  ctx.clip();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  const diag = Math.hypot(w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = -diag; i <= diag; i += spacing) {
    ctx.moveTo(i, -diag);
    ctx.lineTo(i + Math.sin(i * 0.3) * 1.1, diag);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawFoliageScribbles(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
  strokeColor: string,
  highlightColor: string,
  seed: number,
) {
  const rnd = seededRand(seed);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = highlightColor;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < Math.floor(count * 0.55); i++) {
    const a = Math.PI * 0.8 + rnd() * Math.PI * 1.1;
    const d = rnd() * 0.72;
    const px = cx + Math.cos(a) * rx * d;
    const py = cy + Math.sin(a) * ry * d - ry * 0.14;
    const sz = 2.6 + rnd() * 3.8;
    ctx.beginPath();
    ctx.arc(px, py, sz, rnd() * Math.PI, rnd() * Math.PI + Math.PI * 1.25);
    ctx.stroke();
  }

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.05;
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const d = 0.25 + rnd() * 0.68;
    const px = cx + Math.cos(a) * rx * d;
    const py = cy + Math.sin(a) * ry * d + ry * 0.08;
    const sz = 2.2 + rnd() * 3.2;
    ctx.beginPath();
    if (rnd() > 0.45) {
      ctx.arc(px, py, sz, 0.2, Math.PI * 1.15);
    } else {
      ctx.moveTo(px - sz, py);
      ctx.quadraticCurveTo(px, py - sz * 1.3, px + sz, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function createPaperGrainCanvas(size = 256): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(size, size);
  const rnd = seededRand(4242);

  for (let i = 0; i < 1900; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const light = rnd() > 0.48;
    ctx.fillStyle = light
      ? `rgba(255, 250, 238, ${0.045 + rnd() * 0.075})`
      : `rgba(88, 70, 52, ${0.028 + rnd() * 0.055})`;
    ctx.fillRect(x, y, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 95; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const a = rnd() * Math.PI * 2;
    const l = 3 + rnd() * 6;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(92, 74, 56, 0.055)' : 'rgba(255, 252, 244, 0.08)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  return c;
}

export function drawGrassTuft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  color = 'rgba(54, 42, 32, 0.55)',
  seed = 1,
) {
  const rnd = seededRand(seed);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25 * Math.min(1.3, scale);
  ctx.lineCap = 'round';
  const blades = 3 + Math.floor(rnd() * 3);
  ctx.beginPath();
  for (let i = 0; i < blades; i++) {
    const off = (i - (blades - 1) / 2) * 3.2 * scale;
    const h = (5.0 + rnd() * 5.6) * scale;
    const lean = (rnd() - 0.5) * 4.2 * scale;
    ctx.moveTo(x + off, y);
    ctx.quadraticCurveTo(x + off + lean * 0.4, y - h * 0.55, x + off + lean, y - h);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawLampPost(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  glowAlpha = 0.25,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (glowAlpha > 0.02) {
    const grad = ctx.createRadialGradient(8, -46, 2, 8, -46, 36);
    grad.addColorStop(0, `rgba(255, 224, 138, ${glowAlpha * 0.9})`);
    grad.addColorStop(0.5, `rgba(255, 198, 108, ${glowAlpha * 0.35})`);
    grad.addColorStop(1, 'rgba(255, 198, 108, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(8, -46, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(45, 33, 27, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#382c26';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-1, 0);
  ctx.quadraticCurveTo(-2, -26, 0, -54);
  ctx.quadraticCurveTo(0, -61, 8, -56);
  ctx.stroke();

  ctx.fillStyle = '#4c4038';
  ctx.beginPath();
  ctx.moveTo(-5, 2);
  ctx.lineTo(-2, -10);
  ctx.lineTo(2, -10);
  ctx.lineTo(5, 2);
  ctx.closePath();
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.3, false);

  ctx.strokeStyle = SKETCH_INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(3, -46, 4.5, Math.PI * 0.8, Math.PI * 2.1);
  ctx.stroke();

  ctx.fillStyle = '#ffdf86';
  ctx.beginPath();
  ctx.moveTo(4, -50);
  ctx.lineTo(12, -50);
  ctx.lineTo(14, -40);
  ctx.lineTo(2, -40);
  ctx.closePath();
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.5, false);

  ctx.fillStyle = '#4f423a';
  ctx.beginPath();
  ctx.moveTo(1, -50);
  ctx.lineTo(8, -56);
  ctx.lineTo(15, -50);
  ctx.closePath();
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.3, false);

  ctx.restore();
}

export function drawBubbleBadgeCanvas(icon: 'sparkle' | 'heart' | 'quest' | 'house' | 'fire'): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(40, 44);

  ctx.fillStyle = 'rgba(45,33,27,0.2)';
  ctx.beginPath();
  ctx.ellipse(20, 39, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff9ec';
  traceWobblyEllipse(ctx, 20, 18, 15, 14.5, 0.04, 17, 16);
  ctx.fill();
  strokeSketch(ctx, '#4a3b30', 1.8, false);
  ctx.beginPath();
  ctx.moveTo(16, 30.5);
  ctx.lineTo(20, 37);
  ctx.lineTo(24, 30.5);
  ctx.closePath();
  ctx.fillStyle = '#fff9ec';
  ctx.fill();
  ctx.strokeStyle = '#4a3b30';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#fff9ec';
  ctx.beginPath();
  ctx.ellipse(20, 29, 5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (icon === 'heart') {
    ctx.fillStyle = '#e58178';
    ctx.strokeStyle = SKETCH_INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, 24);
    ctx.bezierCurveTo(10, 18, 12, 10, 20, 15);
    ctx.bezierCurveTo(28, 10, 30, 18, 20, 24);
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'quest') {
    ctx.fillStyle = '#e58178';
    ctx.strokeStyle = SKETCH_INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(18, 9, 4, 12, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(20, 24.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'fire') {
    ctx.fillStyle = '#f29552';
    ctx.strokeStyle = SKETCH_INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(20, 8);
    ctx.quadraticCurveTo(27, 16, 25, 23);
    ctx.quadraticCurveTo(20, 26, 15, 23);
    ctx.quadraticCurveTo(13, 16, 20, 8);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f2bf49';
    ctx.strokeStyle = SKETCH_INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(20, 10);
    ctx.lineTo(22.2, 15.8);
    ctx.lineTo(28, 18);
    ctx.lineTo(22.2, 20.2);
    ctx.lineTo(20, 26);
    ctx.lineTo(17.8, 20.2);
    ctx.lineTo(12, 18);
    ctx.lineTo(17.8, 15.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  return c;
}
