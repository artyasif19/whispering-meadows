import {
  AnimalEntity,
  BushNode,
  FarmPlot,
  ForageNode,
  GrassNode,
  HouseFurnitureItem,
  LocationMode,
  RockNode,
  TileKind,
  TorchNode,
  TreeNode,
  TreeSpecies,
  VehicleDef,
  ZoneId,
} from '../types';

export const TILE_SIZE = 48;
export const MAP_WIDTH = 68;
export const MAP_HEIGHT = 52;

export const ZONE_NAMES: Record<ZoneId, string> = {
  farm: 'Whispering Farmstead',
  pond: 'Lotus Blossom Pond',
  river: 'Willowbend River & Bridges',
  village: 'Meadowbrook Square',
  forest: 'Whispering Pine Woods',
  mountain: 'Suncrest Mountain & Quarry',
  lake: 'Lantern Lake',
};

export interface BuildingDef {
  id: string;
  name: string;
  kind:
    | 'farmhouse'
    | 'coop'
    | 'barn'
    | 'shed'
    | 'greenhouse'
    | 'general_store'
    | 'bakery'
    | 'blacksmith'
    | 'carpenter'
    | 'grinder_mill'
    | 'village_house_a'
    | 'fountain'
    | 'well'
    | 'shipping_bin'
    | 'notice_board'
    | 'festival_gazebo'
    | 'swing_pergola'
    | 'garden_cart';
  tileX: number;
  tileY: number;
  tileW: number;
  tileH: number;
  // Ground solid collider footprint relative to tile grid (prevents clipping/running under roofs!)
  colliderOffsetY: number;
  colliderH: number;
  doorX?: number;
  doorY?: number;
  enterLocation?: LocationMode;
  collides: boolean;
  label?: string;
}

export interface WorldLayout {
  tiles: TileKind[][];
  buildings: BuildingDef[];
  lotusPositions: { x: number; y: number; color: string; scale: number }[];
  spawnX: number;
  spawnY: number;
}

export function getZoneAt(tileX: number, tileY: number): ZoneId {
  if (tileX >= 40 && tileY <= 15) return 'mountain';
  if (tileX <= 28 && tileY <= 11) return 'forest';
  if (tileX >= 18 && tileX <= 30 && tileY >= 27 && tileY <= 38) return 'pond';
  if (tileX >= 31 && tileX <= 39) return 'river';
  if (tileX >= 48 && tileY >= 36) return 'lake';
  if (tileX >= 40 && tileY >= 16) return 'village';
  if (tileX <= 30 && tileY >= 39) return 'forest';
  return 'farm';
}

export function isWalkableTile(tile: TileKind): boolean {
  return tile !== 'water' && tile !== 'deep_water' && tile !== 'waterfall' && tile !== 'cliff';
}

