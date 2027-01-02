extends Node2D

const MOVE_SPEED := 265.0
const RUN_MULT := 1.48

var virtual_move := Vector2.ZERO
var virtual_run := false
var input_blocked := false

var _tex_terrain: Texture2D
var _tex_crops: Texture2D
var _tex_player_f: Texture2D
var _tex_player_m: Texture2D
var _tex_npcs: Texture2D
var _tex_trees: Texture2D
var _tex_props: Texture2D
var _tex_animals: Texture2D
var _tex_buildings: Texture2D
var _tex_furniture: Texture2D
var _interior_bgs := {}

var _world_layer: Node2D
var _ground_node: Node2D
var _ysort_node: Node2D
var _overlay_node: Node2D
var _interior_layer: Node2D
var _canvas_mod: CanvasModulate
var _camera: Camera2D

var _player_node: Node2D
var _player_sprite: Sprite2D
var _player_name_lbl: Label

var _hover_tile := Vector2i(11, 16)
var _walk_anim_t := 0.0
var _swing_timer := 0.0
var _game_clock_acc := 0.0
var _weather_particles := []
var _clouds := []
var _vehicles := [
	{"kind": 0, "x": 8.0, "y": 22.8, "dir": 1, "speed": 4.2},
	{"kind": 1, "x": 46.0, "y": 22.9, "dir": -1, "speed": 3.4},
	{"kind": 2, "x": 24.0, "y": 22.7, "dir": 1, "speed": 5.0},
	{"kind": 3, "x": 54.0, "y": 22.8, "dir": -1, "speed": 2.3},
]
var _interior_player_pos := Vector2(640.0, 620.0)

var _dynamic_nodes := {}

func _ready() -> void:
	_load_textures()
	_build_scene_tree()
	_init_fx()
	GameState.state_changed.connect(_on_state_changed)
	GameState.location_changed.connect(_on_location_changed)
	_on_location_changed(GameState.location)
	_rebuild_dynamic_entities()

func _load_textures() -> void:
	_tex_terrain = load("res://assets/tiles/terrain_atlas.png")
	_tex_crops = load("res://assets/sprites/crops_atlas.png")
	_tex_player_f = load("res://assets/sprites/player_female_sheet.png")
	_tex_player_m = load("res://assets/sprites/player_male_sheet.png")
	_tex_npcs = load("res://assets/sprites/npcs_sheet.png")
	_tex_trees = load("res://assets/sprites/trees_sheet.png")
	_tex_props = load("res://assets/sprites/props_nature.png")
	_tex_animals = load("res://assets/sprites/animals_vehicles.png")
	_tex_buildings = load("res://assets/sprites/buildings_sheet.png")
	_tex_furniture = load("res://assets/interiors/furniture_atlas.png")
	for k in GameData.INTERIORS.keys():
		_interior_bgs[k] = load(GameData.INTERIORS[k]["bg"])

func _build_scene_tree() -> void:
	_canvas_mod = CanvasModulate.new()
	add_child(_canvas_mod)

	_world_layer = Node2D.new()
	add_child(_world_layer)

	_ground_node = WorldGroundDrawer.new(self)
	_world_layer.add_child(_ground_node)

	_ysort_node = Node2D.new()
	_ysort_node.y_sort_enabled = true
	_world_layer.add_child(_ysort_node)

	_overlay_node = WorldFxDrawer.new(self)
	_overlay_node.z_index = 200
	_world_layer.add_child(_overlay_node)

	_interior_layer = InteriorRoomDrawer.new(self)
	_interior_layer.visible = false
	add_child(_interior_layer)

	_player_node = Node2D.new()
	_player_sprite = Sprite2D.new()
	_player_sprite.centered = true
	_player_sprite.offset = Vector2(0, -48)
	_player_sprite.region_enabled = true
	_player_sprite.region_rect = Rect2(0, 0, 128, 128)
	_player_node.add_child(_player_sprite)

	_player_name_lbl = Label.new()
	_player_name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_player_name_lbl.position = Vector2(-60, -118)
	_player_name_lbl.size = Vector2(120, 20)
	_player_name_lbl.add_theme_font_size_override("font_size", 13)
	_player_name_lbl.add_theme_color_override("font_color", Color("#342720"))
	_player_name_lbl.add_theme_color_override("font_outline_color", Color("#fffaf0"))
	_player_name_lbl.add_theme_constant_override("outline_size", 4)
	_player_node.add_child(_player_name_lbl)

	_camera = Camera2D.new()
	_camera.zoom = Vector2(1.0, 1.0)
	_camera.position_smoothing_enabled = true
	_camera.position_smoothing_speed = 9.0
	_player_node.add_child(_camera)

