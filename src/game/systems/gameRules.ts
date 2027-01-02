import { CROP_BY_ID, FISH, ITEM_BY_ID } from '../data/items';
import { NPCS } from '../data/npcs';
import { QUEST_BY_ID, QUESTS } from '../data/quests';
import {
  COOKING_RECIPES,
  CRAFTING_RECIPES,
  GRINDER_RECIPES,
  UPGRADE_DEFS,
} from '../data/upgrades';
import {
  ANIMAL_SHOP_CATALOG,
  createDailyForageNodes,
  createInitialAnimals,
  createInitialBushes,
  createInitialGrassNodes,
  createInitialHouseItems,
  createInitialPlots,
  createInitialRocks,
  createInitialTorches,
  createInitialTrees,
  createWorldLayout,
} from '../data/worldData';
import {
  AnimalEntity,
  CharacterAppearance,
  FarmUpgrades,
  FishDef,
  GameState,
  HouseFurnitureItem,
  InteriorFurnitureKind,
  InventorySlot,
  LocationMode,
  PetSpecies,
  Season,
  TimePeriod,
  Weather,
  ZoneId,
} from '../types';
import { createDefaultSettings, normalizeWorldSettings } from './controls';

const VALID_LOCATIONS: LocationMode[] = [
  'world',
  'farmhouse',
  'general_store',
  'bakery',
  'carpenter',
  'blacksmith',
  'mae_cottage',
];
const WORLD_LAYOUT_CACHE = createWorldLayout();

export const SAVE_VERSION = 2;
export const DAYS_PER_SEASON = 10;
export const SEASONS: Season[] = ['Summer', 'Winter'];
export const WEATHER_OPTIONS: Weather[] = [
  'Sunny',
  'Cloudy',
  'Windy',
  'Rain',
  'Storm',
  'Snowy',
  'Blizzard',
];

export const FESTIVAL_BY_SEASON: Record<Season, string> = {
  Summer: 'Lantern River Night',
  Winter: 'Snowfall Hearth Gala',
};

export function isRainyWeather(weather: Weather): boolean {
  return weather === 'Rain' || weather === 'Storm';
}

export function isSnowyWeather(weather: Weather): boolean {
  return weather === 'Snowy' || weather === 'Blizzard';
}

export function isNightHour(hour: number): boolean {
  return hour >= 18 || hour < 6;
}

export function getTimePeriod(hour: number): TimePeriod {
  if (hour >= 5 && hour < 8) return 'Dawn';
  if (hour >= 8 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17) return 'Noon';
  if (hour >= 17 && hour < 20) return 'Sunset';
  return 'Night';
}

export function getDefaultAppearance(gender: 'male' | 'female' = 'female'): CharacterAppearance {
  if (gender === 'male') {
    return {
      name: 'Rowe',
      pronouns: 'he/him',
      gender: 'male',
      skinTone: '#f0ccb0',
      hairStyle: 'tousled',
      hairColor: '#6f4830',
      eyeColor: '#6e5838',
      outfitStyle: 'overalls',
      shirtColor: '#9eb08d',
      trouserColor: '#7a5940',
      shoeColor: '#543927',
      hat: 'straw',
      accessory: 'none',
    };
  }
  return {
    name: 'Clara',
    pronouns: 'she/her',
    gender: 'female',
    skinTone: '#f4d3ba',
    hairStyle: 'wavy',
    hairColor: '#9b6442',
    eyeColor: '#6b8048',
    outfitStyle: 'dress',
    shirtColor: '#e59a86',
    trouserColor: '#8ba884',
    shoeColor: '#694732',
    hat: 'daisy',
    accessory: 'none',
  };
}

export function createNewGameState(
  appearance: CharacterAppearance,
  petChoice: { species: PetSpecies; name: string; coatColor: string; accentColor: string },
  mode: 'story' | 'free_exploration' = 'story',
  startingSeason: Season = 'Summer',
): GameState {
  const initialCoins = mode === 'free_exploration' ? 1500 : 320;
  const friendships: Record<string, number> = {};
  for (const npc of NPCS) {
    friendships[npc.id] = npc.ageGroup === 'elder' ? 22 : npc.ageGroup === 'kid' ? 18 : 15;
  }

  return {
    version: SAVE_VERSION,
    mode,
    screen: mode === 'free_exploration' ? 'playing' : 'intro',
    location: 'world',
    appearance,
    player: {
      x: 11.5,
      y: 15.6,
      houseX: 8.0,
      houseY: 9.2,
      zone: 'farm',
      facing: 'down',
      energy: 100,
      maxEnergy: 100,
      coins: initialCoins,
    },
    time: {
      day: 1,
      season: startingSeason,
      year: 1,
      hour: 7,
      minute: 0,
      weather: startingSeason === 'Winter' ? 'Snowy' : 'Sunny',
      weatherTomorrow: startingSeason === 'Winter' ? 'Blizzard' : 'Windy',
    },
    selectedHotbarIndex: 0,
    selectedSeedId: startingSeason === 'Winter' ? 'seed_snowdrop' : 'seed_carrot',
    hotbarTools: [
      'hoe',
      'watering_can',
      'seeds',
      'axe',
      'pickaxe',
      'scythe',
      'fishing_rod',
      'torch',
      'hand',
    ],
    inventory: [
      { itemId: 'seed_carrot', quantity: 6 },
      { itemId: 'seed_sunflower', quantity: 4 },
      { itemId: 'seed_snowdrop', quantity: 4 },
      { itemId: 'seed_hearth_radish', quantity: 3 },
      { itemId: 'wild_flower', quantity: 3 },
      { itemId: 'honey_bread', quantity: 2 },
      { itemId: 'cocoa_mug', quantity: 1 },
      { itemId: 'wood', quantity: 12 },
      { itemId: 'stone', quantity: 8 },
      { itemId: 'coal', quantity: 3 },
      { itemId: 'iron_ore', quantity: 3 },
      { itemId: 'quartz', quantity: 2 },
      { itemId: 'fiber', quantity: 6 },
    ],
    storageChest: [
      { itemId: 'wood', quantity: 10 },
      { itemId: 'stone', quantity: 10 },
      { itemId: 'milk', quantity: 2 },
      { itemId: 'egg', quantity: 2 },
      { itemId: 'carrot', quantity: 2 },
    ],
    shippingBox: [],
    plots: createInitialPlots(),
    trees: createInitialTrees(),
    bushes: createInitialBushes(),
    grassNodes: createInitialGrassNodes(),
    rocks: createInitialRocks(),
    torches: createInitialTorches(),
    animals: createInitialAnimals(),
    pet: {
      species: petChoice.species,
      name: petChoice.name.trim() || (petChoice.species === 'dog' ? 'Barnaby' : 'Miso'),
      coatColor: petChoice.coatColor,
      accentColor: petChoice.accentColor,
      affection: 35,
      happiness: 86,
      fedToday: false,
      pettedToday: false,
      x: 10.6,
      y: 16.0,
    },
    friendships,
    talkedToday: {},
    giftedToday: {},
    quests: QUESTS.map((q) => ({
      questId: q.id,
      status:
        q.id === 'q_main_first_harvest' ||
        q.id === 'q_main_chop_and_mine' ||
        q.id === 'q_main_night_torches' ||
        q.id === 'q_daily_companion'
          ? 'active'
          : 'available',
      progress: 0,
    })),
    upgrades: {
      houseLevel: 1,
      coopLevel: 0,
      barnLevel: 0,
      greenhouseBuilt: false,
      wateringCanLevel: 1,
      toolLevel: 1,
      soilLevel: 1,
      storageLevel: 1,
      farmExpansionLevel: 1,
      irrigationInstalled: false,
      wallpaper: 'cream',
      flooring: 'oak',
      furnitureInventory: ['lamp', 'sofa', 'potted_plant'],
      houseItems: createInitialHouseItems(),
    },
    placedObjects: [
      { id: 'obj_lantern_1', kind: 'lantern', x: 13.8, y: 15.3 },
      { id: 'obj_flower_1', kind: 'flower_box', x: 9.4, y: 15.2 },
      { id: 'obj_scarecrow_1', kind: 'scarecrow', x: 16.5, y: 15.2 },
    ],
    forageNodes: createDailyForageNodes(1),
    discoveredZones: ['farm'],
    stats: {
      cropsHarvested: 0,
      fishCaught: 0,
      treesChopped: 0,
      rocksMined: 0,
      itemsGround: 0,
      torchesLit: 0,
      coinsEarned: initialCoins,
      daysPlayed: 1,
      giftsGiven: 0,
      questsCompleted: 0,
      treasuresFound: 0,
      animalsRaised: 3,
    },
    flags: {
      introSeen: mode === 'free_exploration',
      mountainViewVisited: false,
      festivalToday: false,
      festivalName: null,
      festivalAttended: [],
      wellRefilledToday: false,
      nightEventActive: false,
    },
    settings: createDefaultSettings(mode === 'free_exploration'),
  };
}

