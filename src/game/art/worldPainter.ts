import { MAP_HEIGHT, MAP_WIDTH, TILE_SIZE, WorldLayout } from '../data/worldData';
import { Season } from '../types';
import {
  createPaperGrainCanvas,
  drawGrassTuft,
  drawHatching,
  drawLampPost,
  hash2D,
  makeCanvas,
  seededRand,
  SKETCH_INK,
  sketchLine,
  strokeSketch,
  traceWobblyEllipse,
  traceWobblyRect,
} from './inkPrimitives';
import { getSeasonPalette } from './palette';

/**
 * Renders the seamless Cozy Grove-inspired 68x52 valley onto an offscreen canvas
 * with warm watercolor washes, snow patches in Winter, 1950s-1980s country road,
 * river & 3 bridges, Lotus Pond, cobblestones, and watercolor paper grain.
 */
export function paintCozyGroveWorld(layout: WorldLayout, season: Season): HTMLCanvasElement {
  const W = MAP_WIDTH * TILE_SIZE;
  const H = MAP_HEIGHT * TILE_SIZE;
  const [canvas, ctx] = makeCanvas(W, H);
  const pal = getSeasonPalette(season);
  const rnd = seededRand(season === 'Winter' ? 404 : 101);

  // 1. Warm sketchbook paper base
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, W, H);

  // 2. Large overlapping watercolor ground washes (Cozy Grove sunlit ochre/sage or snowy winter)
  for (let i = 0; i < 190; i++) {
    const wx = rnd() * W;
    const wy = rnd() * H;
    const tx = Math.min(MAP_WIDTH - 1, Math.floor(wx / TILE_SIZE));
    const ty = Math.min(MAP_HEIGHT - 1, Math.floor(wy / TILE_SIZE));
    const tile = layout.tiles[ty][tx];
    const rx = 120 + rnd() * 220;
    const ry = 85 + rnd() * 145;
    let col = i % 3 === 0 ? pal.washWarm : i % 3 === 1 ? pal.washSage : pal.washAccent;
    if (tile === 'forest_floor') col = pal.forestWash;
    else if (tile === 'mountain_floor' || tile === 'cliff') col = pal.mountainWash;

    const grad = ctx.createRadialGradient(wx, wy, rx * 0.12, wx, wy, rx);
    grad.addColorStop(0, col);
    grad.addColorStop(0.7, col.replace(/[\d.]+\)$/, '0.25)'));
    grad.addColorStop(1, 'rgba(244, 238, 224, 0)');
    ctx.save();
    ctx.translate(wx, wy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Soft zone ground accents (Forest, Mountain, Village, Lotus Pond)
  const paintZoneTint = (cx: number, cy: number, rx: number, ry: number, col: string) => {
    const g = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(244, 238, 224, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  paintZoneTint(14 * TILE_SIZE, 6 * TILE_SIZE, 520, 230, pal.forestWash);
  paintZoneTint(16 * TILE_SIZE, 44 * TILE_SIZE, 520, 240, pal.forestWash);
  paintZoneTint(53 * TILE_SIZE, 8 * TILE_SIZE, 540, 250, pal.mountainWash);
  paintZoneTint(46 * TILE_SIZE, 28 * TILE_SIZE, 460, 360, season === 'Winter' ? 'rgba(232,236,244,0.65)' : 'rgba(242,216,176,0.52)');
  paintZoneTint(24 * TILE_SIZE, 31 * TILE_SIZE, 300, 240, season === 'Winter' ? 'rgba(216,232,240,0.65)' : 'rgba(170,204,136,0.55)');

  // 4. Organic paths, sandy shorelines & 1950s-1980s Country Road
  ctx.fillStyle = pal.pathFill;
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (layout.tiles[y][x] === 'path') {
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        ctx.beginPath();
        ctx.roundRect(px - 3, py - 3, TILE_SIZE + 6, TILE_SIZE + 6, 14);
        ctx.fill();
      }
    }
  }
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const t = layout.tiles[y][x];
      if (t === 'path') {
        const cx = (x + 0.5) * TILE_SIZE;
        const cy = (y + 0.5) * TILE_SIZE;
        const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 38);
        g.addColorStop(0, pal.pathFill);
        g.addColorStop(0.55, pal.pathFill);
        g.addColorStop(1, 'rgba(232, 206, 178, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 38, 0, Math.PI * 2);
        ctx.fill();
      } else if (t === 'sand') {
        const cx = (x + 0.5) * TILE_SIZE;
        const cy = (y + 0.5) * TILE_SIZE;
        const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 40);
        g.addColorStop(0, pal.shore);
        g.addColorStop(1, 'rgba(232, 218, 196, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 40, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Country Macadam/Gravel Road (for 1950s-1980s cars, motorcycles & bicycles!)
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (layout.tiles[y][x] !== 'road') continue;
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      ctx.fillStyle = pal.roadFill;
      ctx.fillRect(px - 2, py - 2, TILE_SIZE + 4, TILE_SIZE + 4);
      // Soft hand-inked roadside edge marks
      if (layout.tiles[y - 1]?.[x] !== 'road' && layout.tiles[y - 1]?.[x] !== 'bridge') {
        ctx.strokeStyle = pal.roadEdge;
        ctx.lineWidth = 2;
        ctx.beginPath();
        sketchLine(ctx, px, py, px + TILE_SIZE, py, 1.0, x * 7 + y);
        ctx.stroke();
      }
      if (layout.tiles[y + 1]?.[x] !== 'road' && layout.tiles[y + 1]?.[x] !== 'bridge') {
        ctx.strokeStyle = pal.roadEdge;
        ctx.lineWidth = 2;
        ctx.beginPath();
        sketchLine(ctx, px, py + TILE_SIZE, px + TILE_SIZE, py + TILE_SIZE, 1.0, x * 11 + y);
        ctx.stroke();
      }
    }
  }
  // Dashed warm vintage center lane dots along horizontal country lane
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([14, 16]);
  ctx.beginPath();
  ctx.moveTo(48, 23 * TILE_SIZE);
  ctx.lineTo(31 * TILE_SIZE, 23 * TILE_SIZE);
  ctx.moveTo(40 * TILE_SIZE, 23 * TILE_SIZE);
  ctx.lineTo(58 * TILE_SIZE, 23 * TILE_SIZE);
  ctx.stroke();
  ctx.setLineDash([]);

  // 5. Cobblestone patches (Farm porch, Village Plaza, Mountain Grinder Quarry)
  const drawCobblePatch = (x0: number, y0: number, x1: number, y1: number, seedBase: number) => {
    const crnd = seededRand(seedBase);
    for (let py = y0 * TILE_SIZE; py < y1 * TILE_SIZE; py += 16) {
      const rowOff = (Math.floor(py / 16) % 2) * 13;
      for (let px = x0 * TILE_SIZE + rowOff; px < x1 * TILE_SIZE; px += 25) {
        const edgeDist = Math.min(px - x0 * TILE_SIZE, x1 * TILE_SIZE - px, py - y0 * TILE_SIZE, y1 * TILE_SIZE - py);
        if (edgeDist < 22 && crnd() < 0.48) continue;
        const sw = 18 + crnd() * 5;
        const sh = 11 + crnd() * 3.5;
        ctx.fillStyle = crnd() > 0.45 ? pal.cobbleA : pal.cobbleB;
        traceWobblyRect(ctx, px, py, sw, sh, 0.9, Math.round(px + py * 3));
        ctx.fill();
        ctx.strokeStyle = 'rgba(105, 80, 62, 0.25)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }
    }
  };
  drawCobblePatch(8.8, 13.8, 15.2, 16.0, 511);
  drawCobblePatch(40, 24, 53, 33, 612);
  drawCobblePatch(48, 12, 55, 14, 713);

  // 6. Cliffs & Mountain Stone
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const t = layout.tiles[y][x];
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      if (t === 'mountain_floor') {
        if (hash2D(x, y) > 0.65) {
          ctx.fillStyle = season === 'Winter' ? 'rgba(255,255,255,0.45)' : 'rgba(182, 172, 156, 0.35)';
          traceWobblyEllipse(ctx, px + 24, py + 24, 24, 18, 0.14, x * 13 + y * 31, 10);
          ctx.fill();
        }
      } else if (t === 'cliff') {
        ctx.fillStyle = '#92877a';
        traceWobblyRect(ctx, px - 2, py - 2, TILE_SIZE + 4, TILE_SIZE + 4, 2.2, x * 17 + y * 29);
        ctx.fill();
        drawHatching(ctx, px, py + 14, TILE_SIZE, TILE_SIZE - 14, 7, 0.65, 'rgba(45,33,27,0.24)', 1.2);
        ctx.fillStyle = season === 'Winter' ? '#f5f8fc' : '#c7cba2';
        traceWobblyRect(ctx, px - 2, py - 3, TILE_SIZE + 4, 13, 1.5, x * 19 + y * 11);
        ctx.fill();
        ctx.strokeStyle = 'rgba(45,33,27,0.48)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        sketchLine(ctx, px, py + 11, px + TILE_SIZE, py + 11, 1.4, x + y * 5);
        ctx.stroke();
      }
    }
  }

  // 7. Organic Watercolor Water (River, Waterfall, Lotus Pond, Lantern Lake)
  const isWater = (tx: number, ty: number) => {
    const t = layout.tiles[ty]?.[tx];
    return t === 'water' || t === 'deep_water' || t === 'waterfall';
  };
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (!isWater(x, y)) continue;
      ctx.fillStyle = '#a4937d';
      traceWobblyEllipse(ctx, (x + 0.5) * TILE_SIZE, (y + 0.5) * TILE_SIZE, 34, 34, 0.08, x * 7 + y * 19, 10);
      ctx.fill();
    }
  }
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (!isWater(x, y)) continue;
      ctx.fillStyle = pal.waterTop;
      traceWobblyEllipse(ctx, (x + 0.5) * TILE_SIZE, (y + 0.5) * TILE_SIZE, 31, 31, 0.07, x * 11 + y * 23, 10);
      ctx.fill();
    }
  }
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const t = layout.tiles[y][x];
      if (t !== 'deep_water' && t !== 'waterfall') continue;
      ctx.fillStyle = t === 'waterfall' ? '#dcf3f6' : pal.waterDeep;
      traceWobblyEllipse(ctx, (x + 0.5) * TILE_SIZE, (y + 0.5) * TILE_SIZE, 26, 26, 0.08, x * 29 + y * 7, 10);
      ctx.fill();
    }
  }

  // Waterfall strokes & gentle pond ripples
  ctx.strokeStyle = 'rgba(255, 252, 240, 0.52)';
  ctx.lineWidth = 1.6;
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const t = layout.tiles[y][x];
      const cx = (x + 0.5) * TILE_SIZE;
      const cy = (y + 0.5) * TILE_SIZE;
      if (t === 'waterfall') {
        for (let i = -14; i <= 14; i += 9) {
          ctx.beginPath();
          sketchLine(ctx, cx + i, cy - 22, cx + i + 2, cy + 22, 1.5, x + y + i);
          ctx.stroke();
        }
      } else if (isWater(x, y) && hash2D(x, y) > 0.62) {
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy);
        ctx.quadraticCurveTo(cx, cy - 4, cx + 10, cy);
        ctx.stroke();
      }
    }
  }

  // 8. 3 Hand-Inked River Bridges!
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (layout.tiles[y][x] !== 'bridge') continue;
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      ctx.fillStyle = '#c49b72';
      traceWobblyRect(ctx, px - 1, py - 1, TILE_SIZE + 2, TILE_SIZE + 2, 0.8, x * 11 + y * 23);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const sy = py + i * 12;
        ctx.fillStyle = i % 2 === 0 ? '#d2aa80' : '#be9268';
        ctx.fillRect(px, sy + 1, TILE_SIZE, 10);
        ctx.strokeStyle = 'rgba(45,33,27,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        sketchLine(ctx, px, sy, px + TILE_SIZE, sy, 0.6, x + sy);
        ctx.stroke();
      }
      if (layout.tiles[y - 1]?.[x] !== 'bridge') {
        ctx.fillStyle = '#99704c';
        traceWobblyRect(ctx, px, py - 4, TILE_SIZE, 7, 0.7, x * 3 + y);
        ctx.fill();
        strokeSketch(ctx, SKETCH_INK, 1.5, false);
      }
      if (layout.tiles[y + 1]?.[x] !== 'bridge') {
        ctx.fillStyle = '#99704c';
        traceWobblyRect(ctx, px, py + TILE_SIZE - 4, TILE_SIZE, 7, 0.7, x * 5 + y);
        ctx.fill();
        strokeSketch(ctx, SKETCH_INK, 1.5, false);
      }
    }
  }

  // 9. Pebbles, Wildflowers & Cozy Grove Ground Tuft Details
  for (let i = 0; i < 420; i++) {
    const gx = rnd() * W;
    const gy = rnd() * H;
    const tx = Math.min(MAP_WIDTH - 1, Math.floor(gx / TILE_SIZE));
    const ty = Math.min(MAP_HEIGHT - 1, Math.floor(gy / TILE_SIZE));
    const t = layout.tiles[ty][tx];
    if (t === 'path' || t === 'sand' || t === 'road') {
      if (rnd() > 0.55) {
        ctx.fillStyle = rnd() > 0.5 ? '#c7b5a1' : '#e8d9c8';
        traceWobblyEllipse(ctx, gx, gy, 2.5 + rnd() * 3, 1.8 + rnd() * 2, 0.14, i, 7);
        ctx.fill();
        ctx.strokeStyle = 'rgba(65, 48, 38, 0.34)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      continue;
    }
    if (t !== 'grass' && t !== 'grass_flower' && t !== 'forest_floor') continue;
    if (tx >= 13 && tx <= 20 && ty >= 16 && ty <= 20) continue;

    drawGrassTuft(ctx, gx, gy, 0.8 + rnd() * 0.3, pal.tuftColor, i * 17);
    if (t === 'grass_flower' || rnd() > 0.84) {
      const fCol = i % 3 === 0 ? pal.flowerA : i % 3 === 1 ? pal.flowerB : pal.flowerC;
      ctx.fillStyle = fCol;
      ctx.strokeStyle = 'rgba(45,33,27,0.42)';
      ctx.lineWidth = 0.75;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(gx + Math.cos(a) * 2.8, gy - 3 + Math.sin(a) * 2.8, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#ebbc4d';
      ctx.beginPath();
      ctx.arc(gx, gy - 3, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 10. Cozy Rustic Fences around starter farm garden
  const drawRusticFence = (x1: number, y: number, x2: number) => {
    for (let tx = x1; tx < x2; tx += 1) {
      const px = tx * TILE_SIZE;
      const py = y * TILE_SIZE;
      ctx.fillStyle = '#b98f66';
      traceWobblyRect(ctx, px, py - 2, TILE_SIZE, 6, 0.9, Math.round(px + py));
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.4, false);
      ctx.fillStyle = '#c89e74';
      traceWobblyRect(ctx, px, py + 7, TILE_SIZE, 5, 0.9, Math.round(px + py + 7));
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.3, false);
      ctx.fillStyle = '#a47850';
      traceWobblyRect(ctx, px - 2, py - 11, 8, 26, 0.8, Math.round(px * 2 + py));
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.5, false);
    }
  };
  drawRusticFence(12.6, 15.65, 20.6);
  drawRusticFence(12.6, 21.15, 20.6);

  // 11. Environmental Cozy Grove Lamp Posts & Benches
  drawLampPost(ctx, 8.6 * TILE_SIZE, 14.5 * TILE_SIZE, 0.92, 0.2);
  drawLampPost(ctx, 14.3 * TILE_SIZE, 14.5 * TILE_SIZE, 0.92, 0.2);
  drawLampPost(ctx, 39.2 * TILE_SIZE, 24.4 * TILE_SIZE, 0.95, 0.22);
  drawLampPost(ctx, 51.6 * TILE_SIZE, 24.4 * TILE_SIZE, 0.95, 0.22);
  drawLampPost(ctx, 41.2 * TILE_SIZE, 31.8 * TILE_SIZE, 0.95, 0.22);
  drawLampPost(ctx, 50.6 * TILE_SIZE, 31.8 * TILE_SIZE, 0.95, 0.22);

  // 12. Snow blankets on paths/banks in Winter
  if (season === 'Winter') {
    ctx.fillStyle = 'rgba(252, 254, 255, 0.55)';
    for (let i = 0; i < 180; i++) {
      const sx = rnd() * W;
      const sy = rnd() * H;
      const tx = Math.min(MAP_WIDTH - 1, Math.floor(sx / TILE_SIZE));
      const ty = Math.min(MAP_HEIGHT - 1, Math.floor(sy / TILE_SIZE));
      if (!isWater(tx, ty)) {
        traceWobblyEllipse(ctx, sx, sy, 18 + rnd() * 28, 10 + rnd() * 14, 0.14, i * 19, 10);
        ctx.fill();
      }
    }
  }

  // 13. Watercolor paper grain texture across entire valley
  const grain = createPaperGrainCanvas(256);
  const pattern = ctx.createPattern(grain, 'repeat');
  if (pattern) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  return canvas;
}