export function isFishableTile(tile: TileKind): boolean {
  return tile === 'water' || tile === 'deep_water';
}

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function createWorldLayout(): WorldLayout {
  const tiles: TileKind[][] = [];
  for (let y = 0; y < MAP_HEIGHT; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MAP_WIDTH; x++) {
      const n = hash2(x, y);
      row.push(n > 0.78 ? 'grass_flower' : 'grass');
    }
    tiles.push(row);
  }

  // Mountain ridge north-east & cliff border
  for (let x = 0; x < MAP_WIDTH; x++) {
    for (let y = 0; y < 3; y++) {
      tiles[y][x] = y < 2 ? 'cliff' : x >= 40 ? 'mountain_floor' : 'forest_floor';
    }
  }
  for (let y = 3; y <= 14; y++) {
    for (let x = 41; x <= 65; x++) {
      if (y === 3 || x === 65) tiles[y][x] = 'cliff';
      else tiles[y][x] = 'mountain_floor';
    }
  }

  // Forest floors (North-West & South-West)
  for (let y = 2; y <= 10; y++) {
    for (let x = 0; x <= 28; x++) {
      if (hash2(x, y) > 0.2) tiles[y][x] = 'forest_floor';
    }
  }
  for (let y = 39; y <= 50; y++) {
    for (let x = 2; x <= 29; x++) {
      if (hash2(x, y) > 0.22) tiles[y][x] = 'forest_floor';
    }
  }

  // Winding Willowbend River North -> South
  for (let y = 0; y < MAP_HEIGHT; y++) {
    const center = Math.round(35 + Math.sin(y * 0.14) * 2.1);
    for (let dx = -2; dx <= 2; dx++) {
      const rx = center + dx;
      if (rx >= 0 && rx < MAP_WIDTH) {
        if (y <= 3 && Math.abs(dx) <= 1) tiles[y][rx] = 'waterfall';
        else if (Math.abs(dx) === 0) tiles[y][rx] = 'deep_water';
        else if (Math.abs(dx) === 1) tiles[y][rx] = 'water';
        else tiles[y][rx] = 'sand';
      }
    }
  }

  // Waterfall plunge pool
  for (let y = 4; y <= 7; y++) {
    for (let x = 33; x <= 38; x++) {
      tiles[y][x] = y === 4 && x >= 34 && x <= 36 ? 'waterfall' : x >= 34 && x <= 36 ? 'deep_water' : 'water';
    }
  }

  // Lotus Blossom Pond (South-West of Farm)
  for (let y = 28; y <= 34; y++) {
    for (let x = 20; x <= 28; x++) {
      const dist = Math.hypot((x - 24) / 3.8, (y - 31) / 2.7);
      if (dist <= 0.65) tiles[y][x] = 'deep_water';
      else if (dist <= 0.98) tiles[y][x] = 'water';
      else if (dist <= 1.24) tiles[y][x] = 'sand';
    }
  }

  // Lantern Lake (South-East)
  for (let y = 37; y <= 46; y++) {
    for (let x = 50; x <= 62; x++) {
      const dist = Math.hypot((x - 56) / 5.4, (y - 41.5) / 4.2);
      if (dist <= 0.65) tiles[y][x] = 'deep_water';
      else if (dist <= 0.98) tiles[y][x] = 'water';
      else if (dist <= 1.2) tiles[y][x] = 'sand';
    }
  }

  // 1950s-1980s Country Road running West -> Bridge -> Village -> South-East Loop
  for (let y = 22; y <= 23; y++) {
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      tiles[y][x] = 'road';
    }
  }
  for (let y = 23; y <= 35; y++) {
    tiles[y][57] = 'road';
    tiles[y][58] = 'road';
  }
  for (let x = 39; x <= 58; x++) {
    tiles[34][x] = 'road';
    tiles[35][x] = 'road';
  }

  // Farm Courtyard & Paths
  for (let y = 14; y <= 16; y++) {
    for (let x = 8; x <= 28; x++) tiles[y][x] = 'path';
  }
  for (let y = 14; y <= 32; y++) {
    tiles[y][10] = 'path';
    tiles[y][11] = 'path';
  }
  for (let x = 11; x <= 20; x++) {
    tiles[31][x] = 'path';
  }
  for (let y = 7; y <= 14; y++) {
    tiles[y][17] = 'path';
    tiles[y][18] = 'path';
  }

  // Village Square Cobble Plaza
  for (let y = 24; y <= 33; y++) {
    for (let x = 40; x <= 53; x++) {
      tiles[y][x] = 'cobble';
    }
  }
  // Mountain Trail & Quarry Deck
  for (let y = 9; y <= 23; y++) {
    tiles[y][48] = 'path';
    tiles[y][49] = 'path';
  }
  for (let x = 48; x <= 55; x++) {
    tiles[12][x] = 'cobble';
    tiles[13][x] = 'cobble';
  }

  // 3 Bridges across Willowbend River!
  const makeBridge = (yStart: number, yEnd: number) => {
    for (let y = yStart; y <= yEnd; y++) {
      for (let x = 31; x <= 40; x++) {
        if (tiles[y][x] === 'water' || tiles[y][x] === 'deep_water' || tiles[y][x] === 'sand' || tiles[y][x] === 'road') {
          tiles[y][x] = 'bridge';
        }
      }
    }
  };
  makeBridge(9, 10); // North Waterfall Bridge
  makeBridge(22, 23); // Main Retro Vehicle & Pedestrian Bridge
  makeBridge(33, 34); // South Lotus Pond Bridge
  // Connect north & south bridges cleanly
  for (let x = 18; x <= 48; x++) {
    if (tiles[9][x] !== 'bridge') tiles[9][x] = 'path';
  }
  for (let x = 27; x <= 41; x++) {
    if (tiles[33][x] !== 'bridge') tiles[33][x] = 'path';
  }

  const buildings: BuildingDef[] = [
    {
      id: 'farmhouse',
      name: 'Your Farmhouse',
      kind: 'farmhouse',
      tileX: 9,
      tileY: 10,
      tileW: 5,
      tileH: 4.2,
      colliderOffsetY: 1.55,
      colliderH: 2.65,
      doorX: 11.5,
      doorY: 14.6,
      enterLocation: 'farmhouse',
      collides: true,
      label: 'Enter Farmhouse (E)',
    },
    {
      id: 'shipping_bin',
      name: 'Shipping Bin',
      kind: 'shipping_bin',
      tileX: 15,
      tileY: 12.6,
      tileW: 1.6,
      tileH: 1.5,
      colliderOffsetY: 0.45,
      colliderH: 1.05,
      collides: true,
      label: 'Ship Harvests (E)',
    },
    {
      id: 'shed',
      name: 'Tool Shed',
      kind: 'shed',
      tileX: 4.5,
      tileY: 11,
      tileW: 3.2,
      tileH: 3.1,
      colliderOffsetY: 1.15,
      colliderH: 1.95,
      collides: true,
      label: 'Storage Backpack (E)',
    },
    {
      id: 'coop',
      name: 'Chicken Coop',
      kind: 'coop',
      tileX: 19,
      tileY: 11,
      tileW: 3.6,
      tileH: 3.0,
      colliderOffsetY: 1.1,
      colliderH: 1.9,
      collides: true,
      label: 'Chicken Coop (E)',
    },
    {
      id: 'barn',
      name: 'Animal Barn',
      kind: 'barn',
      tileX: 24,
      tileY: 10.2,
      tileW: 4.6,
      tileH: 3.8,
      colliderOffsetY: 1.45,
      colliderH: 2.35,
      collides: true,
      label: 'Animal Barn (E)',
    },
    {
      id: 'greenhouse',
      name: 'Glass Greenhouse',
      kind: 'greenhouse',
      tileX: 4.2,
      tileY: 17,
      tileW: 4.2,
      tileH: 3.5,
      colliderOffsetY: 1.25,
      colliderH: 2.25,
      collides: true,
      label: 'Glass Greenhouse (E)',
    },
    {
      id: 'swing_pergola',
      name: 'Cozy Flower Swing',
      kind: 'swing_pergola',
      tileX: 12.6,
      tileY: 24.4,
      tileW: 2.6,
      tileH: 2.2,
      colliderOffsetY: 0.7,
      colliderH: 1.5,
      collides: true,
      label: 'Relax on Flower Swing (E)',
    },
    {
      id: 'garden_cart',
      name: 'Flower Cart',
      kind: 'garden_cart',
      tileX: 7.4,
      tileY: 25.0,
      tileW: 2.0,
      tileH: 1.6,
      colliderOffsetY: 0.5,
      colliderH: 1.1,
      collides: true,
    },
    {
      id: 'farm_well',
      name: 'Spring Well',
      kind: 'well',
      tileX: 16.2,
      tileY: 25.2,
      tileW: 1.6,
      tileH: 1.6,
      colliderOffsetY: 0.5,
      colliderH: 1.1,
      collides: true,
      label: 'Drink & Refill Can (E)',
    },
    // Village & Mountain Buildings
    {
      id: 'general_store',
      name: 'Clover Store',
      kind: 'general_store',
      tileX: 39.5,
      tileY: 17.5,
      tileW: 4.2,
      tileH: 3.4,
      colliderOffsetY: 1.2,
      colliderH: 2.2,
      doorX: 41.6,
      doorY: 21.3,
      enterLocation: 'general_store',
      collides: true,
      label: 'Enter Clover General Store (E)',
    },
    {
      id: 'bakery',
      name: 'Honeycrust Bakery',
      kind: 'bakery',
      tileX: 49.5,
      tileY: 17.5,
      tileW: 4.2,
      tileH: 3.4,
      colliderOffsetY: 1.2,
      colliderH: 2.2,
      doorX: 51.6,
      doorY: 21.3,
      enterLocation: 'bakery',
      collides: true,
      label: 'Enter Honeycrust Bakery (E)',
    },
    {
      id: 'blacksmith',
      name: 'Ember Blacksmith',
      kind: 'blacksmith',
      tileX: 53.6,
      tileY: 24.4,
      tileW: 3.6,
      tileH: 3.2,
      colliderOffsetY: 1.1,
      colliderH: 2.1,
      doorX: 55.4,
      doorY: 28.0,
      enterLocation: 'blacksmith',
      collides: true,
      label: 'Enter Ember Blacksmith (E)',
    },
    {
      id: 'carpenter',
      name: 'Theo’s Carpentry Workshop',
      kind: 'carpenter',
      tileX: 53.6,
      tileY: 29.4,
      tileW: 3.8,
      tileH: 3.2,
      colliderOffsetY: 1.1,
      colliderH: 2.1,
      doorX: 55.5,
      doorY: 33.0,
      enterLocation: 'carpenter',
      collides: true,
      label: 'Enter Carpentry Workshop (E)',
    },
    {
      id: 'grinder_mill',
      name: 'Suncrest Stone Grinder',
      kind: 'grinder_mill',
      tileX: 50.5,
      tileY: 9.2,
      tileW: 3.2,
      tileH: 3.0,
      colliderOffsetY: 1.0,
      colliderH: 2.0,
      collides: true,
      label: 'Use Stone Grinder Mill (E)',
    },
    {
      id: 'fountain',
      name: 'Meadowbrook Fountain',
      kind: 'fountain',
      tileX: 44.2,
      tileY: 27.2,
      tileW: 2.6,
      tileH: 2.2,
      colliderOffsetY: 0.7,
      colliderH: 1.5,
      collides: true,
      label: 'Square Fountain (E)',
    },
    {
      id: 'festival_gazebo',
      name: 'Lantern Gazebo',
      kind: 'festival_gazebo',
      tileX: 47.6,
      tileY: 24.4,
      tileW: 3.0,
      tileH: 2.8,
      colliderOffsetY: 1.0,
      colliderH: 1.8,
      collides: true,
      label: 'Night Lantern Gazebo (E)',
    },
    {
      id: 'notice_board',
      name: 'Town Notice Board',
      kind: 'notice_board',
      tileX: 40.4,
      tileY: 24.8,
      tileW: 1.5,
      tileH: 1.4,
      colliderOffsetY: 0.4,
      colliderH: 1.0,
      collides: true,
      label: 'Quest Board (E)',
    },
    {
      id: 'village_house_a',
      name: 'Aunt Mae’s Ivy Cottage',
      kind: 'village_house_a',
      tileX: 40.0,
      tileY: 36.2,
      tileW: 3.6,
      tileH: 3.0,
      colliderOffsetY: 1.1,
      colliderH: 1.9,
      doorX: 41.8,
      doorY: 39.6,
      enterLocation: 'mae_cottage',
      collides: true,
      label: 'Enter Aunt Mae’s Cottage (E)',
    },
  ];

  const lotusPositions = [
    { x: 22.4, y: 30.2, color: '#f5a9bc', scale: 1.0 },
    { x: 24.8, y: 31.4, color: '#fff4ec', scale: 1.1 },
    { x: 25.6, y: 29.8, color: '#f295ab', scale: 0.92 },
    { x: 23.2, y: 32.2, color: '#f5a9bc', scale: 0.96 },
    { x: 54.4, y: 40.8, color: '#f5a9bc', scale: 1.05 },
    { x: 56.8, y: 42.2, color: '#fff4ec', scale: 0.98 },
  ];

  return {
    tiles,
    buildings,
    lotusPositions,
    spawnX: 11.5,
    spawnY: 15.6,
  };
}

