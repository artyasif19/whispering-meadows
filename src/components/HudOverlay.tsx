import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Backpack,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Fish,
  Footprints,
  Hammer,
  Hand,
  Heart,
  Home,
  Map as MapIcon,
  Maximize2,
  MessageCircle,
  Minimize2,
  Moon,
  Pause,
  Settings,
  Shirt,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { ITEM_BY_ID } from '../game/data/items';
import { audioEngine } from '../game/systems/audioEngine';
import { formatKeyCode } from '../game/systems/controls';
import { ActiveMenu, HudSnapshot, ToolId, TouchControlScale, WorldSettings } from '../game/types';
import { CoinSvg, ToolSvg, WeatherSvg } from './Icons';
import { MiniMap } from './MiniMap';

interface HudOverlayProps {
  hud: HudSnapshot;
  settings: WorldSettings;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSelectHotbar: (idx: number) => void;
  onCycleHotbar: (delta: number) => void;
  onOpenMenu: (menu: ActiveMenu) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onVirtualJoystick: (x: number, y: number, running?: boolean) => void;
  onAction: () => void;
  onInteract: () => void;
  onPet: () => void;
  onSleep: () => void;
}

const TOOL_LABELS: Record<ToolId, string> = {
  hoe: 'Hoe',
  watering_can: 'Water',
  seeds: 'Seeds',
  axe: 'Axe',
  pickaxe: 'Pickaxe',
  scythe: 'Scythe',
  fishing_rod: 'Rod',
  torch: 'Torch',
  hand: 'Hand',
};

const TOUCH_SCALE_SIZES: Record<
  TouchControlScale,
  {
    joyPx: number;
    knobClass: string;
    dpadBoxClass: string;
    dpadBtnClass: string;
    primaryClass: string;
    secondaryClass: string;
    miniClass: string;
    primaryIconClass: string;
    secondaryIconClass: string;
  }
> = {
  compact: {
    joyPx: 88,
    knobClass: 'h-9 w-9 -ml-[18px] -mt-[18px]',
    dpadBoxClass: 'h-24 w-24',
    dpadBtnClass: 'h-8 w-8',
    primaryClass: 'h-12 w-12',
    secondaryClass: 'h-10 w-10',
    miniClass: 'h-9 w-9',
    primaryIconClass: 'h-6 w-6',
    secondaryIconClass: 'h-4 w-4',
  },
  normal: {
    joyPx: 102,
    knobClass: 'h-10 w-10 -ml-5 -mt-5',
    dpadBoxClass: 'h-28 w-28',
    dpadBtnClass: 'h-9 w-9',
    primaryClass: 'h-14 w-14',
    secondaryClass: 'h-12 w-12',
    miniClass: 'h-10 w-10',
    primaryIconClass: 'h-7 w-7',
    secondaryIconClass: 'h-5 w-5',
  },
  large: {
    joyPx: 120,
    knobClass: 'h-12 w-12 -ml-6 -mt-6',
    dpadBoxClass: 'h-32 w-32',
    dpadBtnClass: 'h-11 w-11',
    primaryClass: 'h-16 w-16',
    secondaryClass: 'h-13 w-13',
    miniClass: 'h-11 w-11',
    primaryIconClass: 'h-8 w-8',
    secondaryIconClass: 'h-5 w-5',
  },
};

