extends Node

const SAVE_PATH := "user://whispering_meadows_save_v3.json"

signal state_changed
signal toast_emitted(text: String, tone: String)
signal dialogue_requested(npc_data: Dictionary)
signal shop_requested(shop_type: String)
signal menu_requested(menu_id: String)
signal location_changed(new_location: String)
signal fishing_requested(zone: String)

var screen := "title" # title | creator | playing | paused
var mode := "story" # story | free_exploration
var location := "world" # world | farmhouse | general_store | bakery | carpenter | blacksmith | mae_cottage
var world_tiles := []

var player := {
	"x": 11.2,
	"y": 15.8,
	"facing": "down",
	"coins": 450,
	"energy": 120.0,
	"max_energy": 120.0,
	"zone": "farm",
	"selected_tool_idx": 0,
	"selected_seed_id": "seed_carrot",
}

var return_pos := Vector2(11.2, 15.8)

var appearance := {
	"name": "",
	"gender": "female",
	"skin": "#f4d3ba",
	"hair_color": "#9b6442",
	"shirt_color": "#e59a86",
	"hat": "straw",
}

var pet := {
	"species": "dog",
	"name": "Barnaby",
	"x": 10.4,
	"y": 16.0,
	"affection": 35,
	"petted_today": false,
}

var time_state := {
	"year": 1,
	"day": 1,
	"season": "Summer",
	"hour": 8,
	"minute": 0,
	"weather": "Sunny",
}

var settings := {
	"sfx_vol": 0.85,
	"music_vol": 0.70,
	"muted": false,
	"touch_mode": "auto", # auto | on | off
	"move_style": "joystick", # joystick | dpad
	"show_minimap": true,
	"key_use": KEY_SPACE,
	"key_interact": KEY_E,
	"key_pet": KEY_F,
	"key_inv": KEY_I,
	"key_map": KEY_M,
	"key_quests": KEY_J,
}

var inventory := {}
var storage_chest := {}
var shipping_box := {}
var plots := {} # "x,y": {tilled, watered, crop_id, stage, days_grown, ready}
var trees := [] # {id, species, x, y, hp, max_hp, stump, regrow_days}
var rocks := [] # {id, kind, x, y, hp, max_hp, broken}
var bushes := [] # {id, kind, x, y, harvested}
var grass_nodes := [] # {id, size, x, y, cut}
var torches := [] # {id, x, y, lit, label}
var animals := [] # {id, name, species, x, y, affection, product_ready, product_id}
var friendships := {}
var talked_today := {}
var quests := [
	{"id": "q_harvest", "title": "First Farmstead Harvest", "desc": "Till farm soil, plant seeds, water & harvest 3 crops.", "progress": 0, "goal": 3, "reward": 180, "done": false},
	{"id": "q_friends", "title": "Meet Meadowbrook Neighbors", "desc": "Introduce yourself to 4 villagers (Mira, Rowan, Theo, Elio).", "progress": 0, "goal": 4, "reward": 160, "done": false},
	{"id": "q_torches", "title": "Night Festival Lights", "desc": "Ignite 3 unlit stone braziers with your Fire Torch (slot 8).", "progress": 0, "goal": 3, "reward": 200, "done": false},
]
var upgrades := {"house_level": 1, "greenhouse": false, "furniture": ["bed", "wardrobe", "table", "chair"]}
var stats := {"harvested": 0, "trees": 0, "rocks": 0, "fish": 0, "torches": 0, "cooked": 0}

func _ready() -> void:
	world_tiles = GameData.generate_world_tiles()
	_reset_world_objects()

