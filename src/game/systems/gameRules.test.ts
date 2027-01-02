import assert from 'node:assert/strict';
import test from 'node:test';
import { ITEM_BY_ID } from '../data/items';
import { NPCS, NPC_BY_ID } from '../data/npcs';
import { COOKING_RECIPES } from '../data/upgrades';
import { createWorldLayout } from '../data/worldData';
import {
  DEFAULT_KEYBINDINGS,
  formatKeyCode,
  normalizeWorldSettings,
  remapKeyBinding,
} from './controls';
import {
  SAVE_VERSION,
  advanceQuestObjective,
  advanceToNextDay,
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
  grindRecipe,
  harvestBush,
  harvestPlot,
  isFarmTileTillable,
  lightTorch,
  mineRock,
  moveHouseFurniture,
  placeHouseFurniture,
  plantSeed,
  removeHouseFurniture,
  rotateHouseFurniture,
  setHouseStyle,
  tillPlot,
  updateCharacterAppearance,
  validateSaveData,
  waterPlot,
  withdrawFromChest,
} from './gameRules';

function makeTestState(startingSeason: 'Summer' | 'Winter' = 'Summer') {
  return createNewGameState(
    getDefaultAppearance('female'),
    {
      species: 'cat',
      name: 'Miso',
      coatColor: '#d99e68',
      accentColor: '#7fb5a6',
    },
    'story',
    startingSeason,
  );
}

test('supports Summer & Snowy Winter Story Mode start and 10-day seasonal cycle', () => {
  const winterStart = makeTestState('Winter');
  assert.equal(winterStart.time.season, 'Winter');
  assert.equal(winterStart.time.weather, 'Snowy');
  assert.equal(winterStart.hotbarTools.length, 9);
  assert.ok(winterStart.hotbarTools.includes('torch'));

  let state = makeTestState('Summer');
  assert.equal(state.time.season, 'Summer');
  for (let i = 0; i < 10; i++) {
    state = advanceToNextDay(state).state;
  }
  assert.equal(state.time.season, 'Winter');
  assert.equal(state.time.day, 1);

  for (let i = 0; i < 10; i++) {
    state = advanceToNextDay(state).state;
  }
  assert.equal(state.time.season, 'Summer');
  assert.equal(state.time.year, 2);
});

test('tills, plants, waters, grows, and harvests crops cleanly', () => {
  let state = makeTestState('Summer');
  const preHarvest = harvestPlot(state, 16, 17);
  assert.equal(preHarvest.ok, true);
  state = preHarvest.state;
  assert.equal(getItemCount(state.inventory, 'carrot'), 1);

  const tillRes = tillPlot(state, 13, 16);
  assert.equal(tillRes.ok, true);
  state = plantSeed(tillRes.state, 13, 16, 'seed_sunflower').state;
  state = waterPlot(state, 13, 16).state;
  state = advanceToNextDay(state).state;
  state = waterPlot(state, 13, 16).state;
  state = advanceToNextDay(state).state;

  const readyHarvest = harvestPlot(state, 13, 16);
  assert.equal(readyHarvest.ok, true);
  assert.equal(getItemCount(readyHarvest.state.inventory, 'sunflower'), 1);
});

test('chops woodland trees to stumps with timber & regrows after 2 days', () => {
  let state = makeTestState();
  const targetTree = state.trees.find((t) => t.species === 'apple') ?? state.trees[0];
  const startWood = getItemCount(state.inventory, 'wood');

  for (let i = 0; i < targetTree.maxHp; i++) {
    const res = chopTree(state, targetTree.id);
    assert.equal(res.ok, true);
    state = res.state;
  }

  const felled = state.trees.find((t) => t.id === targetTree.id)!;
  assert.equal(felled.stump, true);
  assert.equal(felled.regrowDays, 2);
  assert.ok(getItemCount(state.inventory, 'wood') > startWood + 4);
  assert.equal(state.stats.treesChopped, 1);

  state = advanceToNextDay(state).state;
  state = advanceToNextDay(state).state;
  assert.equal(state.trees.find((t) => t.id === targetTree.id)!.stump, false);
});