function formatClock(hour: number, minute: number): string {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

function getInteractLabel(promptText: string | null): { label: string; kind: 'talk' | 'gather' | 'hand' } {
  if (!promptText) return { label: 'Act', kind: 'hand' };
  const lower = promptText.toLowerCase();
  if (lower.startsWith('talk')) return { label: 'Talk', kind: 'talk' };
  if (lower.startsWith('gather') || lower.startsWith('harvest')) return { label: 'Pick', kind: 'gather' };
  if (lower.includes('enter') || lower.includes('exit') || lower.includes('farmhouse') || lower.includes('cottage')) return { label: 'Door', kind: 'hand' };
  if (lower.includes('kitchen') || lower.includes('cook') || lower.includes('stove')) return { label: 'Cook', kind: 'hand' };
  if (lower.includes('chest') || lower.includes('storage')) return { label: 'Chest', kind: 'hand' };
  if (lower.includes('shop') || lower.includes('counter') || lower.includes('bakery') || lower.includes('blacksmith') || lower.includes('carpentry')) return { label: 'Shop', kind: 'hand' };
  if (lower.includes('wardrobe')) return { label: 'Dress', kind: 'hand' };
  if (lower.includes('sleep')) return { label: 'Sleep', kind: 'hand' };
  if (lower.includes('grinder')) return { label: 'Grind', kind: 'hand' };
  if (lower.includes('light ')) return { label: 'Fire', kind: 'gather' };
  if (lower.includes('shipping')) return { label: 'Ship', kind: 'hand' };
  if (lower.includes('well')) return { label: 'Refill', kind: 'gather' };
  return { label: 'Open', kind: 'hand' };
}

/**
 * Cozy Grove-inspired HUD with full 8-tool dock, live remapped key hints,
 * top status strip on mobile/touch, and customizable touch layout icon controls.
 */
export function HudOverlay({
  hud,
  settings,
  isFullscreen,
  onToggleFullscreen,
  onSelectHotbar,
  onCycleHotbar,
  onOpenMenu,
  onToggleMute,
  onPause,
  onVirtualJoystick,
  onAction,
  onInteract,
  onPet,
  onSleep,
}: HudOverlayProps) {
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const dpadBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const dpadPointerIdRef = useRef<number | null>(null);
  const lastMoveVecRef = useRef<{ x: number; y: number; edgeRun: boolean }>({
    x: 0,
    y: 0,
    edgeRun: false,
  });

  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [dpadDir, setDpadDir] = useState({ x: 0, y: 0 });
  const [sprintLatched, setSprintLatched] = useState(false);

  const isTouchAuto =
    typeof window !== 'undefined' &&
    (Capacitor.isNativePlatform() ||
      Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
      window.innerWidth < 860);
  const touchVisible =
    settings.showTouchControls === 'on' || (settings.showTouchControls === 'auto' && isTouchAuto);

  const kb = settings.keybindings;
  const tl = settings.touchLayout;
  const sizes = TOUCH_SCALE_SIZES[tl.scale];

  useEffect(() => {
    const v = lastMoveVecRef.current;
    if (v.x !== 0 || v.y !== 0) {
      onVirtualJoystick(v.x, v.y, sprintLatched || v.edgeRun);
    }
  }, [sprintLatched, onVirtualJoystick]);

  const handleJoyMove = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const edgeRun = dist > maxR * 0.82;
    lastMoveVecRef.current = { x: dx / maxR, y: dy / maxR, edgeRun };
    setJoyKnob({ x: dx, y: dy });
    onVirtualJoystick(dx / maxR, dy / maxR, sprintLatched || edgeRun);
  };

  const resetJoy = () => {
    joyPointerIdRef.current = null;
    lastMoveVecRef.current = { x: 0, y: 0, edgeRun: false };
    setJoyKnob({ x: 0, y: 0 });
    onVirtualJoystick(0, 0, false);
  };

  const handleDpadMove = (clientX: number, clientY: number) => {
    const el = dpadBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const nx = (clientX - cx) / (rect.width * 0.5);
    const ny = (clientY - cy) / (rect.height * 0.5);
    const vx = Math.abs(nx) > 0.28 ? (nx > 0 ? 1 : -1) : 0;
    const vy = Math.abs(ny) > 0.28 ? (ny > 0 ? 1 : -1) : 0;
    lastMoveVecRef.current = { x: vx, y: vy, edgeRun: false };
    setDpadDir({ x: vx, y: vy });
    onVirtualJoystick(vx, vy, sprintLatched);
  };

  const resetDpad = () => {
    dpadPointerIdRef.current = null;
    lastMoveVecRef.current = { x: 0, y: 0, edgeRun: false };
    setDpadDir({ x: 0, y: 0 });
    onVirtualJoystick(0, 0, false);
  };

  const activeTool = hud.hotbarTools[hud.selectedHotbarIndex] ?? 'hoe';
  const seedName = ITEM_BY_ID[hud.selectedSeedId]?.name?.replace(' Seeds', '') ?? 'Seed';
  const energyPct = Math.round((hud.energy / Math.max(1, hud.maxEnergy)) * 100);
  const totalItems = hud.inventory.reduce((sum, s) => sum + s.quantity, 0);
  const isFishingPrompt = hud.promptText === 'Cast Fishing Line';
  const interactMeta = getInteractLabel(hud.promptText);

  const movementPadNode = (
    <div
      style={{ opacity: tl.opacity }}
      className="pointer-events-auto shrink-0 select-none"
    >
      {tl.moveStyle === 'dpad' ? (
        <div
          ref={dpadBaseRef}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            dpadPointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            handleDpadMove(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (dpadPointerIdRef.current === e.pointerId) {
              handleDpadMove(e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            if (dpadPointerIdRef.current === e.pointerId) resetDpad();
          }}
          onPointerCancel={(e) => {
            if (dpadPointerIdRef.current === e.pointerId) resetDpad();
          }}
          aria-label="Directional D-Pad"
          className={`relative grid grid-cols-3 grid-rows-3 place-items-center rounded-3xl border-2 border-[#8a755e]/70 bg-[#fcf6e8]/80 p-1 shadow-md touch-none ${sizes.dpadBoxClass}`}
        >
          <span />
          <div
            className={`flex items-center justify-center rounded-xl border border-[#8a755e]/40 transition-colors ${sizes.dpadBtnClass} ${
              dpadDir.y < 0 ? 'cg-dock-mint scale-105' : 'bg-[#fffaf0]/90 text-[#342720]'
            }`}
          >
            <ChevronUp className="h-5 w-5" />
          </div>
          <span />
          <div
            className={`flex items-center justify-center rounded-xl border border-[#8a755e]/40 transition-colors ${sizes.dpadBtnClass} ${
              dpadDir.x < 0 ? 'cg-dock-mint scale-105' : 'bg-[#fffaf0]/90 text-[#342720]'
            }`}
          >
            <ChevronLeft className="h-5 w-5" />
          </div>
          <div className="h-3.5 w-3.5 rounded-full bg-[#8a755e]/35" />
          <div
            className={`flex items-center justify-center rounded-xl border border-[#8a755e]/40 transition-colors ${sizes.dpadBtnClass} ${
              dpadDir.x > 0 ? 'cg-dock-mint scale-105' : 'bg-[#fffaf0]/90 text-[#342720]'
            }`}
          >
            <ChevronRight className="h-5 w-5" />
          </div>
          <span />
          <div
            className={`flex items-center justify-center rounded-xl border border-[#8a755e]/40 transition-colors ${sizes.dpadBtnClass} ${
              dpadDir.y > 0 ? 'cg-dock-mint scale-105' : 'bg-[#fffaf0]/90 text-[#342720]'
            }`}
          >
            <ChevronDown className="h-5 w-5" />
          </div>
          <span />
        </div>
      ) : (
        <div
          ref={joyBaseRef}
          style={{ width: `${sizes.joyPx}px`, height: `${sizes.joyPx}px` }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            joyPointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            handleJoyMove(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyPointerIdRef.current === e.pointerId) {
              handleJoyMove(e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            if (joyPointerIdRef.current === e.pointerId) resetJoy();
          }}
          onPointerCancel={(e) => {
            if (joyPointerIdRef.current === e.pointerId) resetJoy();
          }}
          className="relative rounded-full border-2 border-[#8a755e]/75 bg-[#fcf6e8]/80 shadow-md touch-none"
          aria-label="Movement joystick"
        >
          <ChevronUp className="pointer-events-none absolute left-1/2 top-1 -translate-x-1/2 h-3.5 w-3.5 text-[#635147]/55" />
          <ChevronDown className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 h-3.5 w-3.5 text-[#635147]/55" />
          <ChevronLeft className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#635147]/55" />
          <ChevronRight className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#635147]/55" />
          <div
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
            className={`cg-dock-mint absolute left-1/2 top-1/2 rounded-full ${sizes.knobClass}`}
          />
        </div>
      )}
    </div>
  );

  const actionClusterNode = (
    <div
      style={{ opacity: tl.opacity }}
      className="pointer-events-auto flex shrink-0 items-end gap-1.5 sm:gap-2 select-none"
    >
      {tl.showSprintToggle && (
        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            e.currentTarget.blur();
            audioEngine.playSfx('ui');
            setSprintLatched((s) => !s);
          }}
          title={sprintLatched ? 'Sprint On' : 'Toggle Sprint'}
          aria-label="Toggle sprint"
          aria-pressed={sprintLatched}
          className={`flex flex-col items-center justify-center rounded-full touch-none transition-transform active:scale-95 ${sizes.miniClass} ${
            sprintLatched ? 'cg-dock-mint' : 'storybook-btn'
          }`}
        >
          <Footprints className="h-4 w-4" />
        </button>
      )}

      <button
        type="button"
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          e.currentTarget.blur();
          onPet();
        }}
        title="Pet companion"
        aria-label="Pet companion"
        className={`storybook-btn flex flex-col items-center justify-center rounded-full touch-none active:scale-95 ${sizes.miniClass}`}
      >
        <Heart className="h-4 w-4 text-[#db7a6b] fill-[#ef9687]" />
      </button>

      <button
        type="button"
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          e.currentTarget.blur();
          onInteract();
        }}
        title={hud.promptText ?? 'Interact'}
        aria-label="Interact"
        className={`relative flex flex-col items-center justify-center rounded-full touch-none active:scale-95 ${sizes.secondaryClass} ${
          hud.promptText ? 'cg-btn-sage' : 'storybook-btn'
        }`}
      >
        {interactMeta.kind === 'talk' ? (
          <MessageCircle className={sizes.secondaryIconClass} />
        ) : interactMeta.kind === 'gather' ? (
          <Sparkles className={sizes.secondaryIconClass} />
        ) : (
          <Hand className={sizes.secondaryIconClass} />
        )}
        <span className="text-[8px] font-bold leading-none mt-0.5">{interactMeta.label}</span>
      </button>

      <button
        type="button"
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          e.currentTarget.blur();
          onAction();
        }}
        title={isFishingPrompt ? 'Cast Fishing Line' : `Use ${TOOL_LABELS[activeTool]}`}
        aria-label="Use equipped tool"
        className={`storybook-btn-primary flex flex-col items-center justify-center rounded-full touch-none active:scale-95 ${sizes.primaryClass}`}
      >
        {isFishingPrompt ? (
          <Fish className={sizes.primaryIconClass} />
        ) : (
          <ToolSvg tool={activeTool} className={sizes.primaryIconClass} />
        )}
        <span className="text-[8px] font-bold leading-none mt-0.5">
          {isFishingPrompt ? 'Cast' : TOOL_LABELS[activeTool].slice(0, 5)}
        </span>
      </button>
    </div>
  );

  const miniToolBarNode = (
    <div className="pointer-events-auto sm:hidden storybook-hud mx-auto flex items-center gap-0.5 rounded-2xl px-1 py-1 max-w-[46vw]">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Previous tool"
        onClick={() => onCycleHotbar(-1)}
        className="flex h-8 w-6 shrink-0 items-center justify-center rounded-lg text-[#4a392f] hover:bg-[#efe2c6]"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {hud.hotbarTools.map((tool, idx) => {
          const selected = idx === hud.selectedHotbarIndex;
          return (
            <button
              key={tool}
              type="button"
              tabIndex={-1}
              aria-label={`Select ${TOOL_LABELS[tool]}`}
              onClick={() => onSelectHotbar(idx)}
              className={`relative flex h-9 w-9 shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl ${
                selected ? 'cg-slot-selected' : 'bg-[#fbf4e4]/70'
              }`}
            >
              <ToolSvg tool={tool} className="w-4 h-4" />
              <span className="text-[7px] font-bold leading-none mt-0.5">
                {tool === 'seeds' ? seedName.slice(0, 4) : TOOL_LABELS[tool].slice(0, 4)}
              </span>
              {tool === 'seeds' && (
                <span className="absolute -right-0.5 -top-0.5 rounded-full bg-[#342720] px-1 font-mono-num text-[7px] font-bold text-[#fffaf0]">
                  {hud.seedCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Next tool"
        onClick={() => onCycleHotbar(1)}
        className="flex h-8 w-6 shrink-0 items-center justify-center rounded-lg text-[#4a392f] hover:bg-[#efe2c6]"
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden safe-hud-pad">
      {/* Top Row: Left Dock + Center Mobile/Touch Status + Right Dock */}
      <div className="flex flex-1 min-h-0 items-start justify-between gap-2">
        {/* LEFT VERTICAL DOCK: Mint Backpack Header + All 8 Quick Tools + Side Location Chip */}
        <div className="flex items-start gap-2">
          <div className="pointer-events-auto storybook-hud flex flex-col items-center gap-1 rounded-[22px] p-1.5 pt-1.5 overflow-visible">
            <button
              type="button"
              tabIndex={-1}
              title={`Backpack (${formatKeyCode(kb.inventory)})`}
              aria-label="Open Backpack"
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playSfx('open');
                onOpenMenu('inventory');
              }}
              className={`cg-dock-mint relative flex cursor-pointer items-center justify-center rounded-2xl transition-transform hover:scale-105 ${
                touchVisible ? 'h-9 w-9' : 'h-10 w-10 sm:h-11 sm:w-11'
              }`}
            >
              <Backpack className={touchVisible ? 'h-4 w-4' : 'h-5 w-5'} />
              {totalItems > 0 && (
                <span className="cg-btn-coral absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 font-mono-num text-[9px] font-bold">
                  {totalItems > 99 ? '99' : totalItems}
                </span>
              )}
            </button>

            <div className="hidden sm:block my-0.5 h-px w-14 bg-[#8a755e]/25" />

            {/* All 9 Tools (3x3 compact on Touch phones, 2-col sleek on Desktop) */}
            <div className={`hidden sm:grid gap-1 ${touchVisible ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {hud.hotbarTools.map((tool, idx) => {
                const selected = idx === hud.selectedHotbarIndex;
                return (
                  <button
                    key={tool}
                    type="button"
                    tabIndex={-1}
                    title={`${tool === 'seeds' ? `${seedName} Seeds` : TOOL_LABELS[tool]} (${idx + 1})`}
                    aria-label={`Select ${TOOL_LABELS[tool]}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playSfx('ui');
                      onSelectHotbar(idx);
                    }}
                    className={`relative flex cursor-pointer items-center justify-center rounded-xl transition-all ${
                      touchVisible ? 'h-7 w-7' : 'h-9 w-9'
                    } ${
                      selected
                        ? 'cg-slot-selected scale-105'
                        : 'bg-[#fbf4e4]/70 hover:bg-[#fffaf0] border border-transparent hover:border-[#d8c8ab]'
                    }`}
                  >
                    <ToolSvg tool={tool} className={touchVisible ? 'h-3.5 w-3.5' : 'h-5 w-5'} />
                    <span className="absolute left-0.5 top-0 font-mono-num text-[7px] sm:text-[8px] font-bold text-[#635147]/70">
                      {idx + 1}
                    </span>
                    {tool === 'seeds' && (
                      <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-[#342720] px-1 font-mono-num text-[7px] sm:text-[8px] font-bold text-[#fffaf0]">
                        {hud.seedCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop Location + Energy chip OR Touch Compact Mini-Map */}
          {!touchVisible ? (
            <div className="pointer-events-auto hidden md:flex storybook-hud flex-col gap-1 rounded-2xl px-3 py-2 w-[172px]">
              <div className="flex items-center justify-between gap-1.5">
                <WeatherSvg weather={hud.weather} className="w-4 h-4 shrink-0" />
                <span className="text-[11px] font-bold text-[#342720] truncate">
                  {hud.season} Day {hud.day}
                </span>
              </div>
              <span className="text-[10px] font-semibold text-[#635147] truncate">{hud.zoneName}</span>
              <div className="flex items-center gap-1.5 pt-0.5">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#5e4b59]/25">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${energyPct}%`,
                      backgroundColor: energyPct > 35 ? '#6cc4a9' : '#e58178',
                    }}
                  />
                </div>
                <span className="font-mono-num text-[9px] font-bold text-[#4a392f]">{Math.round(hud.energy)}</span>
              </div>
            </div>
          ) : (
            tl.showMiniMap && (
              <div className="hidden sm:block">
                <MiniMap
                  compact
                  season={hud.season}
                  location={hud.location}
                  playerX={hud.playerX}
                  playerY={hud.playerY}
                  facing="down"
                  dots={hud.miniMapDots}
                  onClick={() => onOpenMenu('map')}
                />
              </div>
            )
          )}
        </div>

        {/* TOP STATUS STRIP FOR TOUCH / MOBILE OR ACTIVE QUEST ON DESKTOP */}
        <div className="flex flex-1 flex-col items-center gap-1.5 min-w-0 px-1">
          {touchVisible && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
              {/* Coin pill */}
              <div className="storybook-hud flex items-center overflow-hidden rounded-2xl pr-2.5 h-8 sm:h-9">
                <div className="flex h-full w-8 items-center justify-center bg-[#e58d7e]">
                  <CoinSvg className="w-4 h-4" />
                </div>
                <span className="pl-2 font-mono-num text-xs sm:text-sm font-bold text-[#342720]">
                  {Math.round(hud.coins).toLocaleString()}
                </span>
              </div>

              {/* Clock + Weather + Day pill */}
              <div className="storybook-hud flex items-center gap-1.5 rounded-2xl px-2.5 h-8 sm:h-9">
                <WeatherSvg weather={hud.weather} className="w-4 h-4 shrink-0" />
                <span className="font-mono-num text-[11px] sm:text-xs font-bold text-[#342720] whitespace-nowrap">
                  {formatClock(hud.hour, hud.minute)}
                </span>
                <span className="hidden sm:inline text-[10px] font-semibold text-[#635147] whitespace-nowrap">
                  · {hud.season} {hud.day}
                </span>
              </div>

              {/* Compact Energy Bar */}
              <div className="storybook-hud flex items-center gap-1.5 rounded-2xl px-2.5 h-8 sm:h-9 min-w-[82px]">
                <div className="h-2 w-10 sm:w-14 overflow-hidden rounded-full bg-[#5e4b59]/25">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${energyPct}%`,
                      backgroundColor: energyPct > 35 ? '#6cc4a9' : '#e58178',
                    }}
                  />
                </div>
                <span className="font-mono-num text-[10px] font-bold text-[#342720]">
                  {Math.round(hud.energy)}
                </span>
              </div>

              {/* Zone badge */}
              <div className="hidden lg:flex storybook-hud items-center rounded-2xl px-2.5 h-9 text-[11px] font-semibold text-[#635147]">
                {hud.zoneName}
              </div>

              {/* Quick Touch Icons (Settings & Next Day) */}
              {tl.showQuickIcons && (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    title="Settings & Touch Layout"
                    aria-label="Open Settings"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playSfx('open');
                      onOpenMenu('settings');
                    }}
                    className="cg-dock-mint flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-2xl"
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    title="Rest to next morning"
                    aria-label="Rest to next morning"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSleep();
                    }}
                    className="cg-btn-sage flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-2xl"
                  >
                    <Moon className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          )}

          {/* Active Quest & Night Lantern Gathering Pills + Desktop Top-Right Live MiniMap */}
          <div className="flex items-start gap-2 ml-auto mr-1">
            {hud.nightEventActive && !touchVisible && (
              <div className="pointer-events-auto hidden lg:flex items-center gap-1.5 rounded-2xl border-2 border-[#e59a58] bg-[#fff5db]/95 px-2.5 py-1.5 text-[10px] font-bold text-[#7c3c18] shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#e57e38]" />
                Night Lantern Event
              </div>
            )}

            {hud.activeQuestTitle && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playSfx('open');
                  onOpenMenu('quests');
                }}
                className={`pointer-events-auto storybook-hud cursor-pointer items-center gap-2 rounded-2xl px-3 py-1.5 text-left hover:bg-[#fffdf7] ${
                  touchVisible ? 'hidden md:flex' : 'hidden sm:flex'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[#e58d7e] shrink-0" />
                <span className="text-[11px] font-bold text-[#342720] max-w-[165px] truncate">
                  {hud.activeQuestTitle}
                </span>
                <span className="rounded-lg bg-[#e8f6f0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#3f846f]">
                  {hud.activeQuestProgress}
                </span>
              </button>
            )}

            {!touchVisible && tl.showMiniMap && (
              <MiniMap
                season={hud.season}
                location={hud.location}
                playerX={hud.playerX}
                playerY={hud.playerY}
                facing="down"
                dots={hud.miniMapDots}
                onClick={() => onOpenMenu('map')}
              />
            )}
          </div>
        </div>

        {/* RIGHT DOCK: Compact 2-col on Touch/Mobile Landscape, Sleek Vertical on Desktop */}
        {touchVisible ? (
          <div className="pointer-events-auto storybook-hud grid grid-cols-2 items-center gap-1 rounded-[22px] p-1.5">
            <button
              type="button"
              tabIndex={-1}
              title={`Quests & Villagers (${formatKeyCode(kb.quests)})`}
              aria-label="Quests"
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playSfx('open');
                onOpenMenu('quests');
              }}
              className="cg-dock-mint flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              title={`Pause (${formatKeyCode(kb.pause)})`}
              aria-label="Pause game"
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playSfx('ui');
                onPause();
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-[#fbf4e4]/80 text-[#4a392f] hover:bg-[#f2e4ca]"
            >
              <Pause className="h-4 w-4" />
            </button>
            {[
              { id: 'map' as const, label: `Map (${formatKeyCode(kb.map)})`, icon: MapIcon },
              { id: 'wardrobe' as const, label: 'Wardrobe & Dress', icon: Shirt },
              { id: 'grinder' as const, label: 'Stone Grinder & Ore', icon: Hammer },
              { id: 'crafting' as const, label: 'Craft', icon: Wrench },
              { id: 'animals' as const, label: 'Animals', icon: Heart },
              { id: 'house' as const, label: 'House & Decor', icon: Home },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.id}
                  type="button"
                  tabIndex={-1}
                  title={btn.label}
                  aria-label={btn.label}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    audioEngine.playSfx('open');
                    onOpenMenu(btn.id);
                  }}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[#4a392f] transition-colors hover:bg-[#e8f6f0] hover:text-[#2e735d]"
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
            <button
              type="button"
              tabIndex={-1}
              title={hud.muted ? 'Unmute audio' : 'Mute audio'}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[#4a392f] transition-colors hover:bg-[#f2e4ca]"
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto storybook-hud flex flex-col items-center gap-1 rounded-[22px] p-1.5 w-[50px] sm:w-[58px]">
            <button
              type="button"
              tabIndex={-1}
              title={`Quests & Villagers (${formatKeyCode(kb.quests)})`}
              aria-label="Quests"
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playSfx('open');
                onOpenMenu('quests');
              }}
              className="cg-dock-mint flex h-9 w-9 sm:h-11 sm:w-11 cursor-pointer items-center justify-center rounded-2xl transition-transform hover:scale-105"
            >
              <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <div className="my-0.5 h-px w-7 sm:w-8 bg-[#8a755e]/25" />

            {[
              { id: 'map' as const, label: `Map (${formatKeyCode(kb.map)})`, icon: MapIcon },
              { id: 'wardrobe' as const, label: 'Dress & Wardrobe', icon: Shirt },
              { id: 'grinder' as const, label: 'Stone Grinder Mill', icon: Hammer },
              { id: 'crafting' as const, label: 'Craft', icon: Wrench },
              { id: 'animals' as const, label: 'Animals', icon: Heart },
              { id: 'house' as const, label: 'House & Decor', icon: Home },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.id}
                  type="button"
                  tabIndex={-1}
                  title={btn.label}
                  aria-label={btn.label}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    audioEngine.playSfx('open');
                    onOpenMenu(btn.id);
                  }}
                  className="flex h-8 w-8 sm:h-10 sm:w-10 cursor-pointer items-center justify-center rounded-xl text-[#4a392f] transition-colors hover:bg-[#e8f6f0] hover:text-[#2e735d]"
                >
                  <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                </button>
              );
            })}

            <div className="my-0.5 h-px w-7 sm:w-8 bg-[#8a755e]/25" />

            <button
              type="button"
              tabIndex={-1}
              title={hud.muted ? 'Unmute audio' : 'Mute audio'}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-xl text-[#4a392f] transition-colors hover:bg-[#f2e4ca]"
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              title={isFullscreen ? 'Exit Fullscreen (F11)' : 'Fullscreen (F11)'}
              aria-label="Toggle fullscreen"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleFullscreen();
              }}
              className="hidden sm:flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-xl text-[#4a392f] transition-colors hover:bg-[#f2e4ca]"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              title={`Pause (${formatKeyCode(kb.pause)})`}
              aria-label="Pause game"
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playSfx('ui');
                onPause();
              }}
              className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-xl text-[#4a392f] transition-colors hover:bg-[#f2e4ca]"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Perimeter Row */}
      <div className="flex shrink-0 flex-col items-center gap-1.5">
        {/* Floating contextual world interaction speech pill */}
        {hud.promptText && (
          <div className="pointer-events-auto storybook-hud animate-gentle-in flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold text-[#342720]">
            {hud.promptKey && !touchVisible && (
              <span className="cg-dock-mint rounded-full px-2 py-0.5 font-mono-num text-[10px]">
                {hud.promptKey}
              </span>
            )}
            <span>{hud.promptText}</span>
          </div>
        )}

        {touchVisible ? (
          <div className="flex w-full items-end justify-between gap-2">
            {tl.handedness === 'left-move' ? movementPadNode : actionClusterNode}
            {miniToolBarNode}
            {tl.handedness === 'left-move' ? actionClusterNode : movementPadNode}
          </div>
        ) : (
          <div className="flex w-full items-end justify-between gap-2">
            {/* Bottom-Left Signature Cozy Grove Coin Pill + Settings + Rest + Pet */}
            <div className="pointer-events-auto flex items-center gap-2">
              <div className="storybook-hud flex items-center overflow-hidden rounded-2xl pr-3.5">
                <div className="flex h-10 w-10 items-center justify-center bg-[#e58d7e]">
                  <CoinSvg className="w-6 h-6" />
                </div>
                <span className="pl-3 font-mono-num text-base font-bold text-[#342720]">
                  {Math.round(hud.coins).toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                tabIndex={-1}
                title="Settings & Controls"
                aria-label="Settings"
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playSfx('open');
                  onOpenMenu('settings');
                }}
                className="cg-dock-mint flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl transition-transform hover:scale-105"
              >
                <Settings className="h-5 w-5" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                title="Rest to next morning"
                aria-label="Rest to next morning"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSleep();
                }}
                className="cg-btn-sage flex h-10 cursor-pointer items-center gap-1.5 rounded-2xl px-3 text-xs font-bold"
              >
                <Moon className="h-4 w-4" />
                <span className="hidden lg:inline">Next Day</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                title={`Pet ${hud.petName} (${formatKeyCode(kb.pet)})`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPet();
                }}
                className="hidden xl:flex storybook-hud cursor-pointer items-center gap-1.5 rounded-2xl px-3 h-10 text-xs font-bold text-[#342720] hover:bg-[#fffdf7]"
              >
                <span className="text-[#e58178]">♥</span>
                <span>{hud.petName}</span>
                <span className="font-mono-num text-[#635147]">{hud.petAffection}</span>
              </button>
            </div>

            {miniToolBarNode}

            {/* Stardew-Style Desktop Quick Hotbar (Tools 1-9 + Active Label) */}
            <div className="pointer-events-auto hidden sm:flex storybook-hud items-center gap-1 rounded-2xl px-2 py-1.5">
              {hud.hotbarTools.map((tool, idx) => {
                const selected = idx === hud.selectedHotbarIndex;
                return (
                  <button
                    key={tool}
                    type="button"
                    tabIndex={-1}
                    title={`${tool === 'seeds' ? `${seedName} Seeds` : TOOL_LABELS[tool]} (${idx + 1}) · Left Click canvas to use`}
                    aria-label={`Equip ${TOOL_LABELS[tool]}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playSfx('ui');
                      onSelectHotbar(idx);
                    }}
                    className={`relative flex h-10 w-10 cursor-pointer flex-col items-center justify-center rounded-xl transition-transform ${
                      selected
                        ? 'cg-slot-selected -translate-y-0.5 scale-105'
                        : 'bg-[#fbf4e4]/80 hover:bg-[#fffaf0] border border-[#e0d2b6]/60'
                    }`}
                  >
                    <ToolSvg tool={tool} className="h-5 w-5" />
                    <span className="absolute left-1 top-0.5 font-mono-num text-[8px] font-bold text-[#635147]/80">
                      {idx + 1}
                    </span>
                    {tool === 'seeds' && (
                      <span className="absolute -bottom-1 -right-1 rounded-full bg-[#342720] px-1 font-mono-num text-[8px] font-bold text-[#fffaf0]">
                        {hud.seedCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right Crisp Clock Badge */}
            <div className="pointer-events-auto flex items-end gap-2">
              {hud.festivalName && (
                <div className="rounded-xl bg-[#f5dc93]/95 border border-[#a8823c] px-2.5 py-1 text-[10px] font-bold text-[#4a351c]">
                  {hud.festivalName}
                </div>
              )}
              <div className="storybook-hud flex flex-col items-end rounded-2xl px-3.5 py-1.5">
                <div className="flex items-center gap-1.5">
                  {hud.period === 'Dawn' ? (
                    <Sunrise className="h-4 w-4 text-[#e08952]" />
                  ) : hud.period === 'Sunset' ? (
                    <Sunset className="h-4 w-4 text-[#d66d50]" />
                  ) : hud.period === 'Night' ? (
                    <Moon className="h-4 w-4 text-[#6370a8]" />
                  ) : (
                    <Sun className="h-4 w-4 text-[#e6ad39]" />
                  )}
                  <span className="font-mono-num text-base font-bold text-[#342720] leading-tight">
                    {formatClock(hud.hour, hud.minute)}
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-[#635147] leading-tight">
                  {hud.period} · {hud.season} {hud.day} · {hud.weather}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