func start_new_game(farmer_name: String, gender: String, pet_species: String, pet_name: String, start_season: String, game_mode: String) -> void:
	mode = game_mode
	location = "world"
	world_tiles = GameData.generate_world_tiles()
	player = {
		"x": 11.2,
		"y": 15.8,
		"facing": "down",
		"coins": 900 if game_mode == "free_exploration" else 450,
		"energy": 120.0,
		"max_energy": 120.0,
		"zone": "farm",
		"selected_tool_idx": 0,
		"selected_seed_id": "seed_snowdrop" if start_season == "Winter" else "seed_carrot",
	}
	return_pos = Vector2(11.2, 15.8)
	appearance["name"] = farmer_name.strip_edges()
	appearance["gender"] = gender
	pet = {"species": pet_species, "name": pet_name.strip_edges() if pet_name.strip_edges() != "" else "Barnaby", "x": 10.4, "y": 16.0, "affection": 35, "petted_today": false}
	time_state = {"year": 1, "day": 1, "season": start_season, "hour": 8, "minute": 0, "weather": "Snowy" if start_season == "Winter" else "Sunny"}
	inventory = {
		"seed_carrot": 6,
		"seed_sunflower": 4,
		"seed_snowdrop": 4,
		"seed_hearth_radish": 3,
		"wood": 12,
		"stone": 8,
		"coal": 3,
		"iron_ore": 3,
		"quartz": 2,
		"wild_flower": 3,
		"honey_bread": 2,
	}
	storage_chest = {"wood": 10, "stone": 10, "milk": 2, "egg": 2, "carrot": 2}
	shipping_box = {}
	_reset_world_objects()
	friendships = {}
	for n in GameData.NPCS:
		friendships[n["id"]] = 10
	talked_today = {}
	quests[0]["progress"] = 0; quests[0]["done"] = false
	quests[1]["progress"] = 0; quests[1]["done"] = false
	quests[2]["progress"] = 0; quests[2]["done"] = false
	screen = "playing"
	save_game()
	state_changed.emit()

func _reset_world_objects() -> void:
	plots = {}
	for y in range(16, 20):
		for x in range(13, 19):
			var k := "%d,%d" % [x, y]
			var pre_ready := (x == 16 and y == 17)
			plots[k] = {
				"tilled": true,
				"watered": pre_ready,
				"crop_id": "carrot" if pre_ready else "",
				"stage": 3 if pre_ready else 0,
				"days_grown": 2 if pre_ready else 0,
				"ready": pre_ready,
			}

	trees = []
	var tree_coords := [
		["apple", 14.5, 11.2], ["apple", 17.5, 11.5], ["oak", 6.5, 11.0],
		["pine", 5.5, 5.5], ["pine", 10.5, 4.8], ["maple", 15.5, 5.8], ["birch", 21.5, 6.2],
		["willow", 29.0, 29.0], ["winter_spruce", 42.0, 7.0], ["oak", 59.0, 28.0],
	]
	for i in range(tree_coords.size()):
		var td = tree_coords[i]
		trees.append({"id": "t_%d" % i, "species": td[0], "x": td[1], "y": td[2], "hp": 3, "max_hp": 3, "stump": false, "regrow_days": 0})

	rocks = [
		{"id": "r_0", "kind": "stone_big", "x": 42.5, "y": 10.0, "hp": 2, "max_hp": 2, "broken": false},
		{"id": "r_1", "kind": "ore_iron", "x": 45.0, "y": 8.0, "hp": 3, "max_hp": 3, "broken": false},
		{"id": "r_2", "kind": "ore_quartz", "x": 52.0, "y": 7.5, "hp": 3, "max_hp": 3, "broken": false},
		{"id": "r_3", "kind": "stone_small", "x": 15.5, "y": 21.0, "hp": 1, "max_hp": 1, "broken": false},
		{"id": "r_4", "kind": "ore_iron", "x": 56.0, "y": 9.5, "hp": 3, "max_hp": 3, "broken": false},
	]
	bushes = [
		{"id": "b_0", "kind": "berry", "x": 7.5, "y": 14.5, "harvested": false},
		{"id": "b_1", "kind": "flower", "x": 19.5, "y": 21.0, "harvested": false},
		{"id": "b_2", "kind": "berry", "x": 27.5, "y": 25.0, "harvested": false},
		{"id": "b_3", "kind": "flower", "x": 44.5, "y": 35.0, "harvested": false},
	]
	grass_nodes = [
		{"id": "g_0", "size": "tall", "x": 8.5, "y": 18.5, "cut": false},
		{"id": "g_1", "size": "mid", "x": 9.5, "y": 19.5, "cut": false},
		{"id": "g_2", "size": "small", "x": 12.2, "y": 20.5, "cut": false},
		{"id": "g_3", "size": "tall", "x": 21.5, "y": 20.2, "cut": false},
	]
	torches = [
		{"id": "tr_0", "x": 13.0, "y": 15.0, "lit": false, "label": "Farmyard Brazier"},
		{"id": "tr_1", "x": 38.5, "y": 25.5, "lit": false, "label": "Plaza West Brazier"},
		{"id": "tr_2", "x": 47.0, "y": 24.5, "lit": false, "label": "Gazebo Hearth"},
		{"id": "tr_3", "x": 48.0, "y": 13.0, "lit": false, "label": "Quarry Watchfire"},
	]
	animals = [
		{"id": "a_0", "name": "Clover", "species": "cow", "x": 23.5, "y": 16.5, "affection": 40, "product_ready": true, "product_id": "milk"},
		{"id": "a_1", "name": "Pip", "species": "chicken", "x": 19.0, "y": 15.2, "affection": 45, "product_ready": true, "product_id": "egg"},
		{"id": "a_2", "name": "Buttercup", "species": "duck", "x": 22.0, "y": 28.0, "affection": 35, "product_ready": false, "product_id": "egg"},
		{"id": "a_3", "name": "Woolly", "species": "sheep", "x": 25.5, "y": 16.2, "affection": 35, "product_ready": false, "product_id": "milk"},
	]