func _init_fx() -> void:
	for i in range(60):
		_weather_particles.append({"x": randf() * 1920.0, "y": randf() * 1080.0, "sp": randf_range(0.7, 1.3)})
	for i in range(7):
		_clouds.append({"x": randf() * GameData.MAP_W * GameData.TILE_PX, "y": 240.0 + i * 540.0, "w": 360.0 + (i % 3) * 120.0})

func _on_location_changed(loc: String) -> void:
	if loc == "world":
		_world_layer.visible = true
		_interior_layer.visible = false
		if _player_node.get_parent() != _ysort_node:
			if _player_node.get_parent() != null:
				_player_node.get_parent().remove_child(_player_node)
			_ysort_node.add_child(_player_node)
		_player_node.position = Vector2(GameState.player["x"] * GameData.TILE_PX, GameState.player["y"] * GameData.TILE_PX)
		_camera.limit_left = 0
		_camera.limit_top = 0
		_camera.limit_right = GameData.MAP_W * GameData.TILE_PX
		_camera.limit_bottom = GameData.MAP_H * GameData.TILE_PX
	else:
		_world_layer.visible = false
		_interior_layer.visible = true
		if _player_node.get_parent() != _interior_layer:
			if _player_node.get_parent() != null:
				_player_node.get_parent().remove_child(_player_node)
			_interior_layer.add_child(_player_node)
		_interior_player_pos = GameData.INTERIORS[loc]["spawn"]
		_player_node.position = _interior_player_pos
		_camera.limit_left = 0
		_camera.limit_top = 0
		_camera.limit_right = 1280
		_camera.limit_bottom = 768
		_interior_layer.queue_redraw()
	_rebuild_dynamic_entities()

func _on_state_changed() -> void:
	_rebuild_dynamic_entities()
	_ground_node.queue_redraw()
	_interior_layer.queue_redraw()

