extends Control

signal clicked

const MINI_W := 168.0
const MINI_H := 126.0

func _ready() -> void:
	custom_minimum_size = Vector2(MINI_W, MINI_H)
	size = Vector2(MINI_W, MINI_H)
	mouse_filter = Control.MOUSE_FILTER_STOP
	GameState.state_changed.connect(queue_redraw)

func _process(_delta: float) -> void:
	if visible and GameState.screen == "playing":
		queue_redraw()

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		clicked.emit()
		accept_event()

func _draw() -> void:
	draw_rect(Rect2(0, 0, MINI_W, MINI_H), Color("#342720"), false, 3.0)
	var is_winter: bool = GameState.time_state["season"] == "Winter"
	draw_rect(Rect2(2, 2, MINI_W - 4, MINI_H - 4), Color("#e6eef4") if is_winter else Color("#ebd8a6"), true)

	var sx: float = (MINI_W - 4.0) / float(GameData.MAP_W)
	var sy: float = (MINI_H - 4.0) / float(GameData.MAP_H)

	for y in range(GameData.MAP_H):
		for x in range(GameData.MAP_W):
			var t := int(GameState.world_tiles[y][x])
			var c := Color.TRANSPARENT
			if t in [GameData.TileId.WATER, GameData.TileId.DEEP_WATER]:
				c = Color("#6aaac0")
			elif t == GameData.TileId.BRIDGE:
				c = Color("#b88652")
			elif t == GameData.TileId.ROAD:
				c = Color("#d8c3a5")
			elif t in [GameData.TileId.PATH, GameData.TileId.COBBLE]:
				c = Color("#e8d4ad")
			elif t == GameData.TileId.FOREST_FLOOR:
				c = Color("#bdd2d9") if is_winter else Color("#8db074")
			elif t in [GameData.TileId.MOUNTAIN_FLOOR, GameData.TileId.CLIFF]:
				c = Color("#cfd7e2") if is_winter else Color("#b8ae99")
			if c.a > 0.0:
				draw_rect(Rect2(2 + x * sx, 2 + y * sy, sx + 0.5, sy + 0.5), c, true)

	# Buildings
	for b in GameData.BUILDINGS:
		var bc := Color("#df7d6e") if b["id"] == "farmhouse" else Color("#67bfa4") if b["enter"] != "" else Color("#9c7858")
		draw_rect(Rect2(2 + float(b["tx"]) * sx, 2 + float(b["ty"]) * sy, maxf(3.0, float(b["w"]) * sx), maxf(3.0, float(b["h"]) * sy)), bc, true)

	# NPCs
	var is_night := int(GameState.time_state["hour"]) >= 18 or int(GameState.time_state["hour"]) < 6
	for n in GameData.NPCS:
		var nx := float(n["night_x"] if is_night else n["x"])
		var ny := float(n["night_y"] if is_night else n["y"])
		draw_circle(Vector2(2 + nx * sx, 2 + ny * sy), 2.0, Color("#5cb398") if not n["id"].begins_with("kid_") else Color("#f5cc64"))

	# Player pulse beacon (tracks indoor building when indoors)
	var px := float(GameState.player["x"])
	var py := float(GameState.player["y"])
	if GameState.location != "world":
		for b in GameData.BUILDINGS:
			if b["enter"] == GameState.location:
				px = float(b["door_x"])
				py = float(b["door_y"])
				break
	var bp := Vector2(2 + px * sx, 2 + py * sy)
	draw_circle(bp, 4.2, Color("#fffaf0"))
	draw_circle(bp, 3.0, Color("#e55c4c"))