func get_item_count(id: String) -> int:
	return int(inventory.get(id, 0))

func add_item(bag: Dictionary, id: String, qty: int) -> void:
	if qty <= 0:
		return
	bag[id] = int(bag.get(id, 0)) + qty

func remove_item(bag: Dictionary, id: String, qty: int) -> bool:
	var cur := int(bag.get(id, 0))
	if cur < qty or qty <= 0:
		return false
	if cur == qty:
		bag.erase(id)
	else:
		bag[id] = cur - qty
	return true

func is_tile_tillable(tx: int, ty: int) -> bool:
	var key := "%d,%d" % [tx, ty]
	if plots.has(key):
		return true
	if tx < 3 or tx > 28 or ty < 14 or ty > 27:
		return false
	var t := int(world_tiles[ty][tx])
	if t != GameData.TileId.GRASS and t != GameData.TileId.FLOWER_GRASS and t != GameData.TileId.DIRT:
		return false
	for b in GameData.BUILDINGS:
		if tx >= b["tx"] - 0.3 and tx <= b["tx"] + b["w"] + 0.3 and ty >= b["ty"] - 0.2 and ty <= b["ty"] + b["h"] + 0.4:
			return false
	return true

func till_tile(tx: int, ty: int) -> Dictionary:
	var key := "%d,%d" % [tx, ty]
	if plots.has(key):
		return {"ok": false, "message": "Soil already tilled here."}
	if not is_tile_tillable(tx, ty):
		return {"ok": false, "message": "Step onto open Farmstead grass to till soil!"}
	plots[key] = {"tilled": true, "watered": false, "crop_id": "", "stage": 0, "days_grown": 0, "ready": false}
	player["energy"] = maxf(0.0, float(player["energy"]) - 2.0)
	AudioMgr.play_sfx("sfx_hoe")
	state_changed.emit()
	return {"ok": true, "message": "Tilled rich garden soil!"}

func plant_seed(tx: int, ty: int, seed_id: String) -> Dictionary:
	var key := "%d,%d" % [tx, ty]
	if not plots.has(key) or not plots[key]["tilled"]:
		return {"ok": false, "message": "Till the soil with your Hoe first!"}
	if plots[key]["crop_id"] != "":
		return {"ok": false, "message": "A crop is already planted here."}
	if get_item_count(seed_id) <= 0:
		return {"ok": false, "message": "Out of %s!" % GameData.ITEMS.get(seed_id, {}).get("name", seed_id)}
	var sdef: Dictionary = GameData.ITEMS.get(seed_id, {})
	if sdef.get("cat", "") != "seed":
		return {"ok": false, "message": "Select a seed packet to plant."}
	var crop_id: String = sdef["crop"]
	var cdef: Dictionary = GameData.CROPS[crop_id]
	if not upgrades["greenhouse"] and not (time_state["season"] in cdef["seasons"]):
		return {"ok": false, "message": "%s grows in %s (current: %s)." % [cdef["name"], "/".join(cdef["seasons"]), time_state["season"]]}
	remove_item(inventory, seed_id, 1)
	plots[key]["crop_id"] = crop_id
	plots[key]["stage"] = 0
	plots[key]["days_grown"] = 0
	plots[key]["ready"] = false
	AudioMgr.play_sfx("sfx_plant")
	state_changed.emit()
	return {"ok": true, "message": "Planted %s!" % cdef["name"]}