func _rebuild_dynamic_entities() -> void:
	for k in _dynamic_nodes.keys():
		if is_instance_valid(_dynamic_nodes[k]):
			_dynamic_nodes[k].queue_free()
	_dynamic_nodes.clear()

	if GameState.location != "world":
		return

	# Buildings (anchored at front floor bottom -> accurate Y sorting, zero running under roofs!)
	for b in GameData.BUILDINGS:
		var sp := Sprite2D.new()
		sp.texture = _tex_buildings
		sp.region_enabled = true
		var cw := 192 if b["atlas_row"] == 2 else 384
		var ch := 256 if b["atlas_row"] == 2 else 384
		sp.region_rect = Rect2(b["atlas_col"] * cw, b["atlas_row"] * 384, cw, ch)
		var world_w: float = float(b["w"]) * GameData.TILE_PX
		var sc: float = world_w / float(cw)
		sp.scale = Vector2(sc, sc)
		sp.centered = true
		sp.offset = Vector2(0, -ch * 0.45)
		sp.position = Vector2((float(b["tx"]) + float(b["w"]) * 0.5) * GameData.TILE_PX, (float(b["ty"]) + float(b["h"])) * GameData.TILE_PX)
		_ysort_node.add_child(sp)
		_dynamic_nodes["bld_" + b["id"]] = sp

	# Trees
	for t in GameState.trees:
		var sp := Sprite2D.new()
		sp.texture = _tex_trees
		sp.region_enabled = true
		var col_map := {"oak": 0, "pine": 1, "apple": 2, "maple": 3, "birch": 4, "willow": 5, "winter_spruce": 6}
		var col: int = 7 if t["stump"] else (6 if GameState.time_state["season"] == "Winter" and t["species"] == "pine" else int(col_map.get(t["species"], 0)))
		sp.region_rect = Rect2(col * 192, 0, 192, 256)
		sp.centered = true
		sp.offset = Vector2(0, -112)
		sp.position = Vector2(float(t["x"]) * GameData.TILE_PX, float(t["y"]) * GameData.TILE_PX)
		_ysort_node.add_child(sp)
		_dynamic_nodes["tr_" + t["id"]] = sp

	# Rocks, Bushes, Grass, Torches
	for r in GameState.rocks:
		if r["broken"]:
			continue
		var col_r := 0 if r["kind"] == "stone_small" else 1 if r["kind"] == "stone_big" else 3 if r["kind"] == "ore_iron" else 4
		_add_prop_sprite("rk_" + r["id"], col_r, 1, Vector2(r["x"], r["y"]))
	for bsh in GameState.bushes:
		if not bsh["harvested"]:
			_add_prop_sprite("bh_" + bsh["id"], 0 if bsh["kind"] == "berry" else 1, 0, Vector2(bsh["x"], bsh["y"]))
	for g in GameState.grass_nodes:
		if not g["cut"]:
			var gc := 6 if g["size"] == "tall" else 5 if g["size"] == "mid" else 4
			_add_prop_sprite("gr_" + g["id"], gc, 0, Vector2(g["x"], g["y"]))
	for tr in GameState.torches:
		_add_prop_sprite("tch_" + tr["id"], 6 if tr["lit"] else 5, 1, Vector2(tr["x"], tr["y"]))

	# Farm Animals & Pet
	var a_cols := {"cow": 2, "chicken": 3, "duck": 4, "sheep": 5}
	for a in GameState.animals:
		_add_animal_sprite("an_" + a["id"], int(a_cols.get(a["species"], 2)), Vector2(a["x"], a["y"]), a["name"])
	_add_animal_sprite("pet_comp", 0 if GameState.pet["species"] == "dog" else 1, Vector2(GameState.pet["x"], GameState.pet["y"]), GameState.pet["name"])

	# Fixed NPCs + Name Tags
	var is_night := int(GameState.time_state["hour"]) >= 18 or int(GameState.time_state["hour"]) < 6
	for n in GameData.NPCS:
		var npos := Vector2(n["night_x"] if is_night else n["x"], n["night_y"] if is_night else n["y"])
		var holder := Node2D.new()
		holder.position = npos * GameData.TILE_PX
		var sp := Sprite2D.new()
		sp.texture = _tex_npcs
		sp.region_enabled = true
		sp.region_rect = Rect2(0, int(n["idx"]) * 128, 128, 128)
		sp.offset = Vector2(0, -48)
		holder.add_child(sp)
		var lbl := Label.new()
		lbl.text = n["name"]
		lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lbl.position = Vector2(-60, -116)
		lbl.size = Vector2(120, 20)
		lbl.add_theme_font_size_override("font_size", 12)
		lbl.add_theme_color_override("font_color", Color("#342720"))
		lbl.add_theme_color_override("font_outline_color", Color("#fffaf0"))
		lbl.add_theme_constant_override("outline_size", 3)
		holder.add_child(lbl)
		_ysort_node.add_child(holder)
		_dynamic_nodes["npc_" + n["id"]] = holder

func _add_prop_sprite(key: String, col: int, row: int, tile_pos: Vector2) -> void:
	var sp := Sprite2D.new()
	sp.texture = _tex_props
	sp.region_enabled = true
	sp.region_rect = Rect2(col * 128, row * 128, 128, 128)
	sp.offset = Vector2(0, -40)
	sp.position = tile_pos * GameData.TILE_PX
	_ysort_node.add_child(sp)
	_dynamic_nodes[key] = sp

