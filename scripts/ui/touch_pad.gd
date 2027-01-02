extends Control

signal move_changed(vec: Vector2)

var _pointer_idx := -1
var _vec := Vector2.ZERO
const RADIUS := 58.0

func _ready() -> void:
	custom_minimum_size = Vector2(148, 148)
	size = Vector2(148, 148)
	mouse_filter = Control.MOUSE_FILTER_STOP

func _gui_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		if event.pressed and _pointer_idx == -1:
			_pointer_idx = event.index
			_update_knob(event.position)
			accept_event()
		elif not event.pressed and event.index == _pointer_idx:
			_reset_knob()
			accept_event()
	elif event is InputEventScreenDrag:
		if event.index == _pointer_idx:
			_update_knob(event.position)
			accept_event()
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			_pointer_idx = 99
			_update_knob(event.position)
		else:
			_reset_knob()
		accept_event()
	elif event is InputEventMouseMotion and _pointer_idx == 99:
		_update_knob(event.position)
		accept_event()

func _update_knob(local_pos: Vector2) -> void:
	var center := size * 0.5
	var delta := local_pos - center
	if GameState.settings["move_style"] == "dpad":
		var vx := 1.0 if delta.x > 16.0 else (-1.0 if delta.x < -16.0 else 0.0)
		var vy := 1.0 if delta.y > 16.0 else (-1.0 if delta.y < -16.0 else 0.0)
		_vec = Vector2(vx, vy)
	else:
		if delta.length() > RADIUS:
			delta = delta.normalized() * RADIUS
		_vec = delta / RADIUS
	move_changed.emit(_vec)
	queue_redraw()

func _reset_knob() -> void:
	_pointer_idx = -1
	_vec = Vector2.ZERO
	move_changed.emit(Vector2.ZERO)
	queue_redraw()

func _draw() -> void:
	var center := size * 0.5
	draw_circle(center, RADIUS + 8.0, Color(0.98, 0.95, 0.88, 0.78))
	draw_arc(center, RADIUS + 8.0, 0.0, TAU, 36, Color("#6b4b34"), 3.0)
	if GameState.settings["move_style"] == "dpad":
		for dir in [Vector2(0, -34), Vector2(0, 34), Vector2(-34, 0), Vector2(34, 0)]:
			draw_circle(center + dir, 16.0, Color(0.4, 0.75, 0.64, 0.7) if _vec.dot(dir.normalized()) > 0.4 else Color(0.92, 0.85, 0.72, 0.9))
	else:
		draw_circle(center + _vec * RADIUS, 26.0, Color("#67bfa4"))
		draw_arc(center + _vec * RADIUS, 26.0, 0.0, TAU, 24, Color("#342720"), 2.5)