func water_tile(tx: int, ty: int) -> Dictionary:
	var key := "%d,%d" % [tx, ty]
	if not plots.has(key):
		return {"ok": false, "message": "Use your Hoe to till soil before watering."}
	plots[key]["watered"] = true
	player["energy"] = maxf(0.0, float(player["energy"]) - 1.0)
	AudioMgr.play_sfx("sfx_water")
	state_changed.emit()
	return {"ok": true, "message": "Watered crop soil!"}

func harvest_tile(tx: int, ty: int) -> Dictionary:
	var key := "%d,%d" % [tx, ty]
	if not plots.has(key) or plots[key]["crop_id"] == "":
		return {"ok": false, "message": "Nothing to harvest on this tile."}
	if not plots[key]["ready"]:
		return {"ok": false, "message": "Crop is still growing — water it daily!"}
	var cid: String = plots[key]["crop_id"]
	add_item(inventory, cid, 1)
	plots[key]["crop_id"] = ""
	plots[key]["stage"] = 0
	plots[key]["days_grown"] = 0
	plots[key]["ready"] = false
	stats["harvested"] += 1
	_advance_quest("q_harvest", 1)
	AudioMgr.play_sfx("sfx_harvest")
	state_changed.emit()
	return {"ok": true, "message": "Harvested +1 %s!" % GameData.CROPS[cid]["name"]}

func use_tool_at(tx: int, ty: int) -> Dictionary:
	var tool: String = GameData.TOOL_ORDER[int(player["selected_tool_idx"])]
	var key := "%d,%d" % [tx, ty]
	match tool:
		"hoe":
			return till_tile(tx, ty)
		"seeds":
			return plant_seed(tx, ty, player["selected_seed_id"])
		"watering_can":
			return water_tile(tx, ty)
		"hand":
			if plots.has(key) and plots[key]["ready"]:
				return harvest_tile(tx, ty)
			return interact_near(Vector2(tx + 0.5, ty + 0.5))
		"axe":
			for t in trees:
				if not t["stump"] and Vector2(t["x"], t["y"]).distance_to(Vector2(player["x"], player["y"])) < 2.4:
					t["hp"] -= 1
					AudioMgr.play_sfx("sfx_chop")
					if t["hp"] <= 0:
						t["stump"] = true
						t["regrow_days"] = 2
						add_item(inventory, "wood", 5)
						stats["trees"] += 1
						state_changed.emit()
						return {"ok": true, "message": "Felled %s (+5 Timber Wood)!" % t["species"].capitalize()}
					state_changed.emit()
					return {"ok": true, "message": "Chopped tree..."}
			return {"ok": false, "message": "Stand beside any forest or orchard tree to chop."}
		"pickaxe":
			for r in rocks:
				if not r["broken"] and Vector2(r["x"], r["y"]).distance_to(Vector2(player["x"], player["y"])) < 2.4:
					r["hp"] -= 1
					AudioMgr.play_sfx("sfx_mine")
					if r["hp"] <= 0:
						r["broken"] = true
						add_item(inventory, "stone", 3)
						if r["kind"] == "ore_iron":
							add_item(inventory, "iron_ore", 2)
							add_item(inventory, "coal", 1)
						elif r["kind"] == "ore_quartz":
							add_item(inventory, "quartz", 2)
						stats["rocks"] += 1
						state_changed.emit()
						return {"ok": true, "message": "Mined quarry stone & ore veins!"}
					state_changed.emit()
					return {"ok": true, "message": "Struck rock..."}
			return {"ok": false, "message": "Stand beside quarry stones or boulders to mine."}
		"scythe":
			for g in grass_nodes:
				if not g["cut"] and Vector2(g["x"], g["y"]).distance_to(Vector2(player["x"], player["y"])) < 2.2:
					g["cut"] = true
					add_item(inventory, "fiber", 2)
					AudioMgr.play_sfx("sfx_hoe")
					state_changed.emit()
					return {"ok": true, "message": "Trimmed meadow grass (+2 Fiber)!"}
			return {"ok": false, "message": "Swing Scythe near meadow grass tufts."}
		"torch":
			for tr in torches:
				if Vector2(tr["x"], tr["y"]).distance_to(Vector2(player["x"], player["y"])) < 2.4:
					return light_torch(tr["id"])
			AudioMgr.play_sfx("sfx_fire")
			return {"ok": true, "message": "Fire Torch glowing warmly! Approach a brazier to light it."}
		"fishing_rod":
			var adj_water := false
			for dy in range(-2, 3):
				for dx in range(-2, 3):
					var cx := clampi(tx + dx, 0, GameData.MAP_W - 1)
					var cy := clampi(ty + dy, 0, GameData.MAP_H - 1)
					if int(world_tiles[cy][cx]) in [GameData.TileId.WATER, GameData.TileId.DEEP_WATER]:
						adj_water = true
			if adj_water:
				AudioMgr.play_sfx("sfx_fish_cast")
				fishing_requested.emit(player["zone"])
				return {"ok": true, "message": "Casting into %s..." % GameData.ZONE_NAMES.get(player["zone"], "Water")}
			return {"ok": false, "message": "Stand beside the Lotus Pond, River, or Lake to fish!"}
	return {"ok": false, "message": ""}

