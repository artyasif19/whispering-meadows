import { BuildingDef, TILE_SIZE } from '../data/worldData';
import {
  BushNode,
  CropDef,
  FarmUpgrades,
  GrassNode,
  InteriorFurnitureKind,
  LocationMode,
  RockNode,
  Season,
  TorchNode,
  TreeSpecies,
} from '../types';
import {
  drawFoliageScribbles,
  drawGrassTuft,
  drawHatching,
  makeCanvas,
  SKETCH_INK,
  sketchLine,
  strokeSketch,
  traceWobblyEllipse,
  traceWobblyPoly,
  traceWobblyRect,
} from './inkPrimitives';
import { getSeasonPalette } from './palette';

export function drawTreeSprite(species: TreeSpecies, season: Season): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(144, 168);
  const pal = getSeasonPalette(season);

  // Ground contact shadow right under foot anchor (y = 148)
  ctx.fillStyle = 'rgba(45, 33, 27, 0.24)';
  traceWobblyEllipse(ctx, 72, 148, 34, 10, 0.08, species.length * 13, 14);
  ctx.fill();

  // Trunk (birch gets white chalky bark with ink dashes!)
  ctx.fillStyle = species === 'birch' ? '#ede4d5' : '#8f694e';
  traceWobblyPoly(
    ctx,
    [
      [58, 150],
      [64, 114],
      [63, 80],
      [80, 80],
      [78, 114],
      [86, 150],
    ],
    1.3,
    species.length * 19 + 5,
  );
  ctx.fill();
  drawHatching(ctx, 56, 80, 32, 70, 6, 0.45, 'rgba(45,33,27,0.18)', 1.0);
  if (species === 'birch') {
    ctx.strokeStyle = SKETCH_INK;
    ctx.lineWidth = 1.6;
    [[66, 94], [70, 110], [65, 128]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 9, by + 1);
      ctx.stroke();
    });
  }
  traceWobblyPoly(
    ctx,
    [
      [58, 150],
      [64, 114],
      [63, 80],
      [80, 80],
      [78, 114],
      [86, 150],
    ],
    1.3,
    species.length * 19 + 5,
  );
  strokeSketch(ctx, SKETCH_INK, 2.1, true);

  if (species === 'pine') {
    const tiers: [number, number, number, number][] = [
      [72, 18, 28, 46],
      [72, 46, 40, 46],
      [72, 74, 48, 44],
    ];
    for (let i = 0; i < tiers.length; i++) {
      const [cx, topY, hw, hh] = tiers[i];
      ctx.fillStyle = pal.pineLeaf;
      traceWobblyPoly(
        ctx,
        [
          [cx, topY],
          [cx + hw * 0.72, topY + hh * 0.62],
          [cx + hw, topY + hh],
          [cx + hw * 0.25, topY + hh + 5],
          [cx - hw * 0.35, topY + hh + 4],
          [cx - hw, topY + hh],
          [cx - hw * 0.68, topY + hh * 0.58],
        ],
        2.1,
        100 + i * 29,
      );
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = pal.pineHi;
      ctx.beginPath();
      ctx.arc(cx - hw * 0.3, topY + hh * 0.32, hw * 0.65, 0, Math.PI * 2);
      ctx.fill();
      if (pal.snowCap) {
        ctx.fillStyle = pal.snowCap;
        ctx.beginPath();
        ctx.ellipse(cx, topY + 12, hw * 0.68, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawFoliageScribbles(ctx, cx, topY + hh * 0.6, hw * 0.8, hh * 0.42, 18, 'rgba(45,33,27,0.28)', 'rgba(255,252,240,0.45)', 300 + i * 17);
      ctx.restore();
      traceWobblyPoly(
        ctx,
        [
          [cx, topY],
          [cx + hw * 0.72, topY + hh * 0.62],
          [cx + hw, topY + hh],
          [cx + hw * 0.25, topY + hh + 5],
          [cx - hw * 0.35, topY + hh + 4],
          [cx - hw, topY + hh],
          [cx - hw * 0.68, topY + hh * 0.58],
        ],
        2.1,
        100 + i * 29,
      );
      strokeSketch(ctx, SKETCH_INK, 2.0, true);
    }
    return canvas;
  }

  let mainLeaf = pal.treeLeaf;
  let hiLeaf = pal.treeHighlight;
  let shLeaf = pal.treeShadow;
  if (species === 'blossom') {
    mainLeaf = season === 'Winter' ? '#e6d8e0' : '#ebb0bc';
    hiLeaf = '#fcf0f2';
    shLeaf = '#a35d70';
  } else if (species === 'maple') {
    mainLeaf = season === 'Winter' ? '#c9b8aa' : '#db8a52';
    hiLeaf = season === 'Winter' ? '#f5f2ef' : '#f7cf92';
    shLeaf = '#87482a';
  } else if (species === 'birch') {
    mainLeaf = season === 'Winter' ? '#cbd8de' : '#bfd078';
    hiLeaf = '#eef6cf';
    shLeaf = '#7a8a44';
  } else if (species === 'willow') {
    mainLeaf = season === 'Winter' ? '#b8cdd4' : '#94b587';
    hiLeaf = '#ddebd4';
    shLeaf = '#546e48';
  }

  ctx.fillStyle = mainLeaf;
  traceWobblyEllipse(ctx, 72, 58, 46, 36, 0.14, species.length * 37, 22);
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = hiLeaf;
  ctx.beginPath();
  ctx.arc(54, 40, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shLeaf;
  ctx.globalAlpha = 0.2;
  ctx.beginPath();
  ctx.arc(88, 76, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (pal.snowCap) {
    ctx.fillStyle = pal.snowCap;
    ctx.beginPath();
    ctx.ellipse(72, 34, 38, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFoliageScribbles(ctx, 72, 58, 40, 30, 32, 'rgba(45,33,27,0.28)', 'rgba(255,252,240,0.52)', 77 + species.length * 11);
  ctx.restore();

  traceWobblyEllipse(ctx, 72, 58, 46, 36, 0.14, species.length * 37, 22);
  strokeSketch(ctx, SKETCH_INK, 2.2, true);

  if (species === 'willow') {
    ctx.strokeStyle = season === 'Winter' ? 'rgba(130, 152, 164, 0.75)' : 'rgba(84, 114, 72, 0.72)';
    ctx.lineWidth = 2.6;
    for (let x = 36; x <= 108; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, 68);
      ctx.quadraticCurveTo(x + (x < 72 ? -5 : 5), 100, x + (x % 2 === 0 ? 2 : -2), 124);
      ctx.stroke();
    }
  }

  if (species === 'apple' && season === 'Summer') {
    [[48, 56], [70, 42], [90, 62], [62, 72], [82, 50]].forEach(([ax, ay], idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#eb9462' : '#e06c5c';
      traceWobblyEllipse(ctx, ax, ay, 5.4, 5.0, 0.08, idx * 7, 10);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.3, false);
    });
  }

  return canvas;
}

export function drawTreeStumpSprite(season: Season): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(56, 48);
  ctx.fillStyle = 'rgba(45,33,27,0.2)';
  traceWobblyEllipse(ctx, 28, 38, 16, 6, 0.08, 4, 10);
  ctx.fill();
  ctx.fillStyle = '#8d6548';
  traceWobblyPoly(ctx, [[16, 38], [19, 22], [37, 22], [41, 38]], 1.0, 9);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.9, false);
  ctx.fillStyle = season === 'Winter' ? '#f5f9fc' : '#deb88a';
  traceWobblyEllipse(ctx, 28, 22, 10, 4.5, 0.08, 11, 10);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.6, false);
  return c;
}

