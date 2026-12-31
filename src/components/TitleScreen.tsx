import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { audioEngine } from '../game/systems/audioEngine';
import { formatKeyCode } from '../game/systems/controls';
import { KeyBindings } from '../game/types';
import {
  drawFoliageScribbles,
  drawGrassTuft,
  drawLampPost,
  SKETCH_INK,
  strokeSketch,
  traceWobblyEllipse,
  traceWobblyPoly,
  traceWobblyRect,
} from '../game/art/inkPrimitives';
import { TitleLogoSvg } from './Icons';

interface TitleScreenProps {
  hasSave: boolean;
  modalOpen: boolean;
  keybindings: KeyBindings;
  onNewGame: () => void;
  onContinue: () => void;
  onFreeExplore: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  onExitApp?: () => void;
}

/**
 * Full-screen live animated Cozy Grove-inspired hand-inked countryside backdrop
 * with rolling watercolor hills, crooked smoking cottage, river, swaying trees,
 * drifting clouds, birds, butterflies, and floating blossom petals.
 */
function AnimatedIllustratedBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let staticLayer = document.createElement('canvas');
    let staticCtx = staticLayer.getContext('2d')!;
    let treeSprites: { canvas: HTMLCanvasElement; x: number; y: number; ax: number; ay: number; s: number; phase: number; amp: number }[] = [];
    let viewW = 1280;
    let viewH = 720;
    let cotX = 0;
    let cotY = 0;
    let cotScale = 1;

    const bakeTreeSprite = (kind: 'pine' | 'blossom' | 'oak', seed: number) => {
      const c = document.createElement('canvas');
      c.width = 140;
      c.height = 156;
      const g = c.getContext('2d')!;
      g.translate(70, 144);

      // Trunk
      g.fillStyle = '#8b664b';
      traceWobblyPoly(g, [[-8, 0], [-5, -42], [5, -42], [9, 0]], 1.2, seed);
      g.fill();
      strokeSketch(g, SKETCH_INK, 2.0, false);

      if (kind === 'pine') {
        const layers: [number, number, number][] = [
          [-118, 28, 44],
          [-86, 40, 44],
          [-56, 50, 40],
        ];
        layers.forEach(([ty, hw, hh], i) => {
          g.fillStyle = '#75946d';
          traceWobblyPoly(g, [[0, ty], [hw, ty + hh], [0, ty + hh + 5], [-hw, ty + hh]], 2.0, seed + i * 19);
          g.fill();
          g.save();
          g.clip();
          g.fillStyle = '#b6caa0';
          g.beginPath();
          g.arc(-hw * 0.3, ty + hh * 0.35, hw * 0.6, 0, Math.PI * 2);
          g.fill();
          drawFoliageScribbles(g, 0, ty + hh * 0.62, hw * 0.78, hh * 0.4, 14, 'rgba(47,36,30,0.26)', 'rgba(255,252,240,0.45)', seed + 90 + i * 13);
          g.restore();
          traceWobblyPoly(g, [[0, ty], [hw, ty + hh], [0, ty + hh + 5], [-hw, ty + hh]], 2.0, seed + i * 19);
          strokeSketch(g, SKETCH_INK, 2.0, true);
        });
      } else {
        const fill = kind === 'blossom' ? '#efb4be' : '#9cb883';
        const hi = kind === 'blossom' ? '#fce4e8' : '#d8e6bc';
        g.fillStyle = fill;
        traceWobblyEllipse(g, 0, -76, 48, 38, 0.14, seed + 7, 18);
        g.fill();
        g.save();
        g.clip();
        g.fillStyle = hi;
        g.beginPath();
        g.arc(-18, -94, 34, 0, Math.PI * 2);
        g.fill();
        drawFoliageScribbles(g, 0, -76, 42, 32, 26, 'rgba(47,36,30,0.25)', 'rgba(255,252,240,0.52)', seed);
        g.restore();
        traceWobblyEllipse(g, 0, -76, 48, 38, 0.14, seed + 7, 18);
        strokeSketch(g, SKETCH_INK, 2.1, true);
      }
      return c;
    };

    const cachedTrees = {
      blossomA: bakeTreeSprite('blossom', 101),
      pineA: bakeTreeSprite('pine', 202),
      oakA: bakeTreeSprite('oak', 303),
      blossomB: bakeTreeSprite('blossom', 404),
      pineB: bakeTreeSprite('pine', 505),
    };

    const bakeStaticLayer = (w: number, h: number, dpr: number) => {
      staticLayer.width = Math.max(1, Math.floor(w * dpr));
      staticLayer.height = Math.max(1, Math.floor(h * dpr));
      staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Warm cream-to-mint pastel watercolor sky wash
      const sky = staticCtx.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, '#eef1df');
      sky.addColorStop(0.55, '#f7f0df');
      sky.addColorStop(1, '#fbe6cf');
      staticCtx.fillStyle = sky;
      staticCtx.fillRect(0, 0, w, h);

      // Soft warm morning sun halo behind hills
      const sunX = w * 0.72;
      const sunY = h * 0.28;
      const sunGrad = staticCtx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 220);
      sunGrad.addColorStop(0, 'rgba(255, 232, 162, 0.85)');
      sunGrad.addColorStop(0.4, 'rgba(255, 220, 148, 0.28)');
      sunGrad.addColorStop(1, 'rgba(255, 220, 148, 0)');
      staticCtx.fillStyle = sunGrad;
      staticCtx.beginPath();
      staticCtx.arc(sunX, sunY, 220, 0, Math.PI * 2);
      staticCtx.fill();

      // Sun disc
      staticCtx.fillStyle = '#fce39a';
      traceWobblyEllipse(staticCtx, sunX, sunY, 34, 33, 0.05, 51, 14);
      staticCtx.fill();
      strokeSketch(staticCtx, 'rgba(130, 96, 62, 0.3)', 1.5, false);

      // 2. Rolling watercolor hills (back to front)
      const drawHill = (yFrac: number, amp: number, freq: number, phase: number, fill: string, strokeCol: string) => {
        staticCtx.fillStyle = fill;
        staticCtx.beginPath();
        staticCtx.moveTo(-10, h + 10);
        for (let x = -10; x <= w + 20; x += 28) {
          const y = h * yFrac + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.5 + phase) * (amp * 0.45);
          staticCtx.lineTo(x, y);
        }
        staticCtx.lineTo(w + 20, h + 10);
        staticCtx.closePath();
        staticCtx.fill();
        staticCtx.strokeStyle = strokeCol;
        staticCtx.lineWidth = 1.9;
        staticCtx.stroke();
      };

      drawHill(0.54, 24, 0.004, 0.4, '#d3dec2', 'rgba(65, 58, 44, 0.28)');
      drawHill(0.61, 20, 0.0052, 2.0, '#bacb9a', 'rgba(62, 54, 40, 0.34)');
      drawHill(0.69, 16, 0.0044, 3.6, '#d9d8ab', 'rgba(58, 48, 36, 0.38)');

      // 3. Winding sparkling watercolor river tucked naturally behind hills
      staticCtx.fillStyle = '#89c0be';
      staticCtx.beginPath();
      staticCtx.moveTo(w * 0.59, h * 0.65);
      staticCtx.bezierCurveTo(w * 0.48, h * 0.72, w * 0.70, h * 0.84, w * 0.50, h + 10);
      staticCtx.lineTo(w * 0.66, h + 10);
      staticCtx.bezierCurveTo(w * 0.85, h * 0.84, w * 0.58, h * 0.72, w * 0.64, h * 0.65);
      staticCtx.closePath();
      staticCtx.fill();
      staticCtx.strokeStyle = 'rgba(47, 36, 30, 0.45)';
      staticCtx.lineWidth = 1.7;
      staticCtx.stroke();

      // Re-cap the river head softly behind a curved mossy hill mound (no stray arc line)
      staticCtx.fillStyle = '#bacb9a';
      staticCtx.beginPath();
      staticCtx.ellipse(w * 0.60, h * 0.642, w * 0.14, h * 0.042, -0.05, 0, Math.PI * 2);
      staticCtx.fill();

      // 4. Crooked Cozy Grove cottage perched on right sunlit meadow hill
      cotX = w * 0.72;
      cotY = h * 0.66;
      cotScale = Math.max(0.75, Math.min(1.18, w / 1280));
      staticCtx.save();
      staticCtx.translate(cotX, cotY);
      staticCtx.scale(cotScale, cotScale);

      // Stepping stones curving toward the river
      staticCtx.fillStyle = '#ebd7bd';
      [[-24, 24, 12, 5.5], [-46, 36, 10, 4.8], [-64, 52, 13, 5.5], [-86, 66, 11, 5]].forEach(([sx, sy, rx, ry], i) => {
        traceWobblyEllipse(staticCtx, sx, sy, rx, ry, 0.14, 70 + i * 5, 10);
        staticCtx.fill();
        strokeSketch(staticCtx, 'rgba(62,48,38,0.38)', 1.1, false);
      });

      // Tiny wooden fence beside cottage
      staticCtx.fillStyle = '#b98f68';
      traceWobblyRect(staticCtx, 68, -14, 56, 5, 0.6, 81);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 1.3, false);
      traceWobblyRect(staticCtx, 68, -3, 56, 5, 0.6, 82);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 1.3, false);
      [74, 94, 114].forEach((fx, i) => {
        traceWobblyRect(staticCtx, fx, -22, 6, 30, 0.6, 84 + i);
        staticCtx.fill();
        strokeSketch(staticCtx, SKETCH_INK, 1.3, false);
      });

      // Cottage shadow
      staticCtx.fillStyle = 'rgba(47, 36, 30, 0.18)';
      traceWobblyEllipse(staticCtx, 0, 12, 92, 16, 0.06, 9, 14);
      staticCtx.fill();

      // Stone chimney
      staticCtx.fillStyle = '#c4b4a2';
      traceWobblyPoly(staticCtx, [[26, -122], [46, -125], [44, -76], [24, -76]], 1.2, 4);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 2.1, false);

      // Walls
      staticCtx.fillStyle = '#f8edda';
      traceWobblyRect(staticCtx, -64, -70, 128, 82, 1.4, 7);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 2.3, true);

      // Timber corner trim & subtle stone base
      staticCtx.fillStyle = '#b8aa96';
      traceWobblyRect(staticCtx, -65, 2, 130, 11, 0.9, 17);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 1.5, false);

      // Crooked mossy-sage roof with shingle sketch lines
      staticCtx.fillStyle = '#7fa18b';
      traceWobblyPoly(staticCtx, [[-82, -62], [-42, -118], [48, -112], [84, -66]], 1.8, 12);
      staticCtx.fill();
      staticCtx.strokeStyle = 'rgba(44, 58, 48, 0.28)';
      staticCtx.lineWidth = 1.4;
      [-98, -82].forEach((ry) => {
        staticCtx.beginPath();
        staticCtx.moveTo(-58, ry + 4);
        staticCtx.lineTo(58, ry + 6);
        staticCtx.stroke();
      });
      traceWobblyPoly(staticCtx, [[-82, -62], [-42, -118], [48, -112], [84, -66]], 1.8, 12);
      strokeSketch(staticCtx, SKETCH_INK, 2.4, true);

      // Cute roof dormer gable
      staticCtx.fillStyle = '#f8edda';
      traceWobblyRect(staticCtx, -18, -104, 36, 26, 0.9, 25);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 1.7, false);
      staticCtx.fillStyle = '#6f907a';
      traceWobblyPoly(staticCtx, [[-24, -99], [0, -120], [24, -99]], 1.0, 26);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 1.8, false);
      staticCtx.fillStyle = '#ffe08a';
      traceWobblyRect(staticCtx, -7, -96, 14, 12, 0.5, 27);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 1.4, false);

      // Glowing amber arched door & round cozy windows with flower boxes
      staticCtx.fillStyle = '#a36b48';
      staticCtx.beginPath();
      staticCtx.roundRect(-16, -28, 32, 40, [16, 16, 0, 0]);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 2.0, false);
      staticCtx.fillStyle = '#f2ca65';
      staticCtx.beginPath();
      staticCtx.arc(8, -8, 2.6, 0, Math.PI * 2);
      staticCtx.fill();

      staticCtx.fillStyle = '#ffe08a';
      traceWobblyEllipse(staticCtx, -38, -32, 12, 12, 0.05, 19, 12);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 1.8, false);
      traceWobblyEllipse(staticCtx, 38, -32, 12, 12, 0.05, 21, 12);
      staticCtx.fill();
      strokeSketch(staticCtx, SKETCH_INK, 1.8, false);

      // Window flower boxes
      [-38, 38].forEach((wx, idx) => {
        staticCtx.fillStyle = '#b48258';
        traceWobblyRect(staticCtx, wx - 14, -20, 28, 8, 0.7, 91 + idx);
        staticCtx.fill();
        strokeSketch(staticCtx, SKETCH_INK, 1.2, false);
        ['#eb9488', '#f5cb62', '#ffffff'].forEach((fc, j) => {
          staticCtx.fillStyle = fc;
          staticCtx.beginPath();
          staticCtx.arc(wx - 8 + j * 8, -21, 3.2, 0, Math.PI * 2);
          staticCtx.fill();
          strokeSketch(staticCtx, SKETCH_INK, 0.8, false);
        });
      });

      // Porch wrought-iron lamp post base
      drawLampPost(staticCtx, -78, 14, 0.95, 0.42);
      staticCtx.restore();

      // 5. Foreground warm meadow wash fading cleanly into grass tufts & clustered wildflowers
      const fg = staticCtx.createLinearGradient(0, h * 0.78, 0, h);
      fg.addColorStop(0, 'rgba(202, 208, 146, 0.0)');
      fg.addColorStop(1, 'rgba(176, 192, 122, 0.68)');
      staticCtx.fillStyle = fg;
      staticCtx.fillRect(0, h * 0.78, w, h * 0.22);

      for (let i = 0; i < 42; i++) {
        const gx = (((i * 197) % 1000) / 1000) * w;
        const gy = h * (0.76 + ((i * 53) % 22) / 100);
        drawGrassTuft(staticCtx, gx, gy, 1.0, 'rgba(54, 48, 36, 0.45)', i * 17);
        if (i % 3 === 0) {
          const fCol = i % 6 === 0 ? '#f7d16c' : i % 9 === 0 ? '#e99aa6' : '#fff7e6';
          staticCtx.fillStyle = fCol;
          staticCtx.beginPath();
          staticCtx.arc(gx + 5, gy - 4, 3.1, 0, Math.PI * 2);
          staticCtx.arc(gx + 11, gy - 2, 2.5, 0, Math.PI * 2);
          staticCtx.fill();
          staticCtx.strokeStyle = 'rgba(47,36,30,0.38)';
          staticCtx.lineWidth = 0.8;
          staticCtx.stroke();
        }
      }

      treeSprites = [
        { canvas: cachedTrees.blossomA, x: w * 0.56, y: h * 0.65, ax: 70, ay: 144, s: 0.95 * cotScale, phase: 0, amp: 0.02 },
        { canvas: cachedTrees.pineA, x: w * 0.87, y: h * 0.67, ax: 70, ay: 144, s: 1.08 * cotScale, phase: 1.4, amp: 0.024 },
        { canvas: cachedTrees.oakA, x: w * 0.94, y: h * 0.72, ax: 70, ay: 144, s: 0.98 * cotScale, phase: 3.1, amp: 0.02 },
        { canvas: cachedTrees.blossomB, x: w * 0.04, y: h * 0.74, ax: 70, ay: 144, s: 1.05 * cotScale, phase: 1.9, amp: 0.022 },
        { canvas: cachedTrees.pineB, x: w * 0.42, y: h * 0.68, ax: 70, ay: 144, s: 0.72 * cotScale, phase: 0.7, amp: 0.018 },
      ];
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bakeStaticLayer(viewW, viewH, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const petals = Array.from({ length: 22 }, (_, i) => ({
      x: (i * 173) % 1600,
      y: (i * 97) % 900,
      vx: -14 - (i % 4) * 6,
      vy: 16 + (i % 3) * 8,
      r: 3 + (i % 3) * 1.4,
      color: i % 3 === 0 ? '#f7c8d0' : i % 3 === 1 ? '#fff4d4' : '#f0b286',
      phase: i * 0.8,
    }));

    const clouds = [
      { x: 180, y: 110, s: 1.05, spd: 8 },
      { x: 690, y: 84, s: 0.85, spd: 6 },
      { x: 1120, y: 132, s: 1.2, spd: 7.2 },
    ];

    const birds = [
      { x: 400, y: 190, spd: 28, phase: 0 },
      { x: 920, y: 155, spd: 22, phase: 1.8 },
      { x: 1240, y: 220, spd: 25, phase: 3.1 },
    ];

    const butterflies = [
      { bx: 0.62, by: 0.72, col: '#fff2a6', phase: 0.2 },
      { bx: 0.78, by: 0.66, col: '#f5b8c8', phase: 1.9 },
      { bx: 0.48, by: 0.78, col: '#a8e0d8', phase: 3.4 },
    ];

    let raf = 0;
    const t0 = performance.now();
    let lastDraw = 0;

    const frame = (now: number) => {
      if (lastDraw !== 0 && now - lastDraw < 40) {
        raf = requestAnimationFrame(frame);
        return;
      }
      lastDraw = now;
      const w = viewW;
      const h = viewH;
      const t = (now - t0) / 1000;

      // Blit pre-baked static illustrated countryside
      ctx.drawImage(staticLayer, 0, 0, w, h);

      // Drifting puffy hand-inked pastel clouds
      clouds.forEach((cl) => {
        const cx = ((cl.x + t * cl.spd) % (w + 260)) - 130;
        ctx.save();
        ctx.translate(cx, cl.y);
        ctx.scale(cl.s, cl.s);
        ctx.fillStyle = 'rgba(255, 252, 244, 0.9)';
        ctx.strokeStyle = 'rgba(92, 76, 64, 0.24)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-48, 12);
        ctx.bezierCurveTo(-60, 12, -58, -12, -32, -10);
        ctx.bezierCurveTo(-24, -30, 8, -32, 16, -12);
        ctx.bezierCurveTo(32, -22, 54, -10, 48, 8);
        ctx.bezierCurveTo(56, 14, 46, 16, 36, 16);
        ctx.lineTo(-40, 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Distant soaring ink songbirds
      ctx.strokeStyle = 'rgba(54, 42, 34, 0.55)';
      ctx.lineWidth = 1.8;
      birds.forEach((b) => {
        const bx = ((b.x + t * b.spd) % (w + 160)) - 80;
        const by = b.y + Math.sin(t * 1.4 + b.phase) * 12;
        const flap = Math.sin(t * 6.5 + b.phase) * 4;
        ctx.beginPath();
        ctx.moveTo(bx - 8, by + flap);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + 8, by + flap);
        ctx.stroke();
      });

      // Animated white water shimmer strokes
      ctx.strokeStyle = 'rgba(255, 252, 242, 0.6)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 6; i++) {
        const wy = h * (0.72 + i * 0.045);
        const wx = w * (0.59 + Math.sin(t * 0.9 + i * 1.1) * 0.025 + (i % 2) * 0.04);
        ctx.beginPath();
        ctx.moveTo(wx - 14, wy);
        ctx.quadraticCurveTo(wx, wy - 3, wx + 14, wy);
        ctx.stroke();
      }

      // Rising chimney smoke curls
      ctx.save();
      ctx.translate(cotX, cotY);
      ctx.scale(cotScale, cotScale);
      for (let i = 0; i < 4; i++) {
        const age = ((t * 0.6 + i * 0.35) % 1.6) / 1.6;
        const sx = 34 + age * 28 + Math.sin(age * 6 + i) * 6;
        const sy = -124 - age * 66;
        ctx.fillStyle = `rgba(255, 250, 238, ${(1 - age) * 0.68})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 8 + age * 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Gentle pulsing amber porch lantern halo
      const lx = cotX - 78 * cotScale;
      const ly = cotY - 40 * cotScale;
      const pulse = 0.22 + Math.sin(t * 2.4) * 0.06;
      ctx.fillStyle = `rgba(255, 224, 138, ${pulse})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 28 * cotScale, 0, Math.PI * 2);
      ctx.fill();

      // Swaying pre-baked hand-inked trees
      for (const tr of treeSprites) {
        ctx.save();
        ctx.translate(tr.x, tr.y);
        ctx.rotate(Math.sin(t * 1.05 + tr.phase) * tr.amp);
        ctx.scale(tr.s, tr.s);
        ctx.drawImage(tr.canvas, -tr.ax, -tr.ay);
        ctx.restore();
      }

      // Fluttering pastel butterflies
      butterflies.forEach((bf) => {
        const bx = bf.bx * w + Math.sin(t * 1.1 + bf.phase) * 34;
        const by = bf.by * h + Math.cos(t * 1.7 + bf.phase) * 18;
        const wing = 4 + Math.abs(Math.sin(t * 8 + bf.phase)) * 3.5;
        ctx.fillStyle = bf.col;
        ctx.strokeStyle = SKETCH_INK;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(bx - wing * 0.6, by, wing * 0.65, wing * 0.45, -0.4, 0, Math.PI * 2);
        ctx.ellipse(bx + wing * 0.6, by, wing * 0.65, wing * 0.45, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Gentle drifting blossom petals
      petals.forEach((p) => {
        p.x += p.vx * 0.016;
        p.y += p.vy * 0.016;
        if (p.x < -20) p.x = w + 20;
        if (p.y > h + 20) p.y = -20;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(p.x + Math.sin(t * 2 + p.phase) * 10, p.y, p.r, p.r * 0.65, t + p.phase, 0, Math.PI * 2);
        ctx.fill();
      });

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />;
}

export function TitleScreen({
  hasSave,
  modalOpen,
  keybindings,
  onNewGame,
  onContinue,
  onFreeExplore,
  onOpenSettings,
  onOpenCredits,
  onExitApp,
}: TitleScreenProps) {
  const [exitHint, setExitHint] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        audioEngine.unlock();
        audioEngine.playSfx('open');
        onNewGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, onNewGame]);

  const handleClick = (fn: () => void, sfx: 'open' | 'ui' = 'open') => {
    audioEngine.unlock();
    audioEngine.playSfx(sfx);
    fn();
  };

  const canDirectExit = Boolean(onExitApp) && (Capacitor.isNativePlatform() || Boolean((window as unknown as { desktopApi?: { quit?: () => void } }).desktopApi?.quit));
  const moveKeysLabel = `${formatKeyCode(keybindings.moveUp)}${formatKeyCode(keybindings.moveLeft)}${formatKeyCode(keybindings.moveDown)}${formatKeyCode(keybindings.moveRight)}`;

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#f4ecda]">
      <AnimatedIllustratedBackdrop />

      {/* Subtle left sunlit parchment scrim for crisp logo & button legibility */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(100deg, rgba(250,244,230,0.82) 0%, rgba(250,244,230,0.44) 38%, rgba(250,244,230,0) 64%)',
        }}
      />

      {/* Main focal lockup anchored cleanly on calm left side, centered under logo crest */}
      <div className="relative z-10 flex flex-1 items-center px-6 sm:px-14 lg:px-20">
        <div className="flex w-full max-w-[460px] flex-col items-center animate-gentle-in">
          <div className="w-full max-w-[460px] animate-float-slow">
            <TitleLogoSvg className="w-full h-auto" />
          </div>

          <div className="mt-4 flex w-full max-w-[290px] flex-col items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              onMouseEnter={() => audioEngine.playSfx('hover')}
              onClick={() => handleClick(onNewGame)}
              className="storybook-btn-primary w-full cursor-pointer rounded-2xl px-7 py-3.5 text-lg font-bold tracking-wide whitespace-nowrap"
            >
              New Game
            </button>

            {hasSave && (
              <button
                type="button"
                onMouseEnter={() => audioEngine.playSfx('hover')}
                onClick={() => handleClick(onContinue)}
                className="cg-btn-sage w-full cursor-pointer rounded-2xl px-6 py-3 text-base font-bold whitespace-nowrap"
              >
                Continue Journey
              </button>
            )}

            <button
              type="button"
              onMouseEnter={() => audioEngine.playSfx('hover')}
              onClick={() => handleClick(onFreeExplore)}
              className="storybook-btn w-full cursor-pointer rounded-2xl px-6 py-2.5 text-sm font-bold whitespace-nowrap"
            >
              Free Exploration
            </button>

            <div className="mt-1.5 flex items-center justify-center gap-6 px-1 text-sm font-bold text-[#4a392f]">
              <button
                type="button"
                onMouseEnter={() => audioEngine.playSfx('hover')}
                onClick={() => handleClick(onOpenSettings, 'ui')}
                className="cursor-pointer underline decoration-[#5cb398] decoration-2 underline-offset-4 hover:text-[#2a1f19] whitespace-nowrap"
              >
                Settings
              </button>
              <button
                type="button"
                onMouseEnter={() => audioEngine.playSfx('hover')}
                onClick={() => handleClick(onOpenCredits, 'ui')}
                className="cursor-pointer underline decoration-[#e58d7e] decoration-2 underline-offset-4 hover:text-[#2a1f19] whitespace-nowrap"
              >
                Credits
              </button>
              <button
                type="button"
                onMouseEnter={() => audioEngine.playSfx('hover')}
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.playSfx('ui');
                  if (canDirectExit && onExitApp) {
                    onExitApp();
                  } else {
                    setExitHint(true);
                    window.setTimeout(() => setExitHint(false), 3200);
                  }
                }}
                className="cursor-pointer underline decoration-[#8a755e]/60 decoration-2 underline-offset-4 hover:text-[#2a1f19] whitespace-nowrap"
              >
                Exit
              </button>
            </div>

            {exitHint && (
              <div className="storybook-hud animate-gentle-in rounded-xl px-3.5 py-2 text-xs font-semibold text-[#4a392f]">
                Your farm saves locally — simply close this window anytime to exit safely.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Flat borderless bottom control-hint & studio credit line */}
      <div className="relative z-10 flex items-center justify-between px-6 sm:px-14 lg:px-20 pb-4 text-xs font-semibold text-[#3b2e26]">
        <span>
          {moveKeysLabel} Move · {formatKeyCode(keybindings.useTool)} Tool/Torch · {formatKeyCode(keybindings.interact)} Interact/House · {formatKeyCode(keybindings.pet)} Pet · 1-9 Tools · {formatKeyCode(keybindings.map)} Map
        </span>
        <span className="hidden sm:inline opacity-85">Created by Asif · Cozy Grove Edition · 100% Offline</span>
      </div>
    </div>
  );
}