func light_torch(torch_id: String) -> Dictionary:
	for tr in torches:
		if tr["id"] == torch_id:
			if tr["lit"]:
				return {"ok": true, "message": "%s is already burning brightly!" % tr["label"]}
			tr["lit"] = true
			stats["torches"] += 1
			_advance_quest("q_torches", 1)
			AudioMgr.play_sfx("sfx_fire")
			state_changed.emit()
			return {"ok": true, "message": "Lit %s with your Fire Torch!" % tr["label"]}
	return {"ok": false, "message": "Torch not found."}

func interact_near(world_tile_pos: Vector2) -> Dictionary:
	var p := Vector2(player["x"], player["y"])
	# 1. Enter any building door
	for b in GameData.BUILDINGS:
		if b["enter"] != "" and Vector2(b["door_x"], b["door_y"]).distance_to(p) < 2.2:
			enter_building(b["enter"], Vector2(b["door_x"], b["door_y"] + 0.8))
			return {"ok": true, "message": "Entered %s!" % b["name"]}

	# 2. NPC talk
	var is_night := int(time_state["hour"]) >= 18 or int(time_state["hour"]) < 6
	for n in GameData.NPCS:
		var np := Vector2(n["night_x"] if is_night else n["x"], n["night_y"] if is_night else n["y"])
		if np.distance_to(p) < 2.3:
			talk_to_npc(n["id"])
			return {"ok": true, "message": "Talking to %s" % n["name"]}

	# 3. Harvest ready crop
	var pkey := "%d,%d" % [int(floor(world_tile_pos.x)), int(floor(world_tile_pos.y))]
	if plots.has(pkey) and plots[pkey]["ready"]:
		return harvest_tile(int(floor(world_tile_pos.x)), int(floor(world_tile_pos.y)))

	# 4. Bushes
	for bsh in bushes:
		if not bsh["harvested"] and Vector2(bsh["x"], bsh["y"]).distance_to(p) < 2.0:
			bsh["harvested"] = true
			var drop := "wild_berry" if bsh["kind"] == "berry" else "wild_flower"
			add_item(inventory, drop, 2)
			AudioMgr.play_sfx("sfx_harvest")
			state_changed.emit()
			return {"ok": true, "message": "Gathered +2 %s!" % GameData.ITEMS[drop]["name"]}

	# 5. Farm animals
	for a in animals:
		if Vector2(a["x"], a["y"]).distance_to(p) < 2.0:
			return interact_animal(a["id"])

	# 6. Stone Grinder Mill
	if Vector2(49.4, 12.4).distance_to(p) < 2.5:
		menu_requested.emit("grinder")
		return {"ok": true, "message": "Opened Stone Grinder Mill"}

	# 7. Torches
	for tr in torches:
		if not tr["lit"] and Vector2(tr["x"], tr["y"]).distance_to(p) < 2.1:
			return light_torch(tr["id"])

	return {"ok": false, "message": "Nothing within reach right here."}