export function drawBushSprite(
  kind: BushNode['kind'],
  color: string,
  season: Season,
  harvested: boolean,
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(64, 54);
  const pal = getSeasonPalette(season);

  ctx.fillStyle = 'rgba(45,33,27,0.22)';
  traceWobblyEllipse(ctx, 32, 44, 23, 7, 0.08, 3, 12);
  ctx.fill();

  const bodyCol = season === 'Winter' ? '#9cb3b4' : kind === 'hedge' ? '#86ac70' : '#96b874';
  const lobes: [number, number, number, number][] = [
    [20, 30, 14, 12],
    [44, 31, 13, 11],
    [32, 23, 18, 15],
  ];
  ctx.fillStyle = bodyCol;
  for (let i = 0; i < lobes.length; i++) {
    const [lx, ly, rx, ry] = lobes[i];
    traceWobblyEllipse(ctx, lx, ly, rx, ry, 0.14, 20 + i, 12);
    ctx.fill();
  }
  ctx.save();
  traceWobblyEllipse(ctx, 32, 27, 24, 17, 0.12, 33, 16);
  ctx.clip();
  ctx.fillStyle = pal.treeHighlight;
  ctx.beginPath();
  ctx.arc(24, 18, 16, 0, Math.PI * 2);
  ctx.fill();
  if (pal.snowCap) {
    ctx.fillStyle = pal.snowCap;
    ctx.beginPath();
    ctx.ellipse(32, 14, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFoliageScribbles(ctx, 32, 27, 22, 15, 16, 'rgba(45,33,27,0.26)', 'rgba(255,252,240,0.45)', 51);
  ctx.restore();
  traceWobblyEllipse(ctx, 32, 27, 24, 17, 0.14, 33, 16);
  strokeSketch(ctx, SKETCH_INK, 2.0, true);

  if (!harvested && (kind === 'berry' || kind === 'flower')) {
    const dots: [number, number][] = [
      [21, 25],
      [31, 19],
      [41, 26],
      [27, 33],
      [38, 34],
    ];
    for (const [dx, dy] of dots) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(dx, dy, kind === 'flower' ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.1, false);
    }
  }
  return c;
}

export function drawGrassNodeSprite(size: GrassNode['size'], season: Season): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(44, 42);
  const pal = getSeasonPalette(season);
  const bladeCol = season === 'Winter' ? '#7a8e96' : '#5e8544';

  if (size === 'small') {
    drawGrassTuft(ctx, 22, 34, 1.1, pal.tuftColor, 7);
    return c;
  }

  ctx.fillStyle = 'rgba(45,33,27,0.12)';
  ctx.beginPath();
  ctx.ellipse(22, 36, 12, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const blades = size === 'tall' ? 7 : 5;
  const maxH = size === 'tall' ? 24 : 15;
  for (let i = 0; i < blades; i++) {
    const bx = 11 + (i / (blades - 1)) * 22;
    const h = maxH - Math.abs(i - (blades - 1) / 2) * 3;
    const lean = (i - (blades - 1) / 2) * 2.5;
    ctx.fillStyle = i % 2 === 0 ? bladeCol : pal.treeLeaf;
    ctx.beginPath();
    ctx.moveTo(bx - 2.2, 36);
    ctx.quadraticCurveTo(bx + lean * 0.5, 36 - h * 0.6, bx + lean, 36 - h);
    ctx.quadraticCurveTo(bx + lean * 0.5 + 2.5, 36 - h * 0.55, bx + 2.2, 36);
    ctx.closePath();
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.2, false);
  }
  if (size === 'tall' && season === 'Summer') {
    ctx.fillStyle = '#f5dc82';
    [15, 22, 29].forEach((fx, i) => {
      ctx.beginPath();
      ctx.arc(fx, 13 + (i % 2) * 3, 2.1, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  return c;
}

export function drawRockSprite(kind: RockNode['kind'], season: Season): HTMLCanvasElement {
  const isLarge = kind === 'boulder' || kind === 'ore_iron' || kind === 'ore_quartz';
  const [c, ctx] = makeCanvas(isLarge ? 72 : 48, isLarge ? 64 : 44);
  const cx = isLarge ? 36 : 24;
  const baseY = isLarge ? 52 : 34;

  ctx.fillStyle = 'rgba(45,33,27,0.22)';
  traceWobblyEllipse(ctx, cx, baseY + 3, isLarge ? 26 : 16, isLarge ? 9 : 5.5, 0.08, 12, 12);
  ctx.fill();

  const fill =
    kind === 'small_stone'
      ? '#b8b0a4'
      : kind === 'big_stone'
        ? '#9d9589'
        : kind === 'boulder'
          ? '#a89a88'
          : kind === 'ore_iron'
            ? '#7f848d'
            : '#8d8c9a';

  const rx = kind === 'small_stone' ? 12 : kind === 'big_stone' ? 18 : 25;
  const ry = kind === 'small_stone' ? 9 : kind === 'big_stone' ? 14 : 21;

  ctx.fillStyle = fill;
  traceWobblyEllipse(ctx, cx, baseY - ry * 0.55, rx, ry, 0.14, kind.length * 17, 14);
  ctx.fill();
  drawHatching(ctx, cx - rx, baseY - ry * 0.2, rx * 2, ry, 6, -0.5, 'rgba(45,33,27,0.18)', 1.0);
  traceWobblyEllipse(ctx, cx, baseY - ry * 0.55, rx, ry, 0.14, kind.length * 17, 14);
  strokeSketch(ctx, SKETCH_INK, 2.0, true);

  // Cozy Grove sprouting ferns/snow on top of boulders!
  if (kind === 'boulder') {
    ctx.fillStyle = season === 'Winter' ? '#f7fafc' : '#8cb870';
    traceWobblyEllipse(ctx, cx - 2, baseY - ry * 1.4, 10, 6, 0.18, 44, 10);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.3, false);
  }
  if (kind === 'ore_iron') {
    ctx.fillStyle = '#cf8558';
    [[-9, -12], [6, -16], [10, -8]].forEach(([ox, oy], i) => {
      traceWobblyEllipse(ctx, cx + ox, baseY + oy, 4.5, 3.6, 0.15, i * 9, 7);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.2, false);
    });
  }
  if (kind === 'ore_quartz') {
    ctx.fillStyle = '#9be5df';
    [[-8, -14, -4], [5, -18, 8]].forEach(([ox, oy, tip]) => {
      ctx.beginPath();
      ctx.moveTo(cx + ox - 4, baseY + oy + 8);
      ctx.lineTo(cx + ox + tip * 0.2, baseY + oy - 8);
      ctx.lineTo(cx + ox + 5, baseY + oy + 8);
      ctx.closePath();
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.3, false);
    });
  }
  return c;
}

export function drawLotusSprite(petalColor: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(44, 40);
  // Water ring
  ctx.strokeStyle = 'rgba(255, 252, 240, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(22, 24, 18, 10, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Notched lily pad
  ctx.fillStyle = '#6f9b64';
  ctx.beginPath();
  ctx.arc(22, 23, 14, 0.35, Math.PI * 1.9);
  ctx.lineTo(22, 23);
  ctx.closePath();
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.4, false);

  // Sculpted lotus petals
  ctx.fillStyle = petalColor;
  [-0.7, 0, 0.7].forEach((ang) => {
    ctx.save();
    ctx.translate(22, 20);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, -5, 4.2, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.2, false);
    ctx.restore();
  });
  ctx.fillStyle = '#f5cb52';
  ctx.beginPath();
  ctx.arc(22, 18, 2.8, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

export function drawTorchSprite(kind: TorchNode['kind'], lit: boolean, color: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(56, 72);
  ctx.fillStyle = 'rgba(45,33,27,0.22)';
  traceWobblyEllipse(ctx, 28, 62, 15, 5.5, 0.08, 7, 10);
  ctx.fill();

  if (kind === 'festival_lantern') {
    ctx.fillStyle = '#5c4637';
    ctx.fillRect(26, 28, 4, 34);
    strokeSketch(ctx, SKETCH_INK, 1.4, false);
    ctx.fillStyle = lit ? color : '#cfc4b2';
    traceWobblyEllipse(ctx, 28, 22, 11, 12, 0.07, 18, 12);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.8, false);
    ctx.strokeStyle = 'rgba(45,33,27,0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(18, 20);
    ctx.lineTo(38, 20);
    ctx.moveTo(19, 25);
    ctx.lineTo(37, 25);
    ctx.stroke();
    return c;
  }

  if (kind === 'campfire') {
    ctx.fillStyle = '#8b5d3b';
    traceWobblyRect(ctx, 14, 52, 28, 7, 0.8, 21);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.6, false);
    traceWobblyRect(ctx, 18, 48, 20, 7, 0.8, 22);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.6, false);
  } else {
    // Stone brazier
    ctx.fillStyle = '#9a9288';
    traceWobblyPoly(ctx, [[18, 60], [21, 42], [35, 42], [38, 60]], 1.0, 29);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.8, false);
    ctx.fillStyle = '#736b63';
    traceWobblyEllipse(ctx, 28, 41, 11, 5, 0.08, 30, 10);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.7, false);
  }

  if (lit) {
    ctx.fillStyle = '#ff964f';
    ctx.beginPath();
    ctx.moveTo(28, 18);
    ctx.quadraticCurveTo(38, 32, 34, 43);
    ctx.quadraticCurveTo(28, 47, 22, 43);
    ctx.quadraticCurveTo(18, 32, 28, 18);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.4, false);
    ctx.fillStyle = '#ffe585';
    ctx.beginPath();
    ctx.moveTo(28, 26);
    ctx.quadraticCurveTo(33, 35, 31, 42);
    ctx.quadraticCurveTo(28, 44, 25, 42);
    ctx.quadraticCurveTo(23, 35, 28, 26);
    ctx.fill();
  }
  return c;
}

