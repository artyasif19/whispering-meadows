import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_KEYBINDINGS,
  formatKeyCode,
  normalizeWorldSettings,
  remapKeyBinding,
} from './controls';
import {
  SAVE_VERSION,
  advanceToNextDay,
  buyShopItem,
  buyUpgrade,
  calculateShippingValue,
  chopTree,
  craftRecipe,
  createNewGameState,
  cutGrassNode,
  eatFood,
  getDefaultAppearance,
  getItemCount,
  grindRecipe,
  harvestBush,
  harvestPlot,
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