export function createInitialPlots(): Record<string, FarmPlot> {
  const plots: Record<string, FarmPlot> = {};
  for (let y = 16; y <= 20; y++) {
    for (let x = 13; x <= 20; x++) {
      const key = `${x},${y}`;
      const isStarter = (x === 14 && y === 17) || (x === 15 && y === 17);
      const isReady = x === 16 && y === 17;
      plots[key] = {
        x,
        y,
        tilled: isStarter || isReady,
        watered: isStarter,
        soilQuality: 1,
        cropId: isReady ? 'carrot' : isStarter ? 'sunflower' : null,
        growthDays: isReady ? 2 : isStarter ? 1 : 0,
        ready: isReady,
        hasWeed: !isStarter && !isReady && ((x === 19 && y === 16) || (x === 18 && y === 20)),
        hasStone: !isStarter && !isReady && x === 20 && y === 18,
      };
    }
  }
  return plots;
}

export function createInitialTrees(): TreeNode[] {
  const coords: { x: number; y: number; species: TreeSpecies; s: number; bird: boolean }[] = [
    // Orchard & Farm Perimeter
    { x: 2.6, y: 15.5, species: 'apple', s: 1.08, bird: true },
    { x: 2.8, y: 20.4, species: 'apple', s: 0.96, bird: false },
    { x: 4.5, y: 25.8, species: 'blossom', s: 1.06, bird: true },
    { x: 18.8, y: 27.6, species: 'willow', s: 1.12, bird: true },
    { x: 29.4, y: 15.2, species: 'maple', s: 1.0, bird: false },
    { x: 29.8, y: 26.5, species: 'blossom', s: 1.02, bird: true },
    // Lotus Pond & Southern Woods
    { x: 17.5, y: 34.0, species: 'willow', s: 1.14, bird: true },
    { x: 28.6, y: 35.8, species: 'birch', s: 1.04, bird: false },
    { x: 6.2, y: 42.5, species: 'oak', s: 1.12, bird: true },
    { x: 12.2, y: 44.2, species: 'pine', s: 1.15, bird: false },
    { x: 18.5, y: 43.2, species: 'maple', s: 1.08, bird: true },
    { x: 24.5, y: 45.0, species: 'pine', s: 1.16, bird: false },
    // Northern Whispering Pine Woods (rich woodcutting area!)
    { x: 3.5, y: 5.5, species: 'pine', s: 1.15, bird: true },
    { x: 7.4, y: 4.8, species: 'oak', s: 1.1, bird: true },
    { x: 11.4, y: 6.2, species: 'birch', s: 1.06, bird: false },
    { x: 14.8, y: 4.5, species: 'pine', s: 1.18, bird: true },
    { x: 21.4, y: 5.6, species: 'pine', s: 1.15, bird: true },
    { x: 25.2, y: 6.8, species: 'maple', s: 1.04, bird: false },
    { x: 6.2, y: 8.6, species: 'pine', s: 1.06, bird: false },
    { x: 10.6, y: 8.8, species: 'blossom', s: 1.0, bird: true },
    { x: 22.8, y: 9.2, species: 'oak', s: 1.04, bird: false },
    { x: 27.2, y: 10.6, species: 'pine', s: 1.08, bird: true },
    // Village & Mountain Framing
    { x: 38.2, y: 15.8, species: 'blossom', s: 1.02, bird: true },
    { x: 45.4, y: 15.4, species: 'birch', s: 1.04, bird: false },
    { x: 58.6, y: 19.5, species: 'maple', s: 1.04, bird: true },
    { x: 61.5, y: 26.2, species: 'oak', s: 1.06, bird: false },
    { x: 61.5, y: 31.8, species: 'pine', s: 1.1, bird: true },
    { x: 45.8, y: 41.2, species: 'willow', s: 1.1, bird: true },
    { x: 49.2, y: 45.6, species: 'blossom', s: 1.04, bird: false },
    { x: 63.2, y: 43.2, species: 'willow', s: 1.12, bird: true },
    { x: 42.6, y: 6.5, species: 'pine', s: 1.06, bird: true },
    { x: 61.8, y: 6.2, species: 'pine', s: 1.08, bird: false },
  ];

  return coords.map((t, idx) => ({
    id: `tree_${idx}`,
    x: t.x,
    y: t.y,
    species: t.species,
    scale: t.s,
    hp: 3,
    maxHp: 3,
    stump: false,
    regrowDays: 0,
    hasBird: t.bird,
  }));
}