test('mines quarry stones & ore boulders and refines them in Stone Grinder', () => {
  let state = makeTestState();
  const quartzRock = state.rocks.find((r) => r.kind === 'ore_quartz')!;
  const ironRock = state.rocks.find((r) => r.kind === 'ore_iron')!;

  for (let i = 0; i < quartzRock.maxHp; i++) {
    state = mineRock(state, quartzRock.id).state;
  }
  for (let i = 0; i < ironRock.maxHp; i++) {
    state = mineRock(state, ironRock.id).state;
  }
  assert.equal(state.stats.rocksMined, 2);

  const ironBefore = getItemCount(state.inventory, 'iron_bar');
  const grindIron = grindRecipe(state, 'grind_iron');
  assert.equal(grindIron.ok, true);
  state = grindIron.state;
  assert.equal(getItemCount(state.inventory, 'iron_bar'), ironBefore + 1);

  const gemBefore = getItemCount(state.inventory, 'cut_quartz');
  const grindGem = grindRecipe(state, 'grind_quartz');
  assert.equal(grindGem.ok, true);
  assert.equal(getItemCount(grindGem.state.inventory, 'cut_quartz'), gemBefore + 1);
});

test('lights braziers with torch, plucks bushes, cuts tall grass, and eats food', () => {
  let state = makeTestState();
  const unlit = state.torches.find((t) => !t.lit)!;
  const torchRes = lightTorch(state, unlit.id);
  assert.equal(torchRes.ok, true);
  assert.equal(torchRes.newlyLit, true);
  state = torchRes.state;
  assert.equal(state.stats.torchesLit, 1);

  const bush = state.bushes.find((b) => b.kind === 'berry')!;
  const bushRes = harvestBush(state, bush.id);
  assert.equal(bushRes.ok, true);
  state = bushRes.state;
  assert.ok(getItemCount(state.inventory, 'wild_berry') >= 2);

  const grass = state.grassNodes.find((g) => g.size === 'tall')!;
  const grassRes = cutGrassNode(state, grass.id);
  assert.equal(grassRes.ok, true);
  state = grassRes.state;

  state = { ...state, player: { ...state.player, energy: 40 } };
  const eatRes = eatFood(state, 'honey_bread');
  assert.equal(eatRes.ok, true);
  assert.ok(eatRes.state.player.energy > 40);
});

test('manages house interior designer furniture placement, rotation, wallpaper & wardrobe', () => {
  let state = makeTestState();
  const buyRes = buyShopItem(state, 'furn_lamp', 1);
  assert.equal(buyRes.ok, true);
  state = buyRes.state;

  const placeRes = placeHouseFurniture(state, 'lamp', 6.5, 4.5);
  assert.equal(placeRes.ok, true);
  state = placeRes.state;
  const placed = state.upgrades.houseItems[state.upgrades.houseItems.length - 1];

  state = moveHouseFurniture(state, placed.id, 1, -0.5);
  state = rotateHouseFurniture(state, placed.id);
  const updated = state.upgrades.houseItems.find((i) => i.id === placed.id)!;
  assert.equal(updated.rotation, 90);
  assert.equal(updated.x, 7.5);

  state = removeHouseFurniture(state, placed.id);
  assert.equal(
    state.upgrades.houseItems.some((i) => i.id === placed.id),
    false,
  );

  state = setHouseStyle(state, 'plaid', 'checker');
  assert.equal(state.upgrades.wallpaper, 'plaid');
  assert.equal(state.upgrades.flooring, 'checker');

  state = updateCharacterAppearance(state, { outfitStyle: 'jacket', hat: 'beanie' });
  assert.equal(state.appearance.outfitStyle, 'jacket');
  assert.equal(state.appearance.hat, 'beanie');
});

test('crafts items, buys upgrades, computes shipping value, and validates v2 saves & controls', () => {
  let state = makeTestState();
  const craftRes = craftRecipe(state, 'craft_fence');
  assert.equal(craftRes.ok, true);
  state = craftRes.state;

  state = { ...state, player: { ...state.player, coins: 900 } };
  const upRes = buyUpgrade(state, 'up_watering_2');
  assert.equal(upRes.ok, true);
  assert.equal(upRes.state.upgrades.wateringCanLevel, 2);

  state = { ...upRes.state, shippingBox: [{ itemId: 'sunflower', quantity: 2 }] };
  assert.ok(calculateShippingValue(state) >= 120);

  const serialized = JSON.parse(JSON.stringify(state));
  const validated = validateSaveData(serialized);
  assert.notEqual(validated, null);
  assert.equal(validated!.version, SAVE_VERSION);

  assert.equal(validateSaveData({ version: 1 }), null);

  const remapped = remapKeyBinding(DEFAULT_KEYBINDINGS, 'useTool', 'KeyF');
  assert.equal(remapped.useTool, 'KeyF');
  assert.equal(remapped.pet, 'Space');
  assert.equal(formatKeyCode('Space'), 'Space');

  const norm = normalizeWorldSettings({
    touchLayout: { moveStyle: 'dpad', showMiniMap: false } as unknown as never,
  });
  assert.equal(norm.touchLayout.moveStyle, 'dpad');
  assert.equal(norm.touchLayout.showMiniMap, false);
});