export function getItemCount(inventory: InventorySlot[], itemId: string): number {
  const slot = inventory.find((s) => s.itemId === itemId);
  return slot ? slot.quantity : 0;
}

export function addItem(inventory: InventorySlot[], itemId: string, quantity = 1): InventorySlot[] {
  if (quantity <= 0) return inventory;
  const idx = inventory.findIndex((s) => s.itemId === itemId);
  if (idx >= 0) {
    return inventory.map((s, i) => (i === idx ? { ...s, quantity: s.quantity + quantity } : s));
  }
  return [...inventory, { itemId, quantity }];
}

export function removeItem(inventory: InventorySlot[], itemId: string, quantity = 1): InventorySlot[] {
  if (quantity <= 0) return inventory;
  return inventory
    .map((s) => (s.itemId === itemId ? { ...s, quantity: s.quantity - quantity } : s))
    .filter((s) => s.quantity > 0);
}

export function calculateShippingValue(state: GameState): number {
  const soilBonus = state.upgrades.soilLevel >= 2 ? 1.25 : 1;
  const storageBonus = state.upgrades.storageLevel >= 2 ? 1.1 : 1;
  let total = 0;
  for (const slot of state.shippingBox) {
    const def = ITEM_BY_ID[slot.itemId];
    if (!def) continue;
    const bonus = def.category === 'crop' ? soilBonus * storageBonus : storageBonus;
    total += Math.round(def.sellPrice * bonus) * slot.quantity;
  }
  return total;
}

export function pickNextWeather(season: Season, seed: number): Weather {
  const r = Math.abs(Math.sin(seed * 9301 + 49297) * 233280) % 1;
  if (season === 'Winter') {
    if (r < 0.48) return 'Snowy';
    if (r < 0.64) return 'Blizzard';
    if (r < 0.82) return 'Cloudy';
    if (r < 0.92) return 'Sunny';
    return 'Windy';
  }
  // Summer
  if (r < 0.46) return 'Sunny';
  if (r < 0.66) return 'Cloudy';
  if (r < 0.82) return 'Windy';
  if (r < 0.93) return 'Rain';
  return 'Storm';
}

export function eatFood(
  state: GameState,
  itemId: string,
): { state: GameState; ok: boolean; message: string } {
  const def = ITEM_BY_ID[itemId];
  if (!def || !def.energyRestore) {
    return { state, ok: false, message: 'Cannot eat that item.' };
  }
  if (getItemCount(state.inventory, itemId) <= 0) {
    return { state, ok: false, message: `No ${def.name} left in backpack.` };
  }
  const energy = Math.min(state.player.maxEnergy, state.player.energy + def.energyRestore);
  return {
    state: {
      ...state,
      inventory: removeItem(state.inventory, itemId, 1),
      player: { ...state.player, energy },
    },
    ok: true,
    message: `Enjoyed ${def.name} (+${energy - state.player.energy} Energy)!`,
  };
}

export function isFarmTileTillable(state: GameState, tx: number, ty: number): boolean {
  if (state.plots[`${tx},${ty}`]) return true;
  if (tx < 3 || tx > 29 || ty < 13 || ty > 28) return false;
  const tile = WORLD_LAYOUT_CACHE.tiles[ty]?.[tx];
  if (tile !== 'grass' && tile !== 'grass_flower' && tile !== 'dirt') return false;
  for (const b of WORLD_LAYOUT_CACHE.buildings) {
    if (tx >= b.tileX - 0.2 && tx < b.tileX + b.tileW + 0.2 && ty >= b.tileY - 0.2 && ty < b.tileY + b.tileH + 0.5) {
      return false;
    }
  }
  if (state.trees.some((t) => Math.hypot(t.x - (tx + 0.5), t.y - (ty + 0.5)) < 1.0)) return false;
  if (state.rocks.some((r) => !r.broken && Math.hypot(r.x - (tx + 0.5), r.y - (ty + 0.5)) < 0.9)) return false;
  return true;
}