func interact_animal(animal_id: String) -> Dictionary:
	for a in animals:
		if a["id"] == animal_id:
			a["affection"] = mini(100, int(a["affection"]) + 8)
			AudioMgr.play_sfx("sfx_pet")
			if a["product_ready"]:
				a["product_ready"] = false
				add_item(inventory, a["product_id"], 1)
				state_changed.emit()
				return {"ok": true, "message": "Gathered %s from %s!" % [GameData.ITEMS[a["product_id"]]["name"], a["name"]]}
			state_changed.emit()
			return {"ok": true, "message": "Petted %s!" % a["name"]}
	return {"ok": false, "message": ""}

func pet_companion() -> Dictionary:
	if not pet["petted_today"]:
		pet["petted_today"] = true
		pet["affection"] = mini(100, int(pet["affection"]) + 10)
	AudioMgr.play_sfx("sfx_pet")
	state_changed.emit()
	return {"ok": true, "message": "%s wags happily!" % pet["name"]}

func talk_to_npc(npc_id: String) -> void:
	for n in GameData.NPCS:
		if n["id"] == npc_id:
			if not talked_today.has(npc_id):
				talked_today[npc_id] = true
				friendships[npc_id] = mini(100, int(friendships.get(npc_id, 10)) + 8)
				_advance_quest("q_friends", 1)
			AudioMgr.play_sfx("sfx_ui")
			dialogue_requested.emit(n)
			state_changed.emit()
			return

func enter_building(loc_id: String, outdoor_return: Vector2) -> void:
	if location == "world":
		return_pos = outdoor_return
	location = loc_id
	AudioMgr.play_sfx("sfx_door")
	location_changed.emit(location)
	state_changed.emit()

func exit_building() -> void:
	location = "world"
	player["x"] = return_pos.x
	player["y"] = return_pos.y
	player["facing"] = "down"
	AudioMgr.play_sfx("sfx_door")
	location_changed.emit("world")
	state_changed.emit()

func deposit_to_chest(item_id: String, qty := 1) -> Dictionary:
	var n := mini(qty, get_item_count(item_id))
	if n <= 0:
		return {"ok": false, "message": "Not enough in Backpack."}
	remove_item(inventory, item_id, n)
	add_item(storage_chest, item_id, n)
	AudioMgr.play_sfx("sfx_ui")
	state_changed.emit()
	return {"ok": true, "message": "Stored %dx %s in Oak Chest." % [n, GameData.ITEMS[item_id]["name"]]}

func withdraw_from_chest(item_id: String, qty := 1) -> Dictionary:
	var n := mini(qty, int(storage_chest.get(item_id, 0)))
	if n <= 0:
		return {"ok": false, "message": "None in Chest."}
	remove_item(storage_chest, item_id, n)
	add_item(inventory, item_id, n)
	AudioMgr.play_sfx("sfx_ui")
	state_changed.emit()
	return {"ok": true, "message": "Took %dx %s to Backpack." % [n, GameData.ITEMS[item_id]["name"]]}

func cook_recipe(recipe_id: String) -> Dictionary:
	for rec in GameData.COOKING_RECIPES:
		if rec["id"] == recipe_id:
			for ing_id in rec["ingredients"]:
				if get_item_count(ing_id) < int(rec["ingredients"][ing_id]):
					return {"ok": false, "message": "Missing %s to cook %s!" % [GameData.ITEMS[ing_id]["name"], rec["name"]]}
			for ing_id in rec["ingredients"]:
				remove_item(inventory, ing_id, int(rec["ingredients"][ing_id]))
			add_item(inventory, rec["item"], 1)
			stats["cooked"] += 1
			AudioMgr.play_sfx("sfx_cook")
			state_changed.emit()
			return {"ok": true, "message": "Cooked %s on your Farmhouse Stove!" % rec["name"]}
	return {"ok": false, "message": "Recipe not found."}

