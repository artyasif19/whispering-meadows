import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChefHat,
  Hammer,
  Home,
  Keyboard,
  Maximize2,
  Minimize2,
  Package,
  RotateCcw,
  RotateCw,
  Settings,
  Shirt,
  Smartphone,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ITEM_BY_ID } from '../game/data/items';
import { NPC_BY_ID, NPCS, SHOP_STOCK } from '../game/data/npcs';
import { QUEST_BY_ID } from '../game/data/quests';
import {
  COOKING_RECIPES,
  CRAFTING_RECIPES,
  FLOORINGS,
  FURNITURE_CATALOG,
  GRINDER_RECIPES,
  UPGRADE_DEFS,
  WALLPAPERS,
} from '../game/data/upgrades';
import { ANIMAL_SHOP_CATALOG, MAP_HEIGHT, MAP_WIDTH, ZONE_NAMES } from '../game/data/worldData';
import {
  DEFAULT_KEYBINDINGS,
  DEFAULT_TOUCH_LAYOUT,
  formatKeyCode,
  KEY_ACTION_LIST,
  remapKeyBinding,
} from '../game/systems/controls';
import { getItemCount } from '../game/systems/gameRules';
import {
  ActiveMenu,
  AnimalEntity,
  CharacterAppearance,
  FarmUpgrades,
  GameState,
  InteriorFurnitureKind,
  KeyActionId,
  MiniMapEntityDot,
  ShopType,
  ZoneId,
} from '../game/types';
import { CharacterPreviewSvg, CoinSvg, GameEmblemSvg, ItemGlyphSvg, NpcPortrait } from './Icons';

interface MenusModalProps {
  menu: ActiveMenu;
  shopType: ShopType;
  state: GameState;
  miniMapDots?: MiniMapEntityDot[];
  isPaused: boolean;
  isTitleScreen?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onClose: () => void;
  onResume: () => void;
  onSave: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onOpenSettings?: () => void;
  onRemappingChange?: (remapping: boolean) => void;
  onSelectSeed: (seedItemId: string) => void;
  onSellItem: (itemId: string, qty?: number) => void;
  onEatItem: (itemId: string) => void;
  onShipAll: () => void;
  onBuyItem: (itemId: string, qty?: number) => void;
  onDepositChest?: (itemId: string, qty?: number) => void;
  onWithdrawChest?: (itemId: string, qty?: number) => void;
  onCook?: (recipeId: string) => void;
  onCraft: (recipeId: string) => void;
  onGrind: (recipeId: string) => void;
  onUpgrade: (upgradeId: string) => void;
  onAdoptAnimal: (species: AnimalEntity['species'], name?: string) => void;
  onInteractAnimal: (animalId: string) => void;
  onPetInteract: () => void;
  onUpdateAppearance: (patch: Partial<CharacterAppearance>) => void;
  onPlaceFurniture: (kind: InteriorFurnitureKind) => void;
  onMoveFurniture: (itemId: string, dx: number, dy: number) => void;
  onRotateFurniture: (itemId: string) => void;
  onRemoveFurniture: (itemId: string) => void;
  onEnterHouse: () => void;
  onExitHouse: () => void;
  onDecorUpdate: (wallpaper?: FarmUpgrades['wallpaper'], flooring?: FarmUpgrades['flooring']) => void;
  onTeleportZone: (zone: ZoneId) => void;
  onUpdateSettings: (partial: Partial<GameState['settings']>) => void;
  onOpenShop: (shop: ShopType) => void;
  onOpenMenuDirect?: (m: ActiveMenu) => void;
  onSleep: () => void;
}

const ZONE_MAP_PINS: { zone: ZoneId; xPct: number; yPct: number; color: string }[] = [
  { zone: 'forest', xPct: 22, yPct: 14, color: '#5c8f4f' },
  { zone: 'mountain', xPct: 78, yPct: 14, color: '#8f9aa3' },
  { zone: 'farm', xPct: 22, yPct: 35, color: '#d49a52' },
  { zone: 'pond', xPct: 35, yPct: 60, color: '#f29cb0' },
  { zone: 'river', xPct: 52, yPct: 44, color: '#5ca8c9' },
  { zone: 'village', xPct: 69, yPct: 54, color: '#c97b84' },
  { zone: 'lake', xPct: 84, yPct: 80, color: '#4d90b0' },
];