export function tillPlot(
  state: GameState,
  tx: number,
  ty: number,
): { state: GameState; ok: boolean; message: string } {
  const key = `${tx},${ty}`;
  let existing = state.plots[key];
  if (!existing) {
    if (!isFarmTileTillable(state, tx, ty)) {
      return { state, ok: false, message: 'Cannot till here — step onto open meadow grass on your Farmstead!' };
    }
    existing = {
      x: tx,
      y: ty,
      tilled: false,
      watered: false,
      soilQuality: state.upgrades.soilLevel,
      cropId: null,
      growthDays: 0,
      ready: false,
    };
  }
  if (existing.hasStone) {
    return { state, ok: false, message: 'Clear the stone with your Pickaxe first.' };
  }
  if (existing.hasWeed) {
    return { state, ok: false, message: 'Clear the weeds with your Scythe first.' };
  }
  if (existing.tilled) {
    return { state, ok: false, message: 'This soil is already tilled.' };
  }
  const plots = { ...state.plots, [key]: { ...existing, tilled: true } };
  const energy = Math.max(0, state.player.energy - (state.mode === 'free_exploration' ? 0 : 2));
  return {
    state: { ...state, plots, player: { ...state.player, energy } },
    ok: true,
    message: 'Soil tilled and ready for seeds!',
  };
}

export function plantSeed(
  state: GameState,
  tx: number,
  ty: number,
  seedItemId: string,
): { state: GameState; ok: boolean; message: string } {
  const key = `${tx},${ty}`;
  const plot = state.plots[key];
  if (!plot) return { state, ok: false, message: 'Try planting inside the farm garden plots.' };
  if (!plot.tilled) return { state, ok: false, message: 'Till the soil with your Hoe first.' };
  if (plot.cropId) return { state, ok: false, message: 'Something is already growing here.' };

  const seedDef = ITEM_BY_ID[seedItemId];
  if (!seedDef || !seedDef.cropId) {
    return { state, ok: false, message: 'Select a valid seed packet from your bag.' };
  }
  if (getItemCount(state.inventory, seedItemId) <= 0) {
    return { state, ok: false, message: `Out of ${seedDef.name}! Visit Clover Store.` };
  }

  const crop = CROP_BY_ID[seedDef.cropId];
  if (!crop) return { state, ok: false, message: 'Unknown seed variety.' };

  const inSeason = plot.inGreenhouse || crop.seasons.includes(state.time.season);
  if (!inSeason && state.mode !== 'free_exploration') {
    return {
      state,
      ok: false,
      message: `${crop.name} grows in ${crop.seasons.join(' & ')} (or Greenhouse).`,
    };
  }

  const inventory = removeItem(state.inventory, seedItemId, 1);
  const plots = {
    ...state.plots,
    [key]: {
      ...plot,
      cropId: crop.id,
      growthDays: 0,
      ready: false,
    },
  };
  let nextState: GameState = { ...state, inventory, plots };
  nextState = advanceQuestObjective(nextState, 'plant', crop.id, 1);
  return {
    state: nextState,
    ok: true,
    message: `Planted ${crop.name} seeds!`,
  };
}

export function waterPlot(
  state: GameState,
  tx: number,
  ty: number,
): { state: GameState; ok: boolean; message: string } {
  const key = `${tx},${ty}`;
  const center = state.plots[key];
  if (!center) {
    return { state, ok: false, message: 'Aim your watering can at tilled soil beds.' };
  }
  const coords =
    state.upgrades.wateringCanLevel >= 2
      ? [
          [tx, ty],
          [tx + 1, ty],
          [tx - 1, ty],
          [tx, ty + 1],
          [tx, ty - 1],
        ]
      : [[tx, ty]];

  let wateredCount = 0;
  const plots = { ...state.plots };
  for (const [cx, cy] of coords) {
    const k = `${cx},${cy}`;
    if (plots[k] && plots[k].tilled) {
      plots[k] = { ...plots[k], watered: true };
      wateredCount += 1;
    }
  }
  if (wateredCount === 0) {
    return { state, ok: false, message: 'Till the soil before watering.' };
  }
  const energy = Math.max(0, state.player.energy - (state.mode === 'free_exploration' ? 0 : 1));
  return {
    state: { ...state, plots, player: { ...state.player, energy } },
    ok: true,
    message: wateredCount > 1 ? `Watered ${wateredCount} garden plots!` : 'Crop watered!',
  };
}

export function harvestPlot(
  state: GameState,
  tx: number,
  ty: number,
): { state: GameState; ok: boolean; message: string; cropName?: string } {
  const key = `${tx},${ty}`;
  const plot = state.plots[key];
  if (!plot || !plot.cropId || !plot.ready) {
    return { state, ok: false, message: 'This crop is still growing.' };
  }
  const crop = CROP_BY_ID[plot.cropId];
  if (!crop) return { state, ok: false, message: 'Crop unavailable.' };

  const inventory = addItem(state.inventory, crop.harvestItemId, 1);
  const plots = {
    ...state.plots,
    [key]: {
      ...plot,
      cropId: crop.regrows ? crop.id : null,
      growthDays: crop.regrows ? Math.max(1, crop.growthDays - 1) : 0,
      ready: false,
      watered: false,
    },
  };
  let nextState: GameState = {
    ...state,
    inventory,
    plots,
    stats: { ...state.stats, cropsHarvested: state.stats.cropsHarvested + 1 },
  };
  nextState = advanceQuestObjective(nextState, 'harvest', crop.id, 1);
  return {
    state: nextState,
    ok: true,
    message: `Harvested ${crop.name}!`,
    cropName: crop.name,
  };
}