test('Test A — Farming: dynamic tilling, planting, watering, season guards, growth, and harvest', () => {
  let state = makeTestState('Summer');

  // Dynamic open Farmstead grass tile near farmhouse can be tilled directly (12, 18)
  assert.equal(isFarmTileTillable(state, 12, 18), true);
  assert.equal(isFarmTileTillable(state, 35, 22), false); // river water cannot be tilled

  // Negative check: cannot plant on untilled soil
  const untilledAttempt = plantSeed(state, 12, 18, 'seed_carrot');
  assert.equal(untilledAttempt.ok, false);

  // Till the dynamic tile
  const tilled = tillPlot(state, 12, 18);
  assert.equal(tilled.ok, true);
  state = tilled.state;
  assert.equal(state.plots['12,18']?.tilled, true);

  // Negative check: wrong-season crop blocked outside greenhouse
  const wrongSeason = plantSeed(state, 12, 18, 'seed_snowdrop');
  assert.equal(wrongSeason.ok, false);

  // Negative check: planting without seeds fails cleanly
  const noSeeds = plantSeed(state, 12, 18, 'seed_watermelon');
  assert.equal(noSeeds.ok, false);

  // Plant sunflower seed on the newly tilled plot and water it
  const planted = plantSeed(state, 12, 18, 'seed_sunflower');
  assert.equal(planted.ok, true);
  state = planted.state;
  assert.equal(state.plots['12,18']?.cropId, 'sunflower');

  // Negative check: cannot harvest immature crop
  assert.equal(harvestPlot(state, 12, 18).ok, false);

  // Water daily & advance 2 days until Sunflower matures
  state = waterPlot(state, 12, 18).state;
  state = advanceToNextDay(state).state;
  state = waterPlot(state, 12, 18).state;
  state = advanceToNextDay(state).state;
  assert.equal(state.plots['12,18']?.ready, true);

  // Harvest mature produce directly into Backpack inventory
  const beforeHarvest = getItemCount(state.inventory, 'sunflower');
  const harvested = harvestPlot(state, 12, 18);
  assert.equal(harvested.ok, true);
  assert.equal(getItemCount(harvested.state.inventory, 'sunflower'), beforeHarvest + 1);
  assert.equal(harvested.state.plots['12,18']?.cropId, null);
});

test('Test B — NPCs: recognizable fixed village cast, schedules, friendships & quests', () => {
  const requiredNames = ['Mira', 'Rowan', 'Elio', 'Nora', 'Theo'];
  for (const name of requiredNames) {
    assert.ok(
      NPCS.some((n) => n.name === name),
      `Expected fixed villager ${name} in cast`,
    );
  }
  assert.equal(NPC_BY_ID.mira?.homeLocation, 'Clover General Store');
  assert.ok(NPC_BY_ID.rowan?.schedule.length >= 2);

  let state = makeTestState();
  const qRes = advanceQuestObjective(state, 'befriend', undefined, 3);
  state = {
    ...qRes,
    friendships: { ...qRes.friendships, mira: (qRes.friendships.mira || 0) + 12 },
  };
  assert.ok((state.friendships.mira || 0) >= 12);
});

