extends Node2D

func _ready() -> void:
	var WorldScript = load("res://scripts/world/world_view.gd")
	var wv: Node2D = WorldScript.new()
	add_child(wv)

	var UiScript = load("res://scripts/ui/ui_controller.gd")
	var ui: CanvasLayer = UiScript.new()
	ui.world_view = wv
	add_child(ui)

	AudioMgr.update_music("bgm_title")