export function chopTree(
  state: GameState,
  treeId: string,
): { state: GameState; ok: boolean; felled: boolean; message: string } {
  const idx = state.trees.findIndex((t) => t.id === treeId);
  if (idx < 0) return { state, ok: false, felled: false, message: 'No tree within axe reach.' };
  const tree = state.trees[idx];
  if (tree.stump) {
    return { state, ok: false, felled: false, message: 'This stump will sprout a fresh sapling tomorrow.' };
  }
  const power = Math.max(1, state.upgrades.toolLevel);
  const nextHp = Math.max(0, tree.hp - power);
  const felled = nextHp === 0;

  let inventory = addItem(state.inventory, 'wood', felled ? 4 + power : 1);
  if (tree.species === 'apple') {
    inventory = addItem(inventory, 'apple', felled ? 2 : 1);
  } else if (felled && tree.species === 'blossom') {
    inventory = addItem(inventory, 'wild_flower', 1);
  }

  const trees = state.trees.map((t, i) =>
    i === idx
      ? {
          ...t,
          hp: nextHp,
          stump: felled,
          regrowDays: felled ? 2 : t.regrowDays,
          hasBird: false,
        }
      : t,
  );

  let nextState: GameState = {
    ...state,
    trees,
    inventory,
    player: {
      ...state.player,
      energy: Math.max(0, state.player.energy - (state.mode === 'free_exploration' ? 0 : 3)),
    },
    stats: {
      ...state.stats,
      treesChopped: state.stats.treesChopped + (felled ? 1 : 0),
    },
  };
  if (felled) {
    nextState = advanceQuestObjective(nextState, 'chop', tree.species, 1);
  }

  return {
    state: nextState,
    ok: true,
    felled,
    message: felled
      ? `Felled ${tree.species} tree! Gathered +${4 + power} Timber${tree.species === 'apple' ? ' & Apples' : ''}.`
      : `Chopped ${tree.species} trunk (${nextHp}/${tree.maxHp} left) +1 Timber.`,
  };
}

export function mineRock(
  state: GameState,
  rockId: string,
): { state: GameState; ok: boolean; broken: boolean; message: string } {
  const idx = state.rocks.findIndex((r) => r.id === rockId);
  if (idx < 0) return { state, ok: false, broken: false, message: 'No stone or ore nearby.' };
  const rock = state.rocks[idx];
  if (rock.broken) {
    return { state, ok: false, broken: false, message: 'This vein is already mined for today.' };
  }

  const power = Math.max(1, state.upgrades.toolLevel);
  const nextHp = Math.max(0, rock.hp - power);
  const broken = nextHp === 0;

  let inventory = state.inventory;
  const drops: string[] = [];
  if (broken) {
    if (rock.kind === 'small_stone') {
      inventory = addItem(inventory, 'stone', 2);
      drops.push('2 Stone');
    } else if (rock.kind === 'big_stone') {
      inventory = addItem(inventory, 'stone', 4);
      inventory = addItem(inventory, 'copper_ore', 2);
      drops.push('4 Stone', '2 Copper Ore');
    } else if (rock.kind === 'boulder') {
      inventory = addItem(inventory, 'stone', 5);
      inventory = addItem(inventory, 'iron_ore', 2);
      inventory = addItem(inventory, 'gold_nugget', 1);
      drops.push('5 Stone', '2 Iron Ore', '1 Gold Nugget');
    } else if (rock.kind === 'ore_iron') {
      inventory = addItem(inventory, 'iron_ore', 3);
      inventory = addItem(inventory, 'coal', 2);
      inventory = addItem(inventory, 'stone', 2);
      drops.push('3 Iron Ore', '2 Coal');
    } else if (rock.kind === 'ore_quartz') {
      inventory = addItem(inventory, 'quartz', 2);
      inventory = addItem(inventory, 'stone', 2);
      drops.push('2 Echo Quartz');
    }
  } else {
    inventory = addItem(inventory, 'stone', 1);
    drops.push('1 Stone');
  }

  const rocks = state.rocks.map((r, i) => (i === idx ? { ...r, hp: nextHp, broken } : r));
  let nextState: GameState = {
    ...state,
    rocks,
    inventory,
    player: {
      ...state.player,
      energy: Math.max(0, state.player.energy - (state.mode === 'free_exploration' ? 0 : 3)),
    },
    stats: {
      ...state.stats,
      rocksMined: state.stats.rocksMined + (broken ? 1 : 0),
    },
  };
  if (broken) {
    nextState = advanceQuestObjective(nextState, 'mine', rock.kind, 1);
  }
  return {
    state: nextState,
    ok: true,
    broken,
    message: broken ? `Mined! Got ${drops.join(', ')}.` : `Chipped rock (${nextHp}/${rock.maxHp}) +1 Stone.`,
  };
}

export function harvestBush(
  state: GameState,
  bushId: string,
): { state: GameState; ok: boolean; message: string } {
  const idx = state.bushes.findIndex((b) => b.id === bushId);
  if (idx < 0) return { state, ok: false, message: 'No bush nearby.' };
  const bush = state.bushes[idx];
  if (bush.harvestedToday) {
    return { state, ok: false, message: 'This bush has been gathered today.' };
  }

  const itemId =
    bush.kind === 'berry' ? 'wild_berry' : bush.kind === 'flower' ? 'wild_flower' : 'fiber';
  const qty = bush.kind === 'hedge' ? 3 : 2;
  const inventory = addItem(state.inventory, itemId, qty);
  const bushes = state.bushes.map((b, i) => (i === idx ? { ...b, harvestedToday: true } : b));
  const label = ITEM_BY_ID[itemId]?.name ?? itemId;
  return {
    state: { ...state, inventory, bushes },
    ok: true,
    message: `Gathered +${qty} ${label} from bush!`,
  };
}

export function cutGrassNode(
  state: GameState,
  grassId: string,
): { state: GameState; ok: boolean; message: string } {
  const idx = state.grassNodes.findIndex((g) => g.id === grassId);
  if (idx < 0) return { state, ok: false, message: 'No tall grass within scythe sweep.' };
  const node = state.grassNodes[idx];
  if (node.cut) return { state, ok: false, message: 'Grass already trimmed.' };

  const fiberQty = node.size === 'tall' ? 2 : 1;
  let inventory = addItem(state.inventory, 'fiber', fiberQty);
  const bonusSeed =
    node.size === 'tall'
      ? state.time.season === 'Winter'
        ? 'seed_snowdrop'
        : 'seed_sunflower'
      : null;
  if (bonusSeed) {
    inventory = addItem(inventory, bonusSeed, 1);
  }
  const grassNodes = state.grassNodes.map((g, i) => (i === idx ? { ...g, cut: true } : g));
  return {
    state: { ...state, inventory, grassNodes },
    ok: true,
    message: bonusSeed
      ? `Trimmed tall grass: +${fiberQty} Fiber & found ${ITEM_BY_ID[bonusSeed]?.name ?? 'Seed'}!`
      : `Trimmed meadow grass: +${fiberQty} Fiber.`,
  };
}

