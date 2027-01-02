import {
  KeyActionId,
  KeyBindings,
  TouchLayoutConfig,
  WorldSettings,
} from '../types';

export const DEFAULT_KEYBINDINGS: KeyBindings = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  run: 'ShiftLeft',
  useTool: 'Space',
  interact: 'KeyE',
  pet: 'KeyF',
  inventory: 'KeyI',
  map: 'KeyM',
  quests: 'KeyJ',
  prevTool: 'KeyQ',
  nextTool: 'KeyR',
  pause: 'Escape',
};

export const DEFAULT_TOUCH_LAYOUT: TouchLayoutConfig = {
  moveStyle: 'joystick',
  handedness: 'left-move',
  scale: 'normal',
  opacity: 0.92,
  showQuickIcons: true,
  showSprintToggle: true,
  showMiniMap: true,
};

export function createDefaultSettings(freeExploration = false): WorldSettings {
  return {
    musicVolume: 0.45,
    sfxVolume: 0.65,
    ambientVolume: 0.4,
    muted: false,
    showTouchControls: 'auto',
    freeExploration,
    allowArrowMovement: true,
    keybindings: { ...DEFAULT_KEYBINDINGS },
    touchLayout: { ...DEFAULT_TOUCH_LAYOUT },
  };
}

export interface KeyActionMeta {
  id: KeyActionId;
  label: string;
  group: 'Movement' | 'Actions' | 'Menus & Tools';
}

export const KEY_ACTION_LIST: KeyActionMeta[] = [
  { id: 'moveUp', label: 'Move Up', group: 'Movement' },
  { id: 'moveDown', label: 'Move Down', group: 'Movement' },
  { id: 'moveLeft', label: 'Move Left', group: 'Movement' },
  { id: 'moveRight', label: 'Move Right', group: 'Movement' },
  { id: 'run', label: 'Hold to Run', group: 'Movement' },
  { id: 'useTool', label: 'Use Tool / Torch / Fish', group: 'Actions' },
  { id: 'interact', label: 'Interact / Enter House', group: 'Actions' },
  { id: 'pet', label: 'Pet Companion', group: 'Actions' },
  { id: 'prevTool', label: 'Previous Tool', group: 'Menus & Tools' },
  { id: 'nextTool', label: 'Next Tool', group: 'Menus & Tools' },
  { id: 'inventory', label: 'Backpack', group: 'Menus & Tools' },
  { id: 'map', label: 'Stardew Map', group: 'Menus & Tools' },
  { id: 'quests', label: 'Quest Journal', group: 'Menus & Tools' },
  { id: 'pause', label: 'Pause / Back', group: 'Menus & Tools' },
];

export function normalizeKeyCode(code: string): string {
  if (code === 'ShiftRight') return 'ShiftLeft';
  if (code === 'ControlRight') return 'ControlLeft';
  if (code === 'AltRight') return 'AltLeft';
  return code;
}

const SPECIAL_KEY_LABELS: Record<string, string> = {
  Space: 'Space',
  Escape: 'Esc',
  Tab: 'Tab',
  Enter: 'Enter',
  NumpadEnter: 'NumEnter',
  Backspace: 'Bksp',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'Ctrl',
  AltLeft: 'Alt',
  AltRight: 'Alt',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
};

export function formatKeyCode(code: string): string {
  if (!code) return '?';
  if (SPECIAL_KEY_LABELS[code]) return SPECIAL_KEY_LABELS[code];
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num${code.slice(6)}`;
  return code;
}

export function matchesKeyCode(eventCode: string, boundCode: string): boolean {
  if (!eventCode || !boundCode) return false;
  return normalizeKeyCode(eventCode) === normalizeKeyCode(boundCode);
}

export function remapKeyBinding(
  current: KeyBindings,
  action: KeyActionId,
  rawNewCode: string,
): KeyBindings {
  const newCode = normalizeKeyCode(rawNewCode);
  const previousCode = current[action];
  const next: KeyBindings = { ...current };
  for (const key of Object.keys(next) as KeyActionId[]) {
    if (key !== action && normalizeKeyCode(next[key]) === newCode) {
      next[key] = previousCode;
    }
  }
  next[action] = newCode;
  return next;
}

function clamp01(val: unknown, fallback: number, min = 0, max = 1): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

export function normalizeWorldSettings(
  raw: Partial<WorldSettings> | undefined | null,
  freeExplorationFallback = false,
): WorldSettings {
  const base = createDefaultSettings(freeExplorationFallback);
  if (!raw || typeof raw !== 'object') return base;

  const touchRaw = (raw.touchLayout ?? {}) as Partial<TouchLayoutConfig>;
  const kbRaw = (raw.keybindings ?? {}) as Partial<KeyBindings>;
  const keybindings: KeyBindings = { ...base.keybindings };
  for (const action of Object.keys(base.keybindings) as KeyActionId[]) {
    if (typeof kbRaw[action] === 'string' && kbRaw[action]!.length > 0) {
      keybindings[action] = normalizeKeyCode(kbRaw[action]!);
    }
  }

  return {
    musicVolume: clamp01(raw.musicVolume, base.musicVolume),
    sfxVolume: clamp01(raw.sfxVolume, base.sfxVolume),
    ambientVolume: clamp01(raw.ambientVolume, base.ambientVolume),
    muted: typeof raw.muted === 'boolean' ? raw.muted : base.muted,
    showTouchControls:
      raw.showTouchControls === 'on' || raw.showTouchControls === 'off' || raw.showTouchControls === 'auto'
        ? raw.showTouchControls
        : base.showTouchControls,
    freeExploration:
      typeof raw.freeExploration === 'boolean' ? raw.freeExploration : base.freeExploration,
    allowArrowMovement:
      typeof raw.allowArrowMovement === 'boolean' ? raw.allowArrowMovement : base.allowArrowMovement,
    keybindings,
    touchLayout: {
      moveStyle:
        touchRaw.moveStyle === 'dpad' || touchRaw.moveStyle === 'joystick'
          ? touchRaw.moveStyle
          : base.touchLayout.moveStyle,
      handedness:
        touchRaw.handedness === 'right-move' || touchRaw.handedness === 'left-move'
          ? touchRaw.handedness
          : base.touchLayout.handedness,
      scale:
        touchRaw.scale === 'compact' || touchRaw.scale === 'normal' || touchRaw.scale === 'large'
          ? touchRaw.scale
          : base.touchLayout.scale,
      opacity: clamp01(touchRaw.opacity, base.touchLayout.opacity, 0.55, 1),
      showQuickIcons:
        typeof touchRaw.showQuickIcons === 'boolean'
          ? touchRaw.showQuickIcons
          : base.touchLayout.showQuickIcons,
      showSprintToggle:
        typeof touchRaw.showSprintToggle === 'boolean'
          ? touchRaw.showSprintToggle
          : base.touchLayout.showSprintToggle,
      showMiniMap:
        typeof touchRaw.showMiniMap === 'boolean'
          ? touchRaw.showMiniMap
          : base.touchLayout.showMiniMap,
    },
  };
}
