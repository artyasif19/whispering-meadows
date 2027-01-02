export type GameScreen = 'title' | 'creator' | 'intro' | 'playing' | 'paused';
export type LocationMode =
  | 'world'
  | 'farmhouse'
  | 'general_store'
  | 'bakery'
  | 'carpenter'
  | 'blacksmith'
  | 'mae_cottage';

// Two core seasons requested: Summer and Snowy Winter
export type Season = 'Summer' | 'Winter';

export type Weather =
  | 'Sunny'
  | 'Cloudy'
  | 'Windy'
  | 'Rain'
  | 'Storm'
  | 'Snowy'
  | 'Blizzard';

export type TimePeriod = 'Dawn' | 'Morning' | 'Noon' | 'Sunset' | 'Night';

export type ToolId =
  | 'hoe'
  | 'watering_can'
  | 'seeds'
  | 'axe'
  | 'pickaxe'
  | 'scythe'
  | 'fishing_rod'
  | 'torch'
  | 'hand';

export type ZoneId =
  | 'farm'
  | 'pond'
  | 'river'
  | 'village'
  | 'forest'
  | 'mountain'
  | 'lake';

export type ActiveMenu =
  | null
  | 'inventory'
  | 'chest'
  | 'kitchen'
  | 'map'
  | 'profile'
  | 'wardrobe'
  | 'quests'
  | 'crafting'
  | 'grinder'
  | 'animals'
  | 'upgrades'
  | 'shop'
  | 'settings'
  | 'credits'
  | 'house';

export type ItemCategory =
  | 'tool'
  | 'seed'
  | 'crop'
  | 'forage'
  | 'fish'
  | 'animal_product'
  | 'resource'
  | 'ore'
  | 'refined'
  | 'crafted'
  | 'furniture'
  | 'food';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  sellPrice: number;
  buyPrice?: number;
  color: string;
  accent?: string;
  season?: Season[];
  cropId?: string;
  stackable: boolean;
  energyRestore?: number;
  furnitureKind?: InteriorFurnitureKind;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
}

export interface CropDef {
  id: string;
  name: string;
  seedItemId: string;
  harvestItemId: string;
  seasons: Season[];
  growthDays: number;
  stages: number;
  sellPrice: number;
  seedPrice: number;
  color: string;
  leafColor: string;
  regrows?: boolean;
}

export type TileKind =
  | 'grass'
  | 'grass_flower'
  | 'dirt'
  | 'road'
  | 'path'
  | 'cobble'
  | 'water'
  | 'deep_water'
  | 'waterfall'
  | 'sand'
  | 'bridge'
  | 'forest_floor'
  | 'mountain_floor'
  | 'cliff';

export interface FarmPlot {
  x: number;
  y: number;
  tilled: boolean;
  watered: boolean;
  soilQuality: number;
  cropId: string | null;
  growthDays: number;
  ready: boolean;
  hasWeed?: boolean;
  hasStone?: boolean;
  inGreenhouse?: boolean;
}

export type TreeSpecies = 'oak' | 'pine' | 'birch' | 'blossom' | 'apple' | 'maple' | 'willow';

export interface TreeNode {
  id: string;
  x: number;
  y: number;
  species: TreeSpecies;
  scale: number;
  hp: number;
  maxHp: number;
  stump: boolean;
  regrowDays: number;
  hasBird: boolean;
}

export interface BushNode {
  id: string;
  x: number;
  y: number;
  kind: 'berry' | 'flower' | 'hedge';
  color: string;
  harvestedToday: boolean;
}

export interface GrassNode {
  id: string;
  x: number;
  y: number;
  size: 'small' | 'mid' | 'tall';
  cut: boolean;
}

export interface RockNode {
  id: string;
  x: number;
  y: number;
  kind: 'small_stone' | 'big_stone' | 'boulder' | 'ore_iron' | 'ore_quartz';
  hp: number;
  maxHp: number;
  broken: boolean;
}

export interface TorchNode {
  id: string;
  x: number;
  y: number;
  kind: 'brazier' | 'campfire' | 'festival_lantern';
  lit: boolean;
  color: string;
  label: string;
}

export type AnimalSpecies = 'chicken' | 'duck' | 'cow' | 'goat' | 'sheep' | 'pig' | 'rabbit';

export interface AnimalEntity {
  id: string;
  name: string;
  species: AnimalSpecies;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  affection: number;
  happiness: number;
  fedToday: boolean;
  pettedToday: boolean;
  productReady: boolean;
  productItemId: string;
  color: string;
  daysOwned: number;
}

export type PetSpecies = 'dog' | 'cat';

export interface PetState {
  species: PetSpecies;
  name: string;
  coatColor: string;
  accentColor: string;
  affection: number;
  happiness: number;
  fedToday: boolean;
  pettedToday: boolean;
  x: number;
  y: number;
}

