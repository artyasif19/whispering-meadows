import Phaser from 'phaser';
import {
  drawCharacterSprite,
  drawFarmAnimalSprite,
  drawPetSprite,
  drawRetroVehicleSprite,
  drawSmallWildlifeSprite,
} from '../art/characterSprites';
import {
  drawBuildingSprite,
  drawBushSprite,
  drawCropStageSprite,
  drawFurnitureSprite,
  drawGrassNodeSprite,
  drawInteriorRoomCanvas,
  drawLotusSprite,
  drawRockSprite,
  drawTorchSprite,
  drawTreeSprite,
  drawTreeStumpSprite,
} from '../art/environmentSprites';
import { createPaperGrainCanvas, drawBubbleBadgeCanvas } from '../art/inkPrimitives';
import { getDayNightTint, getSeasonPalette } from '../art/palette';
import { paintCozyGroveWorld } from '../art/worldPainter';
import { CROP_BY_ID } from '../data/items';
import { NPCS } from '../data/npcs';
import {
  BuildingDef,
  createWorldLayout,
  getZoneAt,
  isFishableTile,
  isWalkableTile,
  MAP_HEIGHT,
  MAP_WIDTH,
  RETRO_VEHICLES,
  TILE_SIZE,
  WorldLayout,
} from '../data/worldData';
import { QUEST_BY_ID } from '../data/quests';
import { formatKeyCode, normalizeKeyCode } from '../systems/controls';
import { isNightHour, isRainyWeather, isSnowyWeather } from '../systems/gameRules';
import {
  CharacterAppearance,
  GameState,
  LocationMode,
  MiniMapEntityDot,
  Season,
  VehicleDef,
  Weather,
} from '../types';

export interface WorldCallbacks {
  getState: () => GameState;
  onMovePlayer: (tx: number, ty: number, facing: 'down' | 'up' | 'left' | 'right', inside?: boolean) => void;
  onUseTool: (targetTx: number, targetTy: number) => void;
  onInteract: (targetTx: number, targetTy: number, indoorTx?: number, indoorTy?: number) => void;
  onCanvasClick: (tx: number, ty: number, worldTx: number, worldTy: number, isRightClick: boolean) => void;
  onPetInteract: () => void;
  onExitHouse: () => void;
  onPromptChange: (promptText: string | null, promptKey: string | null) => void;
  onZoneChange: (zone: ReturnType<typeof getZoneAt>) => void;
  onStartFishing: (tx: number, ty: number) => void;
  onStepSound: () => void;
  onVehicleHonk: () => void;
}

const HOUSE_STAGE_Y = 4000;
const HOUSE_COLS = 16;
const HOUSE_ROWS = 12;

interface BuildingSpriteRecord {
  def: BuildingDef;
  img: Phaser.GameObjects.Image;
  h: number;
  footY: number;
}

interface TreeSpriteRecord {
  id: string;
  img: Phaser.GameObjects.Image;
  birdImg?: Phaser.GameObjects.Image;
  birdState: 'perched' | 'flying' | 'cooldown';
  birdTimer: number;
  birdVx: number;
  birdVy: number;
  baseX: number;
  baseY: number;
  scale: number;
  stump: boolean;
}

interface GrassSpriteRecord {
  id: string;
  img: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  size: 'small' | 'mid' | 'tall';
  cut: boolean;
  bend: number;
}

interface VehicleRuntime {
  def: VehicleDef;
  sprite: Phaser.GameObjects.Image;
  segIdx: number;
  t: number;
  x: number;
  y: number;
  dirX: number;
  honkCooldown: number;
  headlightsOn: boolean;
}

interface WildlifeRuntime {
  kind: 'frog' | 'rabbit' | 'squirrel' | 'fox';
  sprite: Phaser.GameObjects.Image;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hopPhase: number;
  waitTimer: number;
}

interface PondFishRuntime {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  rx: number;
  ry: number;
  phase: number;
  speed: number;
  color: string;
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: number;
  life: number;
  maxLife: number;
  kind: 'rain' | 'snow' | 'leaf' | 'firefly' | 'burst' | 'dust';
}

interface CloudRuntime {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  alpha: number;
}

export class WorldScene extends Phaser.Scene {
  private layout!: WorldLayout;
  private callbacks: WorldCallbacks;

  private pressedCodes = new Set<string>();
  private justPressedCodes = new Set<string>();
  private inputBlocked = false;
  private heldVirtual = { x: 0, y: 0, running: false };
  private keyDownListener?: (e: KeyboardEvent) => void;
  private keyUpListener?: (e: KeyboardEvent) => void;
  private blurListener?: () => void;

  // World display objects (added directly to Scene for true Y-sorting!)
  private groundImage!: Phaser.GameObjects.Image;
  private waterGraphics!: Phaser.GameObjects.Graphics;
  private plotGraphics!: Phaser.GameObjects.Graphics;
  private selectorGraphics!: Phaser.GameObjects.Graphics;
  private glowGraphics!: Phaser.GameObjects.Graphics;
  private lightingOverlay!: Phaser.GameObjects.Rectangle;
  private cloudShadowGraphics!: Phaser.GameObjects.Graphics;
  private cloudSkyGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private paperGrainOverlay?: Phaser.GameObjects.TileSprite;

  // House interior stage objects
  private houseRoomImage?: Phaser.GameObjects.Image;
  private houseFurnitureSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private indoorNpcSprite?: Phaser.GameObjects.Image;
  private indoorNpcLabel?: Phaser.GameObjects.Text;
  private lastInteriorKey = '';
  private hoverWorldX = -1;
  private hoverWorldY = -1;
  private hasMouseHover = false;

  // Entities sorted directly on Scene display list
  private playerSprite!: Phaser.GameObjects.Image;
  private petSprite!: Phaser.GameObjects.Image;
  private buildingRecords: BuildingSpriteRecord[] = [];
  private treeRecords: Map<string, TreeSpriteRecord> = new Map();
  private bushSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private grassRecords: Map<string, GrassSpriteRecord> = new Map();
  private rockSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private torchSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private lotusSprites: Phaser.GameObjects.Image[] = [];
  private cropSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private forageSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private placedSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private animalSprites: Map<string, { sprite: Phaser.GameObjects.Image; badge: Phaser.GameObjects.Image; vx: number; vy: number }> = new Map();
  private npcSprites: Map<string, { sprite: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text; badge: Phaser.GameObjects.Image }> = new Map();
  private vehicles: VehicleRuntime[] = [];
  private wildlife: WildlifeRuntime[] = [];
  private pondFish: PondFishRuntime[] = [];
  private cloudShadows: CloudRuntime[] = [];
  private skyClouds: CloudRuntime[] = [];
  private particles: WeatherParticle[] = [];

  // Runtime state tracking
  private currentSeason: Season = 'Summer';
  private currentLocation: LocationMode = 'world';
  private lastBuildingStateKey = '';
  private playerTexKeyPrefix = 'p_v0';
  private playerTexVersion = 0;
  private lastAppearanceSig = '';
  private lastHoldingTorch = false;
  private lastPetSig = '';
  private lastPlotsSig = '';
  private lastTreeSig = '';
  private lastBushSig = '';
  private lastGrassSig = '';
  private lastRockSig = '';
  private lastTorchSig = '';
  private lastForageSig = '';
  private lastPlacedSig = '';

  private playerWorldX = 11.5 * TILE_SIZE;
  private playerWorldY = 15.6 * TILE_SIZE;
  private houseLocalX = 8.0 * TILE_SIZE;
  private houseLocalY = 9.2 * TILE_SIZE;
  private petWorldX = 10.6 * TILE_SIZE;
  private petWorldY = 16.0 * TILE_SIZE;
  private facing: 'down' | 'up' | 'left' | 'right' = 'down';
  private walkDist = 0;
  private stepCooldown = 0;
  private syncTimer = 0;
  private promptTimer = 0;
  private animTime = 0;
  private stormFlash = 0;
  private toolSwingTimer = 0;
  private lastPromptKey = '';
  private currentZone = getZoneAt(11, 15);
  private exitCooldown = 0;

  constructor(callbacks: WorldCallbacks) {
    super({ key: 'WorldScene' });
    this.callbacks = callbacks;
  }

  private ensureCanvasTexture(key: string, canvas: HTMLCanvasElement, force = false): string {
    if (force && this.textures.exists(key)) {
      this.textures.remove(key);
    }
    if (!this.textures.exists(key)) {
      this.textures.addCanvas(key, canvas);
    }
    return key;
  }

  private appearanceSignature(a: CharacterAppearance): string {
    return `${a.skinTone}|${a.hairStyle}|${a.hairColor}|${a.eyeColor}|${a.outfitStyle}|${a.shirtColor}|${a.trouserColor}|${a.shoeColor}|${a.hat}|${a.accessory}`;
  }

  private ensurePlayerFrames(appearance: CharacterAppearance, holdingTorch: boolean) {
    const sig = this.appearanceSignature(appearance);
    if (sig !== this.lastAppearanceSig || holdingTorch !== this.lastHoldingTorch) {
      const oldPrefix = this.playerTexKeyPrefix;
      this.playerTexVersion += 1;
      const nextPrefix = `p_v${this.playerTexVersion}`;
      const dirs: ('down' | 'up' | 'right')[] = ['down', 'up', 'right'];
      for (const dir of dirs) {
        const keyDir = dir === 'right' ? 'side' : dir;
        for (let f = 0; f < 4; f++) {
          const phase = f === 0 ? 0 : (f / 4) * Math.PI * 2;
          const canvas = drawCharacterSprite(appearance, {
            walkPhase: phase,
            facing: dir,
            holdingTorch,
          });
          this.ensureCanvasTexture(`${nextPrefix}_${keyDir}_f${f}`, canvas, true);
        }
        const swingCanvas = drawCharacterSprite(appearance, {
          walkPhase: 0,
          facing: dir,
          holdingTorch,
          swing: 1,
        });
        this.ensureCanvasTexture(`${nextPrefix}_${keyDir}_sw`, swingCanvas, true);
      }
      this.playerTexKeyPrefix = nextPrefix;
      this.lastAppearanceSig = sig;
      this.lastHoldingTorch = holdingTorch;
      if (oldPrefix !== 'p_v0') {
        for (const keyDir of ['down', 'up', 'side']) {
          for (let f = 0; f < 4; f++) {
            const k = `${oldPrefix}_${keyDir}_f${f}`;
            if (this.textures.exists(k)) this.textures.remove(k);
          }
          const sk = `${oldPrefix}_${keyDir}_sw`;
          if (this.textures.exists(sk)) this.textures.remove(sk);
        }
      }
    }
  }