export function lightTorch(
  state: GameState,
  torchId: string,
): { state: GameState; ok: boolean; newlyLit: boolean; message: string } {
  const idx = state.torches.findIndex((t) => t.id === torchId);
  if (idx < 0) return { state, ok: false, newlyLit: false, message: 'No brazier or campfire nearby.' };
  const torch = state.torches[idx];
  if (torch.lit) {
    const energy = Math.min(state.player.maxEnergy, state.player.energy + 3);
    return {
      state: { ...state, player: { ...state.player, energy } },
      ok: true,
      newlyLit: false,
      message: `${torch.label} is crackling warmly (+Energy)!`,
    };
  }
  const torches = state.torches.map((t, i) => (i === idx ? { ...t, lit: true } : t));
  let nextState: GameState = {
    ...state,
    torches,
    stats: { ...state.stats, torchesLit: state.stats.torchesLit + 1 },
  };
  nextState = advanceQuestObjective(nextState, 'light', torch.kind, 1);
  return {
    state: nextState,
    ok: true,
    newlyLit: true,
    message: `Lit ${torch.label} with your Fire Torch!`,
  };
}

export function grindRecipe(
  state: GameState,
  recipeId: string,
): { state: GameState; ok: boolean; message: string } {
  const recipe = GRINDER_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { state, ok: false, message: 'Grinder recipe not found.' };

  if (getItemCount(state.inventory, recipe.inputItemId) < recipe.inputQty) {
    const name = ITEM_BY_ID[recipe.inputItemId]?.name ?? recipe.inputItemId;
    return { state, ok: false, message: `Need ${recipe.inputQty} ${name}.` };
  }
  if (recipe.secondaryItemId && recipe.secondaryQty) {
    if (getItemCount(state.inventory, recipe.secondaryItemId) < recipe.secondaryQty) {
      const name = ITEM_BY_ID[recipe.secondaryItemId]?.name ?? recipe.secondaryItemId;
      return { state, ok: false, message: `Need ${recipe.secondaryQty} ${name}.` };
    }
  }

  let inventory = removeItem(state.inventory, recipe.inputItemId, recipe.inputQty);
  if (recipe.secondaryItemId && recipe.secondaryQty) {
    inventory = removeItem(inventory, recipe.secondaryItemId, recipe.secondaryQty);
  }
  inventory = addItem(inventory, recipe.outputItemId, recipe.outputQty);

  let nextState: GameState = {
    ...state,
    inventory,
    stats: { ...state.stats, itemsGround: state.stats.itemsGround + 1 },
  };
  nextState = advanceQuestObjective(nextState, 'grind', recipe.outputItemId, 1);
  const outName = ITEM_BY_ID[recipe.outputItemId]?.name ?? recipe.outputItemId;
  return {
    state: nextState,
    ok: true,
    message: `Ground ${recipe.outputQty}× ${outName}!`,
  };
}

export function depositToChest(
  state: GameState,
  itemId: string,
  quantity = 1,
): { state: GameState; ok: boolean; message: string } {
  const owned = getItemCount(state.inventory, itemId);
  const amt = Math.min(owned, quantity);
  if (amt <= 0) return { state, ok: false, message: 'None left in backpack.' };
  const name = ITEM_BY_ID[itemId]?.name ?? itemId;
  return {
    state: {
      ...state,
      inventory: removeItem(state.inventory, itemId, amt),
      storageChest: addItem(state.storageChest, itemId, amt),
    },
    ok: true,
    message: `Stored ${amt}× ${name} in Farmhouse Chest.`,
  };
}

export function withdrawFromChest(
  state: GameState,
  itemId: string,
  quantity = 1,
): { state: GameState; ok: boolean; message: string } {
  const stored = getItemCount(state.storageChest, itemId);
  const amt = Math.min(stored, quantity);
  if (amt <= 0) return { state, ok: false, message: 'None in chest.' };
  const name = ITEM_BY_ID[itemId]?.name ?? itemId;
  return {
    state: {
      ...state,
      storageChest: removeItem(state.storageChest, itemId, amt),
      inventory: addItem(state.inventory, itemId, amt),
    },
    ok: true,
    message: `Took ${amt}× ${name} from Storage Chest.`,
  };
}

export function cookRecipe(
  state: GameState,
  recipeId: string,
): { state: GameState; ok: boolean; message: string } {
  const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { state, ok: false, message: 'Recipe not found.' };
  for (const ing of recipe.ingredients) {
    if (getItemCount(state.inventory, ing.itemId) < ing.quantity) {
      const n = ITEM_BY_ID[ing.itemId]?.name ?? ing.itemId;
      return { state, ok: false, message: `Need ${ing.quantity}× ${n} to cook ${recipe.name}.` };
    }
  }
  let inventory = state.inventory;
  for (const ing of recipe.ingredients) {
    inventory = removeItem(inventory, ing.itemId, ing.quantity);
  }
  inventory = addItem(inventory, recipe.itemId, 1);
  return {
    state: { ...state, inventory },
    ok: true,
    message: `Cooked fresh ${recipe.name}!`,
  };
}

export function updateCharacterAppearance(
  state: GameState,
  patch: Partial<CharacterAppearance>,
): GameState {
  return {
    ...state,
    appearance: { ...state.appearance, ...patch },
  };
}

export function placeHouseFurniture(
  state: GameState,
  kind: InteriorFurnitureKind,
  x = 8.0,
  y = 6.2,
): { state: GameState; ok: boolean; message: string } {
  const idx = state.upgrades.furnitureInventory.indexOf(kind);
  if (idx < 0) {
    return { state, ok: false, message: 'Buy more furniture from Rowan Carpentry first!' };
  }
  const furnitureInventory = state.upgrades.furnitureInventory.filter((_, i) => i !== idx);
  const labelMap: Record<InteriorFurnitureKind, string> = {
    bed: 'Quilted Cottage Bed',
    table: 'Oak Farmhouse Table',
    chair: 'Spindle Chair',
    wardrobe: 'Carved Wardrobe',
    bookshelf: 'Story Bookshelf',
    sofa: 'Pastel Cozy Sofa',
    rug: 'Braided Sun Rug',
    lamp: 'Amber Lamp',
    retro_radio: '1965 Vintage Radio',
    potted_plant: 'Potted Plant',
    hearth_kettle: 'Hearth Kettle',
  };
  const newItem: HouseFurnitureItem = {
    id: `h_item_${kind}_${Date.now()}`,
    kind,
    name: labelMap[kind] ?? kind,
    x: Math.max(1.8, Math.min(14.2, x)),
    y: Math.max(2.6, Math.min(9.5, y)),
    rotation: 0,
  };
  return {
    state: {
      ...state,
      upgrades: {
        ...state.upgrades,
        furnitureInventory,
        houseItems: [...state.upgrades.houseItems, newItem],
      },
    },
    ok: true,
    message: `Placed ${newItem.name} inside your cottage!`,
  };
}