export function drawBuildingSprite(
  building: BuildingDef,
  upgrades: { houseLevel: number; coopLevel: number; barnLevel: number; greenhouseBuilt: boolean },
  season: Season,
): HTMLCanvasElement {
  const w = Math.round(building.tileW * TILE_SIZE) + 40;
  const h = Math.round(building.tileH * TILE_SIZE) + 64;
  const [canvas, ctx] = makeCanvas(w, h);
  const snow = season === 'Winter';

  ctx.fillStyle = 'rgba(45, 33, 27, 0.22)';
  traceWobblyEllipse(ctx, w / 2, h - 14, w * 0.44, 14, 0.08, 22, 16);
  ctx.fill();

  const bx = 20;
  const bw = w - 40;
  const baseH = Math.round(building.tileH * TILE_SIZE);
  const by = h - baseH - 12;

  const drawWindow = (x: number, y: number, ww = 22, hh = 22, shutterColor = '#84a58a') => {
    ctx.fillStyle = shutterColor;
    traceWobblyRect(ctx, x - 6, y, 6, hh, 0.7, x + y);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.3, false);
    traceWobblyRect(ctx, x + ww, y, 6, hh, 0.7, x + y + 9);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.3, false);
    ctx.fillStyle = '#fae19c';
    traceWobblyRect(ctx, x, y, ww, hh, 0.8, x * 2 + y);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.6, false);
    ctx.strokeStyle = SKETCH_INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + ww / 2, y);
    ctx.lineTo(x + ww / 2, y + hh);
    ctx.moveTo(x, y + hh / 2);
    ctx.lineTo(x + ww, y + hh / 2);
    ctx.stroke();
  };

  const drawRoof = (rx: number, ry: number, rw: number, rh: number, c1: string, c2: string, tilt = 0) => {
    ctx.fillStyle = c1;
    traceWobblyPoly(
      ctx,
      [
        [rx - 12, ry + rh + tilt],
        [rx + rw * 0.14, ry - tilt],
        [rx + rw * 0.86, ry + tilt * 0.6],
        [rx + rw + 12, ry + rh - tilt * 0.4],
      ],
      1.6,
      Math.round(rx + ry * 3),
    );
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = snow ? '#f7fbff' : c2;
    ctx.fillRect(rx - 14, ry - 4, rw + 28, snow ? rh * 0.56 : rh * 0.36);
    ctx.strokeStyle = 'rgba(45,33,27,0.26)';
    ctx.lineWidth = 1.2;
    for (let row = 1; row < 4; row++) {
      const sy = ry + (rh * row) / 4;
      ctx.beginPath();
      sketchLine(ctx, rx - 8, sy, rx + rw + 8, sy, 1.1, row * 17);
      ctx.stroke();
    }
    ctx.restore();
    traceWobblyPoly(
      ctx,
      [
        [rx - 12, ry + rh + tilt],
        [rx + rw * 0.14, ry - tilt],
        [rx + rw * 0.86, ry + tilt * 0.6],
        [rx + rw + 12, ry + rh - tilt * 0.4],
      ],
      1.6,
      Math.round(rx + ry * 3),
    );
    strokeSketch(ctx, SKETCH_INK, 2.2, true);
  };

  switch (building.kind) {
    case 'swing_pergola': {
      // Iconic Cozy Grove wooden A-frame sunflower swing with lilac draped cloth!
      ctx.fillStyle = '#9c714c';
      traceWobblyPoly(ctx, [[bx + 8, by + baseH], [bx + 26, by + 16], [bx + 34, by + 16], [bx + 18, by + baseH]], 1.0, 1);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      traceWobblyPoly(ctx, [[bx + bw - 18, by + baseH], [bx + bw - 34, by + 16], [bx + bw - 26, by + 16], [bx + bw - 8, by + baseH]], 1.0, 2);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      traceWobblyRect(ctx, bx + 16, by + 12, bw - 32, 10, 0.9, 3);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      // Lilac cloth drape
      ctx.fillStyle = '#b4a4cf';
      ctx.beginPath();
      ctx.moveTo(bx + 24, by + 20);
      ctx.quadraticCurveTo(bx + bw * 0.45, by + 42, bx + bw - 24, by + 20);
      ctx.lineTo(bx + bw - 28, by + 12);
      ctx.quadraticCurveTo(bx + bw * 0.45, by + 28, bx + 28, by + 12);
      ctx.closePath();
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.5, false);
      // Swing ropes + wooden seat
      ctx.strokeStyle = SKETCH_INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx + 42, by + 22);
      ctx.lineTo(bx + 42, by + baseH - 20);
      ctx.moveTo(bx + bw - 42, by + 22);
      ctx.lineTo(bx + bw - 42, by + baseH - 20);
      ctx.stroke();
      ctx.fillStyle = '#c49566';
      traceWobblyRect(ctx, bx + 36, by + baseH - 22, bw - 72, 10, 0.8, 4);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.6, false);
      // Sunflower garland accents
      [[bx + 26, by + 14], [bx + bw / 2, by + 12], [bx + bw - 26, by + 14]].forEach(([sx, sy]) => {
        ctx.fillStyle = '#f2be49';
        ctx.beginPath();
        ctx.arc(sx, sy, 6, 0, Math.PI * 2);
        ctx.fill();
        strokeSketch(ctx, SKETCH_INK, 1.2, false);
      });
      return canvas;
    }

    case 'garden_cart': {
      // Cozy Grove wooden wheelbarrow cart brimming with greenery
      ctx.fillStyle = '#9c714c';
      traceWobblyPoly(ctx, [[bx + 14, by + 20], [bx + bw - 12, by + 14], [bx + bw - 20, by + baseH - 12], [bx + 22, by + baseH - 12]], 1.0, 12);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.9, false);
      // Greenery pots inside cart
      ctx.fillStyle = '#6da05c';
      [[bx + 32, by + 16], [bx + 48, by + 12], [bx + 62, by + 16]].forEach(([px, py], i) => {
        traceWobblyEllipse(ctx, px, py, 10, 8, 0.16, 20 + i, 10);
        ctx.fill();
        strokeSketch(ctx, SKETCH_INK, 1.3, false);
      });
      // Spoked wheel
      ctx.fillStyle = '#8b6240';
      ctx.beginPath();
      ctx.arc(bx + bw - 24, by + baseH - 8, 12, 0, Math.PI * 2);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      ctx.fillStyle = '#d4b48c';
      ctx.beginPath();
      ctx.arc(bx + bw - 24, by + baseH - 8, 5, 0, Math.PI * 2);
      ctx.fill();
      return canvas;
    }

    case 'grinder_mill': {
      // Suncrest Mountain Stone Grinder & Waterwheel Workshop
      ctx.fillStyle = '#c4bab0';
      traceWobblyRect(ctx, bx + 12, by + 40, bw - 24, baseH - 40, 1.3, 18);
      ctx.fill();
      drawHatching(ctx, bx + 12, by + 40, bw - 24, baseH - 40, 7, -0.5, 'rgba(45,33,27,0.12)', 1.0);
      traceWobblyRect(ctx, bx + 12, by + 40, bw - 24, baseH - 40, 1.3, 18);
      strokeSketch(ctx, SKETCH_INK, 2.0, true);
      drawRoof(bx + 6, by + 4, bw - 12, 46, '#7b8a99', '#adbcc9', 2);
      // Giant Stone Grinder Wheel on front
      ctx.fillStyle = '#b4aba0';
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by + baseH - 34, 24, 0, Math.PI * 2);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.2, false);
      ctx.fillStyle = '#756a60';
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by + baseH - 34, 8, 0, Math.PI * 2);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.5, false);
      return canvas;
    }

    case 'farmhouse': {
      const lvl = upgrades.houseLevel;
      const roofCol = lvl >= 3 ? '#7c9a84' : lvl === 2 ? '#8ca58c' : '#859c80';
      const wallCol = lvl >= 3 ? '#fff8eb' : '#f4e7d2';
      ctx.fillStyle = '#c4b4a2';
      traceWobblyPoly(ctx, [[bx + bw - 54, by - 18], [bx + bw - 28, by - 21], [bx + bw - 31, by + 26], [bx + bw - 56, by + 26]], 1.2, 41);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);

      ctx.fillStyle = wallCol;
      traceWobblyRect(ctx, bx + 6, by + 54, bw - 12, baseH - 54, 1.5, 19);
      ctx.fill();
      drawHatching(ctx, bx + 6, by + baseH - 36, bw - 12, 36, 7, -0.45, 'rgba(92,70,54,0.1)', 1.0);
      traceWobblyRect(ctx, bx + 6, by + 54, bw - 12, baseH - 54, 1.5, 19);
      strokeSketch(ctx, SKETCH_INK, 2.2, true);

      drawRoof(bx + 2, by - 4, bw - 4, 72, roofCol, '#b6c9ac', 3);

      // Dormer gable
      ctx.fillStyle = wallCol;
      traceWobblyRect(ctx, bx + bw / 2 - 28, by + 10, 56, 38, 1.0, 29);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      ctx.fillStyle = snow ? '#f7fbff' : roofCol;
      traceWobblyPoly(ctx, [[bx + bw / 2 - 36, by + 16], [bx + bw / 2, by - 14], [bx + bw / 2 + 36, by + 16]], 1.2, 33);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.9, false);
      drawWindow(bx + bw / 2 - 11, by + 20, 22, 18, '#e58f80');

      // Enterable arched oak front door
      ctx.fillStyle = '#a36b48';
      ctx.beginPath();
      ctx.roundRect(bx + bw / 2 - 22, by + baseH - 58, 44, 58, [20, 20, 0, 0]);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ctx.fillStyle = '#f2ca65';
      ctx.beginPath();
      ctx.arc(bx + bw / 2 + 12, by + baseH - 28, 3.8, 0, Math.PI * 2);
      ctx.fill();
      drawWindow(bx + 30, by + baseH - 54, 24, 22, '#e58f80');
      drawWindow(bx + bw - 54, by + baseH - 54, 24, 22, '#e58f80');
      break;
    }

    case 'coop': {
      ctx.fillStyle = upgrades.coopLevel >= 1 ? '#f2e0c4' : '#e0cbb0';
      traceWobblyRect(ctx, bx + 10, by + 44, bw - 20, baseH - 44, 1.3, 18);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, true);
      drawRoof(bx + 4, by + 2, bw - 8, 52, upgrades.coopLevel >= 1 ? '#d48d72' : '#ab8a6e', '#ecc0a8', -2);
      ctx.fillStyle = '#634632';
      ctx.beginPath();
      ctx.roundRect(bx + bw / 2 - 14, by + baseH - 36, 28, 36, [12, 12, 0, 0]);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      break;
    }

    case 'barn': {
      ctx.fillStyle = upgrades.barnLevel >= 1 ? '#cf7e6e' : '#bf8f7a';
      traceWobblyRect(ctx, bx + 8, by + 56, bw - 16, baseH - 56, 1.4, 24);
      ctx.fill();
      drawHatching(ctx, bx + 8, by + baseH - 30, bw - 16, 30, 8, -0.5, 'rgba(45,33,27,0.1)', 1.0);
      traceWobblyRect(ctx, bx + 8, by + 56, bw - 16, baseH - 56, 1.4, 24);
      strokeSketch(ctx, SKETCH_INK, 2.2, true);
      ctx.fillStyle = snow ? '#f3f7fa' : '#6f5b52';
      traceWobblyPoly(ctx, [[bx - 4, by + 62], [bx + 24, by + 16], [bx + bw / 2, by - 5], [bx + bw - 26, by + 19], [bx + bw + 4, by + 62]], 1.6, 55);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.2, true);
      const dx = bx + bw / 2 - 36;
      const dy = by + baseH - 64;
      ctx.fillStyle = '#9e5446';
      traceWobblyRect(ctx, dx, dy, 72, 64, 1.0, 31);
      ctx.fill();
      ctx.strokeStyle = '#fff8ea';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(dx + 2, dy + 2, 68, 60);
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      break;
    }

    case 'greenhouse': {
      const built = upgrades.greenhouseBuilt;
      ctx.fillStyle = built ? '#b8d8d0' : '#c6d1c6';
      traceWobblyRect(ctx, bx + 10, by + 44, bw - 20, baseH - 44, 1.2, 47);
      ctx.fill();
      ctx.fillStyle = built ? 'rgba(222, 248, 244, 0.85)' : 'rgba(218, 230, 224, 0.72)';
      ctx.beginPath();
      ctx.moveTo(bx + 6, by + 48);
      ctx.quadraticCurveTo(bx + bw / 2, by - 14, bx + bw - 6, by + 48);
      ctx.closePath();
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.1, false);
      ctx.fillStyle = built ? '#cc9478' : '#b89f8d';
      traceWobblyRect(ctx, bx + 10, by + baseH - 22, bw - 20, 22, 1.0, 58);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      ctx.fillStyle = '#9e704c';
      ctx.beginPath();
      ctx.roundRect(bx + bw / 2 - 18, by + baseH - 52, 36, 52, [16, 16, 0, 0]);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.9, false);
      break;
    }

    case 'general_store':
    case 'bakery':
    case 'blacksmith':
    case 'carpenter':
    case 'village_house_a':
    case 'shed': {
      const paletteMap = {
        general_store: { wall: '#f8f0dc', roof: '#76ab98', hi: '#a6d0be', awning: '#6cb8a0', sign: 'SHOP' },
        bakery: { wall: '#fff2e6', roof: '#e28f88', hi: '#f2bcb4', awning: '#e5929c', sign: 'BAKERY' },
        blacksmith: { wall: '#ded4c8', roof: '#6f6664', hi: '#968e8b', awning: '#c48158', sign: 'FORGE' },
        carpenter: { wall: '#f2e2c8', roof: '#8aa2b8', hi: '#b8ccdc', awning: '#b08b64', sign: 'WOOD' },
        village_house_a: { wall: '#f7ece8', roof: '#ae96bc', hi: '#d4c2dc', awning: '#87a878', sign: '' },
        shed: { wall: '#dec49e', roof: '#a37b58', hi: '#c9a37e', awning: '#8b623f', sign: '' },
      };
      const p = paletteMap[building.kind];
      ctx.fillStyle = p.wall;
      traceWobblyRect(ctx, bx + 8, by + 44, bw - 16, baseH - 44, 1.3, 19);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.2, true);
      drawRoof(bx + 2, by + 2, bw - 4, 52, p.roof, p.hi, building.kind === 'bakery' ? -2 : 2);
      if (p.sign) {
        ctx.fillStyle = '#fbf2de';
        traceWobblyRect(ctx, bx + bw / 2 - 28, by + 16, 56, 20, 0.9, 99);
        ctx.fill();
        strokeSketch(ctx, SKETCH_INK, 1.6, false);
        ctx.fillStyle = SKETCH_INK;
        ctx.font = 'bold 10px "Fraunces", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.sign, bx + bw / 2, by + 27);
      }
      ctx.fillStyle = '#8d6242';
      ctx.beginPath();
      ctx.roundRect(bx + bw / 2 - 18, by + baseH - 48, 36, 48, [14, 14, 0, 0]);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.9, false);
      if (bw > 120) {
        drawWindow(bx + 24, by + baseH - 42, 22, 20, p.roof);
        drawWindow(bx + bw - 46, by + baseH - 42, 22, 20, p.roof);
      }
      break;
    }

    case 'fountain': {
      ctx.fillStyle = '#e0d6c8';
      traceWobblyEllipse(ctx, w / 2, h - 34, 56, 28, 0.06, 17, 18);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.1, true);
      ctx.fillStyle = '#82bec2';
      traceWobblyEllipse(ctx, w / 2, h - 38, 46, 20, 0.05, 19, 16);
      ctx.fill();
      ctx.fillStyle = '#ece2d4';
      traceWobblyRect(ctx, w / 2 - 10, h - 78, 20, 42, 0.9, 25);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      break;
    }

    case 'well': {
      ctx.fillStyle = '#ccc2b6';
      traceWobblyEllipse(ctx, w / 2, h - 26, 28, 15, 0.07, 13, 14);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ctx.fillStyle = '#6da4b2';
      traceWobblyEllipse(ctx, w / 2, h - 30, 20, 9.5, 0.06, 17, 12);
      ctx.fill();
      drawRoof(w / 2 - 34, h - 92, 68, 26, '#c48668', '#e6b89c', 2);
      break;
    }

    case 'shipping_bin': {
      ctx.fillStyle = '#b48256';
      traceWobblyRect(ctx, w / 2 - 30, h - 58, 60, 44, 1.1, 31);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ctx.fillStyle = '#cca074';
      traceWobblyRect(ctx, w / 2 - 34, h - 66, 68, 14, 1.0, 32);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.9, false);
      break;
    }

    case 'notice_board': {
      ctx.fillStyle = '#8c613e';
      traceWobblyRect(ctx, w / 2 - 22, h - 44, 6, 30, 0.7, 41);
      ctx.fill();
      traceWobblyRect(ctx, w / 2 + 16, h - 44, 6, 30, 0.7, 42);
      ctx.fill();
      ctx.fillStyle = '#dfc29a';
      traceWobblyRect(ctx, w / 2 - 30, h - 80, 60, 42, 1.1, 43);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.9, false);
      break;
    }

    case 'festival_gazebo': {
      ctx.fillStyle = '#ead9bf';
      traceWobblyEllipse(ctx, w / 2, h - 26, 64, 22, 0.06, 51, 18);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ctx.fillStyle = '#fff7e8';
      [-42, -16, 16, 42].forEach((ox, idx) => {
        traceWobblyRect(ctx, w / 2 + ox - 4, h - 98, 8, 72, 0.7, 60 + idx);
        ctx.fill();
        strokeSketch(ctx, SKETCH_INK, 1.6, false);
      });
      ctx.fillStyle = snow ? '#eef4fa' : '#89b09a';
      ctx.beginPath();
      ctx.moveTo(w / 2 - 76, h - 94);
      ctx.quadraticCurveTo(w / 2, h - 156, w / 2 + 76, h - 94);
      ctx.closePath();
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.2, true);
      ['#e5928a', '#f5d26a', '#7dc4ad', '#b494d8'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(w / 2 - 36 + i * 24, h - 88, 6.5, 0, Math.PI * 2);
        ctx.fill();
        strokeSketch(ctx, SKETCH_INK, 1.2, false);
      });
      break;
    }
  }

  return canvas;
}