export function createInitialBushes(): BushNode[] {
  const coords: { x: number; y: number; kind: BushNode['kind']; color: string }[] = [
    { x: 7.5, y: 15.2, kind: 'flower', color: '#f4c84c' },
    { x: 14.5, y: 14.6, kind: 'flower', color: '#eba0ae' },
    { x: 21.8, y: 14.8, kind: 'berry', color: '#a84a6f' },
    { x: 29.2, y: 18.8, kind: 'hedge', color: '#7ea66c' },
    { x: 5.5, y: 28.4, kind: 'berry', color: '#a84a6f' },
    { x: 18.6, y: 31.2, kind: 'flower', color: '#f5b8c8' },
    { x: 28.5, y: 30.0, kind: 'flower', color: '#a4c8d8' },
    { x: 14.2, y: 7.5, kind: 'berry', color: '#a84a6f' },
    { x: 19.8, y: 6.8, kind: 'berry', color: '#a84a6f' },
    { x: 25.4, y: 38.6, kind: 'flower', color: '#f4c84c' },
    { x: 39.2, y: 28.0, kind: 'flower', color: '#eba0ae' },
    { x: 51.4, y: 32.8, kind: 'hedge', color: '#7ea66c' },
    { x: 45.2, y: 37.8, kind: 'berry', color: '#a84a6f' },
    { x: 44.5, y: 10.2, kind: 'hedge', color: '#6b9468' },
    { x: 56.5, y: 11.4, kind: 'flower', color: '#f4c84c' },
  ];
  return coords.map((b, i) => ({
    id: `bush_${i}`,
    x: b.x,
    y: b.y,
    kind: b.kind,
    color: b.color,
    harvestedToday: false,
  }));
}

