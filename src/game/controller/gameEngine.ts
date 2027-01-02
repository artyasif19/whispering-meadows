import Phaser from 'phaser';
import { ITEM_BY_ID } from '../data/items';
import { NPC_BY_ID, NPCS } from '../data/npcs';
import { QUEST_BY_ID } from '../data/quests';
import {
  createWorldLayout,
  isFishableTile,
  ZONE_NAMES,
} from '../data/worldData';
import { WorldScene } from '../scenes/WorldScene';
import { audioEngine } from '../systems/audioEngine';
import { normalizeWorldSettings } from '../systems/controls';
import {
  addItem,
  advanceQuestObjective,
  advanceToNextDay,
  buyAnimal,
  buyShopItem,
  buyUpgrade,
  calculateShippingValue,
  chopTree,
  cookRecipe,
  craftRecipe,
  createNewGameState,
  cutGrassNode,
  depositToChest,
  eatFood,
  getDefaultAppearance,
  getItemCount,
  getTimePeriod,
  grindRecipe,
  harvestBush,
  harvestPlot,
  isFarmTileTillable,
  isNightHour,
  lightTorch,
  mineRock,
  moveHouseFurniture,
  placeHouseFurniture,
  plantSeed,
  removeHouseFurniture,
  removeItem,
  rollFishForZone,
  rotateHouseFurniture,
  setHouseStyle,
  tillPlot,
  updateCharacterAppearance,
  waterPlot,
  withdrawFromChest,
} from '../systems/gameRules';
import {
  hasSavedGame,
  loadGameState,
  loadGlobalSettings,
  saveGameState,
  saveGlobalSettings,
} from '../systems/saveManager';
import {
  ActiveFishingState,
  ActiveMenu,
  AnimalEntity,
  CharacterAppearance,
  DialogueSession,
  FarmUpgrades,
  GameState,
  HudSnapshot,
  InteriorFurnitureKind,
  LocationMode,
  PetSpecies,
  Season,
  ShopType,
  ToastMessage,
  ZoneId,
} from '../types';

export interface EngineListeners {
  onHud: (snapshot: HudSnapshot) => void;
  onDialogue: (session: DialogueSession | null) => void;
  onFishing: (fishing: ActiveFishingState | null) => void;
  onToast: (toast: ToastMessage) => void;
  onStateChange: (state: GameState) => void;
  onOpenMenu?: (menu: ActiveMenu) => void;
  onOpenShop?: (shop: ShopType) => void;
}

const ENGINE_LAYOUT = createWorldLayout();

const INTERIOR_NAMES: Record<Exclude<LocationMode, 'world'>, string> = {
  farmhouse: 'Inside Farmhouse Cottage',
  general_store: 'Clover General Store (Mira & Nora)',
  bakery: 'Honeycrust Bakery (Mabel)',
  carpenter: 'Theo’s Carpentry Workshop',
  blacksmith: 'Ember Blacksmith (Bram)',
  mae_cottage: 'Aunt Mae’s Ivy Cottage',
};

export class GameEngine {
  private game: Phaser.Game | null = null;
  private scene: WorldScene | null = null;
  private state: GameState;
  private listeners: EngineListeners;
  private clockTimer: number | null = null;
  private autosaveTimer: number | null = null;
  private toastCounter = 1;
  private promptText: string | null = null;
  private promptKey: string | null = null;
  private activeDialogue: DialogueSession | null = null;
  private activeFishing: ActiveFishingState | null = null;
  private titleSettingsDirty = false;
  private lastNightToast = false;
  private lastHudEmitMs = 0;
  private returnOutdoorPos: { x: number; y: number } = { x: 11.5, y: 15.6 };

  constructor(listeners: EngineListeners) {
    this.listeners = listeners;
    this.state = createNewGameState(
      getDefaultAppearance('female'),
      { species: 'dog', name: 'Barnaby', coatColor: '#d4a36a', accentColor: '#8d5b34' },
      'story',
      'Summer',
    );
    this.state.settings = loadGlobalSettings();
    this.state.screen = 'title';
  }

  getState(): GameState {
    return this.state;
  }

  getHudSnapshot(): HudSnapshot {
    const activeQuest = this.state.quests.find((q) => q.status === 'active');
    const qDef = activeQuest ? QUEST_BY_ID[activeQuest.questId] : null;
    const readyProducts = this.state.animals.filter((a) => a.productReady).length;
    const night = isNightHour(this.state.time.hour);
    return {
      screen: this.state.screen,
      location: this.state.location,
      day: this.state.time.day,
      season: this.state.time.season,
      year: this.state.time.year,
      hour: this.state.time.hour,
      minute: this.state.time.minute,
      period: getTimePeriod(this.state.time.hour),
      weather: this.state.time.weather,
      coins: this.state.player.coins,
      energy: this.state.player.energy,
      maxEnergy: this.state.player.maxEnergy,
      zone: this.state.player.zone,
      zoneName:
        this.state.location !== 'world'
          ? INTERIOR_NAMES[this.state.location]
          : ZONE_NAMES[this.state.player.zone],
      selectedHotbarIndex: this.state.selectedHotbarIndex,
      selectedSeedId: this.state.selectedSeedId,
      hotbarTools: this.state.hotbarTools,
      inventory: this.state.inventory,
      shippingValue: calculateShippingValue(this.state),
      activeQuestTitle: qDef ? qDef.title : null,
      activeQuestProgress:
        qDef && activeQuest ? `${activeQuest.progress}/${qDef.objective.count}` : null,
      promptText: this.promptText,
      promptKey: this.promptKey,
      festivalName: this.state.flags.festivalName,
      nightEventActive: night,
      petName: this.state.pet.name,
      petAffection: this.state.pet.affection,
      animalCount: this.state.animals.length,
      readyProducts,
      waterCanLevel: this.state.upgrades.wateringCanLevel,
      muted: this.state.settings.muted,
      seedCount: getItemCount(this.state.inventory, this.state.selectedSeedId),
      playerX: this.state.player.x,
      playerY: this.state.player.y,
      hasSave: hasSavedGame(),
      miniMapDots: this.scene ? this.scene.getLiveMiniMapDots(this.state) : [],
    };
  }