export function drawCropStageSprite(crop: CropDef, stage: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(48, 56);
  if (stage === 0) {
    ctx.fillStyle = '#efd6ab';
    [[18, 40], [26, 36], [30, 42]].forEach(([x, y], idx) => {
      traceWobblyEllipse(ctx, x, y, 2.8, 2.3, 0.12, idx * 9, 8);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.2, false);
    });
    return c;
  }
  if (stage === 1) {
    ctx.strokeStyle = SKETCH_INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(24, 42);
    ctx.lineTo(24, 30);
    ctx.stroke();
    ctx.fillStyle = crop.leafColor;
    ctx.beginPath();
    ctx.ellipse(19, 30, 5.5, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(29, 30, 5.5, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.5, false);
    return c;
  }
  if (stage === 2) {
    [[15, 34, -0.7], [33, 34, 0.7], [24, 24, 0]].forEach(([lx, ly, rot]) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = crop.leafColor;
      traceWobblyEllipse(ctx, 0, 0, 7.2, 11, 0.12, Math.round(lx), 10);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.5, false);
      ctx.restore();
    });
    return c;
  }
  [[13, 34, -0.8], [35, 34, 0.8], [24, 20, 0]].forEach(([lx, ly, rot]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = crop.leafColor;
    traceWobblyEllipse(ctx, 0, 0, 7.8, 11, 0.12, Math.round(lx), 10);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.5, false);
    ctx.restore();
  });
  ctx.fillStyle = crop.color;
  traceWobblyEllipse(ctx, 24, 32, 10.5, 10, 0.08, 44, 12);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.8, false);
  return c;
}