export function createInitialGrassNodes(): GrassNode[] {
  const nodes: GrassNode[] = [];
  let idx = 0;
  for (let y = 4; y < MAP_HEIGHT - 2; y += 2) {
    for (let x = 2; x < MAP_WIDTH - 2; x += 2) {
      const h = hash2(x * 3, y * 5);
      // Avoid paths, water, roads, farm plots & plaza
      if (x >= 12 && x <= 21 && y >= 15 && y <= 21) continue;
      if (x >= 31 && x <= 39) continue;
      if (x >= 39 && x <= 55 && y >= 21 && y <= 35) continue;
      if (y >= 21 && y <= 24) continue;
      if (x >= 19 && x <= 29 && y >= 27 && y <= 35) continue;
      if (h > 0.66) {
        const size: GrassNode['size'] = h > 0.9 ? 'tall' : h > 0.78 ? 'mid' : 'small';
        nodes.push({
          id: `grass_${idx++}`,
          x: x + (hash2(x + 1, y) - 0.5) * 0.9,
          y: y + (hash2(x, y + 2) - 0.5) * 0.9,
          size,
          cut: false,
        });
      }
    }
  }
  return nodes;
}

export function createInitialRocks(): RockNode[] {
  const list: { x: number; y: number; kind: RockNode['kind'] }[] = [
    // Farm & River edge stones
    { x: 6.4, y: 21.2, kind: 'small_stone' },
    { x: 22.5, y: 20.5, kind: 'small_stone' },
    { x: 28.4, y: 20.8, kind: 'big_stone' },
    { x: 16.5, y: 36.2, kind: 'small_stone' },
    // Mountain Quarry rich mining boulders & ore veins!
    { x: 43.2, y: 5.5, kind: 'big_stone' },
    { x: 45.8, y: 6.2, kind: 'ore_iron' },
    { x: 48.2, y: 4.8, kind: 'boulder' },
    { x: 52.0, y: 5.5, kind: 'ore_quartz' },
    { x: 55.4, y: 6.4, kind: 'boulder' },
    { x: 57.6, y: 5.0, kind: 'ore_iron' },
    { x: 59.4, y: 7.4, kind: 'ore_quartz' },
    { x: 45.5, y: 8.6, kind: 'small_stone' },
    { x: 56.8, y: 9.2, kind: 'big_stone' },
    { x: 59.2, y: 11.2, kind: 'boulder' },
    { x: 61.5, y: 9.8, kind: 'ore_iron' },
    { x: 62.8, y: 12.6, kind: 'ore_quartz' },
    { x: 42.8, y: 12.4, kind: 'small_stone' },
  ];
  return list.map((r, i) => {
    const maxHp =
      r.kind === 'small_stone' ? 1 : r.kind === 'big_stone' ? 2 : r.kind === 'boulder' ? 4 : 3;
    return {
      id: `rock_${i}`,
      x: r.x,
      y: r.y,
      kind: r.kind,
      hp: maxHp,
      maxHp,
      broken: false,
    };
  });
}