func _add_animal_sprite(key: String, col: int, tile_pos: Vector2, label_text: String) -> void:
	var holder := Node2D.new()
	holder.position = tile_pos * GameData.TILE_PX
	var sp := Sprite2D.new()
	sp.texture = _tex_animals
	sp.region_enabled = true
	sp.region_rect = Rect2(col * 128, 0, 128, 128)
	sp.offset = Vector2(0, -42)
	holder.add_child(sp)
	var lbl := Label.new()
	lbl.text = label_text
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.position = Vector2(-48, -96)
	lbl.size = Vector2(96, 18)
	lbl.add_theme_font_size_override("font_size", 11)
	lbl.add_theme_color_override("font_color", Color("#4a392f"))
	lbl.add_theme_color_override("font_outline_color", Color("#fffaf0"))
	lbl.add_theme_constant_override("outline_size", 3)
	holder.add_child(lbl)
	_ysort_node.add_child(holder)
	_dynamic_nodes[key] = holder

func _physics_process(delta: float) -> void:
	if GameState.screen != "playing":
		return

	# Advance clock (~10 game minutes every 4.5 seconds)
	_game_clock_acc += delta
	if _game_clock_acc >= 4.5:
		_game_clock_acc = 0.0
		GameState.time_state["minute"] = int(GameState.time_state["minute"]) + 10
		if int(GameState.time_state["minute"]) >= 60:
			GameState.time_state["minute"] = 0
			GameState.time_state["hour"] = (int(GameState.time_state["hour"]) + 1) % 24
			GameState.state_changed.emit()

	# Ambient lighting / Cozy Grove clouds / vehicles
	_update_atmosphere(delta)
	_overlay_node.queue_redraw()

	if _swing_timer > 0.0:
		_swing_timer = maxf(0.0, _swing_timer - delta)

	if input_blocked:
		return

	var mv := virtual_move
	if mv.length() < 0.15:
		mv = Vector2(
			Input.get_action_strength("ui_right") - Input.get_action_strength("ui_left") + (1.0 if Input.is_key_pressed(KEY_D) else 0.0) - (1.0 if Input.is_key_pressed(KEY_A) else 0.0),
			Input.get_action_strength("ui_down") - Input.get_action_strength("ui_up") + (1.0 if Input.is_key_pressed(KEY_S) else 0.0) - (1.0 if Input.is_key_pressed(KEY_W) else 0.0)
		)
	var running := virtual_run or Input.is_key_pressed(KEY_SHIFT)

	if mv.length() > 0.1:
		mv = mv.normalized()
		if absf(mv.x) > absf(mv.y):
			GameState.player["facing"] = "right" if mv.x > 0 else "left"
		else:
			GameState.player["facing"] = "down" if mv.y > 0 else "up"
		_walk_anim_t += delta * (9.0 if running else 6.0)
		var step := mv * MOVE_SPEED * (RUN_MULT if running else 1.0) * delta
		if GameState.location == "world":
			_move_world_player(step)
		else:
			_move_interior_player(step)
	else:
		_walk_anim_t = 0.0

	_update_player_sprite()

func _move_world_player(step: Vector2) -> void:
	var cur := Vector2(GameState.player["x"] * GameData.TILE_PX, GameState.player["y"] * GameData.TILE_PX)
	var nx := Vector2(cur.x + step.x, cur.y)
	if _can_stand_world(nx):
		cur.x = nx.x
	var ny := Vector2(cur.x, cur.y + step.y)
	if _can_stand_world(ny):
		cur.y = ny.y

	cur.x = clampf(cur.x, 36.0, GameData.MAP_W * GameData.TILE_PX - 36.0)
	cur.y = clampf(cur.y, 48.0, GameData.MAP_H * GameData.TILE_PX - 36.0)
	GameState.player["x"] = cur.x / GameData.TILE_PX
	GameState.player["y"] = cur.y / GameData.TILE_PX
	GameState.player["zone"] = GameData.get_zone_at(int(GameState.player["x"]), int(GameState.player["y"]))
	_player_node.position = cur

	# Pet gently follows player
	var pet_p := Vector2(GameState.pet["x"], GameState.pet["y"])
	var p_tile := Vector2(GameState.player["x"], GameState.player["y"])
	if pet_p.distance_to(p_tile) > 1.4:
		pet_p = pet_p.lerp(p_tile + Vector2(-0.75, 0.25), 0.04)
		GameState.pet["x"] = pet_p.x
		GameState.pet["y"] = pet_p.y
		if _dynamic_nodes.has("pet_comp") and is_instance_valid(_dynamic_nodes["pet_comp"]):
			_dynamic_nodes["pet_comp"].position = pet_p * GameData.TILE_PX

