const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const LOG_FILE = 'E:/WhisperingMeadowsGodot/tools/gen_art.log';
const log = (msg) => {
  fs.appendFileSync(LOG_FILE, `${msg}\n`);
};
fs.writeFileSync(LOG_FILE, 'START\n');
process.on('uncaughtException', (e) => {
  log('ERR: ' + (e && e.stack ? e.stack : e));
  app.quit();
});

app.disableHardwareAcceleration();

const OUT_ROOT = 'E:/WhisperingMeadowsGodot/assets';
['ui', 'tiles', 'sprites', 'portraits', 'interiors'].forEach((d) =>
  fs.mkdirSync(path.join(OUT_ROOT, d), { recursive: true }),
);

const HTML = `<!DOCTYPE html>
<html>
<body style="margin:0;background:transparent;">
<canvas id="c"></canvas>
<script>
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

const INK = '#342720';
const INK_SOFT = '#594235';

function makeCanvas(w, h) {
  canvas.width = w;
  canvas.height = h;
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return ctx;
}

function drawRoundedRect(x, y, w, h, r, fill, stroke = INK, lw = 2.6) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function drawBlob(cx, cy, rx, ry, fill, stroke = INK, lw = 2.4) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function drawWatercolorTile(ox, oy, s, base, speck1, speck2, winterSnow = false) {
  ctx.fillStyle = base;
  ctx.fillRect(ox, oy, s, s);
  for (let i = 0; i < 16; i++) {
    const px = ox + ((Math.sin(i * 71.3 + ox) * 0.5 + 0.5) * (s - 18)) + 9;
    const py = oy + ((Math.cos(i * 39.7 + oy) * 0.5 + 0.5) * (s - 18)) + 9;
    ctx.fillStyle = i % 2 === 0 ? speck1 : speck2;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse(px, py, 10 + (i % 5) * 3, 6 + (i % 3) * 2, i * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (winterSnow) {
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(ox + s * 0.3, oy + s * 0.3, 18, 0, Math.PI * 2);
    ctx.arc(ox + s * 0.75, oy + s * 0.68, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawCharacterCell(ox, oy, dir, frame, swingPhase, opts) {
  const cx = ox + 64;
  const cy = oy + 78;
  const bob = (frame % 2 === 1) ? -3 : 0;
  const stepL = frame === 1 ? -5 : frame === 3 ? 5 : 0;
  const stepR = -stepL;
  const isUp = dir === 'up';
  const isLeft = dir === 'left';
  const isRight = dir === 'right';
  const sideFlip = isLeft ? -1 : 1;

  ctx.save();
  // Soft shadow
  ctx.fillStyle = 'rgba(52,39,32,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, oy + 114, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boots/Feet
  if (isLeft || isRight) {
    drawBlob(cx + stepL * sideFlip * 0.7, oy + 106, 8, 6, opts.shoes, INK, 2.2);
    drawBlob(cx - stepL * sideFlip * 0.7, oy + 105, 8, 6, opts.shoes, INK, 2.2);
  } else {
    drawBlob(cx - 10, oy + 105 + stepL * 0.5, 7, 6, opts.shoes, INK, 2.2);
    drawBlob(cx + 10, oy + 105 + stepR * 0.5, 7, 6, opts.shoes, INK, 2.2);
  }

  // Trousers or Dress Skirt
  if (opts.dress) {
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy - 2 + bob);
    ctx.lineTo(cx + 15, cy - 2 + bob);
    ctx.lineTo(cx + 22, oy + 100 + bob);
    ctx.lineTo(cx - 22, oy + 100 + bob);
    ctx.closePath();
    ctx.fillStyle = opts.outfit;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Pleat shading
    ctx.beginPath();
    ctx.moveTo(cx, cy + 4 + bob);
    ctx.lineTo(cx - 5, oy + 98 + bob);
    ctx.moveTo(cx + 6, cy + 4 + bob);
    ctx.lineTo(cx + 9, oy + 98 + bob);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK_SOFT;
    ctx.stroke();
  } else {
    drawRoundedRect(cx - 15, cy + 8 + bob, 13, 18 + Math.max(0, stepL * 0.3), 5, opts.pants, INK, 2.4);
    drawRoundedRect(cx + 2, cy + 8 + bob, 13, 18 + Math.max(0, stepR * 0.3), 5, opts.pants, INK, 2.4);
  }

  // Torso
  drawRoundedRect(cx - 18, cy - 22 + bob, 36, 32, 11, opts.outfit, INK, 2.6);
  // Pocket / Apron / Overalls detail
  if (opts.apron) {
    drawRoundedRect(cx - 12, cy - 12 + bob, 24, 20, 6, opts.accent, INK, 2.0);
  }

  // Arms (+ tool swing)
  const armAngle = swingPhase > 0 ? (swingPhase === 1 ? -0.9 : 0.75) : (stepL * 0.05);
  if (isLeft || isRight) {
    ctx.save();
    ctx.translate(cx + 4 * sideFlip, cy - 15 + bob);
    ctx.rotate(armAngle * sideFlip);
    drawRoundedRect(-5, 0, 10, 22, 5, opts.outfit, INK, 2.2);
    drawBlob(0, 22, 5.5, 5.5, opts.skin, INK, 2);
    ctx.restore();
  } else {
    drawRoundedRect(cx - 25, cy - 18 + bob - stepL * 0.4, 9, 20, 5, opts.outfit, INK, 2.2);
    drawBlob(cx - 20.5, cy + 3 + bob - stepL * 0.4, 5, 5, opts.skin, INK, 2);
    ctx.save();
    ctx.translate(cx + 20, cy - 16 + bob);
    ctx.rotate(armAngle);
    drawRoundedRect(-4, 0, 9, 20, 5, opts.outfit, INK, 2.2);
    drawBlob(0.5, 20, 5, 5, opts.skin, INK, 2);
    ctx.restore();
  }

  // Head
  const headY = cy - 42 + bob;
  drawBlob(cx, headY, 22, 20, opts.skin, INK, 2.7);

  // Back hair crown when facing UP, or front hair + expressive eyes
  if (isUp) {
    drawBlob(cx, headY - 2, 23, 21, opts.hair, INK, 2.7);
    if (opts.hairStyle === 'bun') drawBlob(cx, headY - 22, 10, 9, opts.hair, INK, 2.5);
    if (opts.hairStyle === 'long' || opts.hairStyle === 'wavy') {
      drawRoundedRect(cx - 18, headY - 4, 36, 26, 10, opts.hair, INK, 2.4);
    }
  } else {
    // Rosy cheeks + Eyes (Stardew x Cozy Grove oversized warm eyes)
    const eyeOff = isLeft ? -6 : isRight ? 6 : 0;
    ctx.fillStyle = 'rgba(229,129,120,0.45)';
    ctx.beginPath(); ctx.ellipse(cx - 11 + eyeOff, headY + 7, 4.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 11 + eyeOff, headY + 7, 4.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();

    if (!isRight) drawBlob(cx - 8 + eyeOff * 0.5, headY + 1, 3.3, 4.5, INK, null);
    if (!isLeft) drawBlob(cx + 8 + eyeOff * 0.5, headY + 1, 3.3, 4.5, INK, null);
    ctx.fillStyle = '#ffffff';
    if (!isRight) ctx.fillRect(cx - 9.5 + eyeOff * 0.5, headY - 2, 2.4, 2.4);
    if (!isLeft) ctx.fillRect(cx + 6.5 + eyeOff * 0.5, headY - 2, 2.4, 2.4);

    // Warm smile
    ctx.beginPath();
    ctx.arc(cx + eyeOff * 0.5, headY + 7, 4, 0.2, Math.PI - 0.2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Hair bangs + crown
    ctx.beginPath();
    ctx.ellipse(cx, headY - 12, 23, 13, 0, Math.PI, Math.PI * 2);
    ctx.fillStyle = opts.hair; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    drawBlob(cx - 16, headY - 5, 7, 11, opts.hair, INK, 2.2);
    drawBlob(cx + 16, headY - 5, 7, 11, opts.hair, INK, 2.2);
    if (opts.hairStyle === 'bun') drawBlob(cx, headY - 24, 9, 8, opts.hair, INK, 2.4);
    if (opts.hairStyle === 'beard') {
      ctx.beginPath();
      ctx.arc(cx + eyeOff * 0.4, headY + 6, 15, 0.15, Math.PI - 0.15);
      ctx.fillStyle = opts.hair; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke();
    }
  }

  // Optional Straw Hat / Daisy Hat
  if (opts.hat === 'straw') {
    drawBlob(cx, headY - 16, 28, 7, '#ebd08a', INK, 2.4);
    drawRoundedRect(cx - 14, headY - 26, 28, 12, 6, '#e0bf72', INK, 2.4);
    ctx.fillStyle = '#cc6d5e';
    ctx.fillRect(cx - 13, headY - 19, 26, 3.5);
  }
  ctx.restore();
}

function drawTree(ox, oy, kind) {
  const cx = ox + 96;
  const by = oy + 236;
  if (kind === 'stump') {
    drawBlob(cx, by - 4, 24, 9, 'rgba(52,39,32,0.22)', null);
    ctx.beginPath();
    ctx.moveTo(cx - 16, by);
    ctx.lineTo(cx - 11, by - 36);
    ctx.lineTo(cx + 11, by - 36);
    ctx.lineTo(cx + 18, by);
    ctx.closePath();
    ctx.fillStyle = '#9c6e46'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    drawBlob(cx, by - 36, 12, 5, '#e8cda2', INK, 2.4);
    return;
  }

  drawBlob(cx, by - 6, 48, 14, 'rgba(52,39,32,0.22)', null);
  const trunkCol = kind === 'birch' ? '#ede4d5' : '#8d623f';
  ctx.beginPath();
  ctx.moveTo(cx - 16, by - 2);
  ctx.quadraticCurveTo(cx - 10, by - 54, cx - 10, by - 105);
  ctx.lineTo(cx + 10, by - 105);
  ctx.quadraticCurveTo(cx + 10, by - 54, cx + 18, by - 2);
  ctx.closePath();
  ctx.fillStyle = trunkCol; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();

  if (kind === 'birch') {
    ctx.strokeStyle = '#5c4b41'; ctx.lineWidth = 2.4;
    for (const byy of [by - 28, by - 56, by - 82]) {
      ctx.beginPath(); ctx.moveTo(cx - 7, byy); ctx.lineTo(cx + 3, byy + 2); ctx.stroke();
    }
  }

  if (kind === 'pine' || kind === 'winter_spruce') {
    const col1 = kind === 'winter_spruce' ? '#5e8880' : '#4f8268';
    const col2 = kind === 'winter_spruce' ? '#e7f1f7' : '#6ea378';
    for (let layer = 0; layer < 3; layer++) {
      const ly = by - 78 - layer * 42;
      const lw = 64 - layer * 13;
      ctx.beginPath();
      ctx.moveTo(cx, ly - 64);
      ctx.lineTo(cx + lw, ly);
      ctx.quadraticCurveTo(cx, ly + 12, cx - lw, ly);
      ctx.closePath();
      ctx.fillStyle = layer === 2 && kind === 'winter_spruce' ? col2 : col1;
      ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      if (kind === 'winter_spruce') {
        ctx.beginPath();
        ctx.moveTo(cx, ly - 63);
        ctx.lineTo(cx + lw * 0.48, ly - 32);
        ctx.lineTo(cx - lw * 0.48, ly - 32);
        ctx.closePath();
        ctx.fillStyle = '#f2f7fa'; ctx.fill();
      }
    }
  } else {
    const leafMap = {
      oak: ['#77a86b', '#93c27e'],
      apple: ['#6ca367', '#89bc7d'],
      maple: ['#dd804e', '#efab5d'],
      birch: ['#d8c462', '#eedd7c'],
      willow: ['#7da889', '#9ac2a5'],
    };
    const [cDark, cLight] = leafMap[kind] || leafMap.oak;
    drawBlob(cx - 32, by - 132, 38, 34, cDark, INK, 3);
    drawBlob(cx + 32, by - 132, 38, 34, cDark, INK, 3);
    drawBlob(cx, by - 166, 46, 42, cLight, INK, 3);
    drawBlob(cx, by - 118, 44, 34, cLight, INK, 3);
    if (kind === 'apple') {
      for (const [ax, ay] of [[-24, -138], [22, -148], [-4, -172], [28, -118]]) {
        drawBlob(cx + ax, by + ay, 7.5, 7.5, '#e05d4e', INK, 2);
      }
    }
  }
}

function drawHouse(ox, oy, w, h, roofCol, wallCol, chimney, signText, style = 'cottage') {
  ctx.fillStyle = 'rgba(52,39,32,0.22)';
  ctx.beginPath();
  ctx.ellipse(ox + w * 0.5, oy + h - 18, w * 0.42, Math.max(12, h * 0.06), 0, 0, Math.PI * 2);
  ctx.fill();

  const wallX = ox + w * 0.12;
  const wallW = w * 0.76;
  const wallY = oy + h * 0.42;
  const wallH = h * 0.49;

  // Main walls + stone foundation skirt
  drawRoundedRect(wallX, wallY, wallW, wallH, 10, wallCol, INK, 3.2);
  drawRoundedRect(wallX, oy + h * 0.81, wallW, h * 0.1, 4, '#b8a994', INK, 2.8);

  if (chimney) {
    drawRoundedRect(ox + w * 0.72, oy + h * 0.08, Math.max(20, w * 0.095), h * 0.22, 4, style === 'forge' ? '#706a66' : '#c47963', INK, 3);
  }

  // Distinct roof shapes (Barn gambrel, Gazebo canopy, Stone Grinder conical mill, Standard pitched)
  ctx.beginPath();
  if (style === 'barn') {
    ctx.moveTo(ox + w * 0.06, oy + h * 0.46);
    ctx.lineTo(ox + w * 0.24, oy + h * 0.22);
    ctx.lineTo(ox + w * 0.5, oy + h * 0.09);
    ctx.lineTo(ox + w * 0.76, oy + h * 0.22);
    ctx.lineTo(ox + w * 0.94, oy + h * 0.46);
    ctx.closePath();
  } else {
    ctx.moveTo(ox + w * 0.05, oy + h * 0.46);
    ctx.lineTo(ox + w * 0.5, oy + h * 0.09);
    ctx.lineTo(ox + w * 0.95, oy + h * 0.46);
    ctx.quadraticCurveTo(ox + w * 0.5, oy + h * 0.51, ox + w * 0.05, oy + h * 0.46);
    ctx.closePath();
  }
  ctx.fillStyle = roofCol; ctx.fill(); ctx.lineWidth = 3.4; ctx.strokeStyle = INK; ctx.stroke();

  // Proportional door & windows (prevents overlapping on smaller coops/sheds!)
  const doorW = Math.min(48, wallW * 0.24);
  const doorH = Math.min(102, wallH * 0.54);
  const dx = ox + w * 0.5 - doorW * 0.5;
  const dy = oy + h * 0.91 - doorH;
  drawRoundedRect(dx - 6, oy + h * 0.89, doorW + 12, Math.max(10, h * 0.048), 5, '#d9b584', INK, 2.4);
  drawRoundedRect(dx, dy, doorW, doorH, 8, style === 'barn' ? '#a8473c' : '#8d5d3b', INK, 2.8);
  drawBlob(dx + doorW * 0.78, dy + doorH * 0.54, 3.5, 3.5, '#f2c14e', INK, 1.6);

  if (style === 'grinder') {
    // Exterior rotating millstone wheel on Stone Grinder Mill
    drawBlob(ox + w * 0.28, oy + h * 0.72, w * 0.14, w * 0.14, '#ada69c', INK, 2.8);
    drawBlob(ox + w * 0.28, oy + h * 0.72, w * 0.04, w * 0.04, '#6e665c', INK, 2);
  } else if (style === 'gazebo') {
    drawBlob(ox + w * 0.26, oy + h * 0.56, 8, 9, '#f28c6b', INK, 2);
    drawBlob(ox + w * 0.74, oy + h * 0.56, 8, 9, '#67bfa4', INK, 2);
  } else if (wallW >= 180) {
    const winW = Math.min(46, wallW * 0.16);
    const winH = Math.min(42, wallH * 0.24);
    const wy = dy - 2;
    const lx = wallX + wallW * 0.11;
    const rx = wallX + wallW * 0.89 - winW;
    drawRoundedRect(lx, wy, winW, winH, 6, style === 'greenhouse' ? '#eef9fc' : '#d9eff8', INK, 2.4);
    drawRoundedRect(rx, wy, winW, winH, 6, style === 'greenhouse' ? '#eef9fc' : '#d9eff8', INK, 2.4);
    ctx.beginPath();
    ctx.moveTo(lx + winW * 0.5, wy); ctx.lineTo(lx + winW * 0.5, wy + winH);
    ctx.moveTo(lx, wy + winH * 0.5); ctx.lineTo(lx + winW, wy + winH * 0.5);
    ctx.moveTo(rx + winW * 0.5, wy); ctx.lineTo(rx + winW * 0.5, wy + winH);
    ctx.moveTo(rx, wy + winH * 0.5); ctx.lineTo(rx + winW, wy + winH * 0.5);
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
  }

  if (signText) {
    const sw = Math.min(wallW * 0.78, Math.max(88, signText.length * 9.5 + 26));
    drawRoundedRect(ox + w * 0.5 - sw * 0.5, oy + h * 0.44, sw, 26, 7, '#fff7e6', INK, 2.2);
    ctx.fillStyle = INK;
    ctx.font = 'bold ' + (w < 240 ? 11 : 13) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(signText, ox + w * 0.5, oy + h * 0.44 + 17);
  }
}

function generateAll() {
  const files = {};
  const snap = (relPath) => {
    files[relPath] = canvas.toDataURL('image/png');
  };

  // 1. App Icon 512x512
  {
    makeCanvas(512, 512);
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#f5e2ba'); g.addColorStop(1, '#d7e3c3');
    drawRoundedRect(12, 12, 488, 488, 96, g, INK, 10);
    drawBlob(256, 360, 175, 76, '#93b978', INK, 6);
    drawHouse(110, 118, 292, 268, '#de7a6a', '#f7ecda', true, '');
    drawBlob(388, 124, 38, 38, '#f5cf6e', INK, 6);
    snap('ui/app_icon.png');
  }

  // 2. Title Background 1920x1080
  {
    makeCanvas(1920, 1080);
    const sky = ctx.createLinearGradient(0, 0, 0, 1080);
    sky.addColorStop(0, '#f8edd0');
    sky.addColorStop(0.55, '#e8e7c9');
    sky.addColorStop(1, '#c5d9ab');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1920, 1080);
    drawBlob(1540, 210, 110, 110, '#fae08c', 'rgba(250,224,140,0.45)', 12);
    // Thin drifting Cozy Grove clouds
    for (const [cx, cy, r] of [[320, 180, 90], [920, 140, 110], [1340, 230, 85]]) {
      ctx.fillStyle = 'rgba(255,252,242,0.75)';
      ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.8, r * 0.48, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Layered hills & cottage
    ctx.beginPath(); ctx.moveTo(0, 740); ctx.quadraticCurveTo(520, 560, 1100, 680); ctx.quadraticCurveTo(1560, 520, 1920, 660); ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath();
    ctx.fillStyle = '#a4c486'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 860); ctx.quadraticCurveTo(720, 720, 1480, 840); ctx.lineTo(1920, 790); ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath();
    ctx.fillStyle = '#89ad6e'; ctx.fill(); ctx.stroke();
    drawHouse(1140, 420, 440, 390, '#df7d6e', '#f7ecda', true, 'WHISPERING MEADOWS');
    for (const [tx, ty, sp] of [[80, 500, 'pine'], [310, 540, 'apple'], [560, 510, 'maple'], [820, 550, 'birch'], [1660, 540, 'oak']]) {
      drawTree(tx, ty, sp);
    }
    drawBlob(560, 910, 230, 88, '#73b5c7', '#4c7785', 4);
    for (const [lx, ly] of [[490, 900], [620, 920]]) drawBlob(lx, ly, 26, 16, '#f49eb2', INK, 2.5);
    snap('ui/title_bg.png');
  }

  // 3. Stardew-Style Valley Map Parchment 1600x1200
  {
    makeCanvas(1600, 1200);
    ctx.fillStyle = '#ecd8ad'; ctx.fillRect(0, 0, 1600, 1200);
    drawRoundedRect(24, 24, 1552, 1152, 32, '#f2e1bc', '#7a593c', 8);
    // NW Pine Woods
    drawRoundedRect(50, 50, 600, 260, 24, '#92b37c', null, 0);
    // NE Mountain Quarry
    drawRoundedRect(980, 50, 570, 320, 24, '#c4b89f', null, 0);
    // River & Ponds
    ctx.strokeStyle = '#6daec4'; ctx.lineWidth = 86;
    ctx.beginPath(); ctx.moveTo(820, 40); ctx.bezierCurveTo(780, 380, 880, 650, 810, 1160); ctx.stroke();
    drawBlob(560, 740, 130, 92, '#73b4c5', '#4c7785', 4);
    drawBlob(1320, 950, 160, 120, '#6aa8be', '#4c7785', 4);
    // 1950s Country Road + 3 Bridges
    ctx.strokeStyle = '#dfc6a4'; ctx.lineWidth = 42; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(60, 520); ctx.lineTo(1360, 520); ctx.lineTo(1360, 790); ctx.lineTo(940, 790); ctx.stroke();
    for (const by of [210, 500, 760]) drawRoundedRect(756, by, 132, 46, 8, '#b47e49', INK, 3);
    snap('ui/map_parchment.png');
  }

  // 4. 9 Tool Icons 864x96
  {
    makeCanvas(864, 96);
    const drawTool = (idx, fn) => { ctx.save(); ctx.translate(idx * 96, 0); fn(); ctx.restore(); };
    // 0 Hoe
    drawTool(0, () => {
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(24, 72); ctx.lineTo(68, 28); ctx.stroke();
      ctx.strokeStyle = '#a87449'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(24, 72); ctx.lineTo(68, 28); ctx.stroke();
      drawRoundedRect(54, 16, 26, 14, 4, '#95a5b2', INK, 3);
    });
    // 1 Watering Can
    drawTool(1, () => {
      drawRoundedRect(32, 38, 40, 34, 8, '#7ab8cb', INK, 3);
      ctx.beginPath(); ctx.moveTo(32, 54); ctx.lineTo(14, 38); ctx.lineTo(18, 32); ctx.lineTo(36, 46); ctx.closePath();
      ctx.fillStyle = '#7ab8cb'; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(52, 38, 15, Math.PI, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    });
    // 2 Seeds pouch
    drawTool(2, () => {
      drawRoundedRect(26, 24, 44, 52, 12, '#e8cfa0', INK, 3);
      drawBlob(48, 52, 12, 12, '#86b56e', INK, 2.4);
    });
    // 3 Axe
    drawTool(3, () => {
      ctx.strokeStyle = '#a87449'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(24, 74); ctx.lineTo(66, 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(52, 20); ctx.quadraticCurveTo(78, 26, 68, 52); ctx.lineTo(48, 34); ctx.closePath();
      ctx.fillStyle = '#9aa8b5'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    });
    // 4 Pickaxe
    drawTool(4, () => {
      ctx.strokeStyle = '#a87449'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(24, 74); ctx.lineTo(64, 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(36, 18); ctx.quadraticCurveTo(64, 18, 76, 56); ctx.lineWidth = 10; ctx.strokeStyle = '#8b99a8'; ctx.stroke();
    });
    // 5 Scythe
    drawTool(5, () => {
      ctx.strokeStyle = '#a87449'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(26, 76); ctx.lineTo(68, 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(68, 22); ctx.quadraticCurveTo(32, 14, 22, 44); ctx.lineWidth = 8; ctx.strokeStyle = '#b4c0ca'; ctx.stroke();
    });
    // 6 Fishing Rod
    drawTool(6, () => {
      ctx.strokeStyle = '#9c6e46'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(20, 74); ctx.lineTo(72, 20); ctx.stroke();
      ctx.strokeStyle = '#5c9eb5'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(72, 20); ctx.lineTo(72, 66); ctx.stroke();
      drawBlob(72, 70, 7, 7, '#e56f62', INK, 2);
    });
    // 7 Fire Torch
    drawTool(7, () => {
      drawRoundedRect(43, 44, 10, 34, 4, '#8c5a37', INK, 2.5);
      drawBlob(48, 32, 14, 18, '#f07842', INK, 2.5);
      drawBlob(48, 34, 8, 12, '#ffe078', null);
    });
    // 8 Hand / Basket
    drawTool(8, () => {
      drawRoundedRect(24, 42, 48, 32, 10, '#cf9d66', INK, 3);
      ctx.beginPath(); ctx.arc(48, 42, 18, Math.PI, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    });
    snap('ui/tool_icons.png');
  }

  // 5. Terrain Atlas 1024x256 (8 cols x 2 rows of 128x128 tiles)
  {
    makeCanvas(1024, 256);
    const t = (col, row, ...args) => drawWatercolorTile(col * 128, row * 128, 128, ...args);
    t(0, 0, '#ebd8a6', '#d8be85', '#b9c98d'); // Summer warm grass
    t(1, 0, '#e6d39f', '#c7cf8f', '#f29eb3'); // Flower grass
    // Extra clover & flower strokes on cell 1,0
    for (const [fx, fy, c] of [[156, 36, '#f4b0be'], [210, 82, '#fff8dc'], [168, 96, '#88b36d']]) drawBlob(fx, fy, 6, 6, c, INK_SOFT, 1.5);
    t(2, 0, '#c69e72', '#b0865c', '#d9b589'); // Dirt
    t(3, 0, '#9e724a', '#855a36', '#b5875c'); // Tilled
    for (let r = 0; r < 4; r++) drawRoundedRect(3 * 128 + 14, 16 + r * 28, 100, 14, 6, '#7a5232', null);
    t(4, 0, '#6a482f', '#523420', '#7c573c'); // Watered soil
    for (let r = 0; r < 4; r++) drawRoundedRect(4 * 128 + 14, 16 + r * 28, 100, 14, 6, '#462c1b', null);
    t(5, 0, '#e8d4ad', '#d6bf96', '#f2e4c4'); // Path
    t(6, 0, '#d8c3a5', '#c5b092', '#b39e82'); // Country tarmac road
    t(7, 0, '#e6d4b5', '#c8b89b', '#b8a88b'); // Cobble plaza
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) drawRoundedRect(7 * 128 + 10 + c * 38, 10 + r * 38, 30, 28, 7, '#efe0c4', '#9e8b72', 1.8);

    // Row 1
    drawWatercolorTile(0, 128, 128, '#b8834d', '#9e6b3a', '#cfa06e'); // Bridge wood
    for (let r = 0; r < 4; r++) drawRoundedRect(6, 134 + r * 30, 116, 22, 4, '#c7925b', INK, 2);
    t(1, 1, '#77b6ca', '#8fc6d6', '#ffffff'); // Shallow water
    t(2, 1, '#5897b0', '#6daac2', '#95cbdb'); // Deep water
    t(3, 1, '#eddcb8', '#dfd0a8', '#fff0ce'); // Sand
    t(4, 1, '#9ab982', '#7da36b', '#b3cc96'); // Forest floor
    t(5, 1, '#c6baa2', '#b2a68e', '#dad0bb'); // Mountain floor
    t(6, 1, '#8c8379', '#6e655d', '#a3998e'); // Cliff
    t(7, 1, '#e7eff5', '#d2e2ee', '#ffffff', true); // Winter Snow grass
    snap('tiles/terrain_atlas.png');
  }

  // 6. Crops Atlas 512x1024 (4 stages cols x 8 crop rows, 128x128)
  {
    makeCanvas(512, 1024);
    const cropDefs = [
      ['#e87e3a', '#6ea352'], // carrot
      ['#f2bd3a', '#5d8e46'], // sunflower
      ['#db5865', '#5c8f4a'], // strawberry
      ['#dc5344', '#4f8545'], // tomato
      ['#ebc24b', '#69994a'], // corn
      ['#4e8a4f', '#3f7340'], // watermelon
      ['#d8ecf6', '#5f8f82'], // snowdrop
      ['#c95f6a', '#5f8a6e'], // hearth_radish
    ];
    cropDefs.forEach(([col, leaf], row) => {
      for (let st = 0; st < 4; st++) {
        const cx = st * 128 + 64;
        const by = row * 128 + 104;
        if (st === 0) {
          drawBlob(cx - 12, by - 8, 5, 4, '#ebd39e', INK, 1.8);
          drawBlob(cx + 10, by - 6, 5, 4, '#ebd39e', INK, 1.8);
          drawBlob(cx, by - 12, 6, 4, '#ebd39e', INK, 1.8);
        } else if (st === 1) {
          ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx, by - 26); ctx.strokeStyle = leaf; ctx.lineWidth = 5; ctx.stroke();
          drawBlob(cx - 12, by - 24, 12, 7, leaf, INK, 2);
          drawBlob(cx + 12, by - 24, 12, 7, leaf, INK, 2);
        } else if (st === 2) {
          ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx, by - 46); ctx.strokeStyle = leaf; ctx.lineWidth = 6; ctx.stroke();
          for (const [lx, ly] of [[-16, -24], [16, -26], [-12, -44], [14, -44]]) drawBlob(cx + lx, by + ly, 13, 8, leaf, INK, 2);
        } else {
          ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx, by - 56); ctx.strokeStyle = leaf; ctx.lineWidth = 6; ctx.stroke();
          for (const [lx, ly] of [[-18, -22], [18, -24], [-14, -42], [14, -42]]) drawBlob(cx + lx, by + ly, 15, 9, leaf, INK, 2);
          drawBlob(cx, by - 60, 22, 22, col, INK, 2.8);
          drawBlob(cx - 7, by - 67, 6, 6, '#fff8dc', null);
        }
      }
    });
    snap('sprites/crops_atlas.png');
  }

  // 7. Player Sheets (Female & Male: 768x512 -> 6 cols x 4 rows)
  const renderPlayer = (file, opts) => {
    makeCanvas(768, 512);
    const dirs = ['down', 'up', 'left', 'right'];
    dirs.forEach((dir, row) => {
      for (let col = 0; col < 6; col++) {
        const frame = col < 4 ? col : 1;
        const swing = col >= 4 ? col - 3 : 0;
        drawCharacterCell(col * 128, row * 128, dir, frame, swing, opts);
      }
    });
    snap(file);
  };
  renderPlayer('sprites/player_female_sheet.png', {
    skin: '#f4d3ba', hair: '#9b6442', outfit: '#e59a86', accent: '#fff4df', pants: '#8ba884', shoes: '#694732', dress: true, apron: true, hat: 'straw', hairStyle: 'wavy'
  });
  renderPlayer('sprites/player_male_sheet.png', {
    skin: '#f0ccb0', hair: '#6f4830', outfit: '#7fa88d', accent: '#e8d0aa', pants: '#735742', shoes: '#543927', dress: false, apron: false, hat: 'straw', hairStyle: 'tousled'
  });

  // 8. 14 Villager NPC Sprite Sheet (512x1792 -> 4 cols x 14 rows) & 14 Buster Portraits (1792x512)
  const npcDefs = [
    { id: 'mira', skin: '#f2d0b6', hair: '#7a4b32', outfit: '#67bfa4', accent: '#f5e2c4', pants: '#5e493b', shoes: '#4d3528', dress: true, apron: true, hairStyle: 'bun' },
    { id: 'rowan', skin: '#e8c4a6', hair: '#dedcd9', outfit: '#6f8ea6', accent: '#d9c5a0', pants: '#54463b', shoes: '#423022', dress: false, apron: false, hairStyle: 'beard', hat: 'straw' },
    { id: 'elio', skin: '#c69876', hair: '#2f2c33', outfit: '#5b8a8d', accent: '#e0c68f', pants: '#4f5d66', shoes: '#3e2d24', dress: false, apron: false, hairStyle: 'tousled' },
    { id: 'nora', skin: '#f4cfb6', hair: '#c96f4a', outfit: '#e58d7e', accent: '#f7ead2', pants: '#6d8768', shoes: '#593c2d', dress: true, apron: true, hairStyle: 'wavy' },
    { id: 'theo', skin: '#d8ab88', hair: '#4a3528', outfit: '#c48f56', accent: '#f2deb6', pants: '#5c4a3e', shoes: '#453023', dress: false, apron: true, hairStyle: 'tousled' },
    { id: 'mabel', skin: '#f0c6a4', hair: '#8d5336', outfit: '#e09d82', accent: '#fff6e4', pants: '#6e584a', shoes: '#593c2b', dress: true, apron: true, hairStyle: 'bun' },
    { id: 'bram', skin: '#c89b79', hair: '#383032', outfit: '#626f7d', accent: '#d9a468', pants: '#444b54', shoes: '#2d2420', dress: false, apron: true, hairStyle: 'beard' },
    { id: 'pippa', skin: '#f4d3b8', hair: '#b87b48', outfit: '#89b37c', accent: '#fff2cf', pants: '#6c5844', shoes: '#543927', dress: true, apron: true, hairStyle: 'wavy', hat: 'straw' },
    { id: 'arthur', skin: '#e8c4a6', hair: '#e4e0d8', outfit: '#7d8c6e', accent: '#e5d3a8', pants: '#5c4d42', shoes: '#453429', dress: false, apron: false, hairStyle: 'beard', hat: 'straw' },
    { id: 'mae', skin: '#c99374', hair: '#e6dfd5', outfit: '#b87b94', accent: '#f5e2ba', pants: '#6b535f', shoes: '#4d3528', dress: true, apron: true, hairStyle: 'bun' },
    { id: 'kid_leo', skin: '#f0c9ab', hair: '#69422c', outfit: '#e39652', accent: '#fff5d6', pants: '#59748c', shoes: '#473022', dress: false, apron: false, hairStyle: 'tousled' },
    { id: 'kid_maya', skin: '#d6a481', hair: '#2e2524', outfit: '#df7d8f', accent: '#fff6e4', pants: '#7d5f72', shoes: '#4d3528', dress: true, apron: false, hairStyle: 'bun' },
    { id: 'kid_sam', skin: '#f4d3b8', hair: '#b87e42', outfit: '#6cb38d', accent: '#f7e6c4', pants: '#634f42', shoes: '#473224', dress: false, apron: false, hairStyle: 'tousled' },
    { id: 'kid_lily', skin: '#f2ccb2', hair: '#8d5034', outfit: '#86b5c4', accent: '#fff7e6', pants: '#5e707d', shoes: '#473224', dress: true, apron: false, hairStyle: 'wavy' },
  ];

  makeCanvas(512, 14 * 128);
  npcDefs.forEach((npc, r) => {
    ['down', 'up', 'left', 'right'].forEach((dir, c) => drawCharacterCell(c * 128, r * 128, dir, 0, 0, npc));
  });
  snap('sprites/npcs_sheet.png');

  // High-res 256x256 Close-up Bust Portraits Sheet (7 cols x 2 rows = 1792x512)
  makeCanvas(1792, 512);
  npcDefs.forEach((npc, idx) => {
    const col = idx % 7;
    const row = Math.floor(idx / 7);
    const ox = col * 256;
    const oy = row * 256;
    drawRoundedRect(ox + 8, oy + 8, 240, 240, 36, '#fbf0d9', '#8a684b', 5);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ox + 12, oy + 12, 232, 232, 32);
    ctx.clip();
    ctx.translate(ox + 128, oy + 225);
    ctx.scale(3.15, 3.15);
    drawCharacterCell(-64, -76, 'down', 0, 0, npc);
    ctx.restore();
  });
  snap('portraits/portraits_sheet.png');

  // 9. Trees Sheet (1536x256 -> 8 cols x 1 row of 192x256)
  makeCanvas(1536, 256);
  ['oak', 'pine', 'apple', 'maple', 'birch', 'willow', 'winter_spruce', 'stump'].forEach((k, i) => drawTree(i * 192, 0, k));
  snap('sprites/trees_sheet.png');

  // 10. Nature & Props Sheet (1024x384 -> 8 cols x 3 rows of 128x128)
  makeCanvas(1024, 384);
  const cell = (col, row, fn) => { ctx.save(); ctx.translate(col * 128, row * 128); fn(); ctx.restore(); };
  // 0: berry bush, 1: flower bush, 2: hedge, 3: lotus pink, 4: grass small, 5: grass mid, 6: grass tall, 7: forage flower
  cell(0, 0, () => { drawBlob(64, 84, 42, 30, '#5f9154', INK, 3); drawBlob(46, 78, 7, 7, '#c44b6d', INK, 2); drawBlob(78, 86, 7, 7, '#c44b6d', INK, 2); drawBlob(64, 68, 7, 7, '#c44b6d', INK, 2); });
  cell(1, 0, () => { drawBlob(64, 84, 40, 28, '#7aa868', INK, 3); drawBlob(50, 74, 8, 8, '#f5d46e', INK, 2); drawBlob(78, 82, 8, 8, '#f29cb0', INK, 2); });
  cell(2, 0, () => { drawRoundedRect(20, 56, 88, 56, 18, '#588254', INK, 3); });
  cell(3, 0, () => { drawBlob(64, 88, 36, 18, '#629c76', INK, 2.5); drawBlob(64, 70, 20, 16, '#f49eb2', INK, 2.5); drawBlob(64, 64, 10, 10, '#f7d56e', INK, 2); });
  cell(4, 0, () => { for (const x of [52, 64, 76]) { ctx.beginPath(); ctx.moveTo(x, 106); ctx.quadraticCurveTo(x - 4, 84, x + 2, 76); ctx.strokeStyle = '#6c9c58'; ctx.lineWidth = 5; ctx.stroke(); } });
  cell(5, 0, () => { for (const x of [44, 58, 70, 82]) { ctx.beginPath(); ctx.moveTo(x, 108); ctx.quadraticCurveTo(x - 8, 76, x + 4, 58); ctx.strokeStyle = '#5e924c'; ctx.lineWidth = 5.5; ctx.stroke(); } });
  cell(6, 0, () => { for (const x of [40, 54, 66, 80, 90]) { ctx.beginPath(); ctx.moveTo(x, 112); ctx.quadraticCurveTo(x - 10, 62, x + 6, 32); ctx.strokeStyle = '#4f8543'; ctx.lineWidth = 6; ctx.stroke(); } });
  cell(7, 0, () => { drawBlob(64, 86, 18, 12, '#78a863', INK, 2.2); drawBlob(64, 68, 14, 14, '#f7dc6f', INK, 2.5); drawBlob(52, 68, 7, 7, '#fff6dc', INK, 1.8); drawBlob(76, 68, 7, 7, '#fff6dc', INK, 1.8); });

  // Row 1: 0: stone_small, 1: stone_big, 2: boulder, 3: ore_iron, 4: ore_quartz, 5: torch_unlit, 6: torch_lit, 7: festival_lantern
  cell(0, 1, () => drawBlob(64, 92, 22, 16, '#9e978e', INK, 3));
  cell(1, 1, () => drawBlob(64, 86, 34, 24, '#8e877e', INK, 3));
  cell(2, 1, () => { drawBlob(64, 78, 44, 34, '#7d7871', INK, 3.2); drawBlob(52, 66, 16, 10, '#9e978e', null); });
  cell(3, 1, () => { drawBlob(64, 78, 42, 32, '#7a7570', INK, 3.2); drawRoundedRect(42, 62, 18, 14, 4, '#5a6b7c', INK, 2.2); drawRoundedRect(70, 74, 18, 14, 4, '#5a6b7c', INK, 2.2); });
  cell(4, 1, () => { drawBlob(64, 78, 42, 32, '#827c75', INK, 3.2); drawRoundedRect(46, 54, 16, 26, 4, '#9ad8d4', INK, 2.2); drawRoundedRect(70, 62, 14, 22, 4, '#b8ece8', INK, 2.2); });
  cell(5, 1, () => { drawRoundedRect(46, 64, 36, 46, 8, '#756b65', INK, 3); drawRoundedRect(40, 56, 48, 14, 5, '#59504b', INK, 3); });
  cell(6, 1, () => { drawBlob(64, 48, 36, 36, 'rgba(255,200,90,0.4)', null); drawRoundedRect(46, 64, 36, 46, 8, '#756b65', INK, 3); drawBlob(64, 44, 16, 22, '#f07842', INK, 2.4); drawBlob(64, 46, 8, 12, '#ffe885', null); });
  cell(7, 1, () => { drawRoundedRect(60, 48, 8, 68, 3, '#4a3d35', INK, 2.5); drawBlob(64, 36, 22, 24, '#e57c6c', INK, 2.8); drawBlob(64, 36, 12, 14, '#ffe58f', null); });

  // Row 2: 0: campfire_lit, 1: frog, 2: fish, 3: bird, 4: storage_chest, 5: well, 6: shipping_bin, 7: oak_chest
  cell(0, 2, () => { for (const x of [42, 64, 86]) drawBlob(x, 96, 12, 9, '#7a726a', INK, 2.4); drawBlob(64, 70, 20, 24, '#f28044', INK, 2.5); drawBlob(64, 74, 10, 14, '#ffe885', null); });
  cell(1, 2, () => { drawBlob(64, 84, 16, 12, '#7ab868', INK, 2.4); drawBlob(58, 72, 4, 4, '#fff', INK, 1.8); drawBlob(70, 72, 4, 4, '#fff', INK, 1.8); });
  cell(2, 2, () => { drawBlob(64, 68, 22, 12, '#e87e54', INK, 2.4); });
  cell(3, 2, () => { drawBlob(64, 72, 12, 10, '#cf6b58', INK, 2.4); drawBlob(74, 68, 6, 4, '#f2c14e', INK, 1.8); });
  cell(4, 2, () => { drawRoundedRect(26, 48, 76, 56, 10, '#b57b4a', INK, 3); drawRoundedRect(26, 48, 76, 18, 6, '#d19864', INK, 2.8); drawRoundedRect(58, 62, 12, 12, 2, '#f2c14e', INK, 2); });
  cell(5, 2, () => { drawBlob(64, 86, 36, 22, '#999288', INK, 3); drawRoundedRect(32, 34, 64, 22, 6, '#b86858', INK, 3); });
  cell(6, 2, () => { drawRoundedRect(24, 44, 80, 62, 10, '#a36f43', INK, 3); drawRoundedRect(24, 44, 80, 18, 6, '#c48d5d', INK, 3); });
  cell(7, 2, () => { drawRoundedRect(24, 42, 80, 64, 10, '#96633c', INK, 3); drawRoundedRect(56, 62, 16, 14, 3, '#f2c14e', INK, 2.2); });
  snap('sprites/props_nature.png');

  // 11. Animals & 1950s-1980s Vehicles (1024x384 -> 8 cols x 3 rows of 128x128)
  makeCanvas(1024, 384);
  const drawAnimal = (c, r, col, acc, earH, spot) => cell(c, r, () => {
    drawBlob(64, 82, 28, 20, col, INK, 2.8);
    drawBlob(82, 66, 15, 14, col, INK, 2.8);
    drawBlob(86, 52, 5, earH, acc, INK, 2);
    if (spot) drawBlob(56, 80, 9, 7, acc, null);
    drawBlob(86, 64, 3, 3, INK, null);
  });
  drawAnimal(0, 0, '#d4a36a', '#8d5b34', 10, true); // dog
  drawAnimal(1, 0, '#e09d63', '#9c5a2c', 8, true); // cat
  drawAnimal(2, 0, '#f5efe6', '#3d3129', 7, true); // cow
  drawAnimal(3, 0, '#f7e4b6', '#e07258', 5, false); // chicken
  drawAnimal(4, 0, '#ebf2ec', '#e89d42', 5, false); // duck
  drawAnimal(5, 0, '#f7f3eb', '#6e5f54', 7, false); // sheep
  drawAnimal(6, 0, '#e8dfd1', '#9c7858', 11, false); // goat
  drawAnimal(7, 0, '#f2b8bd', '#c77d85', 7, false); // pig
  // Row 1: Vehicles facing Right (cols 0-3) & Left (cols 4-7)
  const drawCar = (col, row, facingL, kind, bodyCol) => cell(col, row, () => {
    ctx.save();
    if (facingL) { ctx.translate(128, 0); ctx.scale(-1, 1); }
    if (kind === 'bicycle') {
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(38, 92, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(90, 92, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = bodyCol; ctx.beginPath(); ctx.moveTo(38, 92); ctx.lineTo(64, 68); ctx.lineTo(82, 68); ctx.lineTo(90, 92); ctx.stroke();
    } else if (kind === 'moto') {
      drawBlob(36, 94, 15, 15, '#3b3532', INK, 3);
      drawBlob(92, 94, 15, 15, '#3b3532', INK, 3);
      drawRoundedRect(38, 66, 52, 22, 9, bodyCol, INK, 3);
      drawBlob(98, 70, 6, 6, '#ffe585', INK, 2);
    } else {
      drawRoundedRect(14, 64, 100, 34, 12, bodyCol, INK, 3.2);
      if (kind === 'coupe') drawRoundedRect(34, 42, 54, 26, 10, '#fff7e6', INK, 3);
      else drawRoundedRect(54, 42, 42, 26, 8, bodyCol, INK, 3);
      drawBlob(36, 100, 14, 14, '#3b3532', INK, 3);
      drawBlob(92, 100, 14, 14, '#3b3532', INK, 3);
      drawBlob(112, 78, 6, 6, '#ffe585', INK, 2);
    }
    ctx.restore();
  });
  drawCar(0, 1, false, 'coupe', '#72b8a8');
  drawCar(1, 1, false, 'pickup', '#d97662');
  drawCar(2, 1, false, 'moto', '#e0a94c');
  drawCar(3, 1, false, 'bicycle', '#6ca3c4');
  drawCar(4, 1, true, 'coupe', '#72b8a8');
  drawCar(5, 1, true, 'pickup', '#d97662');
  drawCar(6, 1, true, 'moto', '#e0a94c');
  drawCar(7, 1, true, 'bicycle', '#6ca3c4');
  snap('sprites/animals_vehicles.png');

  // 12. Buildings Sheet 1536x1024
  makeCanvas(1536, 1024);
  drawHouse(0, 0, 384, 384, '#de7a6a', '#f7ecda', true, 'FARMHOUSE');
  drawHouse(384, 0, 384, 384, '#67bfa4', '#fff5e2', false, 'GENERAL STORE');
  drawHouse(768, 0, 384, 384, '#e0936d', '#fdf2dc', true, 'BAKERY');
  drawHouse(1152, 0, 384, 384, '#c48f56', '#f2e2c6', true, 'CARPENTRY');
  drawHouse(0, 384, 384, 384, '#5e6b78', '#dcd5ca', true, 'BLACKSMITH', 'forge');
  drawHouse(384, 384, 384, 384, '#9b7da8', '#f7ead6', true, 'IVY COTTAGE');
  drawHouse(768, 384, 384, 384, '#913c32', '#d46a5a', false, 'RED BARN', 'barn');
  drawHouse(1152, 384, 384, 384, '#9ec9d6', '#dff2f7', false, 'GREENHOUSE', 'greenhouse');
  // Small structures row at y=768 (192x256 each x 8 cols)
  drawHouse(0, 768, 192, 256, '#c48a54', '#f0dec0', false, 'COOP');
  drawHouse(192, 768, 192, 256, '#82a88c', '#e6d8be', false, 'SHED');
  drawHouse(384, 768, 192, 256, '#7a757c', '#c7bfb5', false, 'GRINDER', 'grinder');
  drawHouse(576, 768, 192, 256, '#e08972', '#f7e6c4', false, 'GAZEBO', 'gazebo');
  snap('sprites/buildings_sheet.png');

  // 13. 6 Full Painted 1280x768 Interior Rooms + Furniture Atlas
  const paintRoom = (file, wallCol, floorCol, label, accent) => {
    makeCanvas(1280, 768);
    drawRoundedRect(0, 0, 1280, 768, 0, wallCol, INK, 6);
    drawRoundedRect(40, 180, 1200, 548, 18, floorCol, INK, 5);
    // Hardwood floorboards
    ctx.strokeStyle = 'rgba(52,39,32,0.16)'; ctx.lineWidth = 2;
    for (let y = 220; y < 720; y += 44) { ctx.beginPath(); ctx.moveTo(42, y); ctx.lineTo(1238, y); ctx.stroke(); }
    // Windows
    for (const wx of [180, 960]) drawRoundedRect(wx, 44, 140, 96, 12, '#d8eff8', INK, 4);
    // Hearth / Counter header
    drawRoundedRect(520, 26, 240, 148, 16, accent, INK, 4);
    drawRoundedRect(590, 96, 100, 76, 24, '#f0864a', INK, 3);
    // Exit Doormat
    drawRoundedRect(540, 668, 200, 62, 12, '#d97662', INK, 4);
    ctx.fillStyle = '#fffaf0'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('EXIT DOOR', 640, 706);
    ctx.fillStyle = INK; ctx.font = 'bold 24px sans-serif';
    ctx.fillText(label, 640, 64);
    snap(file);
  };
  paintRoom('interiors/farmhouse.png', '#f5e7ce', '#c99b6a', 'YOUR FARMHOUSE', '#c47963');
  paintRoom('interiors/general_store.png', '#e3efd9', '#cfa878', 'CLOVER GENERAL STORE (MIRA & NORA)', '#67bfa4');
  paintRoom('interiors/bakery.png', '#f7dfd4', '#d4a678', 'HONEYCRUST BAKERY (MABEL)', '#e0936d');
  paintRoom('interiors/carpenter.png', '#efe0c2', '#b88656', "THEO'S CARPENTRY WORKSHOP", '#a87449');
  paintRoom('interiors/blacksmith.png', '#dbd4cc', '#8f8882', 'EMBER BLACKSMITH (BRAM)', '#626f7d');
  paintRoom('interiors/mae_cottage.png', '#eadfeb', '#c29b76', "AUNT MAE'S IVY COTTAGE", '#b87b94');

  // Furniture Atlas 768x256 (6 cols x 2 rows of 128x128)
  makeCanvas(768, 256);
  const fCell = (c, r, col, acc, text) => cell(c, r, () => {
    drawRoundedRect(16, 28, 96, 76, 12, col, INK, 3);
    drawRoundedRect(24, 36, 80, 26, 8, acc, INK, 2.2);
    ctx.fillStyle = INK; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(text, 64, 90);
  });
  fCell(0, 0, '#e58d7e', '#fff7e6', 'BED');
  fCell(1, 0, '#b57b4a', '#d9a46d', 'TABLE');
  fCell(2, 0, '#c48f56', '#ebd1a7', 'CHAIR');
  fCell(3, 0, '#8d5b34', '#d19864', 'WARDROBE');
  fCell(4, 0, '#9c6b42', '#7cb394', 'BOOKS');
  fCell(5, 0, '#e2988d', '#f5dec2', 'SOFA');
  fCell(0, 1, '#e8c468', '#c96f5b', 'RUG');
  fCell(1, 1, '#f7d972', '#a87449', 'LAMP');
  fCell(2, 1, '#8c5638', '#f2d9a2', 'RADIO');
  fCell(3, 1, '#6ea362', '#c97654', 'PLANT');
  fCell(4, 1, '#a36f43', '#f2c14e', 'CHEST');
  fCell(5, 1, '#58626e', '#f0864a', 'STOVE');
  snap('interiors/furniture_atlas.png');

  return files;
}

window.__RUN__ = () => generateAll();
</script>
</body>
</html>`;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    width: 2048,
    height: 2048,
    webPreferences: { offscreen: true },
  });
  const htmlPath = path.join(OUT_ROOT, '_gen.html');
  fs.writeFileSync(htmlPath, HTML);
  await win.loadFile(htmlPath);
  const files = await win.webContents.executeJavaScript('window.__RUN__()');
  for (const [rel, dataUrl] of Object.entries(files)) {
    const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    const outPath = path.join(OUT_ROOT, rel);
    fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
    log(`Generated PNG: ${rel} (${Buffer.from(b64, 'base64').length} bytes)`);
  }
  fs.rmSync(htmlPath, { force: true });
  log('DONE');
  app.exit(0);
  process.exit(0);
});