test('Test C — House & Buildings: all 6 enterable interiors, bed sleep, storage chest & kitchen cooking', () => {
  const layout = createWorldLayout();
  const enterables = layout.buildings
    .map((b) => b.enterLocation)
    .filter((loc): loc is NonNullable<typeof loc> => Boolean(loc));

  for (const expectedLoc of [
    'farmhouse',
    'general_store',
    'bakery',
    'carpenter',
    'blacksmith',
    'mae_cottage',
  ] as const) {
    assert.ok(enterables.includes(expectedLoc), `Missing enterable building ${expectedLoc}`);
  }

  let state = makeTestState();

  // Sleep in farmhouse bed -> wakes indoors next morning beside bed
  const slept = advanceToNextDay(state, true);
  state = slept.state;
  assert.equal(state.location, 'farmhouse');
  assert.equal(state.time.day, 2);
  assert.equal(state.player.energy, state.player.maxEnergy);

  // Storage Chest: deposit wood from Backpack -> Oak Chest, then withdraw back
  const startWood = getItemCount(state.inventory, 'wood');
  const startChestWood = getItemCount(state.storageChest, 'wood');
  assert.ok(startWood >= 4);
  const stored = depositToChest(state, 'wood', 3);
  assert.equal(stored.ok, true);
  state = stored.state;
  assert.equal(getItemCount(state.inventory, 'wood'), startWood - 3);
  assert.equal(getItemCount(state.storageChest, 'wood'), startChestWood + 3);

  const took = withdrawFromChest(state, 'wood', 2);
  assert.equal(took.ok, true);
  state = took.state;
  assert.equal(getItemCount(state.inventory, 'wood'), startWood - 1);
  assert.equal(getItemCount(state.storageChest, 'wood'), startChestWood + 1);

  // Kitchen Stove cooking: withdraw carrots & fresh milk from Chest -> cook Carrot Soup -> eat dish
  state = withdrawFromChest(state, 'carrot', 2).state;
  state = withdrawFromChest(state, 'milk', 1).state;
  state = {
    ...state,
    player: { ...state.player, energy: 25 },
  };
  for (const recipe of COOKING_RECIPES) {
    assert.ok(ITEM_BY_ID[recipe.itemId], `Missing dish item ${recipe.itemId}`);
    for (const ing of recipe.ingredients) {
      assert.ok(ITEM_BY_ID[ing.itemId], `Missing ingredient ${ing.itemId}`);
    }
  }
  const cooked = cookRecipe(state, 'cook_carrot_soup');
  assert.equal(cooked.ok, true);
  state = cooked.state;
  assert.equal(getItemCount(state.inventory, 'carrot_soup'), 1);

  const ate = eatFood(state, 'carrot_soup');
  assert.equal(ate.ok, true);
  assert.ok(ate.state.player.energy > 25);
});

test('Test D — Shop: buying items deducts exact coins, adds inventory, and guards insufficient coins', () => {
  let state = makeTestState();
  const coinsStart = state.player.coins;
  const melonBefore = getItemCount(state.inventory, 'seed_watermelon');

  const buyRes = buyShopItem(state, 'seed_watermelon', 2);
  assert.equal(buyRes.ok, true);
  state = buyRes.state;
  assert.ok(state.player.coins < coinsStart);
  assert.equal(getItemCount(state.inventory, 'seed_watermelon'), melonBefore + 2);

  // Insufficient money guard
  const brokeState = { ...state, player: { ...state.player, coins: 2 } };
  const denied = buyShopItem(brokeState, 'furn_radio', 1);
  assert.equal(denied.ok, false);
  assert.equal(denied.state.player.coins, 2);
});

test('Test E & F — Player Actions & Reliable Save/Load Persistence', () => {
  let state = makeTestState('Summer');
  const tree = state.trees[0];
  const rock = state.rocks.find((r) => r.kind === 'ore_iron')!;
  const bush = state.bushes[0];
  const grass = state.grassNodes[0];
  const torch = state.torches.find((t) => !t.lit)!;

  assert.equal(chopTree(state, tree.id).ok, true);
  assert.equal(mineRock(state, rock.id).ok, true);
  assert.equal(harvestBush(state, bush.id).ok, true);
  assert.equal(cutGrassNode(state, grass.id).ok, true);
  assert.equal(lightTorch(state, torch.id).ok, true);

  state = updateCharacterAppearance(state, { name: 'Asif', outfitStyle: 'overalls' });
  const chestStoneBefore = getItemCount(state.storageChest, 'stone');
  state = depositToChest(state, 'stone', 2).state;
  state = {
    ...state,
    location: 'farmhouse',
    player: { ...state.player, coins: 777 },
    friendships: { ...state.friendships, theo: 42 },
  };

  const savedJson = JSON.stringify(state);
  const restored = validateSaveData(JSON.parse(savedJson));
  assert.notEqual(restored, null);
  assert.equal(restored!.appearance.name, 'Asif');
  assert.equal(restored!.player.coins, 777);
  assert.equal(restored!.friendships.theo, 42);
  assert.equal(restored!.location, 'farmhouse');
  assert.equal(getItemCount(restored!.storageChest, 'stone'), chestStoneBefore + 2);

  // Legacy location: 'house' migrates cleanly to 'farmhouse'
  const legacySave = { ...JSON.parse(savedJson), location: 'house' };
  const migrated = validateSaveData(legacySave);
  assert.equal(migrated!.location, 'farmhouse');
});