func _can_stand_world(px_pos: Vector2) -> bool:
	var tx := int(px_pos.x / GameData.TILE_PX)
	var ty := int(px_pos.y / GameData.TILE_PX)
	if tx < 0 or tx >= GameData.MAP_W or ty < 0 or ty >= GameData.MAP_H:
		return false
	var t := int(GameState.world_tiles[ty][tx])
	if t in [GameData.TileId.WATER, GameData.TileId.DEEP_WATER, GameData.TileId.CLIFF]:
		return false
	# Lower-wall solid building footprints (prevents walking inside/through buildings or trees!)
	var p_t := px_pos / GameData.TILE_PX
	for b in GameData.BUILDINGS:
		if p_t.x >= b["tx"] + 0.35 and p_t.x <= b["tx"] + b["w"] - 0.35 and p_t.y >= b["ty"] + b["h"] * 0.42 and p_t.y <= b["ty"] + b["h"] - 0.08:
			return false
	for tr in GameState.trees:
		if not tr["stump"] and Vector2(tr["x"], tr["y"]).distance_to(p_t) < 0.42:
			return false
	for rk in GameState.rocks:
		if not rk["broken"] and Vector2(rk["x"], rk["y"]).distance_to(p_t) < 0.45:
			return false
	return true

func _move_interior_player(step: Vector2) -> void:
	var next_p := _interior_player_pos + step
	next_p.x = clampf(next_p.x, 82.0, 1198.0)
	next_p.y = clampf(next_p.y, 215.0, 725.0)
	_interior_player_pos = next_p
	_player_node.position = _interior_player_pos
	var exit_r: Rect2 = GameData.INTERIORS[GameState.location]["exit_rect"]
	if exit_r.has_point(_interior_player_pos) and Input.is_key_pressed(KEY_S):
		GameState.exit_building()

func _update_player_sprite() -> void:
	_player_sprite.texture = _tex_player_m if GameState.appearance["gender"] == "male" else _tex_player_f
	_player_name_lbl.text = GameState.appearance["name"]
	var row_map := {"down": 0, "up": 1, "left": 2, "right": 3}
	var row: int = int(row_map.get(GameState.player["facing"], 0))
	var col: int = 4 if _swing_timer > 0.1 else 5 if _swing_timer > 0.0 else (int(_walk_anim_t) % 4 if _walk_anim_t > 0.0 else 0)
	_player_sprite.region_rect = Rect2(col * 128, row * 128, 128, 128)

func _update_atmosphere(delta: float) -> void:
	var h := int(GameState.time_state["hour"])
	var c := Color(1, 1, 1, 1)
	if GameState.location != "world":
		c = Color(0.98, 0.94, 0.89, 1)
	elif h >= 20 or h < 5:
		c = Color(0.48, 0.56, 0.78, 1)
	elif h >= 17:
		c = Color(0.96, 0.78, 0.66, 1)
	elif h < 7:
		c = Color(0.92, 0.86, 0.92, 1)
	elif GameState.time_state["season"] == "Winter":
		c = Color(0.92, 0.96, 1.0, 1)
	_canvas_mod.color = _canvas_mod.color.lerp(c, minf(1.0, delta * 3.0))

	for cl in _clouds:
		cl["x"] = fposmod(float(cl["x"]) + delta * 18.0, float(GameData.MAP_W * GameData.TILE_PX + 500))

	for v in _vehicles:
		v["x"] += float(v["dir"]) * float(v["speed"]) * delta
		if float(v["x"]) > GameData.MAP_W - 2:
			v["dir"] = -1
		elif float(v["x"]) < 2:
			v["dir"] = 1