export function moveHouseFurniture(
  state: GameState,
  itemId: string,
  dx: number,
  dy: number,
): GameState {
  const houseItems = state.upgrades.houseItems.map((it) =>
    it.id === itemId
      ? {
          ...it,
          x: Math.max(1.5, Math.min(14.5, Number((it.x + dx).toFixed(2)))),
          y: Math.max(2.4, Math.min(9.6, Number((it.y + dy).toFixed(2)))),
        }
      : it,
  );
  return { ...state, upgrades: { ...state.upgrades, houseItems } };
}

export function rotateHouseFurniture(state: GameState, itemId: string): GameState {
  const nextRot = (r: 0 | 90 | 180 | 270): 0 | 90 | 180 | 270 =>
    r === 0 ? 90 : r === 90 ? 180 : r === 180 ? 270 : 0;
  const houseItems = state.upgrades.houseItems.map((it) =>
    it.id === itemId ? { ...it, rotation: nextRot(it.rotation) } : it,
  );
  return { ...state, upgrades: { ...state.upgrades, houseItems } };
}

export function removeHouseFurniture(state: GameState, itemId: string): GameState {
  const found = state.upgrades.houseItems.find((it) => it.id === itemId);
  if (!found) return state;
  const houseItems = state.upgrades.houseItems.filter((it) => it.id !== itemId);
  const furnitureInventory = [...state.upgrades.furnitureInventory, found.kind];
  return {
    ...state,
    upgrades: { ...state.upgrades, houseItems, furnitureInventory },
  };
}

export function setHouseStyle(
  state: GameState,
  wallpaper?: FarmUpgrades['wallpaper'],
  flooring?: FarmUpgrades['flooring'],
): GameState {
  return {
    ...state,
    upgrades: {
      ...state.upgrades,
      wallpaper: wallpaper ?? state.upgrades.wallpaper,
      flooring: flooring ?? state.upgrades.flooring,
    },
  };
}

export function advanceQuestObjective(
  state: GameState,
  kind: string,
  targetId: string | undefined,
  amount = 1,
): GameState {
  let coins = state.player.coins;
  let inventory = state.inventory;
  let questsCompleted = state.stats.questsCompleted;
  const friendships = { ...state.friendships };

  const quests = state.quests.map((qp) => {
    if (qp.status !== 'active') return qp;
    const def = QUEST_BY_ID[qp.questId];
    if (!def || def.objective.kind !== kind) return qp;
    if (def.objective.targetId && def.objective.targetId !== targetId) return qp;

    const nextProgress = Math.min(def.objective.count, qp.progress + amount);
    if (nextProgress >= def.objective.count) {
      coins += def.rewardCoins;
      questsCompleted += 1;
      if (def.rewardItems) {
        for (const r of def.rewardItems) {
          inventory = addItem(inventory, r.itemId, r.quantity);
        }
      }
      if (def.rewardFriendship && def.giverId) {
        friendships[def.giverId] = Math.min(100, (friendships[def.giverId] || 0) + def.rewardFriendship);
      }
      return { ...qp, progress: nextProgress, status: 'completed' as const };
    }
    return { ...qp, progress: nextProgress };
  });

  return {
    ...state,
    quests,
    inventory,
    friendships,
    player: { ...state.player, coins },
    stats: {
      ...state.stats,
      questsCompleted,
      coinsEarned: state.stats.coinsEarned + Math.max(0, coins - state.player.coins),
    },
  };
}

export function craftRecipe(
  state: GameState,
  recipeId: string,
): { state: GameState; ok: boolean; message: string } {
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { state, ok: false, message: 'Recipe not found.' };

  for (const ing of recipe.ingredients) {
    if (getItemCount(state.inventory, ing.itemId) < ing.quantity) {
      const name = ITEM_BY_ID[ing.itemId]?.name ?? ing.itemId;
      return { state, ok: false, message: `Need ${ing.quantity} ${name}.` };
    }
  }

  let inventory = state.inventory;
  for (const ing of recipe.ingredients) {
    inventory = removeItem(inventory, ing.itemId, ing.quantity);
  }
  inventory = addItem(inventory, recipe.itemId, recipe.quantity);

  let placedObjects = state.placedObjects;
  if (recipe.placeableKind) {
    const px = Number(Math.max(4, Math.min(62, state.player.x + 1.2)).toFixed(2));
    const py = Number(Math.max(4, Math.min(48, state.player.y + 0.5)).toFixed(2));
    placedObjects = [
      ...placedObjects,
      {
        id: `obj_${recipe.placeableKind}_${Date.now()}`,
        kind: recipe.placeableKind,
        x: px,
        y: py,
      },
    ];
  }

  return {
    state: { ...state, inventory, placedObjects },
    ok: true,
    message: `Crafted ${recipe.name}!`,
  };
}