export interface CharacterAppearance {
  name: string;
  pronouns: 'she/her' | 'he/him' | 'they/them';
  gender: 'male' | 'female';
  skinTone: string;
  hairStyle: 'tousled' | 'bob' | 'braid' | 'wavy' | 'short' | 'ponytail';
  hairColor: string;
  eyeColor: string;
  outfitStyle: 'overalls' | 'tunic' | 'dress' | 'sweater' | 'jacket';
  shirtColor: string;
  trouserColor: string;
  shoeColor: string;
  hat: 'straw' | 'none' | 'daisy' | 'beret' | 'bandana' | 'beanie';
  accessory: 'none' | 'glasses' | 'scarf' | 'satchel';
}

export interface NpcScheduleEntry {
  startHour: number;
  x: number;
  y: number;
  locationLabel: string;
}

export interface DialogueChoice {
  label: string;
  response: string;
  friendshipDelta?: number;
  acceptQuestId?: string;
  openShop?: ShopType;
}

export type ShopType = 'general' | 'bakery' | 'blacksmith' | 'carpenter' | 'livestock';

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  ageGroup: 'adult' | 'elder' | 'kid';
  personality: string;
  homeLocation: string;
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'braid' | 'bun' | 'curly' | 'long' | 'beard' | 'ponytail' | 'bob';
  outfitColor: string;
  accentColor: string;
  favoriteItems: string[];
  shopType?: ShopType;
  greeting: string;
  storyNote: string;
  dialogueLines: string[];
  choices: DialogueChoice[];
  schedule: NpcScheduleEntry[];
}

export type VehicleKind = 'sedan_50s' | 'pickup_60s' | 'moto_70s' | 'bicycle';

export interface VehicleDef {
  id: string;
  kind: VehicleKind;
  name: string;
  eraLabel: string;
  color: string;
  accentColor: string;
  route: { x: number; y: number }[];
  speed: number; // tiles/sec
  parked?: boolean;
}

export type QuestType = 'main' | 'side' | 'daily';

export interface QuestObjective {
  kind: 'harvest' | 'collect' | 'fish' | 'pet' | 'upgrade' | 'befriend' | 'plant' | 'mine' | 'chop' | 'grind' | 'light';
  targetId?: string;
  count: number;
  label: string;
}

export interface QuestDef {
  id: string;
  title: string;
  type: QuestType;
  giverId: string;
  description: string;
  objective: QuestObjective;
  rewardCoins: number;
  rewardItems?: { itemId: string; quantity: number }[];
  rewardFriendship?: number;
}

export interface QuestProgress {
  questId: string;
  status: 'available' | 'active' | 'completed';
  progress: number;
}

export type InteriorFurnitureKind =
  | 'bed'
  | 'table'
  | 'chair'
  | 'wardrobe'
  | 'bookshelf'
  | 'sofa'
  | 'rug'
  | 'lamp'
  | 'retro_radio'
  | 'potted_plant'
  | 'hearth_kettle';

export interface HouseFurnitureItem {
  id: string;
  kind: InteriorFurnitureKind;
  name: string;
  x: number; // interior grid x (1..14)
  y: number; // interior grid y (2..10)
  rotation: 0 | 90 | 180 | 270;
}

export interface FarmUpgrades {
  houseLevel: number;
  coopLevel: number;
  barnLevel: number;
  greenhouseBuilt: boolean;
  wateringCanLevel: number;
  toolLevel: number; // axe/pickaxe tier 1..3
  soilLevel: number;
  storageLevel: number;
  farmExpansionLevel: number;
  irrigationInstalled: boolean;
  wallpaper: 'cream' | 'blossom' | 'sage' | 'sky' | 'plaid';
  flooring: 'oak' | 'checker' | 'stone' | 'pine';
  furnitureInventory: InteriorFurnitureKind[];
  houseItems: HouseFurnitureItem[];
}

export interface PlacedObject {
  id: string;
  kind: 'fence' | 'chest' | 'lantern' | 'flower_box' | 'scarecrow' | 'sprinkler' | 'bench' | 'feeder';
  x: number;
  y: number;
}

export interface ForageNode {
  id: string;
  x: number;
  y: number;
  kind: 'berry' | 'mushroom' | 'flower' | 'herb' | 'wood' | 'stone' | 'treasure';
  itemId: string;
  quantity: number;
  collected: boolean;
  label: string;
}

export type KeyActionId =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'run'
  | 'useTool'
  | 'interact'
  | 'pet'
  | 'inventory'
  | 'map'
  | 'quests'
  | 'prevTool'
  | 'nextTool'
  | 'pause';