  create() {
    this.layout = createWorldLayout();
    const state = this.callbacks.getState();
    this.currentSeason = state.time.season;
    this.currentLocation = state.location;
    this.playerWorldX = state.player.x * TILE_SIZE;
    this.playerWorldY = state.player.y * TILE_SIZE;
    this.houseLocalX = (state.player.houseX || 8.0) * TILE_SIZE;
    this.houseLocalY = (state.player.houseY || 9.2) * TILE_SIZE;
    this.petWorldX = state.pet.x * TILE_SIZE;
    this.petWorldY = state.pet.y * TILE_SIZE;
    this.facing = state.player.facing || 'down';

    // Static badges
    this.ensureCanvasTexture('badge_sparkle', drawBubbleBadgeCanvas('sparkle'));
    this.ensureCanvasTexture('badge_heart', drawBubbleBadgeCanvas('heart'));
    this.ensureCanvasTexture('badge_quest', drawBubbleBadgeCanvas('quest'));
    this.ensureCanvasTexture('badge_fire', drawBubbleBadgeCanvas('fire'));
    this.ensureCanvasTexture('paper_grain', createPaperGrainCanvas(256));

    // Scene graphics & overlay layers (explicitly depth sorted!)
    this.waterGraphics = this.add.graphics().setDepth(4);
    this.plotGraphics = this.add.graphics().setDepth(5);
    this.selectorGraphics = this.add.graphics().setDepth(8);
    this.cloudShadowGraphics = this.add.graphics().setDepth(8600);
    this.glowGraphics = this.add.graphics().setDepth(8900);
    this.lightingOverlay = this.add
      .rectangle(0, 0, 3200, 2200, 0x222952, 0)
      .setScrollFactor(0)
      .setOrigin(0, 0)
      .setDepth(9000);
    this.fxGraphics = this.add.graphics().setDepth(9100);
    this.cloudSkyGraphics = this.add.graphics().setScrollFactor(0).setDepth(9200);

    if (this.textures.exists('paper_grain')) {
      this.paperGrainOverlay = this.add
        .tileSprite(0, 0, 2600, 1800, 'paper_grain')
        .setScrollFactor(0)
        .setOrigin(0, 0)
        .setAlpha(0.14)
        .setDepth(9300);
    }

    this.buildTerrain(this.currentSeason);
    this.buildLotusPads();
    this.buildBuildings(state);
    this.buildTrees(state);
    this.buildBushes(state);
    this.buildGrassNodes(state);
    this.buildRocks(state);
    this.buildTorches(state);
    this.buildNpcsAndAnimals(state);
    this.buildVehicles(isNightHour(state.time.hour));
    this.seedAmbientWildlifeAndClouds();

    const activeTool = state.hotbarTools[state.selectedHotbarIndex] ?? 'hand';
    this.ensurePlayerFrames(state.appearance, activeTool === 'torch');
    this.playerSprite = this.add
      .image(this.playerWorldX, this.playerWorldY, `${this.playerTexKeyPrefix}_down_f0`)
      .setOrigin(0.5, 74 / 84)
      .setDepth(this.playerWorldY);

    const petTex = this.ensureCanvasTexture(
      `pet_${state.pet.species}_${state.pet.coatColor}_${state.pet.accentColor}`,
      drawPetSprite(state.pet.species, state.pet.coatColor, state.pet.accentColor),
    );
    this.lastPetSig = petTex;
    this.petSprite = this.add
      .image(this.petWorldX, this.petWorldY, petTex)
      .setOrigin(0.5, 36 / 42)
      .setDepth(this.petWorldY);

    this.syncHouseStage(state, true);
    this.applyLocationCamera(state.location, state.time.season, true);

    this.cameras.main.setZoom(this.getOptimalZoom());
    this.scale.on('resize', () => {
      this.cameras.main.setZoom(this.getOptimalZoom());
    });

    this.keyDownListener = (e: KeyboardEvent) => {
      const s = this.callbacks.getState();
      if (s.screen !== 'playing' || this.inputBlocked) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const code = normalizeKeyCode(e.code);
      if (code === 'Space' || code.startsWith('Arrow')) {
        e.preventDefault();
      }
      if (!e.repeat && !this.pressedCodes.has(code)) {
        this.justPressedCodes.add(code);
      }
      this.pressedCodes.add(code);
    };

    this.keyUpListener = (e: KeyboardEvent) => {
      this.pressedCodes.delete(normalizeKeyCode(e.code));
    };

    this.blurListener = () => this.clearHeldInput();

    window.addEventListener('keydown', this.keyDownListener);
    window.addEventListener('keyup', this.keyUpListener);
    window.addEventListener('blur', this.blurListener);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupInputListeners());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanupInputListeners());

    // Stardew Valley Left & Right Mouse Click controls directly on world/interior canvas
    this.input.mouse?.disableContextMenu();
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.hoverWorldX = wp.x;
      this.hoverWorldY = wp.y;
      this.hasMouseHover = true;
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const s = this.callbacks.getState();
      if (s.screen !== 'playing' || this.inputBlocked) return;
      if (pointer.event && pointer.event.target !== this.game.canvas) return;
      const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const isRight = pointer.rightButtonDown();

      if (s.location !== 'world') {
        const clickHx = wp.x / TILE_SIZE;
        const clickHy = (wp.y - HOUSE_STAGE_Y) / TILE_SIZE;
        const px = this.houseLocalX / TILE_SIZE;
        const py = this.houseLocalY / TILE_SIZE;
        if (Math.hypot(clickHx - px, clickHy - py) <= 3.2) {
          this.callbacks.onInteract(Math.floor(clickHx), Math.floor(clickHy), clickHx, clickHy);
        }
        return;
      }

      const clickWorldTx = wp.x / TILE_SIZE;
      const clickWorldTy = wp.y / TILE_SIZE;
      const px = this.playerWorldX / TILE_SIZE;
      const py = this.playerWorldY / TILE_SIZE;
      const dx = clickWorldTx - px;
      const dy = clickWorldTy - py;
      if (Math.abs(dx) > Math.abs(dy)) this.facing = dx < 0 ? 'left' : 'right';
      else this.facing = dy < 0 ? 'up' : 'down';

      if (Math.hypot(dx, dy) <= 2.9) {
        const ctx = Math.floor(clickWorldTx);
        const cty = Math.floor(clickWorldTy);
        this.callbacks.onCanvasClick(ctx, cty, clickWorldTx, clickWorldTy, isRight);
      }
    });

    this.syncDynamicWorld(state, true);
    this.cameras.main.setVisible(
      state.screen !== 'title' && state.screen !== 'creator' && state.screen !== 'intro',
    );
  }

  private cleanupInputListeners() {
    if (this.keyDownListener) window.removeEventListener('keydown', this.keyDownListener);
    if (this.keyUpListener) window.removeEventListener('keyup', this.keyUpListener);
    if (this.blurListener) window.removeEventListener('blur', this.blurListener);
    this.keyDownListener = undefined;
    this.keyUpListener = undefined;
    this.blurListener = undefined;
  }

  clearHeldInput() {
    this.pressedCodes.clear();
    this.justPressedCodes.clear();
    this.heldVirtual = { x: 0, y: 0, running: false };
  }

  setInputBlocked(blocked: boolean) {
    if (this.inputBlocked === blocked) return;
    this.inputBlocked = blocked;
    if (blocked) this.clearHeldInput();
  }

  setVirtualMovement(vx: number, vy: number, running = false) {
    this.heldVirtual.x = vx;
    this.heldVirtual.y = vy;
    this.heldVirtual.running = running;
  }

  private getOptimalZoom(): number {
    const w = this.scale.width || 1280;
    const isHouse = this.currentLocation !== 'world';
    if (isHouse) {
      return w < 700 ? 0.88 : 1.12;
    }
    if (w < 680) return 0.92;
    if (w < 1100) return 1.05;
    return 1.18;
  }

  private buildTerrain(season: Season) {
    const texKey = `world_bg_${season}`;
    if (!this.textures.exists(texKey)) {
      this.textures.addCanvas(texKey, paintCozyGroveWorld(this.layout, season));
    }
    if (this.groundImage) {
      this.groundImage.setTexture(texKey);
    } else {
      this.groundImage = this.add.image(0, 0, texKey).setOrigin(0, 0).setDepth(0);
    }
    const pal = getSeasonPalette(season);
    if (this.currentLocation === 'world') {
      this.cameras.main.setBackgroundColor(pal.paper);
    }
  }

  private buildLotusPads() {
    for (const ls of this.lotusSprites) ls.destroy();
    this.lotusSprites = [];
    for (const lp of this.layout.lotusPositions) {
      const key = this.ensureCanvasTexture(`lotus_${lp.color}`, drawLotusSprite(lp.color));
      const img = this.add
        .image(lp.x * TILE_SIZE, lp.y * TILE_SIZE, key)
        .setOrigin(0.5, 0.55)
        .setScale(lp.scale)
        .setDepth(lp.y * TILE_SIZE - 8);
      this.lotusSprites.push(img);
    }
  }

  private getBuildingStateKey(state: GameState): string {
    const u = state.upgrades;
    return `${state.time.season}|${u.houseLevel}|${u.coopLevel}|${u.barnLevel}|${u.greenhouseBuilt}`;
  }

  private buildBuildings(state: GameState) {
    for (const rec of this.buildingRecords) rec.img.destroy();
    this.buildingRecords = [];
    this.lastBuildingStateKey = this.getBuildingStateKey(state);

    for (const b of this.layout.buildings) {
      const texKey = `bldg_${b.id}_${this.lastBuildingStateKey}`;
      const canvas = drawBuildingSprite(b, state.upgrades, state.time.season);
      this.ensureCanvasTexture(texKey, canvas);
      const h = canvas.height;
      const centerX = (b.tileX + b.tileW / 2) * TILE_SIZE;
      const footY = (b.tileY + b.tileH) * TILE_SIZE;
      const img = this.add
        .image(centerX, footY, texKey)
        .setOrigin(0.5, (h - 12) / h)
        .setDepth(footY);
      this.buildingRecords.push({ def: b, img, h, footY });
    }
  }

  private buildTrees(state: GameState) {
    for (const rec of this.treeRecords.values()) {
      rec.img.destroy();
      rec.birdImg?.destroy();
    }
    this.treeRecords.clear();
    const season = state.time.season;
    const stumpKey = this.ensureCanvasTexture(`tree_stump_${season}`, drawTreeStumpSprite(season));
    const birdKey = this.ensureCanvasTexture('wildlife_bird', drawSmallWildlifeSprite('bird'));

    for (const t of state.trees) {
      const fullKey = this.ensureCanvasTexture(`tree_${t.species}_${season}`, drawTreeSprite(t.species, season));
      const baseX = t.x * TILE_SIZE;
      const baseY = t.y * TILE_SIZE;
      const img = this.add
        .image(baseX, baseY, t.stump ? stumpKey : fullKey)
        .setOrigin(0.5, t.stump ? 38 / 48 : 149 / 168)
        .setScale(t.stump ? 1 : t.scale)
        .setDepth(baseY);

      let birdImg: Phaser.GameObjects.Image | undefined;
      if (!t.stump && t.hasBird) {
        birdImg = this.add
          .image(baseX + 8 * t.scale, baseY - 94 * t.scale, birdKey)
          .setOrigin(0.5, 0.5)
          .setScale(0.72)
          .setDepth(baseY + 40);
      }

      this.treeRecords.set(t.id, {
        id: t.id,
        img,
        birdImg,
        birdState: 'perched',
        birdTimer: 0,
        birdVx: 0,
        birdVy: 0,
        baseX,
        baseY,
        scale: t.scale,
        stump: t.stump,
      });
    }
    this.lastTreeSig = this.computeTreeSig(state);
  }

  private computeTreeSig(state: GameState): string {
    return state.trees.map((t) => `${t.id}:${t.stump ? 1 : 0}:${t.hasBird ? 1 : 0}`).join(',');
  }

  private buildBushes(state: GameState) {
    for (const img of this.bushSprites.values()) img.destroy();
    this.bushSprites.clear();
    const season = state.time.season;
    for (const b of state.bushes) {
      const key = this.ensureCanvasTexture(
        `bush_${b.kind}_${b.color}_${season}_${b.harvestedToday ? 1 : 0}`,
        drawBushSprite(b.kind, b.color, season, b.harvestedToday),
      );
      const bx = b.x * TILE_SIZE;
      const by = b.y * TILE_SIZE;
      const img = this.add.image(bx, by, key).setOrigin(0.5, 44 / 54).setDepth(by);
      this.bushSprites.set(b.id, img);
    }
    this.lastBushSig = state.bushes.map((b) => (b.harvestedToday ? '1' : '0')).join('');
  }

  private buildGrassNodes(state: GameState) {
    for (const r of this.grassRecords.values()) r.img.destroy();
    this.grassRecords.clear();
    const season = state.time.season;
    for (const g of state.grassNodes) {
      const key = this.ensureCanvasTexture(
        `grass_${g.size}_${season}`,
        drawGrassNodeSprite(g.size, season),
      );
      const gx = g.x * TILE_SIZE;
      const gy = g.y * TILE_SIZE;
      const img = this.add
        .image(gx, gy, key)
        .setOrigin(0.5, 36 / 42)
        .setVisible(!g.cut)
        .setDepth(gy - 2);
      this.grassRecords.set(g.id, {
        id: g.id,
        img,
        baseX: gx,
        baseY: gy,
        size: g.size,
        cut: g.cut,
        bend: 0,
      });
    }
    this.lastGrassSig = state.grassNodes.map((g) => (g.cut ? '1' : '0')).join('');
  }

  private buildRocks(state: GameState) {
    for (const r of this.rockSprites.values()) r.destroy();
    this.rockSprites.clear();
    const season = state.time.season;
    for (const r of state.rocks) {
      const isLarge = r.kind === 'boulder' || r.kind === 'ore_iron' || r.kind === 'ore_quartz';
      const key = this.ensureCanvasTexture(
        `rock_${r.kind}_${season}`,
        drawRockSprite(r.kind, season),
      );
      const rx = r.x * TILE_SIZE;
      const ry = r.y * TILE_SIZE;
      const img = this.add
        .image(rx, ry, key)
        .setOrigin(0.5, isLarge ? 54 / 64 : 36 / 44)
        .setVisible(!r.broken)
        .setDepth(ry);
      this.rockSprites.set(r.id, img);
    }
    this.lastRockSig = state.rocks.map((r) => `${r.broken ? 1 : 0}:${r.hp}`).join(',');
  }

  private buildTorches(state: GameState) {
    for (const img of this.torchSprites.values()) img.destroy();
    this.torchSprites.clear();
    const night = isNightHour(state.time.hour);
    for (const t of state.torches) {
      const effectiveLit = t.lit || (t.kind === 'festival_lantern' && night);
      const key = this.ensureCanvasTexture(
        `torch_${t.kind}_${effectiveLit ? 1 : 0}_${t.color}`,
        drawTorchSprite(t.kind, effectiveLit, t.color),
      );
      const tx = t.x * TILE_SIZE;
      const ty = t.y * TILE_SIZE;
      const img = this.add.image(tx, ty, key).setOrigin(0.5, 62 / 72).setDepth(ty);
      this.torchSprites.set(t.id, img);
    }
    this.lastTorchSig = `${night ? 1 : 0}|${state.torches.map((t) => (t.lit ? '1' : '0')).join('')}`;
  }

  private buildNpcsAndAnimals(state: GameState) {
    for (const entry of this.npcSprites.values()) {
      entry.sprite.destroy();
      entry.label.destroy();
      entry.badge.destroy();
    }
    this.npcSprites.clear();

    for (const npc of NPCS) {
      const key = this.ensureCanvasTexture(
        `npc_${npc.id}`,
        drawCharacterSprite(
          {
            name: npc.name,
            pronouns: 'they/them',
            gender: npc.ageGroup === 'kid' ? 'female' : 'male',
            skinTone: npc.skinTone,
            hairStyle: npc.hairStyle === 'braid' ? 'braid' : npc.hairStyle === 'bob' ? 'bob' : npc.hairStyle === 'ponytail' ? 'ponytail' : 'short',
            hairColor: npc.hairColor,
            eyeColor: '#4e3f35',
            outfitStyle: npc.ageGroup === 'elder' ? 'tunic' : 'overalls',
            shirtColor: npc.accentColor,
            trouserColor: npc.outfitColor,
            shoeColor: '#543927',
            hat: npc.id === 'arthur' ? 'straw' : npc.id === 'kid_leo' ? 'bandana' : npc.id === 'kid_maya' ? 'daisy' : 'none',
            accessory: npc.ageGroup === 'elder' ? 'glasses' : 'none',
          },
          { isKid: npc.ageGroup === 'kid' },
        ),
      );
      const start = npc.schedule[0];
      const nx = start.x * TILE_SIZE;
      const ny = start.y * TILE_SIZE;
      const sprite = this.add.image(nx, ny, key).setOrigin(0.5, 74 / 84).setDepth(ny);
      const label = this.add
        .text(nx, ny - (npc.ageGroup === 'kid' ? 56 : 66), npc.name, {
          fontSize: '11px',
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontStyle: 'bold',
          color: '#2e221b',
          backgroundColor: 'rgba(255,248,232,0.86)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5, 1)
        .setDepth(ny + 8000);
      const badge = this.add
        .image(nx, ny - (npc.ageGroup === 'kid' ? 74 : 84), 'badge_quest')
        .setOrigin(0.5, 1)
        .setScale(0.75)
        .setVisible(false)
        .setDepth(ny + 8001);
      this.npcSprites.set(npc.id, { sprite, label, badge });
    }

    this.syncAnimalSprites(state);
  }

  private syncAnimalSprites(state: GameState) {
    const activeIds = new Set(state.animals.map((a) => a.id));
    for (const [id, entry] of this.animalSprites) {
      if (!activeIds.has(id)) {
        entry.sprite.destroy();
        entry.badge.destroy();
        this.animalSprites.delete(id);
      }
    }

    for (const a of state.animals) {
      if (!this.animalSprites.has(a.id)) {
        const key = this.ensureCanvasTexture(
          `animal_${a.species}_${a.color}`,
          drawFarmAnimalSprite(a.species, a.color),
        );
        const ax = a.x * TILE_SIZE;
        const ay = a.y * TILE_SIZE;
        const sprite = this.add.image(ax, ay, key).setOrigin(0.5, 41 / 48).setDepth(ay);
        const badge = this.add
          .image(ax, ay - 38, 'badge_heart')
          .setOrigin(0.5, 1)
          .setScale(0.66)
          .setVisible(a.productReady)
          .setDepth(ay + 120);
        this.animalSprites.set(a.id, {
          sprite,
          badge,
          vx: (Math.random() - 0.5) * 16,
          vy: (Math.random() - 0.5) * 12,
        });
      }
    }
  }

  private buildVehicles(headlightsOn: boolean) {
    for (const v of this.vehicles) v.sprite.destroy();
    this.vehicles = [];
    for (const def of RETRO_VEHICLES) {
      const key = this.ensureCanvasTexture(
        `veh_${def.kind}_${def.color}_${def.accentColor}_${headlightsOn ? 1 : 0}`,
        drawRetroVehicleSprite(def.kind, def.color, def.accentColor, headlightsOn),
      );
      const start = def.route[0];
      const vx = start.x * TILE_SIZE;
      const vy = start.y * TILE_SIZE;
      const sprite = this.add.image(vx, vy, key).setOrigin(0.5, 0.84).setDepth(vy);
      this.vehicles.push({
        def,
        sprite,
        segIdx: 0,
        t: 0,
        x: vx,
        y: vy,
        dirX: 1,
        honkCooldown: 0,
        headlightsOn,
      });
    }
  }

  private seedAmbientWildlifeAndClouds() {
    for (const w of this.wildlife) w.sprite.destroy();
    this.wildlife = [];

    const faunaSpecs: { kind: WildlifeRuntime['kind']; x: number; y: number }[] = [
      { kind: 'frog', x: 20.6, y: 29.8 },
      { kind: 'frog', x: 26.8, y: 31.6 },
      { kind: 'frog', x: 52.0, y: 40.4 },
      { kind: 'rabbit', x: 15.0, y: 8.6 },
      { kind: 'rabbit', x: 8.2, y: 38.6 },
      { kind: 'squirrel', x: 10.4, y: 6.2 },
      { kind: 'squirrel', x: 24.4, y: 42.2 },
      { kind: 'fox', x: 19.8, y: 41.6 },
      { kind: 'fox', x: 45.2, y: 7.4 },
    ];
    for (const f of faunaSpecs) {
      const key = this.ensureCanvasTexture(`wildlife_${f.kind}`, drawSmallWildlifeSprite(f.kind));
      const wx = f.x * TILE_SIZE;
      const wy = f.y * TILE_SIZE;
      const sprite = this.add.image(wx, wy, key).setOrigin(0.5, 28 / 34).setDepth(wy);
      this.wildlife.push({
        kind: f.kind,
        sprite,
        homeX: wx,
        homeY: wy,
        x: wx,
        y: wy,
        vx: 0,
        vy: 0,
        hopPhase: Math.random() * Math.PI * 2,
        waitTimer: 1 + Math.random() * 2.5,
      });
    }

    // Swimming pond & lake fish
    this.pondFish = [
      { x: 22.8 * TILE_SIZE, y: 30.8 * TILE_SIZE, homeX: 23.6 * TILE_SIZE, homeY: 31.0 * TILE_SIZE, rx: 46, ry: 22, phase: 0, speed: 0.7, color: '#e89ca8' },
      { x: 25.0 * TILE_SIZE, y: 31.8 * TILE_SIZE, homeX: 24.8 * TILE_SIZE, homeY: 31.6 * TILE_SIZE, rx: 52, ry: 26, phase: 2.1, speed: 0.55, color: '#f2bc64' },
      { x: 23.8 * TILE_SIZE, y: 29.8 * TILE_SIZE, homeX: 24.0 * TILE_SIZE, homeY: 30.2 * TILE_SIZE, rx: 38, ry: 18, phase: 4.1, speed: 0.85, color: '#df7d6e' },
      { x: 54.0 * TILE_SIZE, y: 41.0 * TILE_SIZE, homeX: 55.2 * TILE_SIZE, homeY: 41.2 * TILE_SIZE, rx: 74, ry: 34, phase: 0.8, speed: 0.52, color: '#e89ca8' },
      { x: 57.5 * TILE_SIZE, y: 42.5 * TILE_SIZE, homeX: 56.6 * TILE_SIZE, homeY: 42.0 * TILE_SIZE, rx: 64, ry: 28, phase: 3.3, speed: 0.65, color: '#9aa4d4' },
    ];

    // Drifting ground cloud shadows & sky clouds
    this.cloudShadows = [
      { x: 300, y: 460, w: 320, h: 120, speed: 15, alpha: 0.075 },
      { x: 1150, y: 820, w: 390, h: 140, speed: 12, alpha: 0.085 },
      { x: 2050, y: 640, w: 340, h: 125, speed: 17, alpha: 0.07 },
      { x: 1620, y: 1540, w: 420, h: 150, speed: 13, alpha: 0.08 },
    ];
    this.skyClouds = [
      { x: 120, y: 58, w: 190, h: 42, speed: 11, alpha: 0.24 },
      { x: 520, y: 86, w: 230, h: 48, speed: 8.5, alpha: 0.2 },
      { x: 980, y: 46, w: 175, h: 38, speed: 13.5, alpha: 0.22 },
      { x: 1360, y: 104, w: 210, h: 44, speed: 9.5, alpha: 0.18 },
    ];
  }

  private syncHouseStage(state: GameState, force = false) {
    const u = state.upgrades;
    const night = isNightHour(state.time.hour);
    const activeLoc: Exclude<LocationMode, 'world'> =
      state.location === 'world' ? 'farmhouse' : state.location;
    const key = `${activeLoc}|${u.wallpaper}|${u.flooring}|${night ? 1 : 0}|${state.time.season}`;
    if (force || key !== this.lastInteriorKey) {
      this.lastInteriorKey = key;
      const texKey = `house_room_${key}`;
      const canvas = drawInteriorRoomCanvas(
        u.wallpaper,
        u.flooring,
        night,
        state.time.season === 'Winter',
        activeLoc,
      );
      this.ensureCanvasTexture(texKey, canvas);
      if (this.houseRoomImage) {
        this.houseRoomImage.setTexture(texKey);
      } else {
        this.houseRoomImage = this.add
          .image(0, HOUSE_STAGE_Y, texKey)
          .setOrigin(0, 0)
          .setDepth(HOUSE_STAGE_Y);
      }
    }

    const showFarmFurniture = activeLoc === 'farmhouse';
    const activeFurnIds = new Set(showFarmFurniture ? u.houseItems.map((it) => it.id) : []);
    for (const [id, sprite] of this.houseFurnitureSprites) {
      if (!activeFurnIds.has(id)) {
        sprite.destroy();
        this.houseFurnitureSprites.delete(id);
      }
    }
    if (showFarmFurniture) {
      for (const it of u.houseItems) {
        const fTex = this.ensureCanvasTexture(`furn_${it.kind}`, drawFurnitureSprite(it.kind));
        const fx = it.x * TILE_SIZE;
        const fy = HOUSE_STAGE_Y + it.y * TILE_SIZE;
        const depth = it.kind === 'rug' ? HOUSE_STAGE_Y + 5 : fy;
        let sprite = this.houseFurnitureSprites.get(it.id);
        if (!sprite) {
          sprite = this.add.image(fx, fy, fTex).setOrigin(0.5, 62 / 72);
          this.houseFurnitureSprites.set(it.id, sprite);
        } else {
          sprite.setPosition(fx, fy);
        }
        sprite.setAngle(it.rotation === 180 ? 0 : it.rotation === 90 ? 6 : it.rotation === 270 ? -6 : 0);
        sprite.setFlipX(it.rotation === 180);
        sprite.setDepth(depth);
      }
    }

    // Shopkeeper / Cottage NPC standing behind counter when inside village building
    const indoorNpcId =
      activeLoc === 'general_store'
        ? 'mira'
        : activeLoc === 'bakery'
          ? 'mabel'
          : activeLoc === 'carpenter'
            ? 'theo'
            : activeLoc === 'blacksmith'
              ? 'bram'
              : activeLoc === 'mae_cottage'
                ? 'mae'
                : null;
    if (indoorNpcId && this.textures.exists(`npc_${indoorNpcId}`)) {
      const nx = 8.0 * TILE_SIZE;
      const ny = HOUSE_STAGE_Y + (activeLoc === 'mae_cottage' ? 4.4 : 3.2) * TILE_SIZE;
      const npcDef = NPCS.find((n) => n.id === indoorNpcId);
      if (!this.indoorNpcSprite) {
        this.indoorNpcSprite = this.add.image(nx, ny, `npc_${indoorNpcId}`).setOrigin(0.5, 74 / 84);
      } else {
        this.indoorNpcSprite.setTexture(`npc_${indoorNpcId}`).setPosition(nx, ny);
      }
      this.indoorNpcSprite.setVisible(true).setDepth(ny);
      if (!this.indoorNpcLabel) {
        this.indoorNpcLabel = this.add
          .text(nx, ny - 64, npcDef?.name ?? '', {
            fontSize: '11px',
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            fontStyle: 'bold',
            color: '#2e221b',
            backgroundColor: 'rgba(255,248,232,0.9)',
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5, 1)
          .setDepth(ny + 8000);
      } else {
        this.indoorNpcLabel.setText(npcDef?.name ?? '').setPosition(nx, ny - 64).setVisible(true);
      }
    } else {
      this.indoorNpcSprite?.setVisible(false);
      this.indoorNpcLabel?.setVisible(false);
    }
  }

  private applyLocationCamera(location: LocationMode, season: Season, snap = false) {
    this.currentLocation = location;
    const isHouse = location !== 'world';
    const pal = getSeasonPalette(season);

    if (isHouse) {
      this.cameras.main.setBackgroundColor('#241a15');
      this.cameras.main.setBounds(-240, HOUSE_STAGE_Y - 120, HOUSE_COLS * TILE_SIZE + 480, HOUSE_ROWS * TILE_SIZE + 240);
      this.playerSprite.setPosition(this.houseLocalX, HOUSE_STAGE_Y + this.houseLocalY);
      this.petSprite.setPosition(
        Math.max(TILE_SIZE * 2, this.houseLocalX - 38),
        HOUSE_STAGE_Y + Math.min(TILE_SIZE * 10.6, this.houseLocalY + 12),
      );
      this.cameras.main.startFollow(this.playerSprite, true, 0.16, 0.16);
    } else {
      this.cameras.main.setBackgroundColor(pal.paper);
      this.cameras.main.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
      this.playerSprite.setPosition(this.playerWorldX, this.playerWorldY);
      this.petSprite.setPosition(this.petWorldX, this.petWorldY);
      this.cameras.main.startFollow(this.playerSprite, true, 0.12, 0.12);
    }

    this.cameras.main.setZoom(this.getOptimalZoom());
    if (snap) {
      this.cameras.main.centerOn(this.playerSprite.x, this.playerSprite.y);
    }
  }

  teleportTo(tx: number, ty: number, snap = true) {
    this.playerWorldX = tx * TILE_SIZE;
    this.playerWorldY = ty * TILE_SIZE;
    this.petWorldX = (tx - 0.8) * TILE_SIZE;
    this.petWorldY = (ty + 0.4) * TILE_SIZE;
    if (this.currentLocation === 'world') {
      this.playerSprite.setPosition(this.playerWorldX, this.playerWorldY);
      this.petSprite.setPosition(this.petWorldX, this.petWorldY);
      if (snap) {
        this.cameras.main.centerOn(this.playerWorldX, this.playerWorldY);
      }
    }
  }

  syncDynamicWorld(state: GameState, force = false) {
    if (!this.cameras?.main) return;
    const isPlayingOrPaused = state.screen === 'playing' || state.screen === 'paused';
    this.cameras.main.setVisible(isPlayingOrPaused);

    if (force || state.time.season !== this.currentSeason) {
      this.currentSeason = state.time.season;
      this.buildTerrain(this.currentSeason);
      this.buildBuildings(state);
      this.buildTrees(state);
      this.buildBushes(state);
      this.buildGrassNodes(state);
      this.buildRocks(state);
      this.buildTorches(state);
    }

    if (state.location !== this.currentLocation) {
      if (state.location !== 'world') {
        this.houseLocalX = (state.player.houseX || 8.0) * TILE_SIZE;
        this.houseLocalY = (state.player.houseY || 10.2) * TILE_SIZE;
      } else {
        this.playerWorldX = state.player.x * TILE_SIZE;
        this.playerWorldY = state.player.y * TILE_SIZE;
        this.petWorldX = state.pet.x * TILE_SIZE;
        this.petWorldY = state.pet.y * TILE_SIZE;
      }
      this.syncHouseStage(state, true);
      this.applyLocationCamera(state.location, state.time.season, true);
    } else if (state.location !== 'world') {
      this.syncHouseStage(state, force);
    }

    const bKey = this.getBuildingStateKey(state);
    if (bKey !== this.lastBuildingStateKey) {
      this.buildBuildings(state);
    }

    const tSig = this.computeTreeSig(state);
    if (tSig !== this.lastTreeSig) {
      const season = state.time.season;
      const stumpKey = `tree_stump_${season}`;
      for (const t of state.trees) {
        const rec = this.treeRecords.get(t.id);
        if (!rec) continue;
        if (rec.stump !== t.stump) {
          rec.stump = t.stump;
          const tex = t.stump ? stumpKey : `tree_${t.species}_${season}`;
          rec.img.setTexture(tex);
          rec.img.setOrigin(0.5, t.stump ? 38 / 48 : 149 / 168);
          rec.img.setScale(t.stump ? 1 : t.scale);
          if (t.stump && rec.birdImg) {
            rec.birdImg.setVisible(false);
          }
        }
      }
      this.lastTreeSig = tSig;
    }

    const bushSig = state.bushes.map((b) => (b.harvestedToday ? '1' : '0')).join('');
    if (bushSig !== this.lastBushSig) {
      this.buildBushes(state);
    }

    const grassSig = state.grassNodes.map((g) => (g.cut ? '1' : '0')).join('');
    if (grassSig !== this.lastGrassSig) {
      for (const g of state.grassNodes) {
        const rec = this.grassRecords.get(g.id);
        if (rec) {
          rec.cut = g.cut;
          rec.img.setVisible(!g.cut);
        }
      }
      this.lastGrassSig = grassSig;
    }

    const rockSig = state.rocks.map((r) => `${r.broken ? 1 : 0}:${r.hp}`).join(',');
    if (rockSig !== this.lastRockSig) {
      for (const r of state.rocks) {
        const img = this.rockSprites.get(r.id);
        if (img) img.setVisible(!r.broken);
      }
      this.lastRockSig = rockSig;
    }

    const torchSig = `${isNightHour(state.time.hour) ? 1 : 0}|${state.torches.map((t) => (t.lit ? '1' : '0')).join('')}`;
    if (torchSig !== this.lastTorchSig) {
      this.buildTorches(state);
    }

    this.syncAnimalSprites(state);
    this.syncPlotAndCropVisuals(state);
    this.syncForageAndPlacedVisuals(state);
  }

  private syncPlotAndCropVisuals(state: GameState) {
    const plots = state.plots;
    const sig = Object.values(plots)
      .map((p) => `${p.x},${p.y}:${p.tilled ? 1 : 0}${p.watered ? 1 : 0}${p.cropId ?? ''}${p.growthDays}${p.ready ? 1 : 0}${p.hasWeed ? 1 : 0}${p.hasStone ? 1 : 0}`)
      .join('|');
    if (sig === this.lastPlotsSig) return;
    this.lastPlotsSig = sig;

    this.plotGraphics.clear();
    const keepIds = new Set<string>();

    for (const key of Object.keys(plots)) {
      const p = plots[key];
      const px = p.x * TILE_SIZE;
      const py = p.y * TILE_SIZE;
      if (p.tilled) {
        this.plotGraphics.fillStyle(p.watered ? 0x6f4a2f : 0x9b6e49, 0.9);
        this.plotGraphics.fillRoundedRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6, 8);
        this.plotGraphics.lineStyle(1.4, 0x3a291f, 0.65);
        this.plotGraphics.strokeRoundedRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6, 8);
      } else {
        this.plotGraphics.lineStyle(1.2, 0x7b6346, 0.35);
        this.plotGraphics.strokeRoundedRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8, 7);
      }

      if (p.hasWeed) {
        this.plotGraphics.fillStyle(0x6b934d, 0.92);
        this.plotGraphics.fillCircle(px + 20, py + 24, 6);
        this.plotGraphics.fillCircle(px + 29, py + 22, 5);
      } else if (p.hasStone) {
        this.plotGraphics.fillStyle(0x9a9286, 0.95);
        this.plotGraphics.fillEllipse(px + 24, py + 26, 16, 11);
        this.plotGraphics.lineStyle(1.5, 0x2d211b, 0.7);
        this.plotGraphics.strokeEllipse(px + 24, py + 26, 16, 11);
      } else if (p.cropId) {
        const crop = CROP_BY_ID[p.cropId];
        if (crop) {
          const stage = p.ready ? 3 : Math.min(2, Math.floor((p.growthDays / Math.max(1, crop.growthDays)) * 3));
          const cKey = this.ensureCanvasTexture(`crop_${crop.id}_s${stage}`, drawCropStageSprite(crop, stage));
          keepIds.add(key);
          const cx = px + TILE_SIZE / 2;
          const cy = py + TILE_SIZE * 0.84;
          let sprite = this.cropSprites.get(key);
          if (!sprite) {
            sprite = this.add.image(cx, cy, cKey).setOrigin(0.5, 0.9).setDepth(cy);
            this.cropSprites.set(key, sprite);
          } else {
            sprite.setTexture(cKey);
            sprite.setPosition(cx, cy).setDepth(cy);
          }
        }
      }
    }

    for (const [key, sprite] of this.cropSprites) {
      if (!keepIds.has(key)) {
        sprite.destroy();
        this.cropSprites.delete(key);
      }
    }
  }

  private syncForageAndPlacedVisuals(state: GameState) {
    const fSig = state.forageNodes.map((f) => `${f.id}:${f.collected ? 1 : 0}`).join(',');
    if (fSig !== this.lastForageSig) {
      this.lastForageSig = fSig;
      const keep = new Set<string>();
      for (const f of state.forageNodes) {
        if (f.collected) continue;
        keep.add(f.id);
        const texKey =
          f.kind === 'wood'
            ? `tree_stump_${state.time.season}`
            : f.kind === 'stone'
              ? `rock_small_stone_${state.time.season}`
              : f.kind === 'flower'
                ? 'lotus_#f5a9bc'
                : `bush_${f.kind === 'berry' ? 'berry' : 'flower'}_#e28f7b_${state.time.season}_0`;
        if (!this.textures.exists(texKey)) {
          this.ensureCanvasTexture(texKey, drawBushSprite('flower', '#e28f7b', state.time.season, false));
        }
        const fx = f.x * TILE_SIZE;
        const fy = f.y * TILE_SIZE;
        let img = this.forageSprites.get(f.id);
        if (!img) {
          img = this.add.image(fx, fy, texKey).setOrigin(0.5, 0.82).setScale(0.62).setDepth(fy);
          this.forageSprites.set(f.id, img);
        } else {
          img.setVisible(true).setPosition(fx, fy).setDepth(fy);
        }
      }
      for (const [id, img] of this.forageSprites) {
        if (!keep.has(id)) {
          img.destroy();
          this.forageSprites.delete(id);
        }
      }
    }

    const pSig = state.placedObjects.map((p) => `${p.id}:${p.x},${p.y}`).join(',');
    if (pSig !== this.lastPlacedSig) {
      this.lastPlacedSig = pSig;
      const keep = new Set<string>();
      for (const p of state.placedObjects) {
        keep.add(p.id);
        const texKey =
          p.kind === 'lantern'
            ? `placed_lantern_${isNightHour(state.time.hour) ? 1 : 0}`
            : `placed_${p.kind}`;
        if (!this.textures.exists(texKey)) {
          if (p.kind === 'lantern') {
            this.ensureCanvasTexture(texKey, drawTorchSprite('festival_lantern', isNightHour(state.time.hour), '#f2cc65'));
          } else if (p.kind === 'flower_box') {
            this.ensureCanvasTexture(texKey, drawBushSprite('flower', '#f5cb52', state.time.season, false));
          } else {
            this.ensureCanvasTexture(texKey, drawRockSprite('small_stone', state.time.season));
          }
        }
        const ox = p.x * TILE_SIZE;
        const oy = p.y * TILE_SIZE;
        let img = this.placedSprites.get(p.id);
        if (!img) {
          img = this.add.image(ox, oy, texKey).setOrigin(0.5, 0.84).setScale(0.84).setDepth(oy);
          this.placedSprites.set(p.id, img);
        } else {
          img.setTexture(texKey).setPosition(ox, oy).setDepth(oy);
        }
      }
      for (const [id, img] of this.placedSprites) {
        if (!keep.has(id)) {
          img.destroy();
          this.placedSprites.delete(id);
        }
      }
    }
  }

  getNpcTilePosition(npcId: string): { x: number; y: number } | null {
    const entry = this.npcSprites.get(npcId);
    if (!entry) return null;
    return { x: entry.sprite.x / TILE_SIZE, y: entry.sprite.y / TILE_SIZE };
  }

  getLiveMiniMapDots(state: GameState): MiniMapEntityDot[] {
    const dots: MiniMapEntityDot[] = [];
    for (const npc of NPCS) {
      const pos = this.getNpcTilePosition(npc.id);
      if (pos) {
        dots.push({
          x: pos.x,
          y: pos.y,
          kind: npc.ageGroup === 'kid' ? 'kid' : 'npc',
          color: npc.ageGroup === 'kid' ? '#f5cc64' : '#74c9af',
        });
      }
    }
    for (const v of this.vehicles) {
      dots.push({
        x: v.x / TILE_SIZE,
        y: v.y / TILE_SIZE,
        kind: 'vehicle',
        color: '#e58d7e',
      });
    }
    for (const t of state.torches) {
      const lit = t.lit || (t.kind === 'festival_lantern' && isNightHour(state.time.hour));
      dots.push({
        x: t.x,
        y: t.y,
        kind: lit ? 'torch_lit' : 'torch_unlit',
        color: lit ? '#ffbb4a' : '#8d857b',
      });
    }
    return dots;
  }

  swingToolEffect() {
    this.toolSwingTimer = 0.22;
  }

  triggerBurst(tx: number, ty: number, colorHex: string, count = 12) {
    const ox = tx * TILE_SIZE + TILE_SIZE * 0.5;
    const oy = (this.currentLocation !== 'world' ? HOUSE_STAGE_Y : 0) + ty * TILE_SIZE + TILE_SIZE * 0.35;
    const color = parseInt(colorHex.replace('#', ''), 16) || 0xf5cc64;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 28 + Math.random() * 58;
      this.particles.push({
        x: ox,
        y: oy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 24,
        size: 2.5 + Math.random() * 2.5,
        alpha: 1,
        color,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
        kind: 'burst',
      });
    }
  }

  private circleIntersectsRect(cx: number, cy: number, r: number, rx1: number, ry1: number, rx2: number, ry2: number): boolean {
    const closestX = Math.max(rx1, Math.min(cx, rx2));
    const closestY = Math.max(ry1, Math.min(cy, ry2));
    return Math.hypot(cx - closestX, cy - closestY) < r;
  }

  private canOccupyWorldPixel(wx: number, wy: number, state: GameState): boolean {
    if (
      wx < 1.2 * TILE_SIZE ||
      wx > (MAP_WIDTH - 1.2) * TILE_SIZE ||
      wy < 2.6 * TILE_SIZE ||
      wy > (MAP_HEIGHT - 1.1) * TILE_SIZE
    ) {
      return false;
    }

    const r = 10;
    const samplePts = [
      [wx - r, wy - 4],
      [wx + r, wy - 4],
      [wx - r, wy + 5],
      [wx + r, wy + 5],
    ];
    for (const [sx, sy] of samplePts) {
      const tx = Math.floor(sx / TILE_SIZE);
      const ty = Math.floor(sy / TILE_SIZE);
      if (ty < 0 || ty >= MAP_HEIGHT || tx < 0 || tx >= MAP_WIDTH) return false;
      if (!isWalkableTile(this.layout.tiles[ty][tx])) return false;
    }

    // Solid building footprint colliders (roof stays visually overlap-safe & fades when behind!)
    for (const rec of this.buildingRecords) {
      const b = rec.def;
      if (!b.collides) continue;
      const left = b.tileX * TILE_SIZE + 8;
      const right = (b.tileX + b.tileW) * TILE_SIZE - 8;
      const top = (b.tileY + b.colliderOffsetY) * TILE_SIZE;
      const bottom = (b.tileY + b.colliderOffsetY + b.colliderH) * TILE_SIZE - 4;
      if (this.circleIntersectsRect(wx, wy, 10, left, top, right, bottom)) {
        return false;
      }
    }

    // Tree trunks
    for (const t of state.trees) {
      const trunkR = t.stump ? 9 : 11 * t.scale;
      if (Math.hypot(wx - t.x * TILE_SIZE, wy - (t.y * TILE_SIZE - 3)) < trunkR + 7) {
        return false;
      }
    }

    // Rocks & boulders
    for (const rock of state.rocks) {
      if (rock.broken) continue;
      const rockR = rock.kind === 'small_stone' ? 9 : rock.kind === 'big_stone' ? 14 : 18;
      if (Math.hypot(wx - rock.x * TILE_SIZE, wy - (rock.y * TILE_SIZE - 3)) < rockR + 7) {
        return false;
      }
    }

    // Bushes
    for (const b of state.bushes) {
      if (Math.hypot(wx - b.x * TILE_SIZE, wy - (b.y * TILE_SIZE - 3)) < 16) {
        return false;
      }
    }

    return true;
  }

  private canOccupyHousePixel(hx: number, hy: number, state: GameState): boolean {
    const minX = 1.15 * TILE_SIZE;
    const maxX = (HOUSE_COLS - 1.15) * TILE_SIZE;
    const minY = 2.55 * TILE_SIZE;
    const maxY = (HOUSE_ROWS - 0.55) * TILE_SIZE;
    if (hx < minX || hx > maxX || hy < minY || hy > maxY) return false;

    if (state.location === 'farmhouse') {
      // Built-in Kitchen counter + Oak Storage Chest
      if (this.circleIntersectsRect(hx, hy, 10, 212, 96, 304, 152)) return false;
      if (this.circleIntersectsRect(hx, hy, 10, 620, 224, 672, 268)) return false;
      for (const it of state.upgrades.houseItems) {
        if (it.kind === 'rug') continue;
        const fx = it.x * TILE_SIZE;
        const fy = it.y * TILE_SIZE - 4;
        const rad = it.kind === 'bed' || it.kind === 'sofa' || it.kind === 'table' || it.kind === 'wardrobe' || it.kind === 'bookshelf' ? 24 : 16;
        if (Math.hypot(hx - fx, hy - fy) < rad) return false;
      }
    } else if (state.location !== 'mae_cottage') {
      // Shop counter collider (players stand nicely in front of counter!)
      if (this.circleIntersectsRect(hx, hy, 10, 238, 174, 530, 234)) return false;
    } else {
      if (this.circleIntersectsRect(hx, hy, 10, 218, 148, 334, 222)) return false;
    }
    return true;
  }

  private isKeyHeld(code: string): boolean {
    return this.pressedCodes.has(normalizeKeyCode(code));
  }

  private consumeJustPressed(code: string): boolean {
    const norm = normalizeKeyCode(code);
    if (this.justPressedCodes.has(norm)) {
      this.justPressedCodes.delete(norm);
      return true;
    }
    return false;
  }

  update(_time: number, deltaMs: number) {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.animTime += dt;
    const state = this.callbacks.getState();

    this.syncDynamicWorld(state, false);
    this.updateAmbientWaterAndClouds(dt, state);
    this.updateWeatherParticles(dt, state);
    this.updateLightingAndTorches(state);

    if (state.screen !== 'playing' || this.inputBlocked) {
      this.justPressedCodes.clear();
      return;
    }

    if (this.exitCooldown > 0) this.exitCooldown -= dt;
    if (this.toolSwingTimer > 0) this.toolSwingTimer -= dt;

    const kb = state.settings.keybindings;
    let mx = this.heldVirtual.x;
    let my = this.heldVirtual.y;
    if (this.isKeyHeld(kb.moveUp) || (state.settings.allowArrowMovement && this.isKeyHeld('ArrowUp'))) my -= 1;
    if (this.isKeyHeld(kb.moveDown) || (state.settings.allowArrowMovement && this.isKeyHeld('ArrowDown'))) my += 1;
    if (this.isKeyHeld(kb.moveLeft) || (state.settings.allowArrowMovement && this.isKeyHeld('ArrowLeft'))) mx -= 1;
    if (this.isKeyHeld(kb.moveRight) || (state.settings.allowArrowMovement && this.isKeyHeld('ArrowRight'))) mx += 1;

    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }

    const running = this.heldVirtual.running || this.isKeyHeld(kb.run);
    const speed = running ? 250 : 165;

    if (len > 0.05) {
      if (Math.abs(mx) > Math.abs(my)) this.facing = mx < 0 ? 'left' : 'right';
      else this.facing = my < 0 ? 'up' : 'down';

      const stepX = mx * speed * dt;
      const stepY = my * speed * dt;

      if (state.location !== 'world') {
        if (this.canOccupyHousePixel(this.houseLocalX + stepX, this.houseLocalY, state)) {
          this.houseLocalX += stepX;
        }
        if (this.canOccupyHousePixel(this.houseLocalX, this.houseLocalY + stepY, state)) {
          this.houseLocalY += stepY;
        }
        // Walk onto the exit doormat & keep pressing south -> exit interior seamlessly!
        const hxTile = this.houseLocalX / TILE_SIZE;
        const hyTile = this.houseLocalY / TILE_SIZE;
        if (my > 0.45 && hxTile >= 6.8 && hxTile <= 9.2 && hyTile >= 11.15 && this.exitCooldown <= 0) {
          this.exitCooldown = 0.8;
          this.callbacks.onExitHouse();
          return;
        }
      } else {
        if (this.canOccupyWorldPixel(this.playerWorldX + stepX, this.playerWorldY, state)) {
          this.playerWorldX += stepX;
        }
        if (this.canOccupyWorldPixel(this.playerWorldX, this.playerWorldY + stepY, state)) {
          this.playerWorldY += stepY;
        }
      }

      this.walkDist += Math.hypot(stepX, stepY);
      this.stepCooldown -= dt;
      if (this.stepCooldown <= 0) {
        this.callbacks.onStepSound();
        this.stepCooldown = running ? 0.24 : 0.34;
      }
    }

    const activeTool = state.hotbarTools[state.selectedHotbarIndex] ?? 'hand';
    this.ensurePlayerFrames(state.appearance, activeTool === 'torch');
    const walkFrameIdx = len > 0.05 ? Math.floor(this.walkDist / 26) % 4 : 0;
    const keyDir = this.facing === 'up' || this.facing === 'down' ? this.facing : 'side';
    const desiredTex =
      this.toolSwingTimer > 0
        ? `${this.playerTexKeyPrefix}_${keyDir}_sw`
        : `${this.playerTexKeyPrefix}_${keyDir}_f${walkFrameIdx}`;

    if (state.location !== 'world') {
      const pyAbs = HOUSE_STAGE_Y + this.houseLocalY;
      this.playerSprite
        .setTexture(desiredTex)
        .setPosition(this.houseLocalX, pyAbs)
        .setFlipX(this.facing === 'left')
        .setDepth(pyAbs);

      // Pet follows closely indoors too
      const targetPetX = this.houseLocalX - 36;
      const targetPetY = HOUSE_STAGE_Y + Math.min(11.1 * TILE_SIZE, this.houseLocalY + 8);
      const distPet = Math.hypot(targetPetX - this.petSprite.x, targetPetY - this.petSprite.y);
      if (distPet > 4) {
        const move = Math.min(distPet, 145 * dt);
        this.petSprite.x += ((targetPetX - this.petSprite.x) / distPet) * move;
        this.petSprite.y += ((targetPetY - this.petSprite.y) / distPet) * move;
        this.petSprite.setFlipX(targetPetX < this.petSprite.x);
      }
      this.petSprite.setDepth(this.petSprite.y);
    } else {
      this.playerSprite
        .setTexture(desiredTex)
        .setPosition(this.playerWorldX, this.playerWorldY)
        .setFlipX(this.facing === 'left')
        .setDepth(this.playerWorldY);

      // Pet smoothly follows outdoor farmer
      const offsetX = this.facing === 'left' ? 38 : -38;
      const targetPetX = this.playerWorldX + offsetX;
      const targetPetY = this.playerWorldY + 12;
      const distPet = Math.hypot(targetPetX - this.petWorldX, targetPetY - this.petWorldY);
      if (distPet > 6) {
        const move = Math.min(distPet, 155 * dt);
        this.petWorldX += ((targetPetX - this.petWorldX) / distPet) * move;
        this.petWorldY += ((targetPetY - this.petWorldY) / distPet) * move;
        this.petSprite.setFlipX(targetPetX < this.petWorldX);
      }
      this.petSprite.setPosition(this.petWorldX, this.petWorldY).setDepth(this.petWorldY);

      this.updateBuildingAndTreeOpacityAndBirds(dt, state);
      this.updateGrassSway(dt, state.time.weather);
      this.updateNpcsAnimalsWildlifeAndVehicles(dt, state);
      this.updateTargetSelectorHighlight(state);
    }

    // Check actions
    const facingOffset =
      this.facing === 'left'
        ? [-1, 0]
        : this.facing === 'right'
          ? [1, 0]
          : this.facing === 'up'
            ? [0, -1]
            : [0, 1];
    const currTx = Math.floor((state.location !== 'world' ? this.houseLocalX : this.playerWorldX) / TILE_SIZE);
    const currTy = Math.floor((state.location !== 'world' ? this.houseLocalY : this.playerWorldY) / TILE_SIZE);
    const targetTx = currTx + facingOffset[0];
    const targetTy = currTy + facingOffset[1];

    if (this.consumeJustPressed(kb.interact)) {
      this.callbacks.onInteract(
        targetTx,
        targetTy,
        state.location !== 'world' ? this.houseLocalX / TILE_SIZE : undefined,
        state.location !== 'world' ? this.houseLocalY / TILE_SIZE : undefined,
      );
    }
    if (this.consumeJustPressed(kb.pet)) {
      this.callbacks.onPetInteract();
    }
    if (this.consumeJustPressed(kb.useTool)) {
      if (state.location === 'world' && activeTool === 'fishing_rod') {
        const waterSpot =
          isFishableTile(this.layout.tiles[targetTy]?.[targetTx])
            ? [targetTx, targetTy]
            : [[currTx + 1, currTy], [currTx - 1, currTy], [currTx, currTy + 1], [currTx, currTy - 1]].find(
                ([wx, wy]) => isFishableTile(this.layout.tiles[wy]?.[wx]),
              );
        if (waterSpot) {
          this.callbacks.onStartFishing(waterSpot[0], waterSpot[1]);
        } else {
          this.callbacks.onUseTool(targetTx, targetTy);
        }
      } else {
        this.callbacks.onUseTool(targetTx, targetTy);
      }
    }

    // Sync coords & zone cleanly
    this.syncTimer += dt;
    if (this.syncTimer >= 0.14) {
      this.syncTimer = 0;
      if (state.location !== 'world') {
        this.callbacks.onMovePlayer(
          Number((this.houseLocalX / TILE_SIZE).toFixed(2)),
          Number((this.houseLocalY / TILE_SIZE).toFixed(2)),
          this.facing,
          true,
        );
      } else {
        const tx = this.playerWorldX / TILE_SIZE;
        const ty = this.playerWorldY / TILE_SIZE;
        this.callbacks.onMovePlayer(Number(tx.toFixed(2)), Number(ty.toFixed(2)), this.facing, false);
        const zone = getZoneAt(Math.floor(tx), Math.floor(ty));
        if (zone !== this.currentZone) {
          this.currentZone = zone;
          this.callbacks.onZoneChange(zone);
        }
      }
    }

    this.promptTimer += dt;
    if (this.promptTimer >= 0.12) {
      this.promptTimer = 0;
      this.evaluateNearbyPrompt(state);
    }

    this.justPressedCodes.clear();
  }

  private updateBuildingAndTreeOpacityAndBirds(dt: number, state: GameState) {
    const px = this.playerWorldX;
    const py = this.playerWorldY;

    // Fade taller roofs smoothly whenever player walks behind them
    for (const rec of this.buildingRecords) {
      const b = rec.def;
      const left = b.tileX * TILE_SIZE - 8;
      const right = (b.tileX + b.tileW) * TILE_SIZE + 8;
      const top = (b.tileY - 0.6) * TILE_SIZE;
      const behind = py < rec.footY - 2 && py > top && px > left && px < right;
      const targetAlpha = behind ? 0.56 : 1.0;
      rec.img.setAlpha(Phaser.Math.Linear(rec.img.alpha, targetAlpha, Math.min(1, dt * 10)));
    }

    const windStrength = state.time.weather === 'Windy' || state.time.weather === 'Storm' ? 0.042 : 0.016;
    for (const rec of this.treeRecords.values()) {
      if (!rec.stump) {
        const sway = Math.sin(this.animTime * 1.9 + rec.baseX * 0.03) * windStrength;
        rec.img.setRotation(sway);
        const behindCanopy = py < rec.baseY - 2 && py > rec.baseY - 120 * rec.scale && Math.abs(px - rec.baseX) < 52 * rec.scale;
        rec.img.setAlpha(Phaser.Math.Linear(rec.img.alpha, behindCanopy ? 0.56 : 1.0, Math.min(1, dt * 10)));
      } else {
        rec.img.setRotation(0);
        rec.img.setAlpha(1);
      }

      if (rec.birdImg) {
        if (rec.birdState === 'perched') {
          rec.birdImg.setVisible(!rec.stump);
          rec.birdImg.x = rec.baseX + 8 * rec.scale;
          rec.birdImg.y = rec.baseY - 94 * rec.scale + Math.sin(this.animTime * 4 + rec.baseX) * 1.5;
          if (!rec.stump && Math.hypot(px - rec.baseX, py - rec.baseY) < 120) {
            rec.birdState = 'flying';
            rec.birdTimer = 2.6;
            rec.birdVx = (rec.baseX >= px ? 1 : -1) * (88 + Math.random() * 44);
            rec.birdVy = -75 - Math.random() * 40;
          }
        } else if (rec.birdState === 'flying') {
          rec.birdTimer -= dt;
          rec.birdImg.x += rec.birdVx * dt;
          rec.birdImg.y += rec.birdVy * dt + Math.sin(this.animTime * 18) * 1.1;
          rec.birdImg.setFlipX(rec.birdVx < 0);
          rec.birdImg.setAlpha(Math.min(1, rec.birdTimer));
          rec.birdImg.setDepth(9050);
          if (rec.birdTimer <= 0) {
            rec.birdState = 'cooldown';
            rec.birdTimer = 10;
            rec.birdImg.setVisible(false);
          }
        } else {
          rec.birdTimer -= dt;
          if (rec.birdTimer <= 0 && !rec.stump && Math.hypot(px - rec.baseX, py - rec.baseY) > 190) {
            rec.birdState = 'perched';
            rec.birdImg.setAlpha(1);
            rec.birdImg.setDepth(rec.baseY + 40);
          }
        }
      }
    }
  }

  private updateGrassSway(dt: number, weather: Weather) {
    const px = this.playerWorldX;
    const py = this.playerWorldY;
    const windAmp = weather === 'Windy' || weather === 'Storm' || weather === 'Blizzard' ? 0.24 : 0.08;
    for (const rec of this.grassRecords.values()) {
      if (rec.cut) continue;
      let targetBend = Math.sin(this.animTime * 2.4 + rec.baseX * 0.05) * windAmp;
      const dx = rec.baseX - px;
      const dy = rec.baseY - py;
      if (Math.abs(dx) < 32 && Math.abs(dy) < 26) {
        targetBend += (dx >= 0 ? 1 : -1) * 0.34;
      }
      rec.bend = Phaser.Math.Linear(rec.bend, targetBend, Math.min(1, dt * 12));
      rec.img.setRotation(rec.bend);
    }
  }

  private updateNpcsAnimalsWildlifeAndVehicles(dt: number, state: GameState) {
    const hour = state.time.hour;

    for (const npc of NPCS) {
      const entry = this.npcSprites.get(npc.id);
      if (!entry) continue;
      let target = npc.schedule[0];
      for (const s of npc.schedule) {
        if (hour >= s.startHour) target = s;
      }
      const tx = target.x * TILE_SIZE;
      const ty = target.y * TILE_SIZE;
      const dx = tx - entry.sprite.x;
      const dy = ty - entry.sprite.y;
      const dist = Math.hypot(dx, dy);

      let drawY = entry.sprite.y;
      if (dist > 4) {
        const move = Math.min(dist, (npc.ageGroup === 'kid' ? 92 : 66) * dt);
        entry.sprite.x += (dx / dist) * move;
        entry.sprite.y += (dy / dist) * move;
        entry.sprite.setFlipX(dx < 0);
        drawY = entry.sprite.y + Math.abs(Math.sin(this.animTime * 7)) * 2.5;
      } else if (npc.ageGroup === 'kid') {
        drawY = entry.sprite.y + Math.abs(Math.sin(this.animTime * 4 + tx)) * 2.2;
      }

      entry.sprite.setY(drawY).setDepth(entry.sprite.y);
      entry.label.setPosition(entry.sprite.x, entry.sprite.y - (npc.ageGroup === 'kid' ? 56 : 66)).setDepth(entry.sprite.y + 8000);

      const hasAvail = state.quests.some((qp) => {
        const qd = QUEST_BY_ID[qp.questId];
        return qd && qd.giverId === npc.id && qp.status === 'available';
      });
      entry.badge
        .setVisible(hasAvail)
        .setPosition(entry.sprite.x, entry.sprite.y - (npc.ageGroup === 'kid' ? 74 : 84) + Math.sin(this.animTime * 4) * 2)
        .setDepth(entry.sprite.y + 8001);
    }

    // Farm animals gently meandering near coop/barn/pond
    for (const a of state.animals) {
      const rec = this.animalSprites.get(a.id);
      if (!rec) continue;
      rec.sprite.x += rec.vx * dt;
      rec.sprite.y += rec.vy * dt;
      if (Math.hypot(rec.sprite.x - a.homeX * TILE_SIZE, rec.sprite.y - a.homeY * TILE_SIZE) > 58) {
        rec.vx = (a.homeX * TILE_SIZE - rec.sprite.x) * 0.45;
        rec.vy = (a.homeY * TILE_SIZE - rec.sprite.y) * 0.45;
      } else if (Math.random() < dt * 0.5) {
        rec.vx = (Math.random() - 0.5) * 26;
        rec.vy = (Math.random() - 0.5) * 18;
      }
      rec.sprite.setFlipX(rec.vx < -1);
      rec.sprite.setDepth(rec.sprite.y);
      rec.badge
        .setVisible(a.productReady)
        .setPosition(rec.sprite.x, rec.sprite.y - 38 + Math.sin(this.animTime * 3.5) * 2)
        .setDepth(rec.sprite.y + 40);
    }

    // Hopping pond frogs, wild forest rabbits, squirrels, foxes
    for (const w of this.wildlife) {
      w.waitTimer -= dt;
      if (w.waitTimer <= 0) {
        w.waitTimer = 1.8 + Math.random() * 2.6;
        const angle = Math.random() * Math.PI * 2;
        w.vx = Math.cos(angle) * (w.kind === 'frog' ? 28 : 42);
        w.vy = Math.sin(angle) * (w.kind === 'frog' ? 22 : 30);
        w.hopPhase = Math.PI;
      }
      if (w.hopPhase > 0) {
        w.hopPhase = Math.max(0, w.hopPhase - dt * 5.2);
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        if (Math.hypot(w.x - w.homeX, w.y - w.homeY) > 78) {
          w.x = Phaser.Math.Linear(w.x, w.homeX, 0.25);
          w.y = Phaser.Math.Linear(w.y, w.homeY, 0.25);
        }
        w.sprite.setFlipX(w.vx < 0);
      }
      const hopArc = Math.sin(w.hopPhase) * (w.kind === 'frog' ? 12 : 7);
      w.sprite.setPosition(w.x, w.y - hopArc).setDepth(w.y);
    }

    // 1950s-1980s Retro Vehicles along Country Lane
    const nightLights = isNightHour(state.time.hour) || state.time.hour >= 17;
    for (const v of this.vehicles) {
      if (v.honkCooldown > 0) v.honkCooldown -= dt;
      if (v.headlightsOn !== nightLights) {
        v.headlightsOn = nightLights;
        const tex = this.ensureCanvasTexture(
          `veh_${v.def.kind}_${v.def.color}_${v.def.accentColor}_${nightLights ? 1 : 0}`,
          drawRetroVehicleSprite(v.def.kind, v.def.color, v.def.accentColor, nightLights),
        );
        v.sprite.setTexture(tex);
      }

      if (v.def.parked || v.def.route.length < 2 || v.def.speed <= 0) {
        v.sprite.setPosition(v.x, v.y).setDepth(v.y);
        continue;
      }

      const distToPlayer = Math.hypot(this.playerWorldX - v.x, this.playerWorldY - v.y);
      if (distToPlayer < 68) {
        if (v.honkCooldown <= 0 && (v.def.kind === 'sedan_50s' || v.def.kind === 'pickup_60s')) {
          v.honkCooldown = 4.5;
          this.callbacks.onVehicleHonk();
        }
        v.sprite.setPosition(v.x, v.y).setDepth(v.y);
        continue;
      }

      const pA = v.def.route[v.segIdx];
      const pB = v.def.route[(v.segIdx + 1) % v.def.route.length];
      const ax = pA.x * TILE_SIZE;
      const ay = pA.y * TILE_SIZE;
      const bx = pB.x * TILE_SIZE;
      const by = pB.y * TILE_SIZE;
      const segLen = Math.max(1, Math.hypot(bx - ax, by - ay));
      v.t += ((v.def.speed * TILE_SIZE) / segLen) * dt;
      if (v.t >= 1) {
        v.t -= 1;
        v.segIdx = (v.segIdx + 1) % (v.def.route.length - 1);
      }
      const nextX = Phaser.Math.Linear(ax, bx, v.t);
      const nextY = Phaser.Math.Linear(ay, by, v.t);
      if (Math.abs(bx - ax) > 4) {
        v.dirX = bx >= ax ? 1 : -1;
        v.sprite.setFlipX(v.dirX < 0);
      }
      v.x = nextX;
      v.y = nextY;
      const bounce = Math.sin(this.animTime * 14) * 1.1;
      v.sprite.setPosition(v.x, v.y + bounce).setDepth(v.y);
    }
  }

  private updateTargetSelectorHighlight(state: GameState) {
    this.selectorGraphics.clear();
    if (state.location !== 'world') return;

    const px = this.playerWorldX / TILE_SIZE;
    const py = this.playerWorldY / TILE_SIZE;

    // Show subtle warm porch step mats beneath all enterable building doors
    for (const b of this.layout.buildings) {
      if (b.enterLocation && b.doorX && b.doorY) {
        this.selectorGraphics.fillStyle(0xf2cc65, 0.28);
        this.selectorGraphics.fillRoundedRect((b.doorX - 0.55) * TILE_SIZE, (b.doorY - 0.45) * TILE_SIZE, TILE_SIZE * 1.1, TILE_SIZE * 0.55, 6);
        this.selectorGraphics.lineStyle(1.4, 0x342720, 0.45);
        this.selectorGraphics.strokeRoundedRect((b.doorX - 0.55) * TILE_SIZE, (b.doorY - 0.45) * TILE_SIZE, TILE_SIZE * 1.1, TILE_SIZE * 0.55, 6);
      }
    }

    if (this.toolSwingTimer <= 0) {
      let tx = Math.floor(px) + (this.facing === 'left' ? -1 : this.facing === 'right' ? 1 : 0);
      let ty = Math.floor(py) + (this.facing === 'up' ? -1 : this.facing === 'down' ? 1 : 0);
      let inReach = true;

      if (this.hasMouseHover) {
        const mtx = Math.floor(this.hoverWorldX / TILE_SIZE);
        const mty = Math.floor(this.hoverWorldY / TILE_SIZE);
        if (Math.hypot(this.hoverWorldX / TILE_SIZE - px, this.hoverWorldY / TILE_SIZE - py) <= 2.9) {
          tx = mtx;
          ty = mty;
          inReach = true;
        } else {
          inReach = false;
        }
      }

      const activeTool = state.hotbarTools[state.selectedHotbarIndex];
      if (
        inReach &&
        (state.plots[`${tx},${ty}`] ||
          activeTool === 'hoe' ||
          activeTool === 'seeds' ||
          activeTool === 'watering_can')
      ) {
        this.selectorGraphics.lineStyle(2.4, state.plots[`${tx},${ty}`] ? 0x67bfa4 : 0xf2be49, 0.88);
        this.selectorGraphics.strokeRoundedRect(tx * TILE_SIZE + 2, ty * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4, 8);
      }
    }
  }

  private updateAmbientWaterAndClouds(dt: number, state: GameState) {
    this.waterGraphics.clear();
    if (this.currentLocation === 'world') {
      // River ripples & animated pond fish shadows
      for (const f of this.pondFish) {
        f.phase += f.speed * dt;
        f.x = f.homeX + Math.cos(f.phase) * f.rx;
        f.y = f.homeY + Math.sin(f.phase * 1.3) * f.ry;
        const fishHex = parseInt(f.color.replace('#', ''), 16) || 0xe89ca8;
        this.waterGraphics.fillStyle(fishHex, 0.72);
        this.waterGraphics.fillEllipse(f.x, f.y, 13, 5.5);
        this.waterGraphics.fillStyle(0x2d211b, 0.16);
        this.waterGraphics.fillEllipse(f.x + 2, f.y + 3, 12, 4);
      }
      // Gentle lotus water rings
      for (const lp of this.layout.lotusPositions) {
        const pulse = (Math.sin(this.animTime * 2.2 + lp.x) + 1) * 0.5;
        this.waterGraphics.lineStyle(1.3, 0xffffff, 0.16 + pulse * 0.22);
        this.waterGraphics.strokeEllipse(lp.x * TILE_SIZE, lp.y * TILE_SIZE + 3, 36 + pulse * 10, 18 + pulse * 5);
      }
    }

    // Drifting thin Cozy Grove clouds & ground shadows
    this.cloudShadowGraphics.clear();
    this.cloudSkyGraphics.clear();
    if (this.currentLocation === 'world') {
      for (const cs of this.cloudShadows) {
        cs.x += cs.speed * dt;
        if (cs.x > MAP_WIDTH * TILE_SIZE + 320) cs.x = -320;
        this.cloudShadowGraphics.fillStyle(0x2f251f, cs.alpha);
        this.cloudShadowGraphics.fillEllipse(cs.x, cs.y, cs.w, cs.h);
      }

      const cloudAlphaBoost =
        state.time.weather === 'Cloudy' || state.time.weather === 'Snowy'
          ? 1.4
          : state.time.weather === 'Sunny'
            ? 0.9
            : 1.1;
      for (const sc of this.skyClouds) {
        sc.x += sc.speed * dt;
        if (sc.x > 1920) sc.x = -300;
        const a = Math.min(0.42, sc.alpha * cloudAlphaBoost);
        this.cloudSkyGraphics.fillStyle(0xfffcf4, a);
        this.cloudSkyGraphics.fillEllipse(sc.x, sc.y, sc.w, sc.h);
        this.cloudSkyGraphics.fillEllipse(sc.x - sc.w * 0.24, sc.y + 7, sc.w * 0.62, sc.h * 0.72);
        this.cloudSkyGraphics.fillEllipse(sc.x + sc.w * 0.24, sc.y + 6, sc.w * 0.6, sc.h * 0.74);
      }
    }
  }

  private updateWeatherParticles(dt: number, state: GameState) {
    const weather = state.time.weather;
    const isHouse = state.location !== 'world';
    const cam = this.cameras.main;
    const viewX = cam.worldView.x;
    const viewY = cam.worldView.y;
    const viewW = cam.worldView.width || 1100;
    const viewH = cam.worldView.height || 660;

    if (!isHouse && this.particles.length < 180) {
      if (isRainyWeather(weather)) {
        const spawn = weather === 'Storm' ? 5 : 2;
        for (let i = 0; i < spawn; i++) {
          this.particles.push({
            x: viewX + Math.random() * viewW,
            y: viewY - 12,
            vx: weather === 'Storm' ? -70 : -22,
            vy: weather === 'Storm' ? 430 : 320,
            size: 2,
            alpha: 0.52,
            color: 0xb7dbe8,
            life: 1.8,
            maxLife: 1.8,
            kind: 'rain',
          });
        }
      } else if (isSnowyWeather(weather) || state.time.season === 'Winter') {
        const spawn = weather === 'Blizzard' ? 5 : weather === 'Snowy' ? 3 : 1;
        for (let i = 0; i < spawn; i++) {
          this.particles.push({
            x: viewX + Math.random() * viewW,
            y: viewY - 10,
            vx: (weather === 'Blizzard' ? -85 : -14) + Math.random() * 24,
            vy: weather === 'Blizzard' ? 145 : 75 + Math.random() * 35,
            size: 2.2 + Math.random() * 2.4,
            alpha: 0.85,
            color: 0xffffff,
            life: 5.5,
            maxLife: 5.5,
            kind: 'snow',
          });
        }
      } else if (weather === 'Windy') {
        if (Math.random() < 0.45) {
          this.particles.push({
            x: viewX - 10,
            y: viewY + Math.random() * viewH,
            vx: 115 + Math.random() * 60,
            vy: 18 + Math.sin(this.animTime) * 16,
            size: 3.4,
            alpha: 0.72,
            color: Math.random() > 0.5 ? 0xf2a4b6 : 0x98c27c,
            life: 4.5,
            maxLife: 4.5,
            kind: 'leaf',
          });
        }
      }

      // Colorful dusk & night glowing fireflies!
      if (isNightHour(state.time.hour) && Math.random() < 0.42) {
        const fireflyColors = [0xffdf78, 0x89f0c8, 0xf7a499, 0xd8b4ff];
        this.particles.push({
          x: viewX + Math.random() * viewW,
          y: viewY + Math.random() * viewH,
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 18,
          size: 3.0,
          alpha: 0.9,
          color: fireflyColors[Math.floor(Math.random() * fireflyColors.length)],
          life: 3.8,
          maxLife: 3.8,
          kind: 'firefly',
        });
      }
    }

    if (weather === 'Storm' && !isHouse && Math.random() < dt * 0.09) {
      this.stormFlash = 0.35;
    }
    if (this.stormFlash > 0) this.stormFlash = Math.max(0, this.stormFlash - dt * 1.4);

    this.fxGraphics.clear();
    const alive: WeatherParticle[] = [];
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'burst') p.vy += 95 * dt;
      const a = Math.min(1, p.life / Math.min(0.6, p.maxLife)) * p.alpha;

      if (p.kind === 'rain') {
        this.fxGraphics.lineStyle(1.6, p.color, a);
        this.fxGraphics.lineBetween(p.x, p.y, p.x + p.vx * 0.03, p.y + 12);
      } else if (p.kind === 'firefly') {
        const pulse = 0.55 + Math.sin(this.animTime * 6 + p.x) * 0.45;
        this.fxGraphics.fillStyle(p.color, a * pulse * 0.35);
        this.fxGraphics.fillCircle(p.x, p.y, p.size * 2.5);
        this.fxGraphics.fillStyle(p.color, a * pulse);
        this.fxGraphics.fillCircle(p.x, p.y, p.size);
      } else {
        this.fxGraphics.fillStyle(p.color, a);
        this.fxGraphics.fillCircle(p.x, p.y, p.size);
      }
      alive.push(p);
    }
    this.particles = alive;
  }

  private updateLightingAndTorches(state: GameState) {
    const tint = getDayNightTint(state.time.hour, state.time.minute, state.time.weather);
    this.glowGraphics.clear();

    if (state.location !== 'world') {
      this.lightingOverlay.setFillStyle(0x281e1a, isNightHour(state.time.hour) ? 0.08 : 0.02);
      const flick = Math.sin(this.animTime * 11) * 5;
      if (state.location === 'farmhouse' || state.location === 'mae_cottage' || state.location === 'blacksmith' || state.location === 'bakery') {
        const fx = HOUSE_COLS * TILE_SIZE * 0.5;
        const fy = HOUSE_STAGE_Y + 86;
        this.glowGraphics.fillStyle(0xffaa52, 0.24);
        this.glowGraphics.fillCircle(fx, fy, 74 + flick);
        this.glowGraphics.fillStyle(0xffe08a, 0.2);
        this.glowGraphics.fillCircle(fx, fy, 42 + flick * 0.5);
      }
      if (state.location === 'farmhouse') {
        for (const it of state.upgrades.houseItems) {
          if (it.kind === 'lamp') {
            const lx = it.x * TILE_SIZE;
            const ly = HOUSE_STAGE_Y + it.y * TILE_SIZE - 16;
            this.glowGraphics.fillStyle(0xffd778, 0.24);
            this.glowGraphics.fillCircle(lx, ly, 58);
          }
        }
      }
      return;
    }

    if (this.stormFlash > 0.02) {
      this.lightingOverlay.setFillStyle(0xfff9ec, this.stormFlash);
    } else {
      this.lightingOverlay.setFillStyle(tint.color, tint.alpha);
    }

    const night = isNightHour(state.time.hour);
    const activeTool = state.hotbarTools[state.selectedHotbarIndex] ?? 'hand';

    // Handheld Fire Torch warm glow right around farmer!
    if (activeTool === 'torch') {
      const flick = Math.sin(this.animTime * 14) * 6;
      this.glowGraphics.fillStyle(0xffb454, 0.26);
      this.glowGraphics.fillCircle(this.playerWorldX, this.playerWorldY - 22, 84 + flick);
      this.glowGraphics.fillStyle(0xffe794, 0.22);
      this.glowGraphics.fillCircle(this.playerWorldX, this.playerWorldY - 22, 42 + flick * 0.5);
    }

    // Lit Braziers, Campfires & Colorful Night Event Festival Lanterns
    for (const t of state.torches) {
      const lit = t.lit || (t.kind === 'festival_lantern' && night);
      if (!lit) continue;
      const hex = parseInt(t.color.replace('#', ''), 16) || 0xffcf6b;
      const flick = t.kind === 'festival_lantern' ? Math.sin(this.animTime * 3 + t.x) * 3 : Math.sin(this.animTime * 12 + t.x) * 5;
      const boost = night ? 0.36 : 0.16;
      this.glowGraphics.fillStyle(hex, boost);
      this.glowGraphics.fillCircle(t.x * TILE_SIZE, t.y * TILE_SIZE - 26, (night ? 86 : 54) + flick);
      this.glowGraphics.fillStyle(0xfff4c2, boost * 0.65);
      this.glowGraphics.fillCircle(t.x * TILE_SIZE, t.y * TILE_SIZE - 26, 32 + flick * 0.4);
    }

    // Retro 1950s-1980s headlights at Sunset/Night
    if (tint.glowStrength > 0.25) {
      for (const v of this.vehicles) {
        if (v.def.parked) continue;
        const beamX = v.x + v.dirX * 68;
        const beamY = v.y - 12;
        this.glowGraphics.fillStyle(0xfff0a3, 0.22 * tint.glowStrength);
        this.glowGraphics.fillEllipse(beamX, beamY, 94, 42);
      }
    }
  }

  private evaluateNearbyPrompt(state: GameState) {
    const kb = state.settings.keybindings;
    const eKey = formatKeyCode(kb.interact);
    const fKey = formatKeyCode(kb.pet);
    let nextText: string | null = null;
    let nextKey: string | null = null;

    if (state.location !== 'world') {
      const hx = this.houseLocalX / TILE_SIZE;
      const hy = this.houseLocalY / TILE_SIZE;

      if (hx >= 6.6 && hx <= 9.4 && hy >= 10.1) {
        nextText = `Exit to Village (${eKey})`;
        nextKey = eKey;
      } else if (state.location === 'farmhouse') {
        if (Math.hypot(5.3 - hx, 2.7 - hy) < 1.95) {
          nextText = `Cook at Kitchen Stove (${eKey})`;
          nextKey = eKey;
        } else if (Math.hypot(13.4 - hx, 5.2 - hy) < 1.8) {
          nextText = `Open Oak Storage Chest (${eKey})`;
          nextKey = eKey;
        } else {
          for (const it of state.upgrades.houseItems) {
            if (Math.hypot(it.x - hx, it.y - hy) < 1.95) {
              if (it.kind === 'bed') {
                nextText = `Sleep until Morning (${eKey})`;
                nextKey = eKey;
                break;
              }
              if (it.kind === 'wardrobe') {
                nextText = `Open Dress & Outfit Wardrobe (${eKey})`;
                nextKey = eKey;
                break;
              }
              if (it.kind === 'retro_radio') {
                nextText = `Play 1965 Vintage Radio (${eKey})`;
                nextKey = eKey;
                break;
              }
            }
          }
          if (!nextText && Math.hypot(8.0 - hx, 2.8 - hy) < 2.2) {
            nextText = `Decorate Interior & Wallpaper (${eKey})`;
            nextKey = eKey;
          }
        }
      } else {
        if (Math.hypot(8.0 - hx, 4.8 - hy) < 2.3) {
          nextText =
            state.location === 'general_store'
              ? `Shop Counter · Mira (${eKey})`
              : state.location === 'bakery'
                ? `Bakery Counter · Mabel (${eKey})`
                : state.location === 'carpenter'
                  ? `Carpentry & Furniture (${eKey})`
                  : state.location === 'blacksmith'
                    ? `Forge & Grinder Shop (${eKey})`
                    : `Talk to Aunt Mae (${eKey})`;
          nextKey = eKey;
        }
      }
    } else {
      const px = this.playerWorldX / TILE_SIZE;
      const py = this.playerWorldY / TILE_SIZE;

      for (const npc of NPCS) {
        const pos = this.getNpcTilePosition(npc.id);
        if (pos && Math.hypot(pos.x - px, pos.y - py) < 2.2) {
          nextText = `Talk to ${npc.name} (${eKey})`;
          nextKey = eKey;
          break;
        }
      }
      if (!nextText) {
        const unlitTorch = state.torches.find((t) => !t.lit && Math.hypot(t.x - px, t.y - py) < 2.0);
        if (unlitTorch) {
          nextText = `Light ${unlitTorch.label} (${eKey})`;
          nextKey = eKey;
        }
      }
      if (!nextText) {
        const bush = state.bushes.find((b) => !b.harvestedToday && Math.hypot(b.x - px, b.y - py) < 1.85);
        if (bush) {
          nextText = `Gather from Bush (${eKey})`;
          nextKey = eKey;
        }
      }
      if (!nextText) {
        for (const b of this.layout.buildings) {
          const checkX = b.doorX ?? b.tileX + b.tileW / 2;
          const checkY = b.doorY ?? b.tileY + b.tileH;
          if (b.label && Math.hypot(checkX - px, checkY - py) < 2.3) {
            nextText = b.label.replace('(E)', `(${eKey})`);
            nextKey = eKey;
            break;
          }
        }
      }
      if (!nextText) {
        const forage = state.forageNodes.find((f) => !f.collected && Math.hypot(f.x - px, f.y - py) < 1.7);
        if (forage) {
          nextText = `Gather ${forage.label} (${eKey})`;
          nextKey = eKey;
        }
      }
      if (!nextText && Math.hypot(state.pet.x - px, state.pet.y - py) < 1.9) {
        nextText = `Pet ${state.pet.name} (${fKey})`;
        nextKey = fKey;
      }
    }

    const sig = `${nextText ?? ''}|${nextKey ?? ''}`;
    if (sig !== this.lastPromptKey) {
      this.lastPromptKey = sig;
      this.callbacks.onPromptChange(nextText, nextKey);
    }
  }
}