func eat_item(item_id: String) -> Dictionary:
	var def: Dictionary = GameData.ITEMS.get(item_id, {})
	var gain := int(def.get("energy", 0))
	if gain <= 0 or get_item_count(item_id) <= 0:
		return {"ok": false, "message": "Cannot eat that item."}
	remove_item(inventory, item_id, 1)
	player["energy"] = minf(float(player["max_energy"]), float(player["energy"]) + gain)
	AudioMgr.play_sfx("sfx_pet")
	state_changed.emit()
	return {"ok": true, "message": "Ate %s (+%d Energy)!" % [def["name"], gain]}

func grind_recipe(recipe_id: String) -> Dictionary:
	for rec in GameData.GRINDER_RECIPES:
		if rec["id"] == recipe_id:
			for ing_id in rec["in"]:
				if get_item_count(ing_id) < int(rec["in"][ing_id]):
					return {"ok": false, "message": "Need more %s." % GameData.ITEMS[ing_id]["name"]}
			for ing_id in rec["in"]:
				remove_item(inventory, ing_id, int(rec["in"][ing_id]))
			add_item(inventory, rec["out"], int(rec["out_qty"]))
			AudioMgr.play_sfx("sfx_grind")
			state_changed.emit()
			return {"ok": true, "message": "Ground +%d %s!" % [rec["out_qty"], GameData.ITEMS[rec["out"]]["name"]]}
	return {"ok": false, "message": ""}

func buy_shop_item(item_id: String, qty := 1) -> Dictionary:
	var def: Dictionary = GameData.ITEMS.get(item_id, {})
	var price := int(def.get("buy", 0)) * qty
	if price <= 0:
		return {"ok": false, "message": "Not for sale."}
	if int(player["coins"]) < price:
		return {"ok": false, "message": "Need %d coins!" % price}
	player["coins"] = int(player["coins"]) - price
	add_item(inventory, item_id, qty)
	AudioMgr.play_sfx("sfx_coin")
	state_changed.emit()
	return {"ok": true, "message": "Bought %dx %s (-%d coins)!" % [qty, def["name"], price]}

func sell_item(item_id: String, qty := 1) -> Dictionary:
	var def: Dictionary = GameData.ITEMS.get(item_id, {})
	var n := mini(qty, get_item_count(item_id))
	if n <= 0 or int(def.get("sell", 0)) <= 0:
		return {"ok": false, "message": "Cannot sell item."}
	var earned := int(def["sell"]) * n
	remove_item(inventory, item_id, n)
	player["coins"] = int(player["coins"]) + earned
	AudioMgr.play_sfx("sfx_coin")
	state_changed.emit()
	return {"ok": true, "message": "Sold %dx %s (+%d coins)!" % [n, def["name"], earned]}

func sleep_to_next_day(wake_in_farmhouse := false) -> Dictionary:
	time_state["day"] = int(time_state["day"]) + 1
	if int(time_state["day"]) > 10:
		time_state["day"] = 1
		if time_state["season"] == "Summer":
			time_state["season"] = "Winter"
		else:
			time_state["season"] = "Summer"
			time_state["year"] = int(time_state["year"]) + 1
	time_state["hour"] = 7
	time_state["minute"] = 0
	var is_winter: bool = time_state["season"] == "Winter"
	var weathers := ["Snowy", "Cloudy", "Windy", "Sunny"] if is_winter else ["Sunny", "Windy", "Rain", "Cloudy"]
	time_state["weather"] = weathers[(int(time_state["day"]) + int(time_state["year"])) % weathers.size()]

	# Advance crop growth for watered/rainy plots
	var rain_water: bool = time_state["weather"] in ["Rain", "Snowy"]
	for k in plots.keys():
		var pl: Dictionary = plots[k]
		if pl["crop_id"] != "" and (pl["watered"] or rain_water):
			var cdef: Dictionary = GameData.CROPS[pl["crop_id"]]
			pl["days_grown"] = int(pl["days_grown"]) + 1
			var gdays := int(cdef["growth_days"])
			pl["stage"] = mini(3, int(floor(float(pl["days_grown"]) / float(gdays) * 3.0)))
			if int(pl["days_grown"]) >= gdays:
				pl["ready"] = true
				pl["stage"] = 3
		pl["watered"] = rain_water

	# Regrow stumps & animal products & bushes
	for t in trees:
		if t["stump"]:
			t["regrow_days"] = int(t["regrow_days"]) - 1
			if int(t["regrow_days"]) <= 0:
				t["stump"] = false
				t["hp"] = t["max_hp"]
	for bsh in bushes:
		bsh["harvested"] = false
	for g in grass_nodes:
		g["cut"] = false
	for a in animals:
		a["product_ready"] = true

	pet["petted_today"] = false
	talked_today = {}
	player["energy"] = float(player["max_energy"])
	location = "farmhouse" if wake_in_farmhouse else "world"
	AudioMgr.play_sfx("sfx_sleep")
	save_game()
	location_changed.emit(location)
	state_changed.emit()
	return {"ok": true, "message": "Good morning! %s Day %d · %s" % [time_state["season"], time_state["day"], time_state["weather"]]}