func _unhandled_input(event: InputEvent) -> void:
	if GameState.screen != "playing" or input_blocked:
		return

	if event is InputEventMouseMotion:
		if GameState.location == "world":
			var wp := get_global_mouse_position()
			_hover_tile = Vector2i(int(floor(wp.x / GameData.TILE_PX)), int(floor(wp.y / GameData.TILE_PX)))

	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_LEFT:
			if GameState.location == "world":
				var wp := get_global_mouse_position()
				var tx := int(floor(wp.x / GameData.TILE_PX))
				var ty := int(floor(wp.y / GameData.TILE_PX))
				if Vector2(tx + 0.5, ty + 0.5).distance_to(Vector2(GameState.player["x"], GameState.player["y"])) <= 2.6:
					trigger_tool_at(tx, ty)
				else:
					trigger_tool_at(_faced_tile().x, _faced_tile().y)
			else:
				_trigger_interior_interact(get_global_mouse_position())
		elif event.button_index == MOUSE_BUTTON_RIGHT:
			trigger_interact()

	if event is InputEventKey and event.pressed and not event.echo:
		var kev: InputEventKey = event
		var kc: int = int(kev.keycode)
		if kc == int(GameState.settings["key_use"]):
			trigger_tool_at(_faced_tile().x, _faced_tile().y)
		elif kc == int(GameState.settings["key_interact"]):
			trigger_interact()
		elif kc == int(GameState.settings["key_pet"]):
			var res := GameState.pet_companion()
			GameState.toast_emitted.emit(res["message"], "success")

func _faced_tile() -> Vector2i:
	var px := float(GameState.player["x"])
	var py := float(GameState.player["y"])
	var f: String = GameState.player["facing"]
	var d := Vector2(1, 0) if f == "right" else Vector2(-1, 0) if f == "left" else Vector2(0, -1) if f == "up" else Vector2(0, 1)
	return Vector2i(int(floor(px + d.x * 0.85)), int(floor(py + d.y * 0.85)))

func trigger_tool_at(tx: int, ty: int) -> void:
	if GameState.location != "world":
		trigger_interact()
		return
	_swing_timer = 0.22
	var tool: String = GameData.TOOL_ORDER[int(GameState.player["selected_tool_idx"])]
	var ft := Vector2i(tx, ty)
	var foot := Vector2i(int(floor(GameState.player["x"])), int(floor(GameState.player["y"])))
	if tool in ["hoe", "seeds", "watering_can"] and not GameState.plots.has("%d,%d" % [ft.x, ft.y]) and not GameState.is_tile_tillable(ft.x, ft.y):
		if GameState.plots.has("%d,%d" % [foot.x, foot.y]) or GameState.is_tile_tillable(foot.x, foot.y):
			ft = foot
	var res := GameState.use_tool_at(ft.x, ft.y)
	if res.get("message", "") != "":
		GameState.toast_emitted.emit(res["message"], "reward" if res.get("ok", false) else "info")

func trigger_interact() -> void:
	if GameState.location != "world":
		_trigger_interior_interact(_interior_player_pos)
		return
	var ft := _faced_tile()
	var res := GameState.interact_near(Vector2(ft.x + 0.5, ft.y + 0.5))
	if res.get("message", "") != "":
		GameState.toast_emitted.emit(res["message"], "success" if res.get("ok", false) else "info")