export type KeyBindings = Record<KeyActionId, string>;
export type TouchMoveStyle = 'joystick' | 'dpad';
export type TouchHandedness = 'left-move' | 'right-move';
export type TouchControlScale = 'compact' | 'normal' | 'large';

export interface TouchLayoutConfig {
  moveStyle: TouchMoveStyle;
  handedness: TouchHandedness;
  scale: TouchControlScale;
  opacity: number;
  showQuickIcons: boolean;
  showSprintToggle: boolean;
  showMiniMap: boolean;
}

export interface WorldSettings {
  musicVolume: number;
  sfxVolume: number;
  ambientVolume: number;
  muted: boolean;
  showTouchControls: 'auto' | 'on' | 'off';
  freeExploration: boolean;
  allowArrowMovement: boolean;
  keybindings: KeyBindings;
  touchLayout: TouchLayoutConfig;
}

export interface FishDef {
  id: string;
  name: string;
  rarity: 'common' | 'uncommon' | 'rare';
  locations: ZoneId[];
  difficulty: number;
  sellPrice: number;
  color: string;
  description: string;
}

export interface ActiveFishingState {
  fish: FishDef;
  progress: number;
  fishPos: number;
  barPos: number;
  barSize: number;
  targetVel: number;
  holding: boolean;
  zoneLabel: string;
}

export interface DialogueSession {
  npcId: string;
  speakerName: string;
  role: string;
  text: string;
  choices: DialogueChoice[];
  friendship: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'reward' | 'warning';
}

export interface GameState {
  version: number;
  mode: 'story' | 'free_exploration';
  screen: GameScreen;
  location: LocationMode;
  appearance: CharacterAppearance;
  player: {
    x: number;
    y: number;
    houseX: number;
    houseY: number;
    zone: ZoneId;
    facing: 'down' | 'up' | 'left' | 'right';
    energy: number;
    maxEnergy: number;
    coins: number;
  };
  time: {
    day: number; // 1..10 per season
    season: Season;
    year: number;
    hour: number; // 5..23
    minute: number; // 0..59
    weather: Weather;
    weatherTomorrow: Weather;
  };
  selectedHotbarIndex: number;
  selectedSeedId: string;
  hotbarTools: ToolId[];
  inventory: InventorySlot[];
  storageChest: InventorySlot[];
  shippingBox: InventorySlot[];
  plots: Record<string, FarmPlot>;
  trees: TreeNode[];
  bushes: BushNode[];
  grassNodes: GrassNode[];
  rocks: RockNode[];
  torches: TorchNode[];
  animals: AnimalEntity[];
  pet: PetState;
  friendships: Record<string, number>;
  talkedToday: Record<string, boolean>;
  giftedToday: Record<string, boolean>;
  quests: QuestProgress[];
  upgrades: FarmUpgrades;
  placedObjects: PlacedObject[];
  forageNodes: ForageNode[];
  discoveredZones: ZoneId[];
  stats: {
    cropsHarvested: number;
    fishCaught: number;
    treesChopped: number;
    rocksMined: number;
    itemsGround: number;
    torchesLit: number;
    coinsEarned: number;
    daysPlayed: number;
    giftsGiven: number;
    questsCompleted: number;
    treasuresFound: number;
    animalsRaised: number;
  };
  flags: {
    introSeen: boolean;
    mountainViewVisited: boolean;
    festivalToday: boolean;
    festivalName: string | null;
    festivalAttended: string[];
    wellRefilledToday: boolean;
    nightEventActive: boolean;
  };
  settings: WorldSettings;
}

export interface MiniMapEntityDot {
  x: number;
  y: number;
  kind: 'npc' | 'kid' | 'vehicle' | 'animal' | 'torch_lit' | 'torch_unlit';
  color: string;
}

export interface HudSnapshot {
  screen: GameScreen;
  location: LocationMode;
  day: number;
  season: Season;
  year: number;
  hour: number;
  minute: number;
  period: TimePeriod;
  weather: Weather;
  coins: number;
  energy: number;
  maxEnergy: number;
  zone: ZoneId;
  zoneName: string;
  selectedHotbarIndex: number;
  selectedSeedId: string;
  hotbarTools: ToolId[];
  inventory: InventorySlot[];
  shippingValue: number;
  activeQuestTitle: string | null;
  activeQuestProgress: string | null;
  promptText: string | null;
  promptKey: string | null;
  festivalName: string | null;
  nightEventActive: boolean;
  petName: string;
  petAffection: number;
  animalCount: number;
  readyProducts: number;
  waterCanLevel: number;
  muted: boolean;
  seedCount: number;
  playerX: number;
  playerY: number;
  hasSave: boolean;
  miniMapDots: MiniMapEntityDot[];
}