export function buyUpgrade(
  state: GameState,
  upgradeId: string,
): { state: GameState; ok: boolean; message: string } {
  const up = UPGRADE_DEFS.find((u) => u.id === upgradeId);
  if (!up) return { state, ok: false, message: 'Upgrade not found.' };
  if (up.isCompleted(state.upgrades)) {
    return { state, ok: false, message: 'Already built!' };
  }
  if (!up.isAvailable(state.upgrades)) {
    return { state, ok: false, message: 'Unlock the prerequisite upgrade first.' };
  }
  if (state.player.coins < up.costCoins) {
    return { state, ok: false, message: `Need ${up.costCoins} coins.` };
  }
  if (getItemCount(state.inventory, 'wood') < up.woodCost) {
    return { state, ok: false, message: `Need ${up.woodCost} Timber.` };
  }
  if (getItemCount(state.inventory, 'stone') < up.stoneCost) {
    return { state, ok: false, message: `Need ${up.stoneCost} Field Stone.` };
  }

  let inventory = removeItem(state.inventory, 'wood', up.woodCost);
  inventory = removeItem(inventory, 'stone', up.stoneCost);

  const upgrades = up.apply(state.upgrades);
  const plots = { ...state.plots };

  if (upgradeId === 'up_farm_expand') {
    for (let y = 16; y <= 20; y++) {
      for (let x = 21; x <= 23; x++) {
        const key = `${x},${y}`;
        if (!plots[key]) {
          plots[key] = {
            x,
            y,
            tilled: false,
            watered: false,
            soilQuality: upgrades.soilLevel,
            cropId: null,
            growthDays: 0,
            ready: false,
          };
        }
      }
    }
  }

  if (upgradeId === 'up_greenhouse') {
    for (let y = 22; y <= 23; y++) {
      for (let x = 4; x <= 7; x++) {
        const key = `${x},${y}`;
        if (!plots[key]) {
          plots[key] = {
            x,
            y,
            tilled: true,
            watered: true,
            soilQuality: 2,
            cropId: null,
            growthDays: 0,
            ready: false,
            inGreenhouse: true,
          };
        }
      }
    }
  }

  let nextState: GameState = {
    ...state,
    inventory,
    upgrades,
    plots,
    player: {
      ...state.player,
      coins: state.player.coins - up.costCoins,
      maxEnergy: upgrades.houseLevel >= 3 ? 140 : upgrades.houseLevel >= 2 ? 115 : state.player.maxEnergy,
    },
  };
  nextState = advanceQuestObjective(nextState, 'upgrade', upgradeId, 1);
  return { state: nextState, ok: true, message: `Built ${up.name}!` };
}

export function buyShopItem(
  state: GameState,
  itemId: string,
  quantity = 1,
): { state: GameState; ok: boolean; message: string } {
  const def = ITEM_BY_ID[itemId];
  if (!def || !def.buyPrice) {
    return { state, ok: false, message: 'Item not for sale.' };
  }
  const totalCost = def.buyPrice * quantity;
  if (state.player.coins < totalCost) {
    return { state, ok: false, message: `Need ${totalCost} coins.` };
  }

  if (def.furnitureKind) {
    const added = Array.from({ length: quantity }, () => def.furnitureKind!);
    return {
      state: {
        ...state,
        upgrades: {
          ...state.upgrades,
          furnitureInventory: [...state.upgrades.furnitureInventory, ...added],
        },
        player: { ...state.player, coins: state.player.coins - totalCost },
      },
      ok: true,
      message: `Bought ${def.name}! Open Interior Designer inside your Farmhouse to place it.`,
    };
  }

  return {
    state: {
      ...state,
      inventory: addItem(state.inventory, itemId, quantity),
      player: { ...state.player, coins: state.player.coins - totalCost },
    },
    ok: true,
    message: `Bought ${quantity}× ${def.name}!`,
  };
}

export function buyAnimal(
  state: GameState,
  species: AnimalEntity['species'],
  customName?: string,
): { state: GameState; ok: boolean; message: string } {
  const catalog = ANIMAL_SHOP_CATALOG.find((a) => a.species === species);
  if (!catalog) return { state, ok: false, message: 'Animal unavailable.' };
  if (state.player.coins < catalog.price) {
    return { state, ok: false, message: `Need ${catalog.price} coins.` };
  }
  const index = state.animals.length + 1;
  const homeX = catalog.requires === 'coop' ? 19.6 + (index % 3) * 1.1 : 25.0 + (index % 3) * 1.2;
  const homeY = catalog.requires === 'coop' ? 15.2 + (index % 2) * 0.6 : 15.4 + (index % 2) * 0.7;
  const animal: AnimalEntity = {
    id: `animal_${species}_${Date.now()}`,
    name: customName?.trim() || `${catalog.name.split(' ')[1]} ${index}`,
    species,
    x: homeX,
    y: homeY,
    homeX,
    homeY,
    affection: 30,
    happiness: 84,
    fedToday: false,
    pettedToday: false,
    productReady: false,
    productItemId: catalog.productItemId,
    color: catalog.color,
    daysOwned: 1,
  };
  return {
    state: {
      ...state,
      animals: [...state.animals, animal],
      player: { ...state.player, coins: state.player.coins - catalog.price },
      stats: { ...state.stats, animalsRaised: state.stats.animalsRaised + 1 },
    },
    ok: true,
    message: `Welcomed ${animal.name} to Whispering Farm!`,
  };
}

