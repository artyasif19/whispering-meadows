import { GameState, WorldSettings } from '../types';
import { normalizeWorldSettings } from './controls';
import { validateSaveData } from './gameRules';

const SAVE_KEY = 'whispering_meadows_save_v2';
const LEGACY_SAVE_KEY = 'whispering_meadows_save_v1';
const SETTINGS_KEY = 'whispering_meadows_settings_v1';

export function hasSavedGame(): boolean {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return validateSaveData(parsed) !== null;
  } catch {
    return false;
  }
}

export function saveGameState(state: GameState): boolean {
  try {
    const snapshot: GameState = {
      ...state,
      screen: 'playing',
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
    saveGlobalSettings(state.settings);
    return true;
  } catch {
    return false;
  }
}

export function loadGameState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return validateSaveData(parsed);
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(LEGACY_SAVE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function saveGlobalSettings(settings: WorldSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeWorldSettings(settings)));
  } catch {
    // ignore storage errors
  }
}

export function loadGlobalSettings(): WorldSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return normalizeWorldSettings(null);
    return normalizeWorldSettings(JSON.parse(raw));
  } catch {
    return normalizeWorldSettings(null);
  }
}