export function drawInteriorRoomCanvas(
  wallpaper: FarmUpgrades['wallpaper'],
  flooring: FarmUpgrades['flooring'],
  isNight: boolean,
  isWinter: boolean,
  location: Exclude<LocationMode, 'world'> = 'farmhouse',
): HTMLCanvasElement {
  const cols = 16;
  const rows = 12;
  const W = cols * TILE_SIZE;
  const H = rows * TILE_SIZE;
  const [c, ctx] = makeCanvas(W, H);

  const wallColors: Record<FarmUpgrades['wallpaper'], string> = {
    cream: '#f7efe0',
    blossom: '#f2d9de',
    sage: '#d7e3cf',
    sky: '#d6e7f0',
    plaid: '#edd9ba',
  };
  const floorColors: Record<FarmUpgrades['flooring'], [string, string]> = {
    oak: ['#c79a6b', '#b58657'],
    checker: ['#e8dec9', '#cfc1a6'],
    stone: ['#b8b1a6', '#a49c90'],
    pine: ['#d8b884', '#c5a26d'],
  };

  const effectiveWall =
    location === 'farmhouse'
      ? wallColors[wallpaper]
      : location === 'general_store'
        ? '#d9ebd9'
        : location === 'bakery'
          ? '#f8e6d4'
          : location === 'carpenter'
            ? '#ecd8b8'
            : location === 'blacksmith'
              ? '#cfc8c0'
              : '#eed9e0';

  const [fA, fB] =
    location === 'farmhouse'
      ? floorColors[flooring]
      : location === 'blacksmith'
        ? (['#9f9890', '#8d867e'] as [string, string])
        : location === 'bakery'
          ? (['#e8dec9', '#d2c3a8'] as [string, string])
          : (['#c79a6b', '#b58657'] as [string, string]);

  // Wall band
  ctx.fillStyle = effectiveWall;
  ctx.fillRect(0, 0, W, 116);
  ctx.fillStyle = '#8b6344';
  ctx.fillRect(0, 106, W, 12);
  strokeSketch(ctx, SKETCH_INK, 2.0, false);

  // Stardew-style plank / tile floorboards
  for (let y = 118; y < H; y += 24) {
    for (let x = 0; x < W; x += 48) {
      ctx.fillStyle = ((x / 48 + Math.floor(y / 24)) % 2 === 0) ? fA : fB;
      ctx.fillRect(x, y, 48, 24);
      ctx.strokeStyle = 'rgba(45,33,27,0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, 48, 24);
    }
  }

  // Sunlit / Starlit Windows
  const winFill = isNight ? '#2c3966' : isWinter ? '#e5eff7' : '#d8f1fa';
  [120, 580].forEach((wx) => {
    ctx.fillStyle = winFill;
    traceWobblyRect(ctx, wx, 24, 68, 58, 0.9, wx);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 2.2, false);
    ctx.strokeStyle = '#7d5636';
    ctx.lineWidth = 3;
    ctx.strokeRect(wx + 2, 26, 64, 54);
    ctx.beginPath();
    ctx.moveTo(wx + 34, 26);
    ctx.lineTo(wx + 34, 80);
    ctx.moveTo(wx + 2, 53);
    ctx.lineTo(wx + 66, 53);
    ctx.stroke();
  });

  if (location === 'farmhouse' || location === 'mae_cottage') {
    // Brick Fireplace in top center
    const fx = W / 2 - 44;
    ctx.fillStyle = '#b47462';
    traceWobblyRect(ctx, fx, 14, 88, 98, 1.1, 77);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 2.2, false);
    ctx.fillStyle = '#382c28';
    ctx.beginPath();
    ctx.roundRect(fx + 18, 56, 52, 56, [18, 18, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#ff9852';
    ctx.beginPath();
    ctx.moveTo(fx + 44, 72);
    ctx.quadraticCurveTo(fx + 62, 92, fx + 54, 108);
    ctx.lineTo(fx + 34, 108);
    ctx.quadraticCurveTo(fx + 26, 92, fx + 44, 72);
    ctx.fill();
    ctx.fillStyle = '#ffe585';
    ctx.beginPath();
    ctx.arc(fx + 44, 98, 8, 0, Math.PI * 2);
    ctx.fill();

    if (location === 'farmhouse') {
      // Built-in Country Kitchen Stove & Countertop at tile (5, 2.35) -> x=228..300, y=92..152
      ctx.fillStyle = '#8b5e3c';
      traceWobblyRect(ctx, 214, 96, 86, 52, 0.9, 31);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ctx.fillStyle = '#4e4c52';
      ctx.fillRect(222, 102, 32, 22);
      ctx.fillStyle = '#e58d7e';
      ctx.beginPath();
      ctx.arc(238, 113, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5e2c4';
      ctx.fillRect(260, 100, 32, 18);
      strokeSketch(ctx, SKETCH_INK, 1.4, false);
      ctx.fillStyle = '#342720';
      ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KITCHEN', 257, 144);

      // Built-in Farmhouse Storage Chest at tile (13.4, 5.2) -> x=622..668, y=224..266
      ctx.fillStyle = '#a86f3f';
      traceWobblyRect(ctx, 622, 228, 46, 36, 0.8, 41);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ctx.fillStyle = '#f2cc65';
      ctx.fillRect(640, 240, 10, 8);
      ctx.strokeRect(622, 242, 46, 2);
      ctx.fillStyle = '#342720';
      ctx.fillText('CHEST', 645, 276);
    } else {
      // Aunt Mae's Loom & Herb Table
      ctx.fillStyle = '#9c6e46';
      traceWobblyRect(ctx, 220, 150, 110, 68, 1, 51);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ['#e58d7e', '#67bfa4', '#f2cc65'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(232 + i * 30, 162, 22, 40);
      });
    }
  } else {
    // Store / Bakery / Carpenter / Blacksmith Counter & Stock Displays!
    ctx.fillStyle = '#966842';
    traceWobblyRect(ctx, 240, 178, 288, 52, 1.1, 61);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 2.2, false);
    ctx.fillStyle = '#d9ae7e';
    ctx.fillRect(246, 182, 276, 16);
    // Cash Register / Ledger
    ctx.fillStyle = '#e5bd5a';
    traceWobblyRect(ctx, 430, 162, 34, 24, 0.7, 63);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.6, false);

    // Back shelves or forge
    if (location === 'blacksmith') {
      ctx.fillStyle = '#6f6b69';
      traceWobblyRect(ctx, 320, 42, 128, 72, 1.0, 66);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.2, false);
      ctx.fillStyle = '#ff9852';
      ctx.beginPath();
      ctx.arc(384, 96, 20, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.fillStyle = '#8b5e3c';
      traceWobblyRect(ctx, 236, 48, 296, 62, 0.9, 67);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ['#e58d7e', '#67bfa4', '#f2cc65', '#9ab87c', '#e8a2c8'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(266 + i * 56, 76, 13, 0, Math.PI * 2);
        ctx.fill();
        strokeSketch(ctx, SKETCH_INK, 1.4, false);
      });
    }

    ctx.fillStyle = '#342720';
    ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const counterLabel =
      location === 'general_store'
        ? 'SEED & GENERAL COUNTER'
        : location === 'bakery'
          ? 'BAKERY PASTRY COUNTER'
          : location === 'carpenter'
            ? 'CARPENTRY & UPGRADE COUNTER'
            : 'FORGE & GRINDER COUNTER';
    ctx.fillText(counterLabel, 384, 218);
  }

  // Exit Doormat (bottom center)
  ctx.fillStyle = '#d98f80';
  traceWobblyRect(ctx, W / 2 - 42, H - 42, 84, 32, 0.9, 88);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.8, false);
  ctx.fillStyle = '#fff9ec';
  ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT DOOR', W / 2, H - 22);

  // Outer wall trim
  ctx.strokeStyle = SKETCH_INK;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, W - 6, H - 6);

  return c;
}