export function createInitialTorches(): TorchNode[] {
  const list: { x: number; y: number; kind: TorchNode['kind']; lit: boolean; color: string; label: string }[] = [
    { x: 8.5, y: 14.5, kind: 'brazier', lit: true, color: '#ffcf6b', label: 'Porch Brazier' },
    { x: 14.4, y: 14.5, kind: 'brazier', lit: false, color: '#ffcf6b', label: 'Garden Brazier' },
    { x: 22.8, y: 27.6, kind: 'campfire', lit: false, color: '#ff9e5e', label: 'Lotus Pond Campfire' },
    { x: 32.0, y: 21.4, kind: 'brazier', lit: false, color: '#ffcf6b', label: 'Bridge West Torch' },
    { x: 38.6, y: 21.4, kind: 'brazier', lit: true, color: '#ffcf6b', label: 'Bridge East Torch' },
    { x: 42.4, y: 24.4, kind: 'festival_lantern', lit: true, color: '#ef9687', label: 'Coral Plaza Lantern' },
    { x: 46.8, y: 24.4, kind: 'festival_lantern', lit: true, color: '#74c9af', label: 'Mint Gazebo Lantern' },
    { x: 42.4, y: 31.2, kind: 'festival_lantern', lit: true, color: '#f5cc64', label: 'Amber Plaza Lantern' },
    { x: 49.4, y: 31.2, kind: 'festival_lantern', lit: true, color: '#b594d8', label: 'Violet Plaza Lantern' },
    { x: 45.6, y: 29.8, kind: 'campfire', lit: false, color: '#ff9e5e', label: 'Square Gathering Fire' },
    { x: 49.4, y: 12.6, kind: 'brazier', lit: false, color: '#ffcf6b', label: 'Quarry Torch' },
    { x: 52.0, y: 37.8, kind: 'festival_lantern', lit: true, color: '#ef9687', label: 'Lantern Lake Post' },
  ];
  return list.map((t, i) => ({ ...t, id: `torch_${i}` }));
}

