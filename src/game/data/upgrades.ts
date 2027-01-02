import { FarmUpgrades, InteriorFurnitureKind } from '../types';

export interface CraftingRecipe {
  id: string;
  itemId: string;
  quantity: number;
  name: string;
  description: string;
  ingredients: { itemId: string; quantity: number }[];
  placeableKind?: 'fence' | 'chest' | 'lantern' | 'flower_box' | 'scarecrow' | 'sprinkler' | 'bench' | 'feeder';
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_lantern',
    itemId: 'garden_lantern',
    quantity: 1,
    name: 'Colorful Lantern',
    description: 'Lights up automatically at dusk for vibrant night gatherings.',
    ingredients: [
      { itemId: 'wood', quantity: 3 },
      { itemId: 'coal', quantity: 1 },
    ],
    placeableKind: 'lantern',
  },
  {
    id: 'craft_fence',
    itemId: 'wood_fence',
    quantity: 3,
    name: 'Picket Fence (×3)',
    description: 'Charming wooden fence section for farm paths and gardens.',
    ingredients: [{ itemId: 'wood', quantity: 4 }],
    placeableKind: 'fence',
  },
  {
    id: 'craft_flower_box',
    itemId: 'flower_box',
    quantity: 1,
    name: 'Sunflower Planter',
    description: 'Hand-inked planter box brimming with meadow blooms.',
    ingredients: [
      { itemId: 'wood', quantity: 3 },
      { itemId: 'wild_flower', quantity: 2 },
    ],
    placeableKind: 'flower_box',
  },
  {
    id: 'craft_sprinkler',
    itemId: 'sprinkler',
    quantity: 1,
    name: 'Brass Sprinkler',
    description: 'Automatically waters farm crops every morning.',
    ingredients: [
      { itemId: 'iron_bar', quantity: 1 },
      { itemId: 'stone', quantity: 4 },
    ],
    placeableKind: 'sprinkler',
  },
  {
    id: 'craft_feeder',
    itemId: 'animal_feeder',
    quantity: 1,
    name: 'Hay Feeder',
    description: 'Keeps farm animals fed and cheerful daily.',
    ingredients: [
      { itemId: 'wood', quantity: 5 },
      { itemId: 'fiber', quantity: 4 },
    ],
    placeableKind: 'feeder',
  },
  {
    id: 'craft_scarecrow',
    itemId: 'scarecrow',
    quantity: 1,
    name: 'Garden Scarecrow',
    description: 'Cozy patchwork guardian watching your soil beds.',
    ingredients: [
      { itemId: 'wood', quantity: 4 },
      { itemId: 'fiber', quantity: 4 },
    ],
    placeableKind: 'scarecrow',
  },
];

export interface GrinderRecipe {
  id: string;
  name: string;
  description: string;
  inputItemId: string;
  inputQty: number;
  secondaryItemId?: string;
  secondaryQty?: number;
  outputItemId: string;
  outputQty: number;
}

export interface CookingRecipe {
  id: string;
  itemId: string;
  name: string;
  description: string;
  ingredients: { itemId: string; quantity: number }[];
}

export const COOKING_RECIPES: CookingRecipe[] = [
  {
    id: 'cook_carrot_soup',
    itemId: 'carrot_soup',
    name: 'Sunlit Carrot Soup',
    description: 'Simmer crisp carrots and thyme into a comforting golden soup (+80 Energy).',
    ingredients: [
      { itemId: 'carrot', quantity: 2 },
      { itemId: 'milk', quantity: 1 },
    ],
  },
  {
    id: 'cook_berry_tart',
    itemId: 'berry_tart',
    name: 'Berry Hearth Tart',
    description: 'Sweet tart bursting with hedgerow berries and fresh farm eggs (+75 Energy).',
    ingredients: [
      { itemId: 'wild_berry', quantity: 2 },
      { itemId: 'egg', quantity: 1 },
    ],
  },
  {
    id: 'cook_sunflower_salad',
    itemId: 'sunflower_salad',
    name: 'Meadow Blossom Salad',
    description: 'Crisp summer dish tossed with wild flowers and harvest sunflower (+90 Energy).',
    ingredients: [
      { itemId: 'sunflower', quantity: 1 },
      { itemId: 'wild_flower', quantity: 1 },
    ],
  },
  {
    id: 'cook_cocoa',
    itemId: 'cocoa_mug',
    name: 'Spiced Winter Cocoa',
    description: 'Rich hot cocoa spiced with orchard apple & fresh milk (+85 Energy).',
    ingredients: [
      { itemId: 'milk', quantity: 1 },
      { itemId: 'wild_berry', quantity: 1 },
    ],
  },
  {
    id: 'cook_baked_fish',
    itemId: 'baked_fish',
    name: 'Herb-Baked River Fish',
    description: 'Oven-baked catch seasoned with fragrant mountain thyme (+95 Energy).',
    ingredients: [
      { itemId: 'fish_lotus_guppy', quantity: 1 },
      { itemId: 'herb', quantity: 1 },
    ],
  },
];