export function advanceToNextDay(
  state: GameState,
  wakeInFarmhouse = false,
): { state: GameState; summary: string } {
  let nextDay = state.time.day + 1;
  let nextSeasonIndex = SEASONS.indexOf(state.time.season);
  let nextYear = state.time.year;
  if (nextDay > DAYS_PER_SEASON) {
    nextDay = 1;
    nextSeasonIndex = (nextSeasonIndex + 1) % SEASONS.length;
    if (nextSeasonIndex === 0) nextYear += 1;
  }
  const nextSeason = SEASONS[nextSeasonIndex];
  const nextWeather = state.time.weatherTomorrow;
  const weatherTomorrow = pickNextWeather(nextSeason, nextDay * 31 + nextSeasonIndex * 97 + nextYear * 13);

  const sprinklerCount = state.placedObjects.filter((p) => p.kind === 'sprinkler').length;
  const autoWater = state.upgrades.irrigationInstalled || sprinklerCount > 0 || isRainyWeather(state.time.weather);

  const plots = { ...state.plots };
  let maturedCount = 0;
  for (const key of Object.keys(plots)) {
    const plot = plots[key];
    if (plot.cropId && (plot.watered || autoWater || plot.inGreenhouse)) {
      const crop = CROP_BY_ID[plot.cropId];
      if (crop) {
        const nextGrowth = plot.growthDays + 1;
        const ready = nextGrowth >= crop.growthDays;
        if (ready && !plot.ready) maturedCount += 1;
        plots[key] = {
          ...plot,
          growthDays: nextGrowth,
          ready,
          watered: isRainyWeather(nextWeather) || state.upgrades.irrigationInstalled || Boolean(plot.inGreenhouse),
        };
      }
    } else if (plot.tilled) {
      plots[key] = {
        ...plot,
        watered: isRainyWeather(nextWeather) || state.upgrades.irrigationInstalled || Boolean(plot.inGreenhouse),
      };
    }
  }

  // Regrow chopped tree stumps, replenish bushes, cut grass, and mountain quarry stones
  const trees = state.trees.map((t) => {
    if (!t.stump) return { ...t, hasBird: true };
    const rem = Math.max(0, t.regrowDays - 1);
    if (rem === 0) {
      return { ...t, stump: false, regrowDays: 0, hp: t.maxHp, hasBird: true };
    }
    return { ...t, regrowDays: rem };
  });

  const bushes = state.bushes.map((b) => ({ ...b, harvestedToday: false }));
  const grassNodes = state.grassNodes.map((g) => ({ ...g, cut: false }));
  const rocks = state.rocks.map((r) => ({ ...r, hp: r.maxHp, broken: false }));

  const hasFeeder = state.placedObjects.some((p) => p.kind === 'feeder');
  const animals = state.animals.map((a) => ({
    ...a,
    daysOwned: a.daysOwned + 1,
    fedToday: hasFeeder,
    pettedToday: false,
    happiness: Math.min(100, a.happiness + (a.fedToday || hasFeeder ? 4 : -4)),
    productReady: a.productReady || a.fedToday || a.happiness >= 60 || hasFeeder,
  }));

  const shippingEarnings = calculateShippingValue(state);
  const festivalToday = nextDay === 8;
  const festivalName = festivalToday ? FESTIVAL_BY_SEASON[nextSeason] : null;

  const refreshedQuests = state.quests.map((qp) => {
    const def = QUEST_BY_ID[qp.questId];
    if (def?.type === 'daily' && qp.status === 'completed') {
      return { ...qp, status: 'active' as const, progress: 0 };
    }
    return qp;
  });

  const nextState: GameState = {
    ...state,
    location: wakeInFarmhouse ? 'farmhouse' : 'world',
    player: {
      ...state.player,
      x: 11.5,
      y: 15.6,
      houseX: 3.6,
      houseY: 4.5,
      zone: 'farm',
      energy: state.player.maxEnergy,
      coins: state.player.coins + shippingEarnings,
    },
    time: {
      day: nextDay,
      season: nextSeason,
      year: nextYear,
      hour: 6,
      minute: 30,
      weather: nextWeather,
      weatherTomorrow,
    },
    shippingBox: [],
    plots,
    trees,
    bushes,
    grassNodes,
    rocks,
    animals,
    pet: {
      ...state.pet,
      fedToday: false,
      pettedToday: false,
      x: 10.6,
      y: 16.0,
    },
    talkedToday: {},
    giftedToday: {},
    quests: refreshedQuests,
    forageNodes: createDailyForageNodes(nextDay + nextSeasonIndex * DAYS_PER_SEASON),
    stats: {
      ...state.stats,
      daysPlayed: state.stats.daysPlayed + 1,
      coinsEarned: state.stats.coinsEarned + shippingEarnings,
    },
    flags: {
      ...state.flags,
      festivalToday,
      festivalName,
      wellRefilledToday: false,
      nightEventActive: false,
    },
  };

  const parts = [`${nextSeason} Day ${nextDay} · ${nextWeather}`];
  if (shippingEarnings > 0) parts.push(`Sold +${shippingEarnings} coins`);
  if (maturedCount > 0) parts.push(`${maturedCount} crop${maturedCount > 1 ? 's' : ''} ready!`);
  if (festivalName) parts.push(`${festivalName} tonight!`);

  return { state: nextState, summary: parts.join(' — ') };
}

export function rollFishForZone(zone: ZoneId, rng: () => number = Math.random): FishDef {
  const pool = FISH.filter((f) => f.locations.includes(zone));
  const candidates = pool.length > 0 ? pool : FISH.slice(0, 2);
  const roll = rng();
  if (roll > 0.85) {
    const rare = candidates.filter((f) => f.rarity === 'rare');
    if (rare.length > 0) return rare[Math.floor(rng() * rare.length)];
  }
  if (roll > 0.55) {
    const unc = candidates.filter((f) => f.rarity === 'uncommon');
    if (unc.length > 0) return unc[Math.floor(rng() * unc.length)];
  }
  const common = candidates.filter((f) => f.rarity === 'common');
  if (common.length > 0) return common[Math.floor(rng() * common.length)];
  return candidates[0];
}

export function validateSaveData(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<GameState>;
  if (candidate.version !== SAVE_VERSION) return null;
  if (!candidate.player || typeof candidate.player.coins !== 'number') return null;
  if (!candidate.time || !SEASONS.includes(candidate.time.season)) return null;
  if (!Array.isArray(candidate.inventory)) return null;
  if (!candidate.plots || typeof candidate.plots !== 'object') return null;
  if (!candidate.appearance || !candidate.pet) return null;
  const mode = candidate.mode === 'free_exploration' ? 'free_exploration' : 'story';

  const rawLoc = candidate.location as string | undefined;
  const normalizedLoc: LocationMode =
    rawLoc === 'house'
      ? 'farmhouse'
      : VALID_LOCATIONS.includes(rawLoc as LocationMode)
        ? (rawLoc as LocationMode)
        : 'world';

  return {
    ...(candidate as GameState),
    mode,
    location: normalizedLoc,
    storageChest: Array.isArray(candidate.storageChest) ? candidate.storageChest : [],
    trees: Array.isArray(candidate.trees) ? candidate.trees : createInitialTrees(),
    bushes: Array.isArray(candidate.bushes) ? candidate.bushes : createInitialBushes(),
    grassNodes: Array.isArray(candidate.grassNodes) ? candidate.grassNodes : createInitialGrassNodes(),
    rocks: Array.isArray(candidate.rocks) ? candidate.rocks : createInitialRocks(),
    torches: Array.isArray(candidate.torches) ? candidate.torches : createInitialTorches(),
    flags: {
      introSeen: candidate.flags?.introSeen ?? true,
      mountainViewVisited: candidate.flags?.mountainViewVisited ?? false,
      festivalToday: candidate.flags?.festivalToday ?? false,
      festivalName: candidate.flags?.festivalName ?? null,
      festivalAttended: Array.isArray(candidate.flags?.festivalAttended)
        ? candidate.flags.festivalAttended
        : [],
      wellRefilledToday: candidate.flags?.wellRefilledToday ?? false,
      nightEventActive: candidate.flags?.nightEventActive ?? isNightHour(candidate.time.hour ?? 7),
    },
    settings: normalizeWorldSettings(candidate.settings, mode === 'free_exploration'),
  };
}