export const RETRO_VEHICLES: VehicleDef[] = [
  {
    id: 'veh_sedan_57',
    kind: 'sedan_50s',
    name: '1957 Meadowbrook Coupe',
    eraLabel: '1957 Classic Sedan',
    color: '#8bc4b8',
    accentColor: '#fff6e4',
    speed: 3.1,
    route: [
      { x: 3, y: 22.5 },
      { x: 57.5, y: 22.5 },
      { x: 57.5, y: 34.5 },
      { x: 39.5, y: 34.5 },
      { x: 39.5, y: 22.5 },
      { x: 3, y: 22.5 },
    ],
  },
  {
    id: 'veh_pickup_68',
    kind: 'pickup_60s',
    name: '1968 Harvest Pickup',
    eraLabel: '1968 Vintage Pickup',
    color: '#df7d6e',
    accentColor: '#f5e4ca',
    speed: 2.5,
    route: [
      { x: 64, y: 23.0 },
      { x: 4, y: 23.0 },
      { x: 64, y: 23.0 },
    ],
  },
  {
    id: 'veh_moto_74',
    kind: 'moto_70s',
    name: '1974 Countryside Cruiser',
    eraLabel: '1974 Retro Motorcycle',
    color: '#5a7691',
    accentColor: '#e8c468',
    speed: 3.6,
    route: [
      { x: 57.5, y: 34.5 },
      { x: 40.0, y: 34.5 },
      { x: 40.0, y: 22.8 },
      { x: 57.5, y: 22.8 },
      { x: 57.5, y: 34.5 },
    ],
  },
  {
    id: 'veh_bike_1',
    kind: 'bicycle',
    name: 'Vintage Town Bicycle',
    eraLabel: '1960s Roadster Bike',
    color: '#7da868',
    accentColor: '#c99662',
    speed: 1.9,
    route: [
      { x: 40.5, y: 24.0 },
      { x: 52.5, y: 24.0 },
      { x: 52.5, y: 32.5 },
      { x: 40.5, y: 32.5 },
      { x: 40.5, y: 24.0 },
    ],
  },
  {
    id: 'veh_bike_parked',
    kind: 'bicycle',
    name: 'Arthur’s Porch Bike',
    eraLabel: '1962 Basket Bike',
    color: '#d98892',
    accentColor: '#c99662',
    speed: 0,
    parked: true,
    route: [{ x: 14.5, y: 15.0 }],
  },
];

export function createInitialAnimals(): AnimalEntity[] {
  return [
    {
      id: 'animal_cluck_1',
      name: 'Pip',
      species: 'chicken',
      x: 19.8,
      y: 15.2,
      homeX: 20.5,
      homeY: 15.0,
      affection: 30,
      happiness: 82,
      fedToday: false,
      pettedToday: false,
      productReady: true,
      productItemId: 'egg',
      color: '#fff6e6',
      daysOwned: 1,
    },
    {
      id: 'animal_duck_1',
      name: 'Puddles',
      species: 'duck',
      x: 20.4,
      y: 27.6,
      homeX: 20.4,
      homeY: 27.6,
      affection: 28,
      happiness: 80,
      fedToday: false,
      pettedToday: false,
      productReady: true,
      productItemId: 'duck_egg',
      color: '#e8f0e4',
      daysOwned: 1,
    },
    {
      id: 'animal_cow_1',
      name: 'Clover',
      species: 'cow',
      x: 26.2,
      y: 15.6,
      homeX: 25.8,
      homeY: 15.4,
      affection: 35,
      happiness: 84,
      fedToday: false,
      pettedToday: false,
      productReady: true,
      productItemId: 'milk',
      color: '#f7efe3',
      daysOwned: 1,
    },
  ];
}