export const GRINDER_RECIPES: GrinderRecipe[] = [
  {
    id: 'grind_stone',
    name: 'Grind Polished Mortar',
    description: 'Crush raw field stone into fine building mortar.',
    inputItemId: 'stone',
    inputQty: 4,
    outputItemId: 'stone_flour',
    outputQty: 2,
  },
  {
    id: 'grind_iron',
    name: 'Refine Iron Bar',
    description: 'Grind & smelt Mountain Iron Ore with Coal into solid bars.',
    inputItemId: 'iron_ore',
    inputQty: 3,
    secondaryItemId: 'coal',
    secondaryQty: 1,
    outputItemId: 'iron_bar',
    outputQty: 1,
  },
  {
    id: 'grind_quartz',
    name: 'Polish Lotus Gem',
    description: 'Grind rough Echo Quartz into a gleaming pastel gem.',
    inputItemId: 'quartz',
    inputQty: 2,
    outputItemId: 'cut_quartz',
    outputQty: 1,
  },
  {
    id: 'grind_pigment',
    name: 'Grind Watercolor Pigment',
    description: 'Mill wildflowers and berries into rich cottage paint pigment.',
    inputItemId: 'wild_flower',
    inputQty: 2,
    secondaryItemId: 'wild_berry',
    secondaryQty: 1,
    outputItemId: 'meadow_pigment',
    outputQty: 2,
  },
];

export interface FurnitureCatalogEntry {
  kind: InteriorFurnitureKind;
  itemId: string;
  name: string;
  price: number;
}

export const FURNITURE_CATALOG: FurnitureCatalogEntry[] = [
  { kind: 'bed', itemId: 'furn_bed', name: 'Quilted Cottage Bed', price: 180 },
  { kind: 'table', itemId: 'furn_table', name: 'Oak Farmhouse Table', price: 165 },
  { kind: 'chair', itemId: 'furn_chair', name: 'Spindle Wooden Chair', price: 90 },
  { kind: 'wardrobe', itemId: 'furn_wardrobe', name: 'Carved Dress Wardrobe', price: 210 },
  { kind: 'bookshelf', itemId: 'furn_bookshelf', name: 'Story Bookshelf', price: 200 },
  { kind: 'sofa', itemId: 'furn_sofa', name: 'Pastel Cozy Sofa', price: 250 },
  { kind: 'rug', itemId: 'furn_rug', name: 'Braided Sun Rug', price: 120 },
  { kind: 'lamp', itemId: 'furn_lamp', name: 'Amber Shade Lamp', price: 130 },
  { kind: 'retro_radio', itemId: 'furn_radio', name: '1965 Vintage Radio', price: 240 },
  { kind: 'potted_plant', itemId: 'furn_plant', name: 'Potted Fern & Sunflowers', price: 95 },
];