  mount(container: HTMLElement) {
    if (this.game) return;

    this.scene = new WorldScene({
      getState: () => this.state,
      onMovePlayer: (tx, ty, facing, inside) => {
        if (inside) {
          this.state = {
            ...this.state,
            player: { ...this.state.player, houseX: tx, houseY: ty, facing },
          };
        } else {
          const zone = this.state.player.zone;
          this.state = {
            ...this.state,
            player: { ...this.state.player, x: tx, y: ty, facing, zone },
          };
        }
        const now = Date.now();
        if (now - this.lastHudEmitMs >= 240) {
          this.lastHudEmitMs = now;
          this.emitHud();
        }
      },
      onUseTool: (tx, ty) => this.handleUseTool(tx, ty),
      onInteract: (tx, ty, ix, iy) => this.handleInteract(tx, ty, ix, iy),
      onCanvasClick: (tx, ty, wtx, wty, isRight) => this.handleCanvasClick(tx, ty, wtx, wty, isRight),
      onPetInteract: () => this.handlePetInteract(),
      onExitHouse: () => this.exitHouse(),
      onPromptChange: (text, key) => {
        this.promptText = text;
        this.promptKey = key;
        this.emitHud();
      },
      onZoneChange: (zone) => {
        const isNew = !this.state.discoveredZones.includes(zone);
        const discoveredZones = isNew ? [...this.state.discoveredZones, zone] : this.state.discoveredZones;
        this.state = {
          ...this.state,
          discoveredZones,
          player: { ...this.state.player, zone },
          flags: {
            ...this.state.flags,
            mountainViewVisited: this.state.flags.mountainViewVisited || zone === 'mountain',
          },
        };
        if (isNew) {
          this.toast(`Discovered ${ZONE_NAMES[zone]}!`, 'success');
        }
        this.emitHud();
      },
      onStartFishing: () => this.startFishing(),
      onStepSound: () => audioEngine.playSfx('step'),
      onVehicleHonk: () => audioEngine.playSfx('honk'),
    });

    this.game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: container,
      width: container.clientWidth || 1280,
      height: container.clientHeight || 720,
      backgroundColor: '#ebd6a6',
      pixelArt: false,
      antialias: true,
      physics: {
        default: 'arcade',
        arcade: { debug: false },
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [this.scene],
    });

    this.clockTimer = window.setInterval(() => {
      if (this.state.screen !== 'playing' || this.activeDialogue || this.activeFishing) return;
      let minute = this.state.time.minute + 10;
      let hour = this.state.time.hour;
      if (minute >= 60) {
        minute = 0;
        hour += 1;
      }
      if (hour >= 24) {
        this.sleepToNextDay();
        return;
      }
      const nightEventActive = isNightHour(hour);
      if (nightEventActive && !this.lastNightToast) {
        this.lastNightToast = true;
        this.toast('Evening Night Lantern Gathering began at Meadowbrook Square!', 'reward');
      } else if (!nightEventActive) {
        this.lastNightToast = false;
      }
      this.state = {
        ...this.state,
        time: { ...this.state.time, hour, minute },
        flags: { ...this.state.flags, nightEventActive },
      };
      this.emitHud();
    }, 5000);

    this.autosaveTimer = window.setInterval(() => {
      if (this.state.screen === 'playing') {
        saveGameState(this.state);
      }
    }, 35000);

