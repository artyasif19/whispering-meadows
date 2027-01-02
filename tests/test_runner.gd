extends SceneTree

var _ran := false

func _initialize() -> void:
	var main_packed: PackedScene = load("res://scenes/Main.tscn")
	var main_inst: Node = main_packed.instantiate()
	assert(main_inst != null, "Main.tscn must instantiate")
	root.add_child(main_inst)

func _process(_delta: float) -> bool:
	if _ran:
		return true
	_ran = true
	_run_suite()
	return true

func _run_suite() -> void:
	print("=== WHISPERING MEADOWS GODOT 4 TESTS A THROUGH F ===")
	var gs: Node = root.get_node("GameState")
	var gd: Node = root.get_node("GameData")

	# Start fresh farm as Asif in Summer
	gs.start_new_game("Asif", "female", "dog", "Barnaby", "Summer", "story")
	assert(gs.appearance["name"] == "Asif", "Player name must persist")

	# Test A - Farming: till open Farmstead soil -> plant -> water -> advance 2 days -> harvest
	assert(gs.is_tile_tillable(12, 18), "Dynamic Farmstead tile 12,18 must be tillable")
	assert(not gs.is_tile_tillable(34, 22), "River water must not be tillable")
	assert(not gs.plant_seed(12, 18, "seed_sunflower")["ok"], "Cannot plant on untilled ground")

	var t_res: Dictionary = gs.till_tile(12, 18)
	assert(t_res["ok"], "Till soil works")
	assert(not gs.plant_seed(12, 18, "seed_snowdrop")["ok"], "Season check blocks Winter seed in Summer")
	var p_res: Dictionary = gs.plant_seed(12, 18, "seed_sunflower")
	assert(p_res["ok"], "Planting sunflower seed works")
	assert(not gs.harvest_tile(12, 18)["ok"], "Immature crop cannot be harvested")

	assert(gs.water_tile(12, 18)["ok"], "Watering works")
	gs.sleep_to_next_day(false)
	gs.water_tile(12, 18)
	gs.sleep_to_next_day(false)
	var before_sun: int = gs.get_item_count("sunflower")
	var h_res: Dictionary = gs.harvest_tile(12, 18)
	assert(h_res["ok"], "Mature sunflower harvests cleanly")
	assert(gs.get_item_count("sunflower") == before_sun + 1, "Harvest enters inventory")
	print("[PASS] Test A — Farming (hoe, plant, water, grow, harvest, guards)")

	# Test B - NPC Cast & Friendships
	var names := []
	for n in gd.NPCS:
		names.append(n["name"])
	for req in ["Mira", "Rowan", "Elio", "Nora", "Theo"]:
		assert(req in names, "Missing fixed NPC %s" % req)
	gs.talk_to_npc("mira")
	assert(int(gs.friendships["mira"]) > 10, "Talking raises NPC friendship")
	print("[PASS] Test B — NPC Cast & Dialogue/Relationship")

	# Test C - All 6 Enterable Buildings, Bed Sleep, Oak Storage Chest, Kitchen Stove
	var locs := []
	for b in gd.BUILDINGS:
		if b["enter"] != "":
			locs.append(b["enter"])
	for exp_loc in ["farmhouse", "general_store", "bakery", "carpenter", "blacksmith", "mae_cottage"]:
		assert(exp_loc in locs, "Missing enterable interior %s" % exp_loc)

	gs.enter_building("farmhouse", Vector2(11.2, 15.0))
	assert(gs.location == "farmhouse", "Entered farmhouse")
	gs.sleep_to_next_day(true)
	assert(gs.location == "farmhouse", "Sleeping in bed wakes player in farmhouse")

	var w_before: int = gs.get_item_count("wood")
	assert(gs.deposit_to_chest("wood", 2)["ok"], "Deposit to Oak Chest works")
	assert(gs.get_item_count("wood") == w_before - 2)
	assert(gs.withdraw_from_chest("wood", 1)["ok"], "Withdraw from Oak Chest works")

	# Withdraw 2 carrots & 1 milk from starting Oak Chest and cook Carrot Soup
	assert(gs.withdraw_from_chest("carrot", 2)["ok"])
	assert(gs.withdraw_from_chest("milk", 1)["ok"])
	assert(gs.cook_recipe("cook_carrot_soup")["ok"], "Kitchen stove cooking works")
	gs.player["energy"] = 30.0
	assert(gs.eat_item("carrot_soup")["ok"], "Eating cooked food restores energy")
	assert(gs.player["energy"] > 30.0)
	gs.exit_building()
	assert(gs.location == "world", "Exit building returns outdoors")
	print("[PASS] Test C — House & All 6 Interiors (Bed, Chest, Kitchen Stove, Exit)")

	# Test D - Shop Transactions
	var c0: int = int(gs.player["coins"])
	var buy_ok: Dictionary = gs.buy_shop_item("seed_watermelon", 2)
	assert(buy_ok["ok"], "Shop purchase succeeds")
	assert(int(gs.player["coins"]) == c0 - 104, "Exact coin deduction")
	assert(gs.get_item_count("seed_watermelon") == 2)
	gs.player["coins"] = 5
	assert(not gs.buy_shop_item("furn_radio", 1)["ok"], "Insufficient funds blocked")
	print("[PASS] Test D — Shop Purchases & Balance Check")

	# Test E & F - Player Actions, Grinder, Save & Reload Persistence
	gs.player["coins"] = 777
	assert(gs.grind_recipe("grind_iron")["ok"], "Stone Grinder Mill works")
	var test_save := "user://test_verify_save.json"
	assert(gs.save_game(test_save), "Save succeeded")
	gs.player["coins"] = 0
	assert(gs.load_game(test_save), "Load succeeded")
	assert(int(gs.player["coins"]) == 777, "Restored coins intact")
	assert(gs.appearance["name"] == "Asif", "Restored player name intact")
	assert(gs.get_item_count("iron_bar") >= 1, "Restored inventory intact")
	print("[PASS] Tests E & F — Player Tools, Grinder & Save/Load Integrity")
	print("ALL TESTS A-F PASSED CLEANLY!")
	for c in root.get_children():
		if c.name == "Main":
			c.free()
	quit(0)