export interface UpgradeDef {
  id: string;
  name: string;
  category: 'house' | 'farm' | 'animals' | 'tools';
  costCoins: number;
  woodCost: number;
  stoneCost: number;
  description: string;
  effectLabel: string;
  isAvailable: (u: FarmUpgrades) => boolean;
  isCompleted: (u: FarmUpgrades) => boolean;
  apply: (u: FarmUpgrades) => FarmUpgrades;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    id: 'up_house_2',
    name: 'Improved Farmhouse',
    category: 'house',
    costCoins: 380,
    woodCost: 12,
    stoneCost: 6,
    description: 'Expands your cottage facade with dormer windows and extra cozy warmth.',
    effectLabel: 'Upgrades cottage exterior & +15 Max Energy',
    isAvailable: (u) => u.houseLevel === 1,
    isCompleted: (u) => u.houseLevel >= 2,
    apply: (u) => ({ ...u, houseLevel: 2 }),
  },
  {
    id: 'up_house_3',
    name: 'Storybook Manor',
    category: 'house',
    costCoins: 860,
    woodCost: 22,
    stoneCost: 14,
    description: 'Grand hand-inked countryside home with flower shutters and deep comfort.',
    effectLabel: 'Deluxe cottage exterior & +25 Max Energy',
    isAvailable: (u) => u.houseLevel === 2,
    isCompleted: (u) => u.houseLevel >= 3,
    apply: (u) => ({ ...u, houseLevel: 3 }),
  },
  {
    id: 'up_coop_1',
    name: 'Cozy Chicken Coop',
    category: 'animals',
    costCoins: 240,
    woodCost: 8,
    stoneCost: 2,
    description: 'Warm cedar shingles welcoming ducks and fluffy rabbits.',
    effectLabel: 'Upgrades coop visuals & raises animal happiness',
    isAvailable: (u) => u.coopLevel < 1,
    isCompleted: (u) => u.coopLevel >= 1,
    apply: (u) => ({ ...u, coopLevel: 1 }),
  },
  {
    id: 'up_barn_1',
    name: 'Storybook Red Barn',
    category: 'animals',
    costCoins: 360,
    woodCost: 12,
    stoneCost: 6,
    description: 'Spacious painted hay barn for cows, goats, sheep, and truffle pigs.',
    effectLabel: 'Unlocks larger pasture barn & daily happiness boost',
    isAvailable: (u) => u.barnLevel < 1,
    isCompleted: (u) => u.barnLevel >= 1,
    apply: (u) => ({ ...u, barnLevel: 1 }),
  },
  {
    id: 'up_greenhouse',
    name: 'Glass Greenhouse',
    category: 'farm',
    costCoins: 460,
    woodCost: 12,
    stoneCost: 10,
    description: 'Grow Summer crops even through Snowy Winter nights!',
    effectLabel: 'Unlocks year-round greenhouse garden plots',
    isAvailable: (u) => !u.greenhouseBuilt,
    isCompleted: (u) => u.greenhouseBuilt,
    apply: (u) => ({ ...u, greenhouseBuilt: true }),
  },
  {
    id: 'up_farm_expand',
    name: 'Expand Farm Plots',
    category: 'farm',
    costCoins: 260,
    woodCost: 6,
    stoneCost: 4,
    description: 'Clear boulders east of the garden to add 15 more fertile soil tiles.',
    effectLabel: '+15 extra farm plots added',
    isAvailable: (u) => u.farmExpansionLevel < 2,
    isCompleted: (u) => u.farmExpansionLevel >= 2,
    apply: (u) => ({ ...u, farmExpansionLevel: 2 }),
  },
  {
    id: 'up_irrigation',
    name: 'Meadow Irrigation',
    category: 'farm',
    costCoins: 360,
    woodCost: 8,
    stoneCost: 10,
    description: 'Automatic gentle water channels keeping every crop watered each morning.',
    effectLabel: 'Auto-waters all planted crops daily',
    isAvailable: (u) => !u.irrigationInstalled,
    isCompleted: (u) => u.irrigationInstalled,
    apply: (u) => ({ ...u, irrigationInstalled: true }),
  },
  {
    id: 'up_soil',
    name: 'Rich Compost Soil',
    category: 'farm',
    costCoins: 220,
    woodCost: 4,
    stoneCost: 4,
    description: 'Boosts harvest quality so crops sell for +25% coins.',
    effectLabel: '+25% crop value permanently',
    isAvailable: (u) => u.soilLevel < 2,
    isCompleted: (u) => u.soilLevel >= 2,
    apply: (u) => ({ ...u, soilLevel: 2 }),
  },
  {
    id: 'up_watering_2',
    name: 'Copper Watering Can',
    category: 'tools',
    costCoins: 180,
    woodCost: 2,
    stoneCost: 4,
    description: 'Waters multiple adjacent tilled plots in one pour.',
    effectLabel: 'Waters cross pattern around target tile',
    isAvailable: (u) => u.wateringCanLevel === 1,
    isCompleted: (u) => u.wateringCanLevel >= 2,
    apply: (u) => ({ ...u, wateringCanLevel: 2 }),
  },
  {
    id: 'up_tools_2',
    name: 'Tempered Axe & Pickaxe',
    category: 'tools',
    costCoins: 260,
    woodCost: 4,
    stoneCost: 8,
    description: 'Chops forest trees and mines mountain boulders twice as fast.',
    effectLabel: '2× mining & tree-chopping power',
    isAvailable: (u) => u.toolLevel === 1,
    isCompleted: (u) => u.toolLevel >= 2,
    apply: (u) => ({ ...u, toolLevel: 2 }),
  },
];

export const WALLPAPERS: { id: FarmUpgrades['wallpaper']; name: string; color: string }[] = [
  { id: 'cream', name: 'Warm Cream Plaster', color: '#f7efe0' },
  { id: 'blossom', name: 'Lotus Blossom', color: '#f2d9de' },
  { id: 'sage', name: 'Cozy Sage', color: '#d7e3cf' },
  { id: 'sky', name: 'Winter Sky', color: '#d6e7f0' },
  { id: 'plaid', name: '1970s Warm Ochre', color: '#edd9ba' },
];

export const FLOORINGS: { id: FarmUpgrades['flooring']; name: string; color: string }[] = [
  { id: 'oak', name: 'Honey Oak', color: '#c4986a' },
  { id: 'checker', name: '1950s Diner Checker', color: '#dfd3bc' },
  { id: 'stone', name: 'Mountain Flagstone', color: '#b5aea3' },
  { id: 'pine', name: 'Sunlit Pine', color: '#d4b27f' },
];