func _trigger_interior_interact(ref_pos: Vector2) -> void:
	var room: Dictionary = GameData.INTERIORS[GameState.location]
	if room["exit_rect"].has_point(_interior_player_pos) or room["exit_rect"].has_point(ref_pos):
		GameState.exit_building()
		return
	var best_hs := {}
	var best_d := 190.0
	for hs in room["hotspots"]:
		var d: float = minf(ref_pos.distance_to(hs["pos"]), _interior_player_pos.distance_to(hs["pos"]))
		if d < best_d:
			best_d = d
			best_hs = hs
	if best_hs.is_empty():
		return
	var act: String = best_hs["action"]
	if act == "sleep":
		var res := GameState.sleep_to_next_day(true)
		GameState.toast_emitted.emit(res["message"], "reward")
	elif act == "radio":
		AudioMgr.play_sfx("sfx_harvest")
		GameState.toast_emitted.emit("1965 Walnut Radio plays a cozy acoustic tune!", "reward")
	elif act.begins_with("menu:"):
		GameState.menu_requested.emit(act.substr(5))
	elif act.begins_with("shop:"):
		GameState.shop_requested.emit(act.substr(5))
	elif act.begins_with("talk:"):
		GameState.talk_to_npc(act.substr(5))

func get_context_prompt() -> String:
	if GameState.location != "world":
		var room: Dictionary = GameData.INTERIORS[GameState.location]
		if room["exit_rect"].has_point(_interior_player_pos):
			return "Exit to Valley (E / S)"
		for hs in room["hotspots"]:
			if _interior_player_pos.distance_to(hs["pos"]) < 140.0:
				return "%s (E)" % hs["label"]
		return room["title"]

	var p := Vector2(GameState.player["x"], GameState.player["y"])
	for b in GameData.BUILDINGS:
		if b["enter"] != "" and Vector2(b["door_x"], b["door_y"]).distance_to(p) < 2.2:
			return "Enter %s (E)" % b["name"]
	var is_night := int(GameState.time_state["hour"]) >= 18 or int(GameState.time_state["hour"]) < 6
	for n in GameData.NPCS:
		var np := Vector2(n["night_x"] if is_night else n["x"], n["night_y"] if is_night else n["y"])
		if np.distance_to(p) < 2.3:
			return "Talk to %s (E)" % n["name"]
	return ""

# --- Helpers for drawing ground, crops, vehicles, weather & interior room ---
class WorldGroundDrawer extends Node2D:
	var owner_view
	func _init(ov) -> void:
		owner_view = ov
	func _draw() -> void:
		var tex: Texture2D = owner_view._tex_terrain
		var crop_tex: Texture2D = owner_view._tex_crops
		var is_winter: bool = GameState.time_state["season"] == "Winter"
		var tp: int = GameData.TILE_PX
		for y in range(GameData.MAP_H):
			for x in range(GameData.MAP_W):
				var tid: int = int(GameState.world_tiles[y][x])
				if is_winter and (tid == GameData.TileId.GRASS or tid == GameData.TileId.FLOWER_GRASS):
					tid = GameData.TileId.WINTER_SNOW
				var col := tid % 8
				var row := int(tid / 8)
				draw_texture_rect_region(tex, Rect2(x * tp, y * tp, tp, tp), Rect2(col * 128, row * 128, 128, 128))
		# Draw tilled/watered farm plots & 4-stage crops
		for k in GameState.plots.keys():
			var parts := str(k).split(",")
			var px := int(parts[0])
			var py := int(parts[1])
			var pl: Dictionary = GameState.plots[k]
			var soil_id := GameData.TileId.WATERED if pl["watered"] else GameData.TileId.TILLED
			draw_texture_rect_region(tex, Rect2(px * tp, py * tp, tp, tp), Rect2(soil_id * 128, 0, 128, 128))
			if pl["crop_id"] != "":
				var cdef: Dictionary = GameData.CROPS[pl["crop_id"]]
				draw_texture_rect_region(crop_tex, Rect2(px * tp, py * tp - 16, tp, tp), Rect2(int(pl["stage"]) * 128, int(cdef["row"]) * 128, 128, 128))
				if pl["ready"]:
					draw_circle(Vector2((px + 0.8) * tp, (py + 0.25) * tp), 6.0, Color("#ffe47a"))

