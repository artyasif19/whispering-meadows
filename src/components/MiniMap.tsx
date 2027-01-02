import React, { useEffect, useRef } from 'react';
import { createWorldLayout, MAP_HEIGHT, MAP_WIDTH } from '../game/data/worldData';
import { LocationMode, MiniMapEntityDot, Season } from '../game/types';

interface MiniMapProps {
  season: Season;
  location: LocationMode;
  playerX: number;
  playerY: number;
  facing: string;
  dots: MiniMapEntityDot[];
  compact?: boolean;
  onClick: () => void;
}

const WORLD_LAYOUT = createWorldLayout();

export function MiniMap({
  season,
  location,
  playerX,
  playerY,
  dots,
  compact = false,
  onClick,
}: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const w = compact ? 104 : 138;
  const h = compact ? 78 : 104;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sx = w / MAP_WIDTH;
    const sy = h / MAP_HEIGHT;

    // Seasonal parchment terrain ground
    ctx.fillStyle = season === 'Winter' ? '#e6eef4' : '#e4cf9b';
    ctx.fillRect(0, 0, w, h);

    // Draw map tiles cleanly scaled down
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const t = WORLD_LAYOUT.tiles[y][x];
        let fill: string | null = null;
        if (t === 'water' || t === 'deep_water' || t === 'waterfall') {
          fill = '#6ca9bd';
        } else if (t === 'bridge') {
          fill = '#b88652';
        } else if (t === 'road') {
          fill = '#d9c6ab';
        } else if (t === 'cobble' || t === 'path') {
          fill = '#e6d3b3';
        } else if (t === 'forest_floor') {
          fill = season === 'Winter' ? '#bdd2d9' : '#96b57e';
        } else if (t === 'mountain_floor' || t === 'cliff') {
          fill = t === 'cliff' ? '#8c8379' : season === 'Winter' ? '#cfd7e2' : '#c4b89f';
        }
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fillRect(x * sx, y * sy, sx + 0.6, sy + 0.6);
        }
      }
    }

    // Pink Lotus pond hint
    ctx.fillStyle = '#f29cb0';
    for (const lp of WORLD_LAYOUT.lotusPositions) {
      ctx.beginPath();
      ctx.arc(lp.x * sx, lp.y * sy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Buildings in Stardew-style blocks
    for (const b of WORLD_LAYOUT.buildings) {
      ctx.fillStyle =
        b.id === 'farmhouse'
          ? '#df7d6e'
          : b.id === 'barn'
            ? '#cc685a'
            : b.id === 'grinder_mill'
              ? '#8f8b92'
              : '#9c7858';
      ctx.fillRect(b.tileX * sx, b.tileY * sy, Math.max(2, b.tileW * sx), Math.max(2, b.tileH * sy));
    }

    // Live dots (Torches, NPCs, Kids, Moving 1950s Vehicles)
    for (const d of dots) {
      if (d.kind === 'torch_unlit') continue;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x * sx, d.y * sy, d.kind === 'vehicle' ? 2.1 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player pulse beacon
    const indoorBeacon: Record<Exclude<LocationMode, 'world'>, [number, number]> = {
      farmhouse: [11.5, 14.0],
      general_store: [41.6, 20.6],
      bakery: [51.6, 20.6],
      blacksmith: [55.4, 27.6],
      carpenter: [55.5, 32.6],
      mae_cottage: [41.8, 38.8],
    };
    const [bx, by] = location === 'world' ? [playerX, playerY] : indoorBeacon[location];
    const px = bx * sx;
    const py = by * sy;
    ctx.fillStyle = '#e55c4c';
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }, [season, location, playerX, playerY, dots, w, h]);

  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onClick();
      }}
      title="Open Stardew-Style Valley Map (M)"
      aria-label="Open Mini-Map"
      className="pointer-events-auto storybook-hud group relative cursor-pointer overflow-hidden rounded-2xl p-1 transition-transform hover:scale-[1.03]"
    >
      <canvas
        ref={canvasRef}
        width={w}
        height={h}
        className="block rounded-xl border border-[#8a755e]/50"
      />
      <span className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-[#342720]/75 px-2 py-0.5 text-[8px] font-bold tracking-wide text-[#fffaf0] whitespace-nowrap">
        {location === 'world' ? 'Valley Map' : 'Indoors · Map'}
      </span>
    </button>
  );
}