    audioEngine.setVolumes(
      this.state.settings.musicVolume,
      this.state.settings.sfxVolume,
      this.state.settings.ambientVolume,
      this.state.settings.muted,
    );
    this.emitAll();
  }

  destroy() {
    if (this.clockTimer) window.clearInterval(this.clockTimer);
    if (this.autosaveTimer) window.clearInterval(this.autosaveTimer);
    this.game?.destroy(true);
    this.game = null;
    this.scene = null;
  }

  private emitHud() {
    this.listeners.onHud(this.getHudSnapshot());
  }

  private emitAll() {
    const bodyState =
      this.state.screen === 'playing'
        ? 'playing'
        : this.state.screen === 'paused'
          ? 'paused'
          : 'title';
    document.body.dataset.state = bodyState;
    this.listeners.onStateChange(this.state);
    this.emitHud();
  }

  toast(text: string, tone: ToastMessage['tone'] = 'info') {
    this.listeners.onToast({ id: this.toastCounter++, text, tone });
  }

  setScreen(screen: GameState['screen']) {
    audioEngine.unlock();
    this.state = { ...this.state, screen };
    if (screen === 'playing') {
      audioEngine.setWeather(this.state.time.weather);
    }
    this.emitAll();
  }

  startNewGame(
    appearance: CharacterAppearance,
    petChoice: { species: PetSpecies; name: string; coatColor: string; accentColor: string },
    mode: 'story' | 'free_exploration',
    startingSeason: Season = 'Summer',
  ) {
    audioEngine.unlock();
    const preservedSettings = normalizeWorldSettings(
      this.state.settings,
      mode === 'free_exploration',
    );
    this.state = {
      ...createNewGameState(appearance, petChoice, mode, startingSeason),
      settings: { ...preservedSettings, freeExploration: mode === 'free_exploration' },
    };
    this.titleSettingsDirty = false;
    this.scene?.teleportTo(this.state.player.x, this.state.player.y, true);
    this.scene?.syncDynamicWorld(this.state, true);
    audioEngine.setWeather(this.state.time.weather);
    this.emitAll();
  }

  quickAutostart() {
    const loaded = loadGameState();
    if (loaded) {
      this.continueGame();
      return;
    }
    this.startNewGame(
      getDefaultAppearance('female'),
      { species: 'dog', name: 'Barnaby', coatColor: '#d4a36a', accentColor: '#8d5b34' },
      'free_exploration',
      'Summer',
    );
  }

  continueGame(): boolean {
    const loaded = loadGameState();
    if (!loaded) return false;
    audioEngine.unlock();
    const currentSettings = this.titleSettingsDirty ? this.state.settings : loadGlobalSettings();
    this.state = {
      ...loaded,
      screen: 'playing',
      settings: normalizeWorldSettings(currentSettings, loaded.mode === 'free_exploration'),
    };
    this.titleSettingsDirty = false;
    this.scene?.teleportTo(this.state.player.x, this.state.player.y, true);
    this.scene?.syncDynamicWorld(this.state, true);
    audioEngine.setVolumes(
      this.state.settings.musicVolume,
      this.state.settings.sfxVolume,
      this.state.settings.ambientVolume,
      this.state.settings.muted,
    );
    audioEngine.setWeather(this.state.time.weather);
    this.toast(`Welcome back, ${this.state.appearance.name}!`, 'success');
    this.emitAll();
    return true;
  }

  saveNow() {
    const ok = saveGameState(this.state);
    this.toast(ok ? 'Farm progress saved locally!' : 'Save unavailable.', ok ? 'success' : 'warning');
    this.emitHud();
  }

  enterHouse() {
    this.enterBuildingLocation('farmhouse', 11.5, 15.6);
  }

  enterBuildingLocation(loc: Exclude<LocationMode, 'world'>, returnX?: number, returnY?: number) {
    audioEngine.playSfx('door');
    if (returnX !== undefined && returnY !== undefined) {
      this.returnOutdoorPos = { x: returnX, y: returnY };
    } else if (this.state.location === 'world') {
      this.returnOutdoorPos = { x: this.state.player.x, y: Math.min(50, this.state.player.y + 0.5) };
    }
    this.state = {
      ...this.state,
      location: loc,
      player: { ...this.state.player, houseX: 8.0, houseY: 10.2, facing: 'up' },
    };
    this.scene?.syncDynamicWorld(this.state, true);
    this.toast(`Entered ${INTERIOR_NAMES[loc]}!`, 'info');
    this.emitAll();
  }

  exitHouse() {
    audioEngine.playSfx('door');
    const rx = this.returnOutdoorPos.x;
    const ry = this.returnOutdoorPos.y;
    this.state = {
      ...this.state,
      location: 'world',
      player: { ...this.state.player, x: rx, y: ry, facing: 'down' },
    };
    this.scene?.teleportTo(rx, ry, true);
    this.scene?.syncDynamicWorld(this.state, true);
    this.toast('Stepped back outside.', 'info');
    this.emitAll();
  }

  setInputBlocked(blocked: boolean) {
    this.scene?.setInputBlocked(blocked);
  }

  setVirtualMovement(vx: number, vy: number, running = false) {
    this.scene?.setVirtualMovement(vx, vy, running);
  }

  setVirtualJoystick(vx: number, vy: number, running = false) {
    this.setVirtualMovement(vx, vy, running);
  }

  triggerPrimaryAction() {
    this.triggerPrimaryToolFromTouch();
  }

  triggerInteractAction() {
    this.triggerInteractFromTouch();
  }

  triggerPrimaryToolFromTouch() {
    const tx = Math.floor(this.state.player.x);
    const ty = Math.floor(this.state.player.y);
    const f = this.state.player.facing;
    const dx = f === 'left' ? -1 : f === 'right' ? 1 : 0;
    const dy = f === 'up' ? -1 : f === 'down' ? 1 : 0;
    this.handleUseTool(tx + dx, ty + dy);
  }

  triggerInteractFromTouch() {
    const baseX = this.state.location !== 'world' ? this.state.player.houseX : this.state.player.x;
    const baseY = this.state.location !== 'world' ? this.state.player.houseY : this.state.player.y;
    const f = this.state.player.facing;
    const dx = f === 'left' ? -1 : f === 'right' ? 1 : 0;
    const dy = f === 'up' ? -1 : f === 'down' ? 1 : 0;
    this.handleInteract(
      Math.floor(baseX) + dx,
      Math.floor(baseY) + dy,
      this.state.location !== 'world' ? baseX : undefined,
      this.state.location !== 'world' ? baseY : undefined,
    );
  }

  handleCanvasClick(
    tx: number,
    ty: number,
    worldTx: number,
    worldTy: number,
    isRightClick: boolean,
  ) {
    if (this.state.screen !== 'playing' || this.activeDialogue || this.activeFishing) return;
    if (isRightClick) {
      this.handleInteract(tx, ty);
      return;
    }

    const activeTool = this.state.hotbarTools[this.state.selectedHotbarIndex];

    // Check contextual click targets first (Building doors, NPCs, Ready crops, Bushes, Forage, Animals)
    for (const b of ENGINE_LAYOUT.buildings) {
      if (b.enterLocation && b.enterLocation !== 'world' && b.doorX && b.doorY) {
        if (Math.hypot(b.doorX - worldTx, b.doorY - worldTy) < 1.35) {
          this.enterBuildingLocation(b.enterLocation, b.doorX, b.doorY + 0.9);
          return;
        }
      }
    }
    for (const npc of NPCS) {
      const pos = this.scene?.getNpcTilePosition(npc.id);
      const nx = pos ? pos.x : npc.schedule[0].x;
      const ny = pos ? pos.y : npc.schedule[0].y;
      if (Math.hypot(nx - worldTx, ny - worldTy) < 1.15) {
        this.talkToNpc(npc.id);
        return;
      }
    }
    const clickedPlot = this.state.plots[`${tx},${ty}`];
    if (clickedPlot?.ready) {
      const res = harvestPlot(this.state, tx, ty);
      this.state = res.state;
      audioEngine.playSfx('harvest');
      this.scene?.triggerBurst(tx, ty, '#f7d560', 14);
      this.toast(res.message, 'reward');
      this.emitAll();
      return;
    }
    if (activeTool === 'fishing_rod' && isFishableTile(ENGINE_LAYOUT.tiles[ty]?.[tx])) {
      this.startFishing();
      return;
    }
    this.handleUseTool(tx, ty);
  }

  selectHotbar(index: number) {
    if (index < 0 || index >= this.state.hotbarTools.length) return;
    this.state = { ...this.state, selectedHotbarIndex: index };
    audioEngine.playSfx('ui');
    this.emitAll();
  }

  cycleHotbar(delta: number) {
    const len = this.state.hotbarTools.length;
    const next = (this.state.selectedHotbarIndex + delta + len) % len;
    this.selectHotbar(next);
  }

  selectSeed(seedItemId: string) {
    this.state = {
      ...this.state,
      selectedSeedId: seedItemId,
      selectedHotbarIndex: Math.max(0, this.state.hotbarTools.indexOf('seeds')),
    };
    audioEngine.playSfx('ui');
    this.emitAll();
  }

  handleUseTool(tx: number, ty: number) {
    if (this.state.screen !== 'playing' || this.activeDialogue || this.activeFishing) return;
    audioEngine.unlock();
    if (this.state.location !== 'world') {
      this.handleInteract(tx, ty, this.state.player.houseX, this.state.player.houseY);
      return;
    }

    const tool = this.state.hotbarTools[this.state.selectedHotbarIndex];
    this.scene?.swingToolEffect();

    const px = this.state.player.x;
    const py = this.state.player.y;
    const footTx = Math.floor(px);
    const footTy = Math.floor(py);

    // If keyboard facing target isn't a farm tile, allow targeting tile right under player's boots
    const pickFarmCoord = (): [number, number] => {
      if (this.state.plots[`${tx},${ty}`] || isFarmTileTillable(this.state, tx, ty)) return [tx, ty];
      if (this.state.plots[`${footTx},${footTy}`] || isFarmTileTillable(this.state, footTx, footTy)) return [footTx, footTy];
      return [tx, ty];
    };

    switch (tool) {
      case 'hoe': {
        const [fx, fy] = pickFarmCoord();
        const res = tillPlot(this.state, fx, fy);
        this.state = res.state;
        if (res.ok) {
          audioEngine.playSfx('hoe');
          this.scene?.triggerBurst(fx, fy, '#9b6e49', 8);
        }
        this.toast(res.message, res.ok ? 'success' : 'info');
        break;
      }
      case 'watering_can': {
        const [fx, fy] = pickFarmCoord();
        const res = waterPlot(this.state, fx, fy);
        this.state = res.state;
        if (res.ok) {
          audioEngine.playSfx('water');
          this.scene?.triggerBurst(fx, fy, '#77c2b0', 12);
        }
        this.toast(res.message, res.ok ? 'success' : 'info');
        break;
      }
      case 'seeds': {
        const [fx, fy] = pickFarmCoord();
        const res = plantSeed(this.state, fx, fy, this.state.selectedSeedId);
        this.state = res.state;
        if (res.ok) {
          audioEngine.playSfx('plant');
          this.scene?.triggerBurst(fx, fy, '#9eb87e', 10);
        }
        this.toast(res.message, res.ok ? 'success' : 'warning');
        break;
      }
      case 'axe': {
        const nearbyTree = this.state.trees.find(
          (t) => !t.stump && Math.hypot(t.x - px, t.y - py) < 2.2,
        );
        if (nearbyTree) {
          const res = chopTree(this.state, nearbyTree.id);
          this.state = res.state;
          audioEngine.playSfx('chop');
          this.scene?.triggerBurst(nearbyTree.x - 0.5, nearbyTree.y - 0.5, '#c48f5a', res.felled ? 16 : 8);
          this.toast(res.message, res.ok ? 'reward' : 'info');
        } else {
          audioEngine.playSfx('hoe');
          this.toast('Walk beside any orchard or pine forest tree to chop with your Axe.', 'info');
        }
        break;
      }
      case 'pickaxe': {
        const key = `${tx},${ty}`;
        const plot = this.state.plots[key];
        if (plot?.hasStone) {
          this.state = {
            ...this.state,
            plots: { ...this.state.plots, [key]: { ...plot, hasStone: false } },
            inventory: addItem(this.state.inventory, 'stone', 2),
          };
          audioEngine.playSfx('mine');
          this.scene?.triggerBurst(tx, ty, '#9d9589', 10);
          this.toast('Cleared farm stone (+2 Field Stone)!', 'success');
          break;
        }
        const nearbyRock = this.state.rocks.find(
          (r) => !r.broken && Math.hypot(r.x - px, r.y - py) < 2.2,
        );
        if (nearbyRock) {
          const res = mineRock(this.state, nearbyRock.id);
          this.state = res.state;
          audioEngine.playSfx('mine');
          this.scene?.triggerBurst(nearbyRock.x - 0.5, nearbyRock.y - 0.5, '#9ad8d4', res.broken ? 16 : 9);
          this.toast(res.message, res.ok ? 'reward' : 'info');
        } else {
          audioEngine.playSfx('hoe');
          this.toast('Aim near stones, boulders, or Mountain Quarry ore veins to mine.', 'info');
        }
        break;
      }
      case 'scythe': {
        const key = `${tx},${ty}`;
        const plot = this.state.plots[key];
        if (plot?.hasWeed) {
          this.state = {
            ...this.state,
            plots: { ...this.state.plots, [key]: { ...plot, hasWeed: false } },
            inventory: addItem(this.state.inventory, 'fiber', 2),
          };
          audioEngine.playSfx('harvest');
          this.scene?.triggerBurst(tx, ty, '#83b464', 10);
          this.toast('Cleared farm weeds (+2 Meadow Grass)!', 'success');
          break;
        }
        const grass = this.state.grassNodes.find(
          (g) => !g.cut && Math.hypot(g.x - px, g.y - py) < 2.1,
        );
        if (grass) {
          const res = cutGrassNode(this.state, grass.id);
          this.state = res.state;
          audioEngine.playSfx('harvest');
          this.scene?.triggerBurst(grass.x - 0.5, grass.y - 0.5, '#95b96f', 10);
          this.toast(res.message, 'success');
        } else {
          this.toast('Sweep tall meadow grass or farm weeds with your Scythe.', 'info');
        }
        break;
      }
      case 'torch': {
        const nearbyTorch = this.state.torches.find(
          (t) => Math.hypot(t.x - px, t.y - py) < 2.3,
        );
        if (nearbyTorch) {
          const res = lightTorch(this.state, nearbyTorch.id);
          this.state = res.state;
          audioEngine.playSfx('fire');
          this.scene?.triggerBurst(nearbyTorch.x - 0.5, nearbyTorch.y - 0.6, '#ffcf6b', 16);
          this.toast(res.message, res.newlyLit ? 'reward' : 'success');
        } else {
          audioEngine.playSfx('fire');
          this.scene?.triggerBurst(px - 0.5, py - 0.6, '#ffaa52', 10);
          this.toast('Torch glowing warmly! Approach an unlit brazier or campfire to ignite it.', 'info');
        }
        break;
      }
      case 'fishing_rod': {
        this.toast('Stand beside the Lotus Pond, River, or Lake bank and cast!', 'info');
        break;
      }
      default: {
        this.handleInteract(tx, ty);
        return;
      }
    }
    this.emitAll();
  }

  handleInteract(tx: number, ty: number, indoorClickX?: number, indoorClickY?: number) {
    if (this.state.screen !== 'playing' || this.activeDialogue || this.activeFishing) return;
    audioEngine.unlock();

    // Indoor Cottage / Village Shop Interactions
    if (this.state.location !== 'world') {
      const hx = indoorClickX ?? this.state.player.houseX;
      const hy = indoorClickY ?? this.state.player.houseY;
      if (hx >= 6.3 && hx <= 9.7 && hy >= 9.9) {
        this.exitHouse();
        return;
      }

      if (this.state.location === 'farmhouse') {
        if (Math.hypot(5.3 - hx, 2.7 - hy) < 1.95) {
          audioEngine.playSfx('open');
          this.listeners.onOpenMenu?.('kitchen');
          return;
        }
        if (Math.hypot(13.4 - hx, 5.2 - hy) < 1.9) {
          audioEngine.playSfx('open');
          this.listeners.onOpenMenu?.('chest');
          return;
        }
        for (const it of this.state.upgrades.houseItems) {
          if (Math.hypot(it.x - hx, it.y - hy) < 2.0) {
            if (it.kind === 'bed') {
              this.sleepToNextDay(true);
              return;
            }
            if (it.kind === 'wardrobe') {
              audioEngine.playSfx('open');
              this.listeners.onOpenMenu?.('wardrobe');
              return;
            }
            if (it.kind === 'retro_radio') {
              audioEngine.playSfx('catch');
              this.toast('The 1965 Walnut Radio plays a cozy acoustic ballad!', 'reward');
              return;
            }
          }
        }
        audioEngine.playSfx('open');
        this.listeners.onOpenMenu?.('house');
        return;
      }

      // Inside Village Store / Bakery / Carpenter / Blacksmith / Aunt Mae Cottage
      if (this.state.location === 'general_store') {
        audioEngine.playSfx('open');
        this.listeners.onOpenShop?.('general');
        return;
      }
      if (this.state.location === 'bakery') {
        audioEngine.playSfx('open');
        this.listeners.onOpenShop?.('bakery');
        return;
      }
      if (this.state.location === 'carpenter') {
        audioEngine.playSfx('open');
        this.listeners.onOpenShop?.('carpenter');
        return;
      }
      if (this.state.location === 'blacksmith') {
        audioEngine.playSfx('open');
        this.listeners.onOpenShop?.('blacksmith');
        return;
      }
      if (this.state.location === 'mae_cottage') {
        this.talkToNpc('mae');
        return;
      }
      return;
    }

    const px = this.state.player.x;
    const py = this.state.player.y;

    // 1. Enter ANY Building Door (Farmhouse, General Store, Bakery, Blacksmith, Carpenter, Mae's Cottage!)
    for (const b of ENGINE_LAYOUT.buildings) {
      if (b.enterLocation && b.enterLocation !== 'world' && b.doorX && b.doorY) {
        if (Math.hypot(b.doorX - px, b.doorY - py) < 2.25) {
          this.enterBuildingLocation(b.enterLocation, b.doorX, b.doorY + 0.9);
          return;
        }
      }
    }

    // 2. NPC Dialogue (uses live scene coordinates)
    for (const npc of NPCS) {
      const pos = this.scene?.getNpcTilePosition(npc.id);
      const nx = pos ? pos.x : npc.schedule[0].x;
      const ny = pos ? pos.y : npc.schedule[0].y;
      if (Math.hypot(nx - px, ny - py) < 2.2) {
        this.talkToNpc(npc.id);
        return;
      }
    }

    // 3. Light Unlit Braziers / Campfires directly on interact too
    const unlitTorch = this.state.torches.find((t) => !t.lit && Math.hypot(t.x - px, t.y - py) < 2.1);
    if (unlitTorch) {
      const res = lightTorch(this.state, unlitTorch.id);
      this.state = res.state;
      audioEngine.playSfx('fire');
      this.scene?.triggerBurst(unlitTorch.x - 0.5, unlitTorch.y - 0.6, '#ffcf6b', 16);
      this.toast(res.message, 'reward');
      this.emitAll();
      return;
    }

    // 4. Bushes
    const bush = this.state.bushes.find((b) => !b.harvestedToday && Math.hypot(b.x - px, b.y - py) < 1.9);
    if (bush) {
      const res = harvestBush(this.state, bush.id);
      this.state = res.state;
      audioEngine.playSfx('harvest');
      this.scene?.triggerBurst(bush.x - 0.5, bush.y - 0.5, '#e89aa8', 12);
      this.toast(res.message, 'reward');
      this.emitAll();
      return;
    }

    // 5. Animals
    for (const a of this.state.animals) {
      if (Math.hypot(a.x - px, a.y - py) < 1.9) {
        this.interactAnimal(a.id);
        return;
      }
    }

    // 6. Forageables
    const forage = this.state.forageNodes.find((f) => !f.collected && Math.hypot(f.x - px, f.y - py) < 1.8);
    if (forage) {
      const forageNodes = this.state.forageNodes.map((f) =>
        f.id === forage.id ? { ...f, collected: true } : f,
      );
      const inventory = addItem(this.state.inventory, forage.itemId, forage.quantity);
      let nextState: GameState = { ...this.state, forageNodes, inventory };
      nextState = advanceQuestObjective(nextState, 'collect', forage.itemId, forage.quantity);
      this.state = nextState;
      audioEngine.playSfx('harvest');
      this.scene?.triggerBurst(forage.x - 0.5, forage.y - 0.5, '#f5d96e', 12);
      this.toast(`Gathered +${forage.quantity} ${ITEM_BY_ID[forage.itemId]?.name ?? forage.label}!`, 'reward');
      this.emitAll();
      return;
    }

    // 7. Ready crops
    const cropPlot = this.state.plots[`${tx},${ty}`] ?? this.state.plots[`${Math.floor(px)},${Math.floor(py)}`];
    if (cropPlot?.ready) {
      const res = harvestPlot(this.state, cropPlot.x, cropPlot.y);
      this.state = res.state;
      audioEngine.playSfx('harvest');
      this.scene?.triggerBurst(cropPlot.x, cropPlot.y, '#f7d560', 14);
      this.toast(res.message, 'reward');
      this.emitAll();
      return;
    }

    // 8. Interactive Structures (Grinder Mill, Shipping Bin, Well, Coop, Barn, Shed, Gazebo, Notice Board)
    if (Math.hypot(52.1 - px, 12.2 - py) < 2.5) {
      audioEngine.playSfx('open');
      this.listeners.onOpenMenu?.('grinder');
      return;
    }
    if (Math.hypot(15.8 - px, 14.1 - py) < 2.2) {
      this.shipAllHarvests();
      return;
    }
    if (Math.hypot(17.0 - px, 26.8 - py) < 2.2) {
      audioEngine.playSfx('water');
      if (!this.state.flags.wellRefilledToday) {
        this.state = {
          ...this.state,
          player: { ...this.state.player, energy: Math.min(this.state.player.maxEnergy, this.state.player.energy + 16) },
          flags: { ...this.state.flags, wellRefilledToday: true },
        };
        this.toast('Cool spring water refreshed +16 Energy & filled your can!', 'success');
      } else {
        this.toast('Spring water cool and clear!', 'info');
      }
      this.emitAll();
      return;
    }
    if (Math.hypot(20.8 - px, 14.1 - py) < 2.4 || Math.hypot(26.3 - px, 14.2 - py) < 2.6) {
      audioEngine.playSfx('open');
      this.listeners.onOpenMenu?.('animals');
      return;
    }
    if (Math.hypot(6.1 - px, 14.1 - py) < 2.2) {
      audioEngine.playSfx('open');
      this.listeners.onOpenMenu?.('chest');
      return;
    }
    if (Math.hypot(13.9 - px, 26.6 - py) < 2.2) {
      this.state = {
        ...this.state,
        player: { ...this.state.player, energy: Math.min(this.state.player.maxEnergy, this.state.player.energy + 8) },
      };
      audioEngine.playSfx('pet');
      this.toast('Relaxed gently on the Flower Swing (+8 Energy)!', 'success');
      this.emitAll();
      return;
    }
    if (Math.hypot(41.1 - px, 26.2 - py) < 2.2) {
      audioEngine.playSfx('open');
      this.listeners.onOpenMenu?.('quests');
      return;
    }
    if (Math.hypot(49.1 - px, 27.2 - py) < 2.5) {
      audioEngine.playSfx('fire');
      this.toast(
        isNightHour(this.state.time.hour)
          ? 'The Night Lantern Gathering is glowing! Neighbors and kids celebrate under colorful lanterns!'
          : 'Lantern Gazebo: Gather here after 6:00 PM for colorful lights, friends, and campfires!',
        'info',
      );
      return;
    }
    if (Math.hypot(6.3 - px, 20.5 - py) < 2.4 && !this.state.upgrades.greenhouseBuilt) {
      audioEngine.playSfx('open');
      this.listeners.onOpenMenu?.('upgrades');
    }
  }

  public interactAnimal(animalId: string) {
    const idx = this.state.animals.findIndex((a) => a.id === animalId);
    if (idx < 0) return;
    const animal = this.state.animals[idx];
    let inventory = this.state.inventory;
    let gainedItem: string | null = null;

    if (animal.productReady) {
      inventory = addItem(inventory, animal.productItemId, 1);
      gainedItem = ITEM_BY_ID[animal.productItemId]?.name ?? animal.productItemId;
    }

    const animals = this.state.animals.map((a, i) =>
      i === idx
        ? {
            ...a,
            pettedToday: true,
            fedToday: true,
            productReady: false,
            affection: Math.min(100, a.affection + 8),
            happiness: Math.min(100, a.happiness + 10),
          }
        : a,
    );

    let nextState: GameState = { ...this.state, inventory, animals };
    if (!animal.pettedToday) {
      nextState = advanceQuestObjective(nextState, 'pet', undefined, 1);
    }
    this.state = nextState;
    audioEngine.playSfx('animal');
    this.scene?.triggerBurst(animal.x, animal.y, '#e89aa8', 10);
    this.toast(
      gainedItem ? `Collected ${gainedItem} from ${animal.name}! ♥` : `Petted ${animal.name}! ♥`,
      gainedItem ? 'reward' : 'success',
    );
    this.emitAll();
  }

  shipAllHarvests() {
    let itemsToShip = 0;
    const shipCategories = new Set(['crop', 'fish', 'forage', 'animal_product', 'refined', 'ore']);
    const remaining = [] as GameState['inventory'];
    let box = [...this.state.shippingBox];

    for (const slot of this.state.inventory) {
      const def = ITEM_BY_ID[slot.itemId];
      if (def && shipCategories.has(def.category)) {
        itemsToShip += slot.quantity;
        box = addItem(box, slot.itemId, slot.quantity);
      } else {
        remaining.push(slot);
      }
    }

    if (itemsToShip === 0) {
      this.toast('Pack harvested crops, fish, gems, or milk to ship overnight!', 'info');
      return;
    }

    this.state = { ...this.state, inventory: remaining, shippingBox: box };
    audioEngine.playSfx('coin');
    const est = calculateShippingValue(this.state);
    this.toast(`Shipped ${itemsToShip} items (+${est} coins overnight)!`, 'reward');
    this.emitAll();
  }

  talkToNpc(npcId: string) {
    const npc = NPC_BY_ID[npcId];
    if (!npc) return;
    audioEngine.playSfx('open');
    const firstToday = !this.state.talkedToday[npcId];
    let nextState: GameState = {
      ...this.state,
      talkedToday: { ...this.state.talkedToday, [npcId]: true },
      friendships: {
        ...this.state.friendships,
        [npcId]: Math.min(100, (this.state.friendships[npcId] || 0) + (firstToday ? 6 : 0)),
      },
    };
    if (firstToday) {
      nextState = advanceQuestObjective(nextState, 'befriend', undefined, 1);
    }
    this.state = nextState;

    const line = firstToday
      ? npc.greeting
      : npc.dialogueLines[(this.state.time.day + Math.floor(Math.random() * 2)) % npc.dialogueLines.length];

    this.activeDialogue = {
      npcId: npc.id,
      speakerName: npc.name,
      role: npc.role,
      text: line,
      choices: npc.choices,
      friendship: this.state.friendships[npc.id] || 0,
    };
    this.listeners.onDialogue(this.activeDialogue);
    this.emitAll();
  }

  closeDialogue() {
    this.activeDialogue = null;
    this.listeners.onDialogue(null);
  }

  chooseDialogueOption(choiceIndex: number): string | null {
    if (!this.activeDialogue) return null;
    const choice = this.activeDialogue.choices[choiceIndex];
    if (!choice) return null;
    const npcId = this.activeDialogue.npcId;
    audioEngine.playSfx('ui');

    let nextState = { ...this.state };
    if (choice.friendshipDelta) {
      nextState.friendships = {
        ...nextState.friendships,
        [npcId]: Math.min(100, (nextState.friendships[npcId] || 0) + choice.friendshipDelta),
      };
    }
    if (choice.acceptQuestId) {
      nextState.quests = nextState.quests.map((q) =>
        q.questId === choice.acceptQuestId && q.status === 'available'
          ? { ...q, status: 'active' }
          : q,
      );
      this.toast(`Accepted quest: ${QUEST_BY_ID[choice.acceptQuestId]?.title ?? ''}`, 'reward');
    }
    this.state = nextState;
    this.activeDialogue = {
      ...this.activeDialogue,
      text: choice.response,
      friendship: this.state.friendships[npcId] || 0,
      choices: [],
    };
    this.listeners.onDialogue(this.activeDialogue);
    this.emitAll();
    return choice.openShop ?? null;
  }

  giftNpc(npcId: string, itemId: string) {
    const npc = NPC_BY_ID[npcId];
    if (!npc || getItemCount(this.state.inventory, itemId) <= 0) return;
    const isFav = npc.favoriteItems.includes(itemId);
    const delta = isFav ? 18 : 8;
    this.state = {
      ...this.state,
      inventory: removeItem(this.state.inventory, itemId, 1),
      friendships: {
        ...this.state.friendships,
        [npcId]: Math.min(100, (this.state.friendships[npcId] || 0) + delta),
      },
      giftedToday: { ...this.state.giftedToday, [npcId]: true },
      stats: { ...this.state.stats, giftsGiven: this.state.stats.giftsGiven + 1 },
    };
    audioEngine.playSfx('pet');
    this.toast(
      isFav ? `${npc.name} loved your gift! (+${delta} ♥)` : `${npc.name} thanked you warmly! (+${delta} ♥)`,
      'reward',
    );
    this.emitAll();
  }

  handlePetInteract() {
    audioEngine.unlock();
    const firstPet = !this.state.pet.pettedToday;
    let nextState: GameState = {
      ...this.state,
      pet: {
        ...this.state.pet,
        pettedToday: true,
        fedToday: true,
        affection: Math.min(100, this.state.pet.affection + (firstPet ? 10 : 2)),
        happiness: Math.min(100, this.state.pet.happiness + 8),
      },
    };
    if (firstPet) {
      nextState = advanceQuestObjective(nextState, 'pet', undefined, 1);
    }
    this.state = nextState;
    audioEngine.playSfx('pet');
    this.scene?.triggerBurst(this.state.pet.x, this.state.pet.y, '#e89aa8', 10);
    this.toast(`${this.state.pet.name} wags happily! ♥`, 'success');
    this.emitAll();
  }

  eatItem(itemId: string) {
    const res = eatFood(this.state, itemId);
    this.state = res.state;
    if (res.ok) audioEngine.playSfx('pet');
    this.toast(res.message, res.ok ? 'success' : 'warning');
    this.emitAll();
  }

  sellItem(itemId: string, quantity = 1) {
    const def = ITEM_BY_ID[itemId];
    if (!def || getItemCount(this.state.inventory, itemId) < quantity) return;
    const earned = def.sellPrice * quantity;
    this.state = {
      ...this.state,
      inventory: removeItem(this.state.inventory, itemId, quantity),
      player: { ...this.state.player, coins: this.state.player.coins + earned },
      stats: { ...this.state.stats, coinsEarned: this.state.stats.coinsEarned + earned },
    };
    audioEngine.playSfx('coin');
    this.toast(`Sold ${quantity}× ${def.name} for +${earned} coins!`, 'reward');
    this.emitAll();
  }

  buyItem(itemId: string, quantity = 1) {
    this.buyFromShop(itemId, quantity);
  }

  craft(recipeId: string) {
    this.craftItem(recipeId);
  }

  upgrade(upgradeId: string) {
    this.purchaseFarmUpgrade(upgradeId);
  }

  updateHouseDecor(wallpaper?: FarmUpgrades['wallpaper'], flooring?: FarmUpgrades['flooring']) {
    this.setInteriorDecor(wallpaper, flooring);
  }

  craftItem(recipeId: string) {
    const res = craftRecipe(this.state, recipeId);
    this.state = res.state;
    if (res.ok) audioEngine.playSfx('upgrade');
    this.toast(res.message, res.ok ? 'reward' : 'warning');
    this.emitAll();
  }

  grindMaterial(recipeId: string) {
    const res = grindRecipe(this.state, recipeId);
    this.state = res.state;
    if (res.ok) audioEngine.playSfx('grind');
    this.toast(res.message, res.ok ? 'reward' : 'warning');
    this.emitAll();
  }

  purchaseFarmUpgrade(upgradeId: string) {
    const res = buyUpgrade(this.state, upgradeId);
    this.state = res.state;
    if (res.ok) audioEngine.playSfx('upgrade');
    this.toast(res.message, res.ok ? 'reward' : 'warning');
    this.emitAll();
  }

  buyFromShop(itemId: string, quantity = 1) {
    const res = buyShopItem(this.state, itemId, quantity);
    this.state = res.state;
    if (res.ok) audioEngine.playSfx('coin');
    this.toast(res.message, res.ok ? 'reward' : 'warning');
    this.emitAll();
  }

  adoptAnimal(species: AnimalEntity['species'], customName?: string) {
    const res = buyAnimal(this.state, species, customName);
    this.state = res.state;
    if (res.ok) audioEngine.playSfx('animal');
    this.toast(res.message, res.ok ? 'reward' : 'warning');
    this.emitAll();
  }

  updateAppearance(patch: Partial<CharacterAppearance>) {
    this.state = updateCharacterAppearance(this.state, patch);
    audioEngine.playSfx('ui');
    this.emitAll();
  }

  placeInteriorFurniture(kind: InteriorFurnitureKind) {
    const res = placeHouseFurniture(
      this.state,
      kind,
      Math.max(2, Math.min(13.5, this.state.player.houseX + 1.2)),
      Math.max(3, Math.min(9.2, this.state.player.houseY)),
    );
    this.state = res.state;
    if (res.ok) audioEngine.playSfx('plant');
    this.toast(res.message, res.ok ? 'success' : 'warning');
    this.emitAll();
  }

  moveInteriorFurniture(itemId: string, dx: number, dy: number) {
    this.state = moveHouseFurniture(this.state, itemId, dx, dy);
    audioEngine.playSfx('ui');
    this.emitAll();
  }

  rotateInteriorFurniture(itemId: string) {
    this.state = rotateHouseFurniture(this.state, itemId);
    audioEngine.playSfx('ui');
    this.emitAll();
  }

  removeInteriorFurniture(itemId: string) {
    this.state = removeHouseFurniture(this.state, itemId);
    audioEngine.playSfx('ui');
    this.toast('Stored furniture item into cottage inventory.', 'info');
    this.emitAll();
  }

  setInteriorDecor(wallpaper?: FarmUpgrades['wallpaper'], flooring?: FarmUpgrades['flooring']) {
    this.state = setHouseStyle(this.state, wallpaper, flooring);
    audioEngine.playSfx('ui');
    this.toast('Updated cottage wallpaper & flooring!', 'success');
    this.emitAll();
  }

  depositChestItem(itemId: string, quantity = 1) {
    const res = depositToChest(this.state, itemId, quantity);
    this.state = res.state;
    if (res.ok) audioEngine.playSfx('ui');
    this.toast(res.message, res.ok ? 'success' : 'warning');
    this.emitAll();
  }

  withdrawChestItem(itemId: string, quantity = 1) {
    const res = withdrawFromChest(this.state, itemId, quantity);
    this.state = res.state;
    if (res.ok) audioEngine.playSfx('ui');
    this.toast(res.message, res.ok ? 'success' : 'warning');
    this.emitAll();
  }

  cookDish(recipeId: string) {
    const res = cookRecipe(this.state, recipeId);
    this.state = res.state;
    if (res.ok) audioEngine.playSfx('catch');
    this.toast(res.message, res.ok ? 'reward' : 'warning');
    this.emitAll();
  }

  sleepToNextDay(wakeInFarmhouse = false) {
    audioEngine.playSfx('sleep');
    const res = advanceToNextDay(this.state, wakeInFarmhouse);
    this.state = res.state;
    this.lastNightToast = false;
    this.scene?.teleportTo(this.state.player.x, this.state.player.y, true);
    this.scene?.syncDynamicWorld(this.state, true);
    audioEngine.setWeather(this.state.time.weather);
    saveGameState(this.state);
    this.toast(res.summary, 'reward');
    this.emitAll();
  }

  startFishing() {
    audioEngine.unlock();
    const fish = rollFishForZone(this.state.player.zone);
    audioEngine.playSfx('splash');
    this.activeFishing = {
      fish,
      progress: 34,
      fishPos: 50,
      barPos: 45,
      barSize: Math.max(22, 34 - fish.difficulty * 2.5),
      targetVel: 14,
      holding: false,
      zoneLabel: ZONE_NAMES[this.state.player.zone],
    };
    this.listeners.onFishing(this.activeFishing);
  }

  finishFishing(caught: boolean) {
    if (!this.activeFishing) return;
    const fish = this.activeFishing.fish;
    this.activeFishing = null;
    this.listeners.onFishing(null);
    if (caught) {
      let nextState: GameState = {
        ...this.state,
        inventory: addItem(this.state.inventory, fish.id, 1),
        stats: { ...this.state.stats, fishCaught: this.state.stats.fishCaught + 1 },
      };
      nextState = advanceQuestObjective(nextState, 'fish', fish.id, 1);
      this.state = nextState;
      audioEngine.playSfx('catch');
      this.toast(`Reeled in a ${fish.name}!`, 'reward');
      this.emitAll();
    } else {
      this.toast('The fish slipped gently back into the ripples.', 'info');
    }
  }

  teleportToZone(zone: ZoneId) {
    const coords: Record<ZoneId, [number, number]> = {
      farm: [11.5, 16.0],
      pond: [23.8, 27.6],
      river: [35.5, 22.8],
      village: [46.5, 27.8],
      forest: [16.5, 8.8],
      mountain: [50.5, 12.6],
      lake: [51.5, 38.2],
    };
    const [tx, ty] = coords[zone];
    this.state = {
      ...this.state,
      location: 'world',
      player: { ...this.state.player, x: tx, y: ty, zone },
      discoveredZones: this.state.discoveredZones.includes(zone)
        ? this.state.discoveredZones
        : [...this.state.discoveredZones, zone],
    };
    this.scene?.teleportTo(tx, ty, true);
    this.scene?.syncDynamicWorld(this.state, true);
    audioEngine.playSfx('door');
    this.toast(`Travelled to ${ZONE_NAMES[zone]}`, 'info');
    this.emitAll();
  }

  updateSettings(partial: Partial<GameState['settings']>) {
    const next = normalizeWorldSettings(
      { ...this.state.settings, ...partial },
      this.state.mode === 'free_exploration',
    );
    this.state = { ...this.state, settings: next };
    if (this.state.screen === 'title') {
      this.titleSettingsDirty = true;
    }
    saveGlobalSettings(next);
    audioEngine.setVolumes(next.musicVolume, next.sfxVolume, next.ambientVolume, next.muted);
    this.emitAll();
  }

  toggleMute() {
    this.updateSettings({ muted: !this.state.settings.muted });
  }
}