class WorldFxDrawer extends Node2D:
	var owner_view
	func _init(ov) -> void:
		owner_view = ov
	func _draw() -> void:
		var tp: int = GameData.TILE_PX
		var vtex: Texture2D = owner_view._tex_animals
		var is_night := int(GameState.time_state["hour"]) >= 18 or int(GameState.time_state["hour"]) < 6
		# Hover tile highlight
		var ht: Vector2i = owner_view._hover_tile
		draw_rect(Rect2(ht.x * tp, ht.y * tp, tp, tp), Color(1, 0.96, 0.65, 0.22), true)
		draw_rect(Rect2(ht.x * tp, ht.y * tp, tp, tp), Color(0.2, 0.15, 0.12, 0.55), false, 3.0)

		# Retro 1950s-1980s Vehicles along Country Road
		for v in owner_view._vehicles:
			var col := int(v["kind"]) + (0 if int(v["dir"]) > 0 else 4)
			var vp := Vector2(float(v["x"]) * tp - 52.0, float(v["y"]) * tp - 72.0)
			draw_texture_rect_region(vtex, Rect2(vp, Vector2(104, 104)), Rect2(col * 128, 128, 128, 128))
			if is_night:
				var hx := vp.x + (96.0 if int(v["dir"]) > 0 else 8.0)
				draw_circle(Vector2(hx, vp.y + 66.0), 22.0, Color(1.0, 0.92, 0.55, 0.35))

		# Cozy Grove thin drifting clouds
		for cl in owner_view._clouds:
			draw_rect(Rect2(float(cl["x"]), float(cl["y"]), float(cl["w"]), 36.0), Color(1, 0.99, 0.95, 0.18), true)

		# Lit torches & night colorful festival lantern halos
		if is_night:
			for tr in GameState.torches:
				if tr["lit"]:
					draw_circle(Vector2(float(tr["x"]) * tp, float(tr["y"]) * tp - 24), 76.0, Color(1.0, 0.72, 0.35, 0.22))
			for lx in [42.0, 44.5, 47.0, 49.5]:
				draw_circle(Vector2(lx * tp, 26.5 * tp), 62.0, Color(0.45, 0.85, 0.72, 0.18))

class InteriorRoomDrawer extends Node2D:
	var owner_view
	func _init(ov) -> void:
		owner_view = ov
	func _draw() -> void:
		var loc: String = GameState.location
		if loc == "world" or not owner_view._interior_bgs.has(loc):
			return
		var bg: Texture2D = owner_view._interior_bgs[loc]
		draw_texture(bg, Vector2.ZERO)
		var room: Dictionary = GameData.INTERIORS[loc]
		var ftex: Texture2D = owner_view._tex_furniture
		if loc == "farmhouse":
			# Draw Bed, Chest, Stove, Wardrobe, Radio icons clearly inside Farmhouse
			draw_texture_rect_region(ftex, Rect2(160, 240, 120, 120), Rect2(0, 0, 128, 128)) # Bed
			draw_texture_rect_region(ftex, Rect2(580, 175, 120, 120), Rect2(5 * 128, 128, 128, 128)) # Stove
			draw_texture_rect_region(ftex, Rect2(980, 250, 120, 120), Rect2(4 * 128, 128, 128, 128)) # Oak Chest
			draw_texture_rect_region(ftex, Rect2(160, 450, 120, 120), Rect2(3 * 128, 0, 128, 128)) # Wardrobe
			draw_texture_rect_region(ftex, Rect2(980, 450, 120, 120), Rect2(2 * 128, 128, 128, 128)) # 1965 Radio
		elif room.has("npc_idx"):
			draw_texture_rect_region(owner_view._tex_npcs, Rect2(576, 176, 128, 128), Rect2(0, int(room["npc_idx"]) * 128, 128, 128))
		# Hotspot subtle golden interaction rings
		for hs in room["hotspots"]:
			draw_circle(hs["pos"], 22.0, Color(1.0, 0.92, 0.55, 0.28))