export function drawFurnitureSprite(kind: InteriorFurnitureKind): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(72, 72);
  ctx.fillStyle = 'rgba(45,33,27,0.18)';
  ctx.beginPath();
  ctx.ellipse(36, 62, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (kind) {
    case 'bed':
      ctx.fillStyle = '#8b5e3c';
      traceWobblyRect(ctx, 10, 14, 52, 48, 1.0, 1);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ctx.fillStyle = '#fff8ea';
      traceWobblyRect(ctx, 14, 18, 44, 14, 0.8, 2);
      ctx.fill();
      ctx.fillStyle = '#e58d7e';
      traceWobblyRect(ctx, 14, 32, 44, 26, 0.8, 3);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.6, false);
      break;
    case 'table':
      ctx.fillStyle = '#b48256';
      traceWobblyEllipse(ctx, 36, 38, 26, 17, 0.08, 4, 14);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ctx.fillStyle = '#7d5636';
      ctx.fillRect(20, 50, 5, 12);
      ctx.fillRect(47, 50, 5, 12);
      break;
    case 'chair':
      ctx.fillStyle = '#b48256';
      traceWobblyRect(ctx, 22, 16, 28, 18, 0.8, 5);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      ctx.fillStyle = '#74c9af';
      traceWobblyRect(ctx, 20, 34, 32, 14, 0.8, 6);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      ctx.fillStyle = '#7d5636';
      ctx.fillRect(22, 48, 4, 12);
      ctx.fillRect(46, 48, 4, 12);
      break;
    case 'wardrobe':
      ctx.fillStyle = '#996b45';
      traceWobblyRect(ctx, 14, 10, 44, 52, 1.0, 7);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ctx.beginPath();
      ctx.moveTo(36, 12);
      ctx.lineTo(36, 60);
      ctx.stroke();
      ctx.fillStyle = '#f2cc65';
      ctx.beginPath();
      ctx.arc(31, 36, 2.5, 0, Math.PI * 2);
      ctx.arc(41, 36, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'bookshelf':
      ctx.fillStyle = '#8b5e3c';
      traceWobblyRect(ctx, 14, 10, 44, 52, 1.0, 8);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ['#e58d7e', '#67bfa4', '#f2be49'].forEach((col, row) => {
        ctx.fillStyle = col;
        ctx.fillRect(20, 18 + row * 14, 32, 8);
        strokeSketch(ctx, SKETCH_INK, 1.1, false);
      });
      break;
    case 'sofa':
      ctx.fillStyle = '#7ea892';
      traceWobblyRect(ctx, 10, 22, 52, 34, 1.0, 9);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 2.0, false);
      ctx.fillStyle = '#a2c9b4';
      traceWobblyRect(ctx, 16, 34, 40, 18, 0.8, 10);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.5, false);
      break;
    case 'rug':
      ctx.fillStyle = '#d9a468';
      traceWobblyEllipse(ctx, 36, 40, 30, 20, 0.08, 11, 16);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.7, false);
      ctx.fillStyle = '#e58d7e';
      traceWobblyEllipse(ctx, 36, 40, 18, 11, 0.06, 12, 14);
      ctx.fill();
      break;
    case 'lamp':
      ctx.fillStyle = '#7d5636';
      ctx.fillRect(34, 32, 4, 28);
      ctx.fillStyle = '#f5d26a';
      traceWobblyPoly(ctx, [[22, 32], [28, 14], [44, 14], [50, 32]], 0.9, 13);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.8, false);
      break;
    case 'retro_radio':
      ctx.fillStyle = '#a86944';
      traceWobblyRect(ctx, 16, 26, 40, 28, 0.9, 14);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.9, false);
      ctx.fillStyle = '#f7ebd4';
      ctx.fillRect(21, 32, 20, 16);
      strokeSketch(ctx, SKETCH_INK, 1.2, false);
      ctx.fillStyle = '#f2cc65';
      ctx.beginPath();
      ctx.arc(48, 36, 3.2, 0, Math.PI * 2);
      ctx.arc(48, 45, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.fillStyle = '#c47b56';
      traceWobblyPoly(ctx, [[26, 58], [22, 40], [50, 40], [46, 58]], 0.9, 15);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.7, false);
      ctx.fillStyle = '#6ea35e';
      traceWobblyEllipse(ctx, 36, 28, 14, 13, 0.16, 16, 12);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.7, false);
      break;
  }
  return c;
}