export function createInitialHouseItems(): HouseFurnitureItem[] {
  return [
    { id: 'h_bed', kind: 'bed', name: 'Quilted Cottage Bed', x: 2.5, y: 3.5, rotation: 0 },
    { id: 'h_wardrobe', kind: 'wardrobe', name: 'Carved Dress Wardrobe', x: 13.5, y: 3.0, rotation: 0 },
    { id: 'h_rug', kind: 'rug', name: 'Braided Sun Rug', x: 8.0, y: 6.8, rotation: 0 },
    { id: 'h_table', kind: 'table', name: 'Oak Farmhouse Table', x: 8.0, y: 6.8, rotation: 0 },
    { id: 'h_chair1', kind: 'chair', name: 'Spindle Wooden Chair', x: 6.3, y: 6.8, rotation: 0 },
    { id: 'h_chair2', kind: 'chair', name: 'Spindle Wooden Chair', x: 9.7, y: 6.8, rotation: 180 },
    { id: 'h_bookshelf', kind: 'bookshelf', name: 'Story Bookshelf', x: 5.5, y: 2.6, rotation: 0 },
    { id: 'h_radio', kind: 'retro_radio', name: '1965 Vintage Radio', x: 11.2, y: 2.9, rotation: 0 },
  ];
}

export function createDailyForageNodes(day: number): ForageNode[] {
  const shift = (day % 3) * 0.4;
  return [
    { id: 'forage_1', x: 8.4 + shift, y: 27.6, kind: 'berry', itemId: 'wild_berry', quantity: 2, collected: false, label: 'Wild Berries' },
    { id: 'forage_2', x: 13.6, y: 7.4, kind: 'mushroom', itemId: 'mushroom', quantity: 2, collected: false, label: 'Woodland Chanterelle' },
    { id: 'forage_3', x: 21.0, y: 32.5, kind: 'flower', itemId: 'lotus_petal', quantity: 1, collected: false, label: 'Pink Lotus Bloom' },
    { id: 'forage_4', x: 19.6, y: 40.8, kind: 'mushroom', itemId: 'mushroom', quantity: 1, collected: false, label: 'Forest Mushroom' },
    { id: 'forage_5', x: 47.4, y: 8.4, kind: 'herb', itemId: 'herb', quantity: 2, collected: false, label: 'Pine Thyme' },
    { id: 'forage_6', x: 52.6, y: 6.2, kind: 'flower', itemId: 'wild_flower', quantity: 2, collected: false, label: 'Meadow Blossom' },
    { id: 'forage_7', x: 9.2, y: 9.8, kind: 'wood', itemId: 'wood', quantity: 4, collected: false, label: 'Fallen Timber' },
    { id: 'forage_8', x: 53.0, y: 11.0, kind: 'stone', itemId: 'stone', quantity: 4, collected: false, label: 'Mountain Stone' },
  ];
}

export const ANIMAL_SHOP_CATALOG: {
  species: AnimalEntity['species'];
  name: string;
  price: number;
  productItemId: string;
  requires: 'coop' | 'barn';
  color: string;
  description: string;
}[] = [
  { species: 'chicken', name: 'Meadow Hen', price: 120, productItemId: 'egg', requires: 'coop', color: '#fff4df', description: 'Lays speckled farm eggs each morning.' },
  { species: 'duck', name: 'Lotus Duck', price: 160, productItemId: 'duck_egg', requires: 'coop', color: '#ddebe0', description: 'Loves splashing in the lotus pond.' },
  { species: 'rabbit', name: 'Angora Rabbit', price: 210, productItemId: 'rabbit_fluff', requires: 'coop', color: '#f2dfe5', description: 'Soft fluffy companion producing angora wool.' },
  { species: 'cow', name: 'Cream Cow', price: 320, productItemId: 'milk', requires: 'barn', color: '#f5ece0', description: 'Produces rich creamy morning milk.' },
  { species: 'goat', name: 'Mountain Goat', price: 280, productItemId: 'goat_milk', requires: 'barn', color: '#e5ddd0', description: 'Friendly goat producing sweet milk.' },
  { species: 'sheep', name: 'Cloud Sheep', price: 260, productItemId: 'wool', requires: 'barn', color: '#f7f3eb', description: 'Grows cloud-soft wool fleece.' },
  { species: 'pig', name: 'Truffle Pig', price: 380, productItemId: 'truffle', requires: 'barn', color: '#ebb8b8', description: 'Playful pig sniffing out rare meadow truffles.' },
];