export function MenusModal({
  menu,
  shopType,
  state,
  miniMapDots = [],
  isPaused,
  isTitleScreen = false,
  isFullscreen = false,
  onToggleFullscreen,
  onClose,
  onResume,
  onSave,
  onRestart,
  onTitle,
  onOpenSettings,
  onRemappingChange,
  onSelectSeed,
  onSellItem,
  onEatItem,
  onShipAll,
  onBuyItem,
  onDepositChest,
  onWithdrawChest,
  onCook,
  onCraft,
  onGrind,
  onUpgrade,
  onAdoptAnimal,
  onInteractAnimal,
  onPetInteract,
  onUpdateAppearance,
  onPlaceFurniture,
  onMoveFurniture,
  onRotateFurniture,
  onRemoveFurniture,
  onEnterHouse,
  onExitHouse,
  onDecorUpdate,
  onTeleportZone,
  onUpdateSettings,
  onOpenShop,
  onOpenMenuDirect,
  onSleep,
}: MenusModalProps) {
  const [upgradeFilter, setUpgradeFilter] = useState<'all' | 'house' | 'farm' | 'animals' | 'tools'>('all');
  const [animalCustomName, setAnimalCustomName] = useState('');
  const [selectedHouseItemId, setSelectedHouseItemId] = useState<string | null>(
    state.upgrades.houseItems[0]?.id ?? null,
  );
  const [settingsTab, setSettingsTab] = useState<'audio' | 'keys' | 'touch'>('audio');
  const [capturingAction, setCapturingAction] = useState<KeyActionId | null>(null);

  useEffect(() => {
    onRemappingChange?.(capturingAction !== null);
    if (!capturingAction) return;

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setCapturingAction(null);
        return;
      }
      const nextBindings = remapKeyBinding(state.settings.keybindings, capturingAction, e.code);
      onUpdateSettings({ keybindings: nextBindings });
      setCapturingAction(null);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [capturingAction, onRemappingChange, onUpdateSettings, state.settings.keybindings]);

  useEffect(() => {
    if (menu !== 'settings') {
      setCapturingAction(null);
    }
  }, [menu]);

  if (isPaused && !menu) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#332722]/55 p-4">
        <div className="storybook-panel w-full max-w-md overflow-hidden rounded-[28px] text-center animate-gentle-in">
          <div className="cg-header-tan px-6 py-4">
            <h2 className="font-display text-3xl font-bold text-[#fffdf7]">Paused</h2>
            <p className="mt-0.5 text-xs font-semibold text-[#fff9ec]/90">
              {state.time.season} Day {state.time.day} · Year {state.time.year} · {state.player.coins} coins
            </p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#f5ebd4] border border-[#e0d2b6] p-3 text-center">
              <div>
                <div className="font-mono-num text-lg font-bold text-[#342720]">{state.stats.cropsHarvested}</div>
                <div className="text-[10px] font-bold uppercase text-[#635147]">Harvested</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#342720]">{state.stats.fishCaught}</div>
                <div className="text-[10px] font-bold uppercase text-[#635147]">Fish Caught</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#342720]">{state.stats.questsCompleted}</div>
                <div className="text-[10px] font-bold uppercase text-[#635147]">Quests Done</div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button type="button" onClick={onResume} className="storybook-btn-primary cursor-pointer rounded-2xl py-2.5 text-sm font-bold">
                Resume Game
              </button>
              <button type="button" onClick={onSave} className="storybook-btn cursor-pointer rounded-2xl py-2.5 text-sm font-bold">
                Save Journey
              </button>
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="storybook-btn flex items-center justify-center gap-2 cursor-pointer rounded-2xl py-2.5 text-sm font-bold"
                >
                  <Settings className="h-4 w-4" />
                  Settings, Keys &amp; Touch Layout
                </button>
              )}
              <button type="button" onClick={onSleep} className="storybook-btn cursor-pointer rounded-2xl py-2.5 text-sm font-bold">
                Rest to Next Morning
              </button>
              <button type="button" onClick={onTitle} className="cg-btn-sage cursor-pointer rounded-2xl py-2.5 text-sm font-bold">
                Return to Main Menu
              </button>
              <button type="button" onClick={onRestart} className="storybook-btn cursor-pointer rounded-2xl py-2 text-xs font-bold">
                Start New Farm
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!menu) return null;

  const titles: Record<NonNullable<ActiveMenu>, string> = {
    inventory: 'Backpack & Harvests',
    map: 'Stardew-Style Valley Map',
    profile: 'Farmer Profile',
    wardrobe: 'Wardrobe & Dress Changer',
    quests: 'Quest Journal',
    crafting: 'Crafting Workbench',
    grinder: 'Suncrest Stone Grinder Mill',
    chest: 'Oak Storage Chest',
    kitchen: 'Farmhouse Kitchen & Stove',
    animals: 'Animals & Companion Pet',
    upgrades: 'Construction & Upgrades',
    shop:
      shopType === 'bakery'
        ? 'Honeycrust Bakery (Mabel)'
        : shopType === 'blacksmith'
          ? 'Ember Blacksmith (Bram)'
          : shopType === 'carpenter'
            ? 'Theo’s Carpentry Workshop'
            : shopType === 'livestock'
              ? 'Pippa’s Meadow Livestock'
              : 'Clover General Store (Mira & Nora)',
    settings: 'Audio & Settings',
    credits: 'Credits & Studio',
    house: 'Cottage Interior Designer',
  };

  const isCoralHeader =
    menu === 'crafting' || menu === 'quests' || menu === 'animals' || menu === 'wardrobe' || menu === 'kitchen';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#332722]/52 p-3 sm:p-6">
      <div className="storybook-panel flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] animate-gentle-in">
        {/* Cozy Grove-style taupe or coral header bar with circular coral close badge */}
        <div className={`${isCoralHeader ? 'cg-header-coral' : 'cg-header-tan'} flex items-center justify-between px-6 py-3.5`}>
          <h2 className="font-display text-2xl font-bold text-[#fffdf7]">{titles[menu]}</h2>
          <div className="flex items-center gap-3">
            {menu !== 'credits' && menu !== 'settings' && (
              <span className="flex items-center gap-1.5 rounded-full bg-[#fffaf0] px-3 py-1 font-mono-num text-sm font-bold text-[#342720] shadow-sm">
                <CoinSvg className="w-4 h-4" />
                {state.player.coins.toLocaleString()}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="cg-btn-coral flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="storybook-scroll flex-1 overflow-y-auto p-5">
          {menu === 'inventory' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fbf2df] border border-[#6b4b34]/20 px-4 py-3">
                <span className="text-xs font-medium text-[#5a3e2b]">
                  Select seeds to plant, eat dishes for energy, or ship harvests overnight.
                </span>
                <button type="button" onClick={onShipAll} className="storybook-btn-primary cursor-pointer rounded-xl px-4 py-1.5 text-xs font-semibold">
                  Ship All Produce
                </button>
              </div>
              {state.inventory.length === 0 ? (
                <p className="text-center text-sm text-[#6b4b34] py-8">Your backpack is empty. Harvest crops or forage the meadows!</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {state.inventory.map((slot) => {
                    const def = ITEM_BY_ID[slot.itemId];
                    if (!def) return null;
                    return (
                      <div key={slot.itemId} className="cg-slot flex flex-col justify-between p-3.5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#fffdf7] border border-[#e0d2b6]">
                            <ItemGlyphSvg category={def.category} color={def.color} className="w-8 h-8" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-sm font-bold text-[#342720] truncate">{def.name}</h4>
                              <span className="rounded-full bg-[#342720] px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#fffaf0]">
                                {slot.quantity}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#635147] mt-0.5 line-clamp-2">{def.description}</p>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {def.category === 'seed' && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectSeed(def.id);
                                onClose();
                              }}
                              className="storybook-btn-primary cursor-pointer rounded-xl px-2.5 py-1 text-[11px] font-bold"
                            >
                              Equip Seeds
                            </button>
                          )}
                          {def.energyRestore && (
                            <button
                              type="button"
                              onClick={() => onEatItem(def.id)}
                              className="cg-btn-sage cursor-pointer rounded-xl px-2.5 py-1 text-[11px] font-bold"
                            >
                              Eat (+{def.energyRestore})
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSellItem(def.id, 1)}
                            className="storybook-btn cursor-pointer rounded-xl px-2.5 py-1 text-[11px] font-bold ml-auto"
                          >
                            Sell ({def.sellPrice})
                          </button>
                          {slot.quantity > 1 && (
                            <button
                              type="button"
                              onClick={() => onSellItem(def.id, slot.quantity)}
                              className="storybook-btn cursor-pointer rounded-xl px-2.5 py-1 text-[11px] font-bold"
                            >
                              All ({def.sellPrice * slot.quantity})
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {menu === 'map' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#6b4b34]">
                  Click any landmark to travel there directly. Live icons track friends, kids, and 1950s–1980s vehicles.
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-[#4a392f]">
                  <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#e55c4c]" /> You</span>
                  <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#74c9af]" /> NPCs</span>
                  <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#f5cc64]" /> Kids</span>
                  <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#e58d7e]" /> Vintage Cars</span>
                </div>
              </div>
              <div
                className={`relative h-80 sm:h-96 w-full overflow-hidden rounded-2xl border-2 border-[#6b4b34] ${
                  state.time.season === 'Winter'
                    ? 'bg-gradient-to-br from-[#e2ecf4] via-[#d2e2ec] to-[#b5cfdf]'
                    : 'bg-gradient-to-br from-[#ebd5a2] via-[#cddda7] to-[#b6d7c4]'
                }`}
              >
                {/* Illustrated Stardew-style valley geography */}
                <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {/* North Forest & Mountain Quarry */}
                  <rect x="0" y="0" width="42" height="22" fill={state.time.season === 'Winter' ? '#bdd2d9' : '#8fb377'} opacity="0.55" />
                  <rect x="60" y="0" width="40" height="28" fill={state.time.season === 'Winter' ? '#cfd7e2' : '#c4b89f'} opacity="0.7" />
                  {/* Lotus Pond & Lantern Lake */}
                  <ellipse cx="35" cy="60" rx="8" ry="6" fill="#73b3c4" stroke="#466978" strokeWidth="0.6" />
                  <ellipse cx="83" cy="80" rx="10" ry="8" fill="#68a7be" stroke="#466978" strokeWidth="0.6" />
                  {/* Willowbend River & Waterfall */}
                  <path d="M52 0 C49 30 56 50 51 75 C48 88 53 96 52 100" fill="none" stroke="#6aaec6" strokeWidth="6" />
                  {/* 1950s-1980s Country Road + Town Square Loop */}
                  <path d="M4 44 L86 44 L86 67 L58 67 L58 44" fill="none" stroke="#dfc7a6" strokeWidth="3.5" strokeLinejoin="round" />
                  {/* 3 Wooden River Bridges */}
                  <rect x="47" y="16" width="10" height="4" rx="1" fill="#b47e49" stroke="#342720" strokeWidth="0.5" />
                  <rect x="47" y="42" width="10" height="4.5" rx="1" fill="#b47e49" stroke="#342720" strokeWidth="0.5" />
                  <rect x="47" y="63" width="10" height="4" rx="1" fill="#b47e49" stroke="#342720" strokeWidth="0.5" />
                  {/* Mountain Grinder Trail */}
                  <path d="M72 44 L74 20" fill="none" stroke="#e4cfb2" strokeWidth="2.4" />
                </svg>

                {/* Live Moving NPCs, Kids, Vehicles & Torches */}
                {miniMapDots.map((dot, idx) => (
                  <span
                    key={`${dot.kind}_${idx}`}
                    style={{
                      left: `${(dot.x / MAP_WIDTH) * 100}%`,
                      top: `${(dot.y / MAP_HEIGHT) * 100}%`,
                      backgroundColor: dot.color,
                    }}
                    className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#342720]/70 ${
                      dot.kind === 'vehicle' ? 'h-3 w-3' : dot.kind === 'torch_lit' ? 'h-2 w-2 opacity-80' : 'h-2.5 w-2.5'
                    }`}
                  />
                ))}

                {/* Live Player Pin */}
                <div
                  style={{
                    left: `${(state.player.x / MAP_WIDTH) * 100}%`,
                    top: `${(state.player.y / MAP_HEIGHT) * 100}%`,
                  }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
                >
                  <span className="h-3.5 w-3.5 rounded-full bg-[#e55c4c] border-2 border-[#fffaf0] ring-2 ring-[#342720]/50 animate-pulse" />
                </div>

                {ZONE_MAP_PINS.map((pin) => {
                  const isCurrent = state.player.zone === pin.zone;
                  return (
                    <button
                      key={pin.zone}
                      type="button"
                      onClick={() => {
                        onTeleportZone(pin.zone);
                        onClose();
                      }}
                      style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer flex flex-col items-center group"
                    >
                      <span
                        style={{ backgroundColor: pin.color }}
                        className={`h-5 w-5 rounded-full border-2 border-[#3d2b1f] shadow transition-transform group-hover:scale-125 ${
                          isCurrent ? 'ring-4 ring-[#fff6bf]' : ''
                        }`}
                      />
                      <span className="mt-1 rounded-lg bg-[#fffaf0]/95 border border-[#6b4b34]/40 px-2 py-0.5 text-[10px] font-bold text-[#3d2b1f] whitespace-nowrap shadow-sm">
                        {ZONE_NAMES[pin.zone]}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => onOpenShop('general')} className="storybook-btn cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold">
                  General Store (Seeds)
                </button>
                <button type="button" onClick={() => onOpenShop('bakery')} className="storybook-btn cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold">
                  Bakery (Food)
                </button>
                <button type="button" onClick={() => onOpenShop('blacksmith')} className="storybook-btn cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold">
                  Blacksmith
                </button>
                <button type="button" onClick={() => onOpenShop('carpenter')} className="storybook-btn cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold">
                  Carpenter Furniture
                </button>
                <button type="button" onClick={() => onOpenMenuDirect?.('grinder')} className="cg-btn-sage cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold">
                  Stone Grinder Mill
                </button>
                <button type="button" onClick={() => onOpenShop('livestock')} className="storybook-btn cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold">
                  Adopt Animals
                </button>
              </div>
            </div>
          )}

          {menu === 'wardrobe' && (
            <div className="grid gap-6 md:grid-cols-[240px_1fr]">
              <div className="flex flex-col items-center justify-center rounded-2xl bg-[#fbf2df] border-2 border-[#e0d2b6] p-4">
                <CharacterPreviewSvg appearance={state.appearance} className="w-40 h-52" />
                <span className="mt-2 font-display text-lg font-bold text-[#342720]">
                  {state.appearance.name}
                </span>
                <span className="text-[11px] font-semibold text-[#635147] capitalize">
                  {state.appearance.outfitStyle} · {state.appearance.hat} hat
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-bold uppercase text-[#635147] mb-2">
                    Dress / Outfit Style
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      ['dress', 'Dress'],
                      ['overalls', 'Overalls'],
                      ['tunic', 'Tunic'],
                      ['sweater', 'Sweater'],
                      ['jacket', 'Warm Jacket'],
                    ] as const).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => onUpdateAppearance({ outfitStyle: val })}
                        className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                          state.appearance.outfitStyle === val
                            ? 'cg-dock-mint'
                            : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold uppercase text-[#635147] mb-2">
                    Hat &amp; Headwear
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(['straw', 'daisy', 'beret', 'bandana', 'beanie', 'none'] as const).map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => onUpdateAppearance({ hat: h })}
                        className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold capitalize ${
                          state.appearance.hat === h
                            ? 'cg-dock-mint'
                            : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold uppercase text-[#635147] mb-2">
                    Top / Shirt Color
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {['#f7efe0', '#a9c496', '#95b9d1', '#e8b3be', '#f0d486', '#df7d6e'].map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => onUpdateAppearance({ shirtColor: col })}
                        style={{ backgroundColor: col }}
                        className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                          state.appearance.shirtColor === col ? 'border-[#342720] scale-110' : 'border-[#8a755e]/50'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold uppercase text-[#635147] mb-2">
                    Dress / Overalls / Jacket Color
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {['#e59a86', '#8ba884', '#6d8ca6', '#b87686', '#7a5940', '#d9a452'].map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => onUpdateAppearance({ trouserColor: col })}
                        style={{ backgroundColor: col }}
                        className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                          state.appearance.trouserColor === col ? 'border-[#342720] scale-110' : 'border-[#8a755e]/50'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold uppercase text-[#635147] mb-2">
                    Hairstyle &amp; Color
                  </span>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {(['tousled', 'wavy', 'bob', 'braid', 'ponytail', 'short'] as const).map((hs) => (
                      <button
                        key={hs}
                        type="button"
                        onClick={() => onUpdateAppearance({ hairStyle: hs })}
                        className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold capitalize ${
                          state.appearance.hairStyle === hs
                            ? 'cg-dock-mint'
                            : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                        }`}
                      >
                        {hs}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {['#3b2a20', '#6f4830', '#9b6442', '#c88c4b', '#526845', '#6b537d'].map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => onUpdateAppearance({ hairColor: col })}
                        style={{ backgroundColor: col }}
                        className={`h-6 w-6 cursor-pointer rounded-full border-2 ${
                          state.appearance.hairColor === col ? 'border-[#342720] scale-110' : 'border-[#8a755e]/50'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold uppercase text-[#635147] mb-2">
                    Accessory
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      ['none', 'None'],
                      ['scarf', 'Scarf'],
                      ['glasses', 'Glasses'],
                      ['satchel', 'Satchel'],
                    ] as const).map(([acc, lbl]) => (
                      <button
                        key={acc}
                        type="button"
                        onClick={() => onUpdateAppearance({ accessory: acc })}
                        className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                          state.appearance.accessory === acc
                            ? 'cg-dock-mint'
                            : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {menu === 'grinder' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#fbf2df] border border-[#6b4b34]/25 px-4 py-3 text-xs font-medium text-[#5a3e2b]">
                Crush quarry field stones, iron ore, raw quartz gems, and wildflowers at the Suncrest Mountain Stone Grinder Mill!
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {GRINDER_RECIPES.map((rec) => {
                  const hasA = getItemCount(state.inventory, rec.inputItemId);
                  const hasB = rec.secondaryItemId ? getItemCount(state.inventory, rec.secondaryItemId) : 999;
                  const canGrind =
                    hasA >= rec.inputQty && (!rec.secondaryQty || hasB >= rec.secondaryQty);
                  const outDef = ITEM_BY_ID[rec.outputItemId];
                  return (
                    <div key={rec.id} className="cg-slot flex flex-col justify-between p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#fffdf7] border border-[#e0d2b6]">
                          {outDef && (
                            <ItemGlyphSvg category={outDef.category} color={outDef.color} className="w-8 h-8" />
                          )}
                        </div>
                        <div>
                          <h4 className="font-display text-lg font-bold text-[#342720]">{rec.name}</h4>
                          <p className="text-xs text-[#635147] mt-0.5">{rec.description}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                        <span
                          className={`rounded-lg px-2 py-0.5 ${
                            hasA >= rec.inputQty
                              ? 'bg-[#e3efd7] text-[#325224]'
                              : 'bg-[#f7ded9] text-[#7a3123]'
                          }`}
                        >
                          {ITEM_BY_ID[rec.inputItemId]?.name} ({hasA}/{rec.inputQty})
                        </span>
                        {rec.secondaryItemId && rec.secondaryQty && (
                          <span
                            className={`rounded-lg px-2 py-0.5 ${
                              hasB >= rec.secondaryQty
                                ? 'bg-[#e3efd7] text-[#325224]'
                                : 'bg-[#f7ded9] text-[#7a3123]'
                            }`}
                          >
                            {ITEM_BY_ID[rec.secondaryItemId]?.name} ({hasB}/{rec.secondaryQty})
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!canGrind}
                        onClick={() => onGrind(rec.id)}
                        className="storybook-btn-primary mt-3 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed rounded-xl py-2 text-xs font-bold"
                      >
                        <Hammer className="h-3.5 w-3.5" />
                        Grind &amp; Refine (+{rec.outputQty} {outDef?.name})
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {menu === 'chest' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#f5ebd4] border border-[#e0d2b6] px-4 py-3 text-xs font-medium text-[#5a3e2b]">
                Store extra seeds, ore, harvests, and dishes safely inside your Oak Farmhouse Storage Chest. Items persist across saves!
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-[#fbf2df] border border-[#6b4b34]/25 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-[#342720] flex items-center gap-1.5">
                      <Package className="h-4 w-4 text-[#5cb398]" /> Backpack ({state.inventory.reduce((s, x) => s + x.quantity, 0)})
                    </h3>
                    <span className="text-[11px] font-semibold text-[#635147]">Deposit into Chest</span>
                  </div>
                  {state.inventory.length === 0 ? (
                    <p className="text-xs text-[#635147] py-4 text-center">Backpack is empty.</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {state.inventory.map((slot) => {
                        const def = ITEM_BY_ID[slot.itemId];
                        if (!def) return null;
                        return (
                          <div key={slot.itemId} className="flex items-center justify-between gap-2 rounded-xl bg-[#fffaf0] border border-[#e0d2b6] px-3 py-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <ItemGlyphSvg category={def.category} color={def.color} className="w-6 h-6 shrink-0" />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#342720] truncate">{def.name}</div>
                                <div className="font-mono-num text-[10px] text-[#635147]">Qty: {slot.quantity}</div>
                              </div>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onDepositChest?.(slot.itemId, 1)}
                                className="cg-btn-sage cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold"
                              >
                                Store 1
                              </button>
                              {slot.quantity > 1 && (
                                <button
                                  type="button"
                                  onClick={() => onDepositChest?.(slot.itemId, slot.quantity)}
                                  className="storybook-btn cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold"
                                >
                                  All
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-[#fbf2df] border border-[#6b4b34]/25 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-[#342720] flex items-center gap-1.5">
                      <Home className="h-4 w-4 text-[#d67a5c]" /> Oak Chest ({state.storageChest.reduce((s, x) => s + x.quantity, 0)})
                    </h3>
                    <span className="text-[11px] font-semibold text-[#635147]">Take to Backpack</span>
                  </div>
                  {state.storageChest.length === 0 ? (
                    <p className="text-xs text-[#635147] py-4 text-center">Storage chest is empty.</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {state.storageChest.map((slot) => {
                        const def = ITEM_BY_ID[slot.itemId];
                        if (!def) return null;
                        return (
                          <div key={slot.itemId} className="flex items-center justify-between gap-2 rounded-xl bg-[#fffaf0] border border-[#e0d2b6] px-3 py-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <ItemGlyphSvg category={def.category} color={def.color} className="w-6 h-6 shrink-0" />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#342720] truncate">{def.name}</div>
                                <div className="font-mono-num text-[10px] text-[#635147]">Stored: {slot.quantity}</div>
                              </div>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onWithdrawChest?.(slot.itemId, 1)}
                                className="storybook-btn-primary cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold"
                              >
                                Take 1
                              </button>
                              {slot.quantity > 1 && (
                                <button
                                  type="button"
                                  onClick={() => onWithdrawChest?.(slot.itemId, slot.quantity)}
                                  className="storybook-btn cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold"
                                >
                                  All
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {menu === 'kitchen' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fbf2df] border border-[#e0d2b6] px-4 py-3 text-xs font-medium text-[#5a3e2b]">
                <span>Cook home-style farmhouse meals to restore energy for mining, tilling, and long nights by the campfire!</span>
                <span className="font-mono-num font-bold text-[#342720]">
                  Energy: {Math.round(state.player.energy)} / {state.player.maxEnergy}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {COOKING_RECIPES.map((rec) => {
                  const dish = ITEM_BY_ID[rec.itemId];
                  const canCook = rec.ingredients.every(
                    (ing) => getItemCount(state.inventory, ing.itemId) >= ing.quantity,
                  );
                  return (
                    <div key={rec.id} className="cg-slot flex flex-col justify-between p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#fffdf7] border border-[#e0d2b6]">
                          <ItemGlyphSvg
                            category={dish?.category ?? 'food'}
                            color={dish?.color ?? '#e2985d'}
                            className="w-8 h-8"
                          />
                        </div>
                        <div>
                          <h4 className="font-display text-lg font-bold text-[#342720]">{rec.name}</h4>
                          <p className="text-xs text-[#635147] mt-0.5">{rec.description}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                        {rec.ingredients.map((ing) => {
                          const have = getItemCount(state.inventory, ing.itemId);
                          return (
                            <span
                              key={ing.itemId}
                              className={`rounded-lg px-2 py-0.5 ${
                                have >= ing.quantity
                                  ? 'bg-[#e3efd7] text-[#325224]'
                                  : 'bg-[#f7ded9] text-[#7a3123]'
                              }`}
                            >
                              {ITEM_BY_ID[ing.itemId]?.name ?? ing.itemId} ({have}/{ing.quantity})
                            </span>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        disabled={!canCook}
                        onClick={() => onCook?.(rec.id)}
                        className="storybook-btn-primary mt-3 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed rounded-xl py-2 text-xs font-bold"
                      >
                        <ChefHat className="h-3.5 w-3.5" />
                        Cook {dish?.name ?? rec.name}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {menu === 'quests' && (
            <div className="space-y-4">
              {state.quests.map((qp) => {
                const def = QUEST_BY_ID[qp.questId];
                if (!def) return null;
                const giver = NPC_BY_ID[def.giverId];
                const pct = Math.min(100, Math.round((qp.progress / def.objective.count) * 100));
                return (
                  <div
                    key={qp.questId}
                    className={`rounded-2xl border p-4 ${
                      qp.status === 'completed'
                        ? 'bg-[#e8f0df]/70 border-[#5c8148]/40'
                        : 'bg-[#fffaf0] border-[#6b4b34]/25'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#7c5d3d]">
                          {def.type} quest · {giver?.name ?? 'Village'}
                        </span>
                        <h4 className="font-display text-lg font-bold text-[#3d2b1f]">{def.title}</h4>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#4a6939]">
                        {qp.status === 'completed' ? 'Completed' : `${qp.progress}/${def.objective.count}`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5a3e2b]">{def.description}</p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#6b4b34]/15">
                      <div style={{ width: `${pct}%` }} className="h-full bg-[#7aa85c]" />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[#6b4b34]">
                      <span>{def.objective.label}</span>
                      <span className="font-semibold">Reward: {def.rewardCoins} coins</span>
                    </div>
                  </div>
                );
              })}

              <div className="mt-6">
                <h3 className="font-display text-lg font-bold text-[#3d2b1f] mb-3">
                  Village Residents ({NPCS.length})
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {NPCS.map((npc) => {
                    const f = state.friendships[npc.id] || 0;
                    const hearts = Math.min(5, Math.floor(f / 20));
                    return (
                      <div key={npc.id} className="flex items-center gap-3 rounded-2xl bg-[#fbf2df] border border-[#6b4b34]/20 p-3">
                        <NpcPortrait npc={npc} size={56} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-bold text-[#3d2b1f]">{npc.name}</h4>
                            <span className="text-xs text-[#d46b82]">{'♥'.repeat(hearts)}{'♡'.repeat(5 - hearts)}</span>
                          </div>
                          <p className="text-[11px] text-[#6b4b34] truncate">{npc.role} · {npc.homeLocation}</p>
                          <p className="text-[10px] text-[#7c5d3d] truncate mt-0.5">{npc.storyNote}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {menu === 'crafting' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {CRAFTING_RECIPES.map((r) => {
                const canCraft = r.ingredients.every(
                  (ing) => getItemCount(state.inventory, ing.itemId) >= ing.quantity,
                );
                return (
                  <div key={r.id} className="flex flex-col justify-between rounded-2xl bg-[#fffaf0] border border-[#6b4b34]/25 p-4">
                    <div>
                      <h4 className="font-display text-lg font-bold text-[#3d2b1f]">{r.name}</h4>
                      <p className="mt-1 text-xs text-[#6b4b34]">{r.description}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {r.ingredients.map((ing) => {
                          const have = getItemCount(state.inventory, ing.itemId);
                          return (
                            <span
                              key={ing.itemId}
                              className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                                have >= ing.quantity
                                  ? 'bg-[#e6f0de] text-[#3d5e2f]'
                                  : 'bg-[#f5e3dc] text-[#8a4534]'
                              }`}
                            >
                              {ITEM_BY_ID[ing.itemId]?.name}: {have}/{ing.quantity}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canCraft}
                      onClick={() => onCraft(r.id)}
                      className={`mt-4 rounded-xl px-4 py-2 text-xs font-semibold ${
                        canCraft
                          ? 'storybook-btn-primary cursor-pointer'
                          : 'bg-[#e0d4be] text-[#7d6854] cursor-not-allowed border border-[#6b4b34]/20'
                      }`}
                    >
                      Craft & Place on Farm
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {menu === 'upgrades' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {(['all', 'house', 'farm', 'animals', 'tools'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setUpgradeFilter(cat)}
                    className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold capitalize border ${
                      upgradeFilter === cat
                        ? 'bg-[#7ea06c] border-[#435e36] text-[#fffaf0]'
                        : 'bg-[#fffaf0] border-[#6b4b34]/30 text-[#4a3525]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {UPGRADE_DEFS.filter((u) => upgradeFilter === 'all' || u.category === upgradeFilter).map((up) => {
                  const done = up.isCompleted(state.upgrades);
                  const avail = up.isAvailable(state.upgrades);
                  const wood = getItemCount(state.inventory, 'wood');
                  const stone = getItemCount(state.inventory, 'stone');
                  const affordable =
                    state.player.coins >= up.costCoins && wood >= up.woodCost && stone >= up.stoneCost;
                  return (
                    <div
                      key={up.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 ${
                        done ? 'bg-[#e8f0df]/70 border-[#5c8148]/40' : 'bg-[#fffaf0] border-[#6b4b34]/25'
                      }`}
                    >
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#7c5d3d]">
                          {up.category}
                        </span>
                        <h4 className="font-display text-lg font-bold text-[#3d2b1f]">{up.name}</h4>
                        <p className="mt-1 text-xs text-[#6b4b34]">{up.description}</p>
                        <p className="mt-1.5 text-[11px] font-semibold text-[#4b6e3c]">{up.effectLabel}</p>
                        {!done && (
                          <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold text-[#5a3e2b]">
                            <span>{up.costCoins} coins</span>
                            <span>· {up.woodCost} Timber</span>
                            {up.stoneCost > 0 && <span>· {up.stoneCost} Stone</span>}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={done || !avail || !affordable}
                        onClick={() => onUpgrade(up.id)}
                        className={`mt-4 rounded-xl px-4 py-2 text-xs font-semibold ${
                          done
                            ? 'bg-[#d7e6cb] text-[#3d5c2e]'
                            : avail && affordable
                              ? 'storybook-btn-primary cursor-pointer'
                              : 'bg-[#e0d4be] text-[#7d6854] cursor-not-allowed border border-[#6b4b34]/20'
                        }`}
                      >
                        {done ? 'Completed' : !avail ? 'Requires Previous Tier' : 'Build Upgrade'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {menu === 'animals' && (
            <div className="space-y-5">
              {/* Pet Companion Card */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#fbf2df] border border-[#6b4b34]/25 p-4">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#8c6443]">Companion {state.pet.species}</span>
                  <h3 className="font-display text-xl font-bold text-[#3d2b1f]">{state.pet.name}</h3>
                  <p className="text-xs text-[#6b4b34]">
                    Affection: {state.pet.affection}/100 · Happiness: {state.pet.happiness}/100
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={onPetInteract} className="storybook-btn-primary cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold">
                    Pet & Feed (F)
                  </button>
                  <button type="button" onClick={() => onOpenShop('livestock')} className="storybook-btn cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold">
                    Adopt Animals
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {state.animals.map((a) => (
                  <div key={a.id} className="rounded-2xl bg-[#fffaf0] border border-[#6b4b34]/25 p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-display text-lg font-bold text-[#3d2b1f]">{a.name}</h4>
                      <span className="text-[11px] font-semibold capitalize text-[#6b4b34]">{a.species}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#6b4b34]">
                      Affection {a.affection} ♥ · Happy {a.happiness}%
                    </p>
                    <p className="mt-1 text-[11px] text-[#5a3e2b]">
                      {a.productReady ? `Ready: ${ITEM_BY_ID[a.productItemId]?.name}` : a.fedToday ? 'Fed & resting' : 'Waiting for care'}
                    </p>
                    <button
                      type="button"
                      onClick={() => onInteractAnimal(a.id)}
                      className="storybook-btn mt-3 w-full cursor-pointer rounded-xl py-1.5 text-xs font-semibold"
                    >
                      {a.productReady ? 'Gather & Pet' : 'Pet & Feed'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {menu === 'shop' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {(['general', 'bakery', 'blacksmith', 'carpenter', 'livestock'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onOpenShop(st)}
                    className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold capitalize border ${
                      shopType === st
                        ? 'bg-[#7ea06c] border-[#435e36] text-[#fffaf0]'
                        : 'bg-[#fffaf0] border-[#6b4b34]/30 text-[#4a3525]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {shopType === 'livestock' ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={animalCustomName}
                    onChange={(e) => setAnimalCustomName(e.target.value)}
                    placeholder="Optional name for your new animal..."
                    className="w-full max-w-xs rounded-xl border border-[#6b4b34]/40 bg-[#fffdf7] px-3 py-2 text-xs font-semibold"
                  />
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {ANIMAL_SHOP_CATALOG.map((item) => (
                      <div key={item.species} className="flex flex-col justify-between rounded-2xl bg-[#fffaf0] border border-[#6b4b34]/25 p-4">
                        <div>
                          <h4 className="font-display text-lg font-bold text-[#3d2b1f]">{item.name}</h4>
                          <p className="mt-1 text-xs text-[#6b4b34]">{item.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAdoptAnimal(item.species, animalCustomName)}
                          className="storybook-btn-primary mt-3 cursor-pointer rounded-xl py-2 text-xs font-semibold"
                        >
                          Adopt ({item.price} coins)
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {SHOP_STOCK[shopType].map((itemId) => {
                    const def = ITEM_BY_ID[itemId];
                    if (!def || !def.buyPrice) return null;
                    const ownedFurnCount = def.furnitureKind
                      ? state.upgrades.houseItems.filter((h) => h.kind === def.furnitureKind).length +
                        state.upgrades.furnitureInventory.filter((k) => k === def.furnitureKind).length
                      : 0;
                    return (
                      <div key={itemId} className="cg-slot flex flex-col justify-between p-3.5">
                        <div className="flex items-start gap-2.5">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fffdf7] border border-[#e0d2b6]">
                            <ItemGlyphSvg category={def.category} color={def.color} className="w-7 h-7" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-[#342720]">{def.name}</h4>
                            <p className="text-[11px] text-[#635147] mt-0.5">{def.description}</p>
                            {def.furnitureKind && ownedFurnCount > 0 && (
                              <span className="inline-block mt-1 rounded bg-[#e8f6f0] px-1.5 py-0.5 text-[10px] font-bold text-[#3f846f]">
                                Owned: {ownedFurnCount}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => onBuyItem(itemId, 1)}
                            className="storybook-btn-primary flex-1 cursor-pointer rounded-xl py-1.5 text-xs font-semibold"
                          >
                            Buy ({def.buyPrice})
                          </button>
                          {def.stackable && (
                            <button
                              type="button"
                              onClick={() => onBuyItem(itemId, 5)}
                              className="storybook-btn cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold"
                            >
                              ×5
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {menu === 'house' && (
            <div className="grid gap-6 lg:grid-cols-[1fr_290px]">
              <div className="space-y-4">
                {/* Interactive Walkable Room & Furniture Layout Stage */}
                <div
                  style={{
                    backgroundColor: WALLPAPERS.find((w) => w.id === state.upgrades.wallpaper)?.color ?? '#f7efe0',
                  }}
                  className="relative h-64 overflow-hidden rounded-2xl border-2 border-[#6b4b34] shadow-inner"
                >
                  {/* Fireplace + Windows */}
                  <div className="absolute left-8 top-4 h-12 w-16 rounded-lg border-3 border-[#7a5335] bg-[#d8eef7]" />
                  <div className="absolute right-8 top-4 h-12 w-16 rounded-lg border-3 border-[#7a5335] bg-[#d8eef7]" />
                  <div className="absolute left-1/2 top-2 -translate-x-1/2 h-14 w-16 rounded-t-xl border-2 border-[#4a3525] bg-[#b47462] flex items-end justify-center pb-1">
                    <div className="h-7 w-9 rounded-t-lg bg-[#ff9b54]" />
                  </div>

                  {/* Floorboards */}
                  <div
                    style={{
                      backgroundColor: FLOORINGS.find((f) => f.id === state.upgrades.flooring)?.color ?? '#c4986a',
                    }}
                    className="absolute inset-x-0 bottom-0 top-14 border-t-4 border-[#6b4b34]"
                  >
                    {state.upgrades.houseItems.map((it) => {
                      const sel = it.id === selectedHouseItemId;
                      return (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => setSelectedHouseItemId(it.id)}
                          style={{
                            left: `${(it.x / 16) * 100}%`,
                            top: `${((it.y - 2) / 9) * 100}%`,
                          }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-xl px-2 py-1 text-[10px] font-bold transition-transform ${
                            sel
                              ? 'bg-[#67bfa4] text-[#fffdf7] ring-2 ring-[#342720] scale-110 z-10'
                              : 'bg-[#fffaf0]/95 border border-[#6b4b34]/60 text-[#342720]'
                          }`}
                        >
                          {it.kind.replace('_', ' ')}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Furniture Controls */}
                {(() => {
                  const selItem = state.upgrades.houseItems.find((i) => i.id === selectedHouseItemId);
                  if (!selItem) return null;
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f5ebd4] border border-[#e0d2b6] px-4 py-2.5">
                      <span className="text-xs font-bold text-[#342720]">
                        Selected: {selItem.name} ({selItem.rotation}°)
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        <button type="button" onClick={() => onMoveFurniture(selItem.id, -0.7, 0)} className="storybook-btn cursor-pointer rounded-lg p-1.5" aria-label="Move left"><ArrowLeft className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => onMoveFurniture(selItem.id, 0, -0.7)} className="storybook-btn cursor-pointer rounded-lg p-1.5" aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => onMoveFurniture(selItem.id, 0, 0.7)} className="storybook-btn cursor-pointer rounded-lg p-1.5" aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => onMoveFurniture(selItem.id, 0.7, 0)} className="storybook-btn cursor-pointer rounded-lg p-1.5" aria-label="Move right"><ArrowRight className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => onRotateFurniture(selItem.id)} className="storybook-btn flex items-center gap-1 cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold">
                          <RotateCw className="h-3.5 w-3.5" /> Rotate
                        </button>
                        <button type="button" onClick={() => onRemoveFurniture(selItem.id)} className="cg-btn-coral flex items-center gap-1 cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold">
                          <Trash2 className="h-3.5 w-3.5" /> Store
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Place Owned Inventory Furniture */}
                {state.upgrades.furnitureInventory.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold uppercase text-[#6b4b34]">Place From Cottage Inventory</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {state.upgrades.furnitureInventory.map((kind, idx) => {
                        const cat = FURNITURE_CATALOG.find((c) => c.kind === kind);
                        return (
                          <button
                            key={`${kind}_${idx}`}
                            type="button"
                            onClick={() => onPlaceFurniture(kind)}
                            className="cg-btn-sage cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold"
                          >
                            + Place {cat?.name ?? kind}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-xs font-semibold uppercase text-[#6b4b34]">Wallpaper</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {WALLPAPERS.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onDecorUpdate(w.id, undefined)}
                        className={`flex items-center gap-2 cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold border-2 ${
                          state.upgrades.wallpaper === w.id ? 'border-[#5c8148] bg-[#e8f0df]' : 'border-[#6b4b34]/25 bg-[#fffaf0]'
                        }`}
                      >
                        <span style={{ backgroundColor: w.color }} className="h-4 w-4 rounded-full border border-[#4a3525]" />
                        {w.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-semibold uppercase text-[#6b4b34]">Flooring</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {FLOORINGS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onDecorUpdate(undefined, f.id)}
                        className={`flex items-center gap-2 cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold border-2 ${
                          state.upgrades.flooring === f.id ? 'border-[#5c8148] bg-[#e8f0df]' : 'border-[#6b4b34]/25 bg-[#fffaf0]'
                        }`}
                      >
                        <span style={{ backgroundColor: f.color }} className="h-4 w-4 rounded-full border border-[#4a3525]" />
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center justify-between rounded-2xl bg-[#fbf2df] border border-[#6b4b34]/25 p-4 text-center">
                <div>
                  <h4 className="font-display text-lg font-bold text-[#3d2b1f]">
                    {state.upgrades.houseLevel === 1 ? 'Starter Cottage' : state.upgrades.houseLevel === 2 ? 'Improved Farmhouse' : 'Storybook Manor'}
                  </h4>
                  <p className="text-xs text-[#6b4b34] mt-1">
                    Walk right inside your cottage anytime to sleep in bed, change dresses at your wardrobe, and arrange furniture!
                  </p>
                </div>
                <CharacterPreviewSvg appearance={state.appearance} className="w-28 h-36 my-2" />
                <div className="flex flex-col gap-2 w-full">
                  {state.location === 'world' ? (
                    <button
                      type="button"
                      onClick={() => {
                        onEnterHouse();
                        onClose();
                      }}
                      className="cg-dock-mint flex items-center justify-center gap-1.5 cursor-pointer rounded-xl py-2.5 text-xs font-bold"
                    >
                      <Home className="h-4 w-4" /> Step Inside Farmhouse
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onExitHouse();
                        onClose();
                      }}
                      className="storybook-btn flex items-center justify-center gap-1.5 cursor-pointer rounded-xl py-2.5 text-xs font-bold"
                    >
                      <Home className="h-4 w-4" /> Step Outside to Farm
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenMenuDirect?.('kitchen')}
                    className="storybook-btn flex items-center justify-center gap-1.5 cursor-pointer rounded-xl py-2 text-xs font-semibold"
                  >
                    <ChefHat className="h-4 w-4" /> Kitchen Stove (Cook)
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMenuDirect?.('chest')}
                    className="storybook-btn flex items-center justify-center gap-1.5 cursor-pointer rounded-xl py-2 text-xs font-semibold"
                  >
                    <Package className="h-4 w-4" /> Open Storage Chest
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMenuDirect?.('wardrobe')}
                    className="storybook-btn flex items-center justify-center gap-1.5 cursor-pointer rounded-xl py-2 text-xs font-semibold"
                  >
                    <Shirt className="h-4 w-4" /> Change Dress (Wardrobe)
                  </button>
                  <button type="button" onClick={onSleep} className="storybook-btn-primary cursor-pointer rounded-xl py-2.5 text-xs font-semibold">
                    Sleep Until Morning
                  </button>
                  <button type="button" onClick={() => onOpenShop('carpenter')} className="storybook-btn cursor-pointer rounded-xl py-2 text-xs font-semibold">
                    Buy More Furniture
                  </button>
                </div>
              </div>
            </div>
          )}

          {menu === 'profile' && (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <CharacterPreviewSvg appearance={state.appearance} className="w-40 h-52" />
              <div className="flex-1 space-y-3">
                <h3 className="font-display text-3xl font-bold text-[#3d2b1f]">{state.appearance.name}</h3>
                <p className="text-sm text-[#6b4b34]">
                  Year {state.time.year} · {state.time.season} Day {state.time.day} · {state.mode === 'free_exploration' ? 'Free Exploration' : 'Story Journey'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                  {[
                    ['Crops Harvested', state.stats.cropsHarvested],
                    ['Fish Caught', state.stats.fishCaught],
                    ['Trees Chopped', state.stats.treesChopped],
                    ['Rocks Mined', state.stats.rocksMined],
                    ['Torches Lit', state.stats.torchesLit],
                    ['Zones Explored', `${state.discoveredZones.length}/7`],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="rounded-xl bg-[#fbf2df] border border-[#6b4b34]/20 p-3">
                      <div className="font-mono-num text-lg font-bold text-[#3d2b1f]">{val}</div>
                      <div className="text-[11px] font-medium text-[#6b4b34]">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {menu === 'settings' && (
            <div className="space-y-5 max-w-2xl mx-auto py-1">
              {/* Settings Sub-Tabs */}
              <div className="flex flex-wrap gap-2 rounded-2xl bg-[#f5ebd4] border border-[#e0d2b6] p-1.5">
                {[
                  { id: 'audio' as const, label: 'Audio & Display', icon: Volume2 },
                  { id: 'keys' as const, label: 'PC Key Controls', icon: Keyboard },
                  { id: 'touch' as const, label: 'Touch Layout', icon: Smartphone },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = settingsTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSettingsTab(tab.id)}
                      className={`flex flex-1 min-w-[130px] items-center justify-center gap-2 cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                        active ? 'cg-dock-mint' : 'text-[#4a392f] hover:bg-[#fffaf0]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {settingsTab === 'audio' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#fbf2df] border border-[#e0d2b6] p-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#635147]">Soundscape</span>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ muted: !state.settings.muted })}
                        className={`flex items-center gap-1.5 cursor-pointer rounded-xl px-3 py-1 text-xs font-bold border ${
                          state.settings.muted
                            ? 'bg-[#faebe6] border-[#cc6d5e] text-[#8a3a2c]'
                            : 'bg-[#fffaf0] border-[#d6c6a8] text-[#342720]'
                        }`}
                      >
                        {state.settings.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                        {state.settings.muted ? 'Muted' : 'Sound On'}
                      </button>
                    </div>
                    {[
                      { label: 'SFX Volume', key: 'sfxVolume' as const, val: state.settings.sfxVolume },
                      { label: 'Music Volume', key: 'musicVolume' as const, val: state.settings.musicVolume },
                      { label: 'Nature Ambient', key: 'ambientVolume' as const, val: state.settings.ambientVolume },
                    ].map((row) => (
                      <div key={row.key} className="flex items-center justify-between gap-4">
                        <label htmlFor={row.key} className="text-sm font-semibold text-[#342720] w-36 shrink-0">
                          {row.label}
                        </label>
                        <input
                          id={row.key}
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={row.val}
                          onChange={(e) => onUpdateSettings({ [row.key]: Number(e.target.value) })}
                          className="cg-slider flex-1"
                        />
                        <span className="font-mono-num text-xs font-bold text-[#635147] w-10 text-right">
                          {Math.round(row.val * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>

                  {onToggleFullscreen && (
                    <div className="flex items-center justify-between rounded-2xl bg-[#f5ebd4] border border-[#e0d2b6] p-4">
                      <div>
                        <span className="block text-sm font-bold text-[#342720]">PC Window / Fullscreen</span>
                        <span className="text-[11px] text-[#635147]">Press F11 anytime on PC to toggle fullscreen</span>
                      </div>
                      <button
                        type="button"
                        onClick={onToggleFullscreen}
                        className="storybook-btn flex items-center gap-1.5 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold"
                      >
                        {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                        {isFullscreen ? 'Windowed' : 'Fullscreen'}
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between rounded-2xl bg-[#f5ebd4] border border-[#e0d2b6] p-4">
                    <div>
                      <span className="block text-sm font-bold text-[#342720]">Quick Touch Controls</span>
                      <span className="text-[11px] text-[#635147]">Auto detects mobile/touch, or force On/Off</span>
                    </div>
                    <div className="flex gap-1.5">
                      {(['auto', 'on', 'off'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onUpdateSettings({ showTouchControls: m })}
                          className={`cursor-pointer rounded-xl px-3 py-1 text-xs font-bold capitalize transition-colors ${
                            state.settings.showTouchControls === m
                              ? 'cg-dock-mint'
                              : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {settingsTab === 'keys' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fbf2df] border border-[#e0d2b6] p-3.5">
                    <div>
                      <span className="block text-sm font-bold text-[#342720]">Also Allow Arrow Keys to Move</span>
                      <span className="text-[11px] text-[#635147]">Keep ↑ ↓ ← → active alongside your custom movement keys</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ allowArrowMovement: !state.settings.allowArrowMovement })
                      }
                      className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                        state.settings.allowArrowMovement
                          ? 'cg-dock-mint'
                          : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                      }`}
                    >
                      {state.settings.allowArrowMovement ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  {(['Movement', 'Actions', 'Menus & Tools'] as const).map((group) => (
                    <div key={group} className="space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#635147] px-1">
                        {group}
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {KEY_ACTION_LIST.filter((item) => item.group === group).map((item) => {
                          const isCapturing = capturingAction === item.id;
                          const boundCode = state.settings.keybindings[item.id];
                          return (
                            <div
                              key={item.id}
                              className="flex items-center justify-between rounded-xl bg-[#fffaf0] border border-[#e0d2b6] px-3 py-2"
                            >
                              <span className="text-xs font-bold text-[#342720]">{item.label}</span>
                              <button
                                type="button"
                                onClick={() => setCapturingAction(isCapturing ? null : item.id)}
                                className={`cursor-pointer rounded-lg px-3 py-1 font-mono-num text-xs font-bold min-w-[76px] text-center transition-colors ${
                                  isCapturing
                                    ? 'cg-btn-coral animate-pulse'
                                    : 'bg-[#f5ebd4] border border-[#8a755e]/40 text-[#342720] hover:border-[#5cb398]'
                                }`}
                              >
                                {isCapturing ? 'Press key...' : formatKeyCode(boundCode)}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[#635147]">
                      Number keys <span className="font-mono-num font-bold">1–8</span> always select hotbar tools directly.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCapturingAction(null);
                        onUpdateSettings({
                          keybindings: { ...DEFAULT_KEYBINDINGS },
                          allowArrowMovement: true,
                        });
                      }}
                      className="storybook-btn flex items-center gap-1.5 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Default Keys
                    </button>
                  </div>
                </div>
              )}

              {settingsTab === 'touch' && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-[#fbf2df] border border-[#e0d2b6] p-3.5 space-y-2">
                      <span className="block text-xs font-bold uppercase tracking-wider text-[#635147]">
                        Touch Overlay Visibility
                      </span>
                      <div className="flex gap-1.5">
                        {(['auto', 'on', 'off'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => onUpdateSettings({ showTouchControls: m })}
                            className={`flex-1 cursor-pointer rounded-xl py-1.5 text-xs font-bold capitalize ${
                              state.settings.showTouchControls === m
                                ? 'cg-dock-mint'
                                : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#fbf2df] border border-[#e0d2b6] p-3.5 space-y-2">
                      <span className="block text-xs font-bold uppercase tracking-wider text-[#635147]">
                        Movement Icon Style
                      </span>
                      <div className="flex gap-1.5">
                        {(
                          [
                            { id: 'joystick', label: 'Joystick' },
                            { id: 'dpad', label: 'D-Pad Icons' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                touchLayout: { ...state.settings.touchLayout, moveStyle: opt.id },
                              })
                            }
                            className={`flex-1 cursor-pointer rounded-xl py-1.5 text-xs font-bold ${
                              state.settings.touchLayout.moveStyle === opt.id
                                ? 'cg-dock-mint'
                                : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#fbf2df] border border-[#e0d2b6] p-3.5 space-y-2">
                      <span className="block text-xs font-bold uppercase tracking-wider text-[#635147]">
                        Thumb Layout Handedness
                      </span>
                      <div className="flex gap-1.5">
                        {(
                          [
                            { id: 'left-move', label: 'Move Left' },
                            { id: 'right-move', label: 'Move Right' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                touchLayout: { ...state.settings.touchLayout, handedness: opt.id },
                              })
                            }
                            className={`flex-1 cursor-pointer rounded-xl py-1.5 text-xs font-bold ${
                              state.settings.touchLayout.handedness === opt.id
                                ? 'cg-dock-mint'
                                : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#fbf2df] border border-[#e0d2b6] p-3.5 space-y-2">
                      <span className="block text-xs font-bold uppercase tracking-wider text-[#635147]">
                        Icon &amp; Button Size
                      </span>
                      <div className="flex gap-1.5">
                        {(['compact', 'normal', 'large'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                touchLayout: { ...state.settings.touchLayout, scale: sz },
                              })
                            }
                            className={`flex-1 cursor-pointer rounded-xl py-1.5 text-xs font-bold capitalize ${
                              state.settings.touchLayout.scale === sz
                                ? 'cg-dock-mint'
                                : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#fbf2df] border border-[#e0d2b6] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-4">
                      <label htmlFor="touch-opacity" className="text-xs font-bold text-[#342720] w-36 shrink-0">
                        Overlay Opacity
                      </label>
                      <input
                        id="touch-opacity"
                        type="range"
                        min="0.55"
                        max="1"
                        step="0.05"
                        value={state.settings.touchLayout.opacity}
                        onChange={(e) =>
                          onUpdateSettings({
                            touchLayout: {
                              ...state.settings.touchLayout,
                              opacity: Number(e.target.value),
                            },
                          })
                        }
                        className="cg-slider flex-1"
                      />
                      <span className="font-mono-num text-xs font-bold text-[#635147] w-10 text-right">
                        {Math.round(state.settings.touchLayout.opacity * 100)}%
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            touchLayout: {
                              ...state.settings.touchLayout,
                              showSprintToggle: !state.settings.touchLayout.showSprintToggle,
                            },
                          })
                        }
                        className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                          state.settings.touchLayout.showSprintToggle
                            ? 'cg-dock-mint'
                            : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                        }`}
                      >
                        Sprint Icon: {state.settings.touchLayout.showSprintToggle ? 'Shown' : 'Hidden'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            touchLayout: {
                              ...state.settings.touchLayout,
                              showQuickIcons: !state.settings.touchLayout.showQuickIcons,
                            },
                          })
                        }
                        className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                          state.settings.touchLayout.showQuickIcons
                            ? 'cg-dock-mint'
                            : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                        }`}
                      >
                        Top Gear &amp; Rest Icons: {state.settings.touchLayout.showQuickIcons ? 'Shown' : 'Hidden'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            touchLayout: {
                              ...state.settings.touchLayout,
                              showMiniMap: !state.settings.touchLayout.showMiniMap,
                            },
                          })
                        }
                        className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                          state.settings.touchLayout.showMiniMap
                            ? 'cg-dock-mint'
                            : 'bg-[#fffaf0] border border-[#d6c6a8] text-[#4a392f]'
                        }`}
                      >
                        Mini-Map: {state.settings.touchLayout.showMiniMap ? 'Shown' : 'Hidden'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ touchLayout: { ...DEFAULT_TOUCH_LAYOUT } })}
                        className="storybook-btn flex items-center gap-1.5 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ml-auto"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset Touch
                      </button>
                    </div>
                  </div>

                  {/* Live Layout Preview */}
                  <div className="rounded-2xl border-2 border-dashed border-[#8a755e]/45 bg-[#dfe9ca]/65 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#635147] mb-2 text-center">
                      Live Touch Layout Preview
                    </div>
                    <div
                      style={{ opacity: state.settings.touchLayout.opacity }}
                      className="flex items-end justify-between px-2 py-1"
                    >
                      {state.settings.touchLayout.handedness === 'left-move' ? (
                        <>
                          <div className="rounded-xl border border-[#8a755e]/60 bg-[#fcf6e8] px-3 py-2 text-[11px] font-bold text-[#342720]">
                            {state.settings.touchLayout.moveStyle === 'dpad' ? '✚ D-Pad' : '◎ Joystick'}
                          </div>
                          <div className="rounded-lg bg-[#fcf6e8]/90 border border-[#8a755e]/40 px-2 py-1 text-[10px] font-bold text-[#635147]">
                            Tools 1–9
                          </div>
                          <div className="flex items-center gap-1.5">
                            {state.settings.touchLayout.showSprintToggle && (
                              <span className="rounded-full bg-[#fcf6e8] border border-[#8a755e] px-2 py-1 text-[10px] font-bold">
                                Run
                              </span>
                            )}
                            <span className="rounded-full bg-[#fcf6e8] border border-[#8a755e] px-2 py-1 text-[10px] font-bold">
                              ♥
                            </span>
                            <span className="rounded-full bg-[#a2dc88] border border-[#588f42] px-2.5 py-1 text-[10px] font-bold text-[#fffdf7]">
                              Act
                            </span>
                            <span className="rounded-full bg-[#67bfa4] border border-[#3f846f] px-3 py-1.5 text-[10px] font-bold text-[#fffdf7]">
                              Tool
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full bg-[#67bfa4] border border-[#3f846f] px-3 py-1.5 text-[10px] font-bold text-[#fffdf7]">
                              Tool
                            </span>
                            <span className="rounded-full bg-[#a2dc88] border border-[#588f42] px-2.5 py-1 text-[10px] font-bold text-[#fffdf7]">
                              Act
                            </span>
                            <span className="rounded-full bg-[#fcf6e8] border border-[#8a755e] px-2 py-1 text-[10px] font-bold">
                              ♥
                            </span>
                            {state.settings.touchLayout.showSprintToggle && (
                              <span className="rounded-full bg-[#fcf6e8] border border-[#8a755e] px-2 py-1 text-[10px] font-bold">
                                Run
                              </span>
                            )}
                          </div>
                          <div className="rounded-lg bg-[#fcf6e8]/90 border border-[#8a755e]/40 px-2 py-1 text-[10px] font-bold text-[#635147]">
                            Tools 1–9
                          </div>
                          <div className="rounded-xl border border-[#8a755e]/60 bg-[#fcf6e8] px-3 py-2 text-[11px] font-bold text-[#342720]">
                            {state.settings.touchLayout.moveStyle === 'dpad' ? '✚ D-Pad' : '◎ Joystick'}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5 pt-1">
                {!isTitleScreen ? (
                  <button
                    type="button"
                    onClick={onTitle}
                    className="cg-btn-sage w-full cursor-pointer rounded-2xl py-2.5 text-sm font-bold"
                  >
                    Return to Main Menu
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="cg-btn-sage w-full cursor-pointer rounded-2xl py-2.5 text-sm font-bold"
                  >
                    Save &amp; Back to Title
                  </button>
                )}
              </div>
              <p className="text-center font-mono-num text-[11px] text-[#8a755e]">
                Whispering Meadows · Cozy Grove × Stardew Valley Edition v2.1.0 (100% Offline)
              </p>
            </div>
          )}

          {menu === 'credits' && (
            <div className="text-center space-y-5 py-5">
              <GameEmblemSvg className="mx-auto h-28 w-28" />
              <div>
                <h3 className="font-display text-3xl font-bold text-[#342720]">Whispering Meadows</h3>
                <p className="text-xs font-bold uppercase tracking-widest text-[#5cb398] mt-1">
                  Hand-Drawn Illustrated Edition
                </p>
              </div>

              {/* Dedicated dignified Creator credit honoring Asif */}
              <div className="mx-auto max-w-md rounded-3xl bg-[#f7efd9] border-2 border-[#e0d2b6] px-6 py-5 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#cc6d5e]">
                  Created &amp; Directed By
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#342720]">Asif</p>
                <p className="mt-1 text-xs font-medium text-[#635147]">
                  Creative Direction · Art Vision · Game Design &amp; Production
                </p>
              </div>

              <p className="max-w-md mx-auto text-sm text-[#635147] leading-relaxed">
                An original cozy farming and life simulation RPG featuring hand-inked storybook environments, expressive illustrated characters, procedural watercolor surfaces, and acoustic Web Audio soundscapes.
              </p>

              <p className="text-xs font-semibold text-[#8a755e]">
                Designed to play 100% offline on PC and Android with local device saves.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