func _advance_quest(qid: String, delta: int) -> void:
	for q in quests:
		if q["id"] == qid and not q["done"]:
			q["progress"] = mini(int(q["goal"]), int(q["progress"]) + delta)
			if int(q["progress"]) >= int(q["goal"]):
				q["done"] = true
				player["coins"] = int(player["coins"]) + int(q["reward"])
				toast_emitted.emit("Quest Completed: %s (+%d coins)!" % [q["title"], q["reward"]], "reward")

func save_game(custom_path := SAVE_PATH) -> bool:
	var payload := {
		"version": 3,
		"mode": mode,
		"location": location,
		"player": player,
		"return_pos": [return_pos.x, return_pos.y],
		"appearance": appearance,
		"pet": pet,
		"time_state": time_state,
		"settings": settings,
		"inventory": inventory,
		"storage_chest": storage_chest,
		"plots": plots,
		"trees": trees,
		"rocks": rocks,
		"bushes": bushes,
		"grass_nodes": grass_nodes,
		"torches": torches,
		"animals": animals,
		"friendships": friendships,
		"quests": quests,
		"upgrades": upgrades,
		"stats": stats,
	}
	var f := FileAccess.open(custom_path, FileAccess.WRITE)
	if f == null:
		return false
	f.store_string(JSON.stringify(payload))
	f.close()
	return true

func has_save(custom_path := SAVE_PATH) -> bool:
	return FileAccess.file_exists(custom_path)

func load_game(custom_path := SAVE_PATH) -> bool:
	if not FileAccess.file_exists(custom_path):
		return false
	var f := FileAccess.open(custom_path, FileAccess.READ)
	if f == null:
		return false
	var parsed = JSON.parse_string(f.get_as_text())
	f.close()
	if typeof(parsed) != TYPE_DICTIONARY or int(parsed.get("version", 0)) < 3:
		return false
	mode = parsed.get("mode", "story")
	location = parsed.get("location", "world")
	player = parsed.get("player", player)
	var rp: Array = parsed.get("return_pos", [11.2, 15.8])
	return_pos = Vector2(float(rp[0]), float(rp[1]))
	appearance = parsed.get("appearance", appearance)
	pet = parsed.get("pet", pet)
	time_state = parsed.get("time_state", time_state)
	settings = parsed.get("settings", settings)
	inventory = parsed.get("inventory", inventory)
	storage_chest = parsed.get("storage_chest", storage_chest)
	plots = parsed.get("plots", plots)
	trees = parsed.get("trees", trees)
	rocks = parsed.get("rocks", rocks)
	bushes = parsed.get("bushes", bushes)
	grass_nodes = parsed.get("grass_nodes", grass_nodes)
	torches = parsed.get("torches", torches)
	animals = parsed.get("animals", animals)
	friendships = parsed.get("friendships", friendships)
	quests = parsed.get("quests", quests)
	upgrades = parsed.get("upgrades", upgrades)
	stats = parsed.get("stats", stats)
	screen = "playing"
	location_changed.emit(location)
	state_changed.emit()
	return true
