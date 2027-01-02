extends CanvasLayer

var world_view

var _root_ctrl: Control
var _title_screen: Control
var _creator_screen: Control
var _hud_root: Control
var _dialogue_panel: Control
var _modal_backdrop: Control
var _modal_title: Label
var _modal_body: VBoxContainer
var _toast_lbl: Label
var _toast_panel: PanelContainer

# Title controls
var _btn_continue: Button

# Creator controls
var _inp_farmer_name: LineEdit
var _lbl_creator_err: Label
var _inp_pet_name: LineEdit
var _creator_preview: TextureRect
var _c_gender := "female"
var _c_pet := "dog"
var _c_season := "Summer"
var _c_mode := "story"

# HUD controls
var _lbl_coins: Label
var _lbl_clock: Label
var _lbl_zone: Label
var _bar_energy: ProgressBar
var _lbl_prompt: Label
var _prompt_pill: PanelContainer
var _hotbar_btns := []
var _minimap
var _touch_container: Control
var _touch_pad
var _btn_run_toggle: Button

# Dialogue controls
var _dlg_portrait: TextureRect
var _dlg_name: Label
var _dlg_role: Label
var _dlg_text: Label
var _dlg_actions: HBoxContainer
var _active_npc := {}

# Fishing controls
var _fish_panel: PanelContainer
var _fish_bar: ProgressBar
var _fish_progress := 35.0
var _fish_hold := false

var _active_menu := ""
var _shop_type := "general"
var _remapping_key := ""
var _tex_tools: Texture2D
var _tex_portraits: Texture2D
var _tex_player_f: Texture2D
var _tex_player_m: Texture2D
var _tex_map: Texture2D

func _ready() -> void:
	_tex_tools = load("res://assets/ui/tool_icons.png")
	_tex_portraits = load("res://assets/portraits/portraits_sheet.png")
	_tex_player_f = load("res://assets/sprites/player_female_sheet.png")
	_tex_player_m = load("res://assets/sprites/player_male_sheet.png")
	_tex_map = load("res://assets/ui/map_parchment.png")

	_root_ctrl = Control.new()
	_root_ctrl.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root_ctrl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root_ctrl)

	_build_title_screen()
	_build_creator_screen()
	_build_hud()
	_build_dialogue_box()
	_build_modal()
	_build_fishing_overlay()
	_build_toast()

	GameState.state_changed.connect(_sync_all)
	GameState.toast_emitted.connect(show_toast)
	GameState.dialogue_requested.connect(open_dialogue)
	GameState.shop_requested.connect(open_shop)
	GameState.menu_requested.connect(open_menu)
	GameState.fishing_requested.connect(start_fishing)
	_sync_all()

func _styled_panel(bg_hex: String, border_hex := "#6b4b34", radius := 18, bw := 3) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(bg_hex)
	sb.border_color = Color(border_hex)
	sb.set_border_width_all(bw)
	sb.set_corner_radius_all(radius)
	sb.content_margin_left = 14
	sb.content_margin_right = 14
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	return sb

func _make_btn(text: String, bg_hex := "#fffaf0", text_hex := "#342720", radius := 14) -> Button:
	var b := Button.new()
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.add_theme_stylebox_override("normal", _styled_panel(bg_hex, "#6b4b34", radius, 2))
	b.add_theme_stylebox_override("hover", _styled_panel("#efe0c4", "#342720", radius, 2))
	b.add_theme_stylebox_override("pressed", _styled_panel("#d9c6a6", "#342720", radius, 2))
	b.add_theme_color_override("font_color", Color(text_hex))
	b.add_theme_color_override("font_hover_color", Color(text_hex))
	b.add_theme_font_size_override("font_size", 15)
	return b

func _build_title_screen() -> void:
	_title_screen = Control.new()
	_title_screen.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root_ctrl.add_child(_title_screen)

	var bg := TextureRect.new()
	bg.texture = load("res://assets/ui/title_bg.png")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	_title_screen.add_child(bg)

	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", _styled_panel("#fbf1db", "#5e432f", 26, 4))
	card.set_anchors_preset(Control.PRESET_CENTER)
	card.position = Vector2(-240, -210)
	card.custom_minimum_size = Vector2(480, 420)
	_title_screen.add_child(card)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 12)
	card.add_child(vbox)

	var title := Label.new()
	title.text = "Whispering Meadows"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 36)
	title.add_theme_color_override("font_color", Color("#342720"))
	vbox.add_child(title)

	var sub := Label.new()
	sub.text = "Cozy Grove x Stardew Valley Edition · 100% Offline\nCreated & Directed by Asif"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.add_theme_font_size_override("font_size", 13)
	sub.add_theme_color_override("font_color", Color("#6b4b34"))
	vbox.add_child(sub)

	_btn_continue = _make_btn("Continue Saved Farm", "#67bfa4", "#fffdf7")
	_btn_continue.pressed.connect(func():
		AudioMgr.play_sfx("sfx_ui")
		GameState.load_game()
	)
	vbox.add_child(_btn_continue)

	var btn_story := _make_btn("New Story Mode Farm", "#e58d7e", "#fffdf7")
	btn_story.pressed.connect(func():
		AudioMgr.play_sfx("sfx_ui")
		_c_mode = "story"
		GameState.screen = "creator"
		_sync_all()
	)
	vbox.add_child(btn_story)

	var btn_free := _make_btn("Free Exploration Mode", "#fffaf0", "#342720")
	btn_free.pressed.connect(func():
		AudioMgr.play_sfx("sfx_ui")
		_c_mode = "free_exploration"
		GameState.screen = "creator"
		_sync_all()
	)
	vbox.add_child(btn_free)

	var btn_set := _make_btn("Audio, PC Keys & Touch Settings", "#f3e3c3", "#342720")
	btn_set.pressed.connect(func(): open_menu("settings"))
	vbox.add_child(btn_set)

func _build_creator_screen() -> void:
	_creator_screen = Control.new()
	_creator_screen.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root_ctrl.add_child(_creator_screen)

	var bg := ColorRect.new()
	bg.color = Color("#ece4d2")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	_creator_screen.add_child(bg)

	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", _styled_panel("#fbf1db", "#5e432f", 24, 4))
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.position = Vector2(-340, -270)
	panel.custom_minimum_size = Vector2(680, 540)
	_creator_screen.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 12)
	panel.add_child(vb)

	var hd := Label.new()
	hd.text = "Create Your Farmer & Choose Season"
	hd.add_theme_font_size_override("font_size", 26)
	hd.add_theme_color_override("font_color", Color("#342720"))
	vb.add_child(hd)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 20)
	vb.add_child(row)

	var prev_box := PanelContainer.new()
	prev_box.add_theme_stylebox_override("panel", _styled_panel("#fffaf0", "#8a755e", 16, 2))
	prev_box.custom_minimum_size = Vector2(180, 220)
	row.add_child(prev_box)
	_creator_preview = TextureRect.new()
	_creator_preview.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	prev_box.add_child(_creator_preview)

	var form := VBoxContainer.new()
	form.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	form.add_theme_constant_override("separation", 10)
	row.add_child(form)

	var l1 := Label.new()
	l1.text = "Farmer Name (enter your own name):"
	l1.add_theme_color_override("font_color", Color("#4a392f"))
	form.add_child(l1)

	_inp_farmer_name = LineEdit.new()
	_inp_farmer_name.placeholder_text = "Type your farmer name..."
	_inp_farmer_name.max_length = 16
	_inp_farmer_name.add_theme_stylebox_override("normal", _styled_panel("#fffdf7", "#6b4b34", 10, 2))
	_inp_farmer_name.add_theme_color_override("font_color", Color("#342720"))
	form.add_child(_inp_farmer_name)

	_lbl_creator_err = Label.new()
	_lbl_creator_err.add_theme_color_override("font_color", Color("#c24336"))
	_lbl_creator_err.visible = false
	form.add_child(_lbl_creator_err)

	var g_row := HBoxContainer.new()
	g_row.add_theme_constant_override("separation", 8)
	var b_fem := _make_btn("Female Farmer", "#67bfa4", "#fffdf7")
	var b_mal := _make_btn("Male Farmer", "#fffaf0", "#342720")
	b_fem.pressed.connect(func(): _c_gender = "female"; _refresh_creator_preview())
	b_mal.pressed.connect(func(): _c_gender = "male"; _refresh_creator_preview())
	g_row.add_child(b_fem); g_row.add_child(b_mal)
	form.add_child(g_row)

	var s_row := HBoxContainer.new()
	s_row.add_theme_constant_override("separation", 8)
	var b_sum := _make_btn("Summer Sun", "#f2bd3a", "#342720")
	var b_win := _make_btn("Snowy Winter", "#cfe4f2", "#342720")
	b_sum.pressed.connect(func(): _c_season = "Summer")
	b_win.pressed.connect(func(): _c_season = "Winter")
	s_row.add_child(b_sum); s_row.add_child(b_win)
	form.add_child(s_row)

	var p_row := HBoxContainer.new()
	p_row.add_theme_constant_override("separation", 8)
	var b_dog := _make_btn("Dog Companion", "#ebd08a", "#342720")
	var b_cat := _make_btn("Cat Companion", "#e59a86", "#342720")
	_inp_pet_name = LineEdit.new()
	_inp_pet_name.text = "Barnaby"
	_inp_pet_name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_inp_pet_name.add_theme_stylebox_override("normal", _styled_panel("#fffdf7", "#6b4b34", 10, 2))
	_inp_pet_name.add_theme_color_override("font_color", Color("#342720"))
	b_dog.pressed.connect(func(): _c_pet = "dog"; if _inp_pet_name.text == "Miso": _inp_pet_name.text = "Barnaby")
	b_cat.pressed.connect(func(): _c_pet = "cat"; if _inp_pet_name.text == "Barnaby": _inp_pet_name.text = "Miso")
	p_row.add_child(b_dog); p_row.add_child(b_cat); p_row.add_child(_inp_pet_name)
	form.add_child(p_row)

	var actions := HBoxContainer.new()
	actions.alignment = BoxContainer.ALIGNMENT_END
	actions.add_theme_constant_override("separation", 12)
	vb.add_child(actions)
	var b_back := _make_btn("Back", "#fffaf0", "#342720")
	b_back.pressed.connect(func(): GameState.screen = "title"; _sync_all())
	var b_go := _make_btn("Begin Journey ->", "#67bfa4", "#fffdf7")
	b_go.pressed.connect(func():
		var fn := _inp_farmer_name.text.strip_edges()
		if fn == "":
			_lbl_creator_err.text = "Please type your own farmer name first."
			_lbl_creator_err.visible = true
			_inp_farmer_name.grab_focus()
			return
		_lbl_creator_err.visible = false
		AudioMgr.play_sfx("sfx_harvest")
		GameState.start_new_game(fn, _c_gender, _c_pet, _inp_pet_name.text, _c_season, _c_mode)
	)
	actions.add_child(b_back); actions.add_child(b_go)
	_refresh_creator_preview()

func _refresh_creator_preview() -> void:
	var at := AtlasTexture.new()
	at.atlas = _tex_player_m if _c_gender == "male" else _tex_player_f
	at.region = Rect2(0, 0, 128, 128)
	_creator_preview.texture = at

func _build_hud() -> void:
	_hud_root = Control.new()
	_hud_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root_ctrl.add_child(_hud_root)

	# Top-Left Cozy Grove Cluster + MiniMap
	var tl_box := VBoxContainer.new()
	tl_box.position = Vector2(16, 16)
	tl_box.add_theme_constant_override("separation", 8)
	_hud_root.add_child(tl_box)

	var status_pill := PanelContainer.new()
	status_pill.add_theme_stylebox_override("panel", _styled_panel("#fcf5e3", "#7a5e44", 16, 2))
	tl_box.add_child(status_pill)
	var sv := VBoxContainer.new()
	status_pill.add_child(sv)
	_lbl_clock = Label.new()
	_lbl_clock.add_theme_color_override("font_color", Color("#342720"))
	_lbl_clock.add_theme_font_size_override("font_size", 14)
	_lbl_zone = Label.new()
	_lbl_zone.add_theme_color_override("font_color", Color("#6b4b34"))
	_lbl_zone.add_theme_font_size_override("font_size", 12)
	_bar_energy = ProgressBar.new()
	_bar_energy.custom_minimum_size = Vector2(150, 14)
	_bar_energy.max_value = 120.0
	sv.add_child(_lbl_clock); sv.add_child(_lbl_zone); sv.add_child(_bar_energy)

	var MiniScript = load("res://scripts/ui/minimap_panel.gd")
	_minimap = MiniScript.new()
	_minimap.clicked.connect(func(): open_menu("map"))
	tl_box.add_child(_minimap)

	# Top-Right Quick Docks (Backpack, Quests, Map, Wardrobe, House, Settings, Pause)
	var tr_bar := HBoxContainer.new()
	tr_bar.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	tr_bar.position = Vector2(-560, 16)
	tr_bar.add_theme_constant_override("separation", 6)
	_hud_root.add_child(tr_bar)
	for pair in [["Bag (I)", "inventory"], ["Quests (J)", "quests"], ["Map (M)", "map"], ["Dress", "wardrobe"], ["House", "house"], ["Keys", "settings"]]:
		var btn := _make_btn(pair[0], "#fcf5e3", "#342720", 12)
		var m_id: String = pair[1]
		btn.pressed.connect(func(): open_menu(m_id))
		tr_bar.add_child(btn)
	var b_pause := _make_btn("Pause", "#e58d7e", "#fffdf7", 12)
	b_pause.pressed.connect(func(): GameState.screen = "paused"; _sync_all())
	tr_bar.add_child(b_pause)

	# Bottom-Left Coins + Pet + Next Day
	var bl_bar := HBoxContainer.new()
	bl_bar.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	bl_bar.position = Vector2(16, -64)
	bl_bar.add_theme_constant_override("separation", 8)
	_hud_root.add_child(bl_bar)

	var coin_pill := PanelContainer.new()
	coin_pill.add_theme_stylebox_override("panel", _styled_panel("#fcf5e3", "#7a5e44", 16, 2))
	_lbl_coins = Label.new()
	_lbl_coins.add_theme_color_override("font_color", Color("#342720"))
	_lbl_coins.add_theme_font_size_override("font_size", 16)
	coin_pill.add_child(_lbl_coins)
	bl_bar.add_child(coin_pill)

	var b_pet := _make_btn("Pet (F)", "#fae8e3", "#342720", 14)
	b_pet.pressed.connect(func():
		var r := GameState.pet_companion()
		show_toast(r["message"], "success")
	)
	var b_sleep := _make_btn("Next Day", "#86b57e", "#fffdf7", 14)
	b_sleep.pressed.connect(func():
		var r := GameState.sleep_to_next_day(false)
		show_toast(r["message"], "reward")
	)
	bl_bar.add_child(b_pet); bl_bar.add_child(b_sleep)

	# Bottom-Center Prompt Pill + Stardew 1-9 Hotbar
	var bc_box := VBoxContainer.new()
	bc_box.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	bc_box.position = Vector2(-280, -118)
	bc_box.custom_minimum_size = Vector2(560, 100)
	bc_box.add_theme_constant_override("separation", 6)
	_hud_root.add_child(bc_box)

	_prompt_pill = PanelContainer.new()
	_prompt_pill.add_theme_stylebox_override("panel", _styled_panel("#fcf5e3", "#5e432f", 14, 2))
	_prompt_pill.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_lbl_prompt = Label.new()
	_lbl_prompt.add_theme_color_override("font_color", Color("#342720"))
	_lbl_prompt.add_theme_font_size_override("font_size", 13)
	_prompt_pill.add_child(_lbl_prompt)
	bc_box.add_child(_prompt_pill)

	var hb_panel := PanelContainer.new()
	hb_panel.add_theme_stylebox_override("panel", _styled_panel("#fcf5e3", "#6b4b34", 16, 3))
	bc_box.add_child(hb_panel)
	var hb_row := HBoxContainer.new()
	hb_row.add_theme_constant_override("separation", 4)
	hb_panel.add_child(hb_row)
	for i in range(9):
		var slot := Button.new()
		slot.focus_mode = Control.FOCUS_NONE
		slot.custom_minimum_size = Vector2(54, 54)
		var icon_tr := TextureRect.new()
		icon_tr.set_anchors_preset(Control.PRESET_FULL_RECT)
		icon_tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		icon_tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		var at := AtlasTexture.new()
		at.atlas = _tex_tools
		at.region = Rect2(i * 96, 0, 96, 96)
		icon_tr.texture = at
		slot.add_child(icon_tr)
		var num := Label.new()
		num.text = str(i + 1)
		num.position = Vector2(4, 2)
		num.add_theme_font_size_override("font_size", 10)
		num.add_theme_color_override("font_color", Color("#342720"))
		slot.add_child(num)
		var idx_cap := i
		slot.pressed.connect(func():
			GameState.player["selected_tool_idx"] = idx_cap
			AudioMgr.play_sfx("sfx_ui")
			_sync_hotbar()
		)
		_hotbar_btns.append(slot)
		hb_row.add_child(slot)

	# Touch Virtual Joystick / D-Pad + Tool / Act Cluster
	_touch_container = Control.new()
	_touch_container.set_anchors_preset(Control.PRESET_FULL_RECT)
	_touch_container.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_hud_root.add_child(_touch_container)

	var TouchScript = load("res://scripts/ui/touch_pad.gd")
	_touch_pad = TouchScript.new()
	_touch_pad.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	_touch_pad.position = Vector2(26, -230)
	_touch_pad.move_changed.connect(func(v: Vector2):
		if world_view != null:
			world_view.virtual_move = v
	)
	_touch_container.add_child(_touch_pad)

	var act_cluster := HBoxContainer.new()
	act_cluster.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	act_cluster.position = Vector2(-260, -148)
	act_cluster.add_theme_constant_override("separation", 10)
	_touch_container.add_child(act_cluster)
	var b_tact := _make_btn("ACT\n(E)", "#9bd485", "#fffdf7", 36)
	b_tact.custom_minimum_size = Vector2(72, 72)
	b_tact.pressed.connect(func(): if world_view != null: world_view.trigger_interact())
	var b_tuse := _make_btn("USE\nTOOL", "#67bfa4", "#fffdf7", 42)
	b_tuse.custom_minimum_size = Vector2(86, 86)
	b_tuse.pressed.connect(func(): if world_view != null: world_view.trigger_tool_at(world_view._faced_tile().x, world_view._faced_tile().y))
	_btn_run_toggle = _make_btn("Run", "#fcf5e3", "#342720", 24)
	_btn_run_toggle.custom_minimum_size = Vector2(56, 56)
	_btn_run_toggle.pressed.connect(func():
		if world_view != null:
			world_view.virtual_run = not world_view.virtual_run
			_btn_run_toggle.text = "RUN!" if world_view.virtual_run else "Run"
	)
	act_cluster.add_child(_btn_run_toggle); act_cluster.add_child(b_tact); act_cluster.add_child(b_tuse)

func _build_dialogue_box() -> void:
	_dialogue_panel = PanelContainer.new()
	_dialogue_panel.add_theme_stylebox_override("panel", _styled_panel("#fcf4e2", "#5e432f", 22, 4))
	_dialogue_panel.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_dialogue_panel.position = Vector2(-380, -250)
	_dialogue_panel.custom_minimum_size = Vector2(760, 210)
	_dialogue_panel.visible = false
	_root_ctrl.add_child(_dialogue_panel)

	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 18)
	_dialogue_panel.add_child(hb)

	_dlg_portrait = TextureRect.new()
	_dlg_portrait.custom_minimum_size = Vector2(150, 150)
	_dlg_portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_dlg_portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hb.add_child(_dlg_portrait)

	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 6)
	hb.add_child(vb)

	_dlg_name = Label.new()
	_dlg_name.add_theme_font_size_override("font_size", 22)
	_dlg_name.add_theme_color_override("font_color", Color("#342720"))
	_dlg_role = Label.new()
	_dlg_role.add_theme_font_size_override("font_size", 12)
	_dlg_role.add_theme_color_override("font_color", Color("#6b4b34"))
	_dlg_text = Label.new()
	_dlg_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_dlg_text.add_theme_font_size_override("font_size", 15)
	_dlg_text.add_theme_color_override("font_color", Color("#342720"))
	_dlg_actions = HBoxContainer.new()
	_dlg_actions.add_theme_constant_override("separation", 8)
	vb.add_child(_dlg_name); vb.add_child(_dlg_role); vb.add_child(_dlg_text); vb.add_child(_dlg_actions)

func open_dialogue(npc_data: Dictionary) -> void:
	_active_npc = npc_data
	_dialogue_panel.visible = true
	var idx := int(npc_data["idx"])
	var at := AtlasTexture.new()
	at.atlas = _tex_portraits
	at.region = Rect2((idx % 7) * 256, int(idx / 7) * 256, 256, 256)
	_dlg_portrait.texture = at
	_dlg_name.text = "%s  (♥ %d)" % [npc_data["name"], int(GameState.friendships.get(npc_data["id"], 10))]
	_dlg_role.text = "%s · %s" % [npc_data["role"], npc_data["home"]]
	_dlg_text.text = npc_data["greeting"]

	for c in _dlg_actions.get_children():
		c.queue_free()
	var lines: Array = npc_data["lines"]
	var b_next := _make_btn("Chat More", "#f3e3c3", "#342720", 10)
	b_next.pressed.connect(func():
		_dlg_text.text = lines[int(GameState.time_state["day"]) % lines.size()]
	)
	_dlg_actions.add_child(b_next)
	if npc_data["shop"] != "":
		var stype: String = npc_data["shop"]
		var b_shop := _make_btn("Open Shop", "#67bfa4", "#fffdf7", 10)
		b_shop.pressed.connect(func():
			_dialogue_panel.visible = false
			open_shop(stype)
		)
		_dlg_actions.add_child(b_shop)
	var b_cls := _make_btn("Goodbye", "#e58d7e", "#fffdf7", 10)
	b_cls.pressed.connect(func(): _dialogue_panel.visible = false; _sync_all())
	_dlg_actions.add_child(b_cls)
	if world_view != null:
		world_view.input_blocked = true

func _build_modal() -> void:
	_modal_backdrop = ColorRect.new()
	_modal_backdrop.color = Color(0.2, 0.15, 0.12, 0.52)
	_modal_backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	_modal_backdrop.visible = false
	_root_ctrl.add_child(_modal_backdrop)

	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", _styled_panel("#fcf5e3", "#5e432f", 24, 4))
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.position = Vector2(-430, -300)
	panel.custom_minimum_size = Vector2(860, 600)
	_modal_backdrop.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 12)
	panel.add_child(vb)

	var hdr := HBoxContainer.new()
	_modal_title = Label.new()
	_modal_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_modal_title.add_theme_font_size_override("font_size", 24)
	_modal_title.add_theme_color_override("font_color", Color("#342720"))
	var b_x := _make_btn("Close (Esc)", "#e58d7e", "#fffdf7", 12)
	b_x.pressed.connect(close_menu)
	hdr.add_child(_modal_title); hdr.add_child(b_x)
	vb.add_child(hdr)

	var scr := ScrollContainer.new()
	scr.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(scr)
	_modal_body = VBoxContainer.new()
	_modal_body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_modal_body.add_theme_constant_override("separation", 10)
	scr.add_child(_modal_body)

func open_shop(stype: String) -> void:
	_shop_type = stype
	open_menu("shop")

func open_menu(m: String) -> void:
	_active_menu = m
	_modal_backdrop.visible = true
	_rebuild_modal_body()
	_sync_all()

func close_menu() -> void:
	_active_menu = ""
	_remapping_key = ""
	_modal_backdrop.visible = false
	if GameState.screen == "paused":
		GameState.screen = "playing"
	_sync_all()

func _rebuild_modal_body() -> void:
	for c in _modal_body.get_children():
		c.queue_free()

	var titles := {
		"inventory": "Backpack & Harvests",
		"chest": "Oak Storage Chest",
		"kitchen": "Farmhouse Kitchen Stove",
		"grinder": "Suncrest Stone Grinder Mill",
		"shop": "Village Shop (%s)" % _shop_type.capitalize(),
		"quests": "Quest Journal & Villagers",
		"map": "Stardew-Style Valley Map (Click Zone to Travel)",
		"wardrobe": "Carved Wardrobe & Farmer Look",
		"house": "Farmhouse Indoors & Furniture",
		"settings": "Audio, PC Keys & Touch Layout Settings",
		"pause": "Paused",
	}
	_modal_title.text = titles.get(_active_menu, "Menu")

	if _active_menu == "pause":
		for pair in [
			["Resume Journey", func(): close_menu()],
			["Save Game Locally", func(): GameState.save_game(); show_toast("Saved farm locally!", "success")],
			["Audio, Keybinds & Touch Settings", func(): open_menu("settings")],
			["Rest to Next Morning", func(): close_menu(); var r := GameState.sleep_to_next_day(false); show_toast(r["message"], "reward")],
			["Return to Main Menu", func(): close_menu(); GameState.screen = "title"; _sync_all()],
		]:
			var b := _make_btn(pair[0], "#fffaf0", "#342720")
			b.pressed.connect(pair[1])
			_modal_body.add_child(b)
		return

	if _active_menu == "inventory":
		for item_id in GameState.inventory.keys():
			var qty := int(GameState.inventory[item_id])
			var def: Dictionary = GameData.ITEMS.get(item_id, {})
			var row := _make_item_row("%s x%d  (%s)" % [def.get("name", item_id), qty, def.get("desc", "")])
			if def.get("cat", "") == "seed":
				var b_eq := _make_btn("Equip Seed", "#67bfa4", "#fffdf7", 10)
				b_eq.pressed.connect(func():
					GameState.player["selected_seed_id"] = item_id
					GameState.player["selected_tool_idx"] = 2
					close_menu()
				)
				row.add_child(b_eq)
			if int(def.get("energy", 0)) > 0:
				var b_eat := _make_btn("Eat (+%d)" % def["energy"], "#9bd485", "#fffdf7", 10)
				b_eat.pressed.connect(func():
					var r := GameState.eat_item(item_id)
					show_toast(r["message"], "success")
					_rebuild_modal_body()
				)
				row.add_child(b_eat)
			if int(def.get("sell", 0)) > 0:
				var b_sell := _make_btn("Sell 1 (%dc)" % def["sell"], "#ebd08a", "#342720", 10)
				b_sell.pressed.connect(func():
					var r := GameState.sell_item(item_id, 1)
					show_toast(r["message"], "reward")
					_rebuild_modal_body()
				)
				row.add_child(b_sell)
		return

	if _active_menu == "chest":
		var hdr1 := Label.new(); hdr1.text = "Backpack -> Store in Oak Chest:"; hdr1.add_theme_color_override("font_color", Color("#342720")); _modal_body.add_child(hdr1)
		for item_id in GameState.inventory.keys():
			var row := _make_item_row("%s x%d" % [GameData.ITEMS.get(item_id, {}).get("name", item_id), GameState.inventory[item_id]])
			var b1 := _make_btn("Store 1", "#9bd485", "#fffdf7", 10)
			b1.pressed.connect(func(): GameState.deposit_to_chest(item_id, 1); _rebuild_modal_body())
			row.add_child(b1)
		var hdr2 := Label.new(); hdr2.text = "Stored in Oak Chest -> Take to Backpack:"; hdr2.add_theme_color_override("font_color", Color("#342720")); _modal_body.add_child(hdr2)
		for item_id in GameState.storage_chest.keys():
			var row := _make_item_row("%s x%d" % [GameData.ITEMS.get(item_id, {}).get("name", item_id), GameState.storage_chest[item_id]])
			var b2 := _make_btn("Take 1", "#67bfa4", "#fffdf7", 10)
			b2.pressed.connect(func(): GameState.withdraw_from_chest(item_id, 1); _rebuild_modal_body())
			row.add_child(b2)
		return

	if _active_menu == "kitchen":
		for rec in GameData.COOKING_RECIPES:
			var row := _make_item_row("%s — %s" % [rec["name"], rec["desc"]])
			var bc := _make_btn("Cook Dish", "#e58d7e", "#fffdf7", 10)
			var rid: String = rec["id"]
			bc.pressed.connect(func():
				var r := GameState.cook_recipe(rid)
				show_toast(r["message"], "reward" if r["ok"] else "info")
				_rebuild_modal_body()
			)
			row.add_child(bc)
		return

	if _active_menu == "grinder":
		for rec in GameData.GRINDER_RECIPES:
			var row := _make_item_row(rec["name"])
			var bg := _make_btn("Grind", "#8a8580", "#fffdf7", 10)
			var rid: String = rec["id"]
			bg.pressed.connect(func():
				var r := GameState.grind_recipe(rid)
				show_toast(r["message"], "reward" if r["ok"] else "info")
				_rebuild_modal_body()
			)
			row.add_child(bg)
		return

	if _active_menu == "shop":
		var tabs := HBoxContainer.new()
		for st in ["general", "bakery", "carpenter", "blacksmith"]:
			var bt := _make_btn(st.capitalize(), "#67bfa4" if _shop_type == st else "#fffaf0", "#fffdf7" if _shop_type == st else "#342720", 10)
			var sname: String = st
			bt.pressed.connect(func(): _shop_type = sname; _rebuild_modal_body())
			tabs.add_child(bt)
		_modal_body.add_child(tabs)
		for iid in GameData.SHOP_STOCK[_shop_type]:
			var def: Dictionary = GameData.ITEMS[iid]
			var row := _make_item_row("%s — %s" % [def["name"], def["desc"]])
			var b1 := _make_btn("Buy 1 (%dc)" % def["buy"], "#67bfa4", "#fffdf7", 10)
			b1.pressed.connect(func():
				var r := GameState.buy_shop_item(iid, 1)
				show_toast(r["message"], "reward" if r["ok"] else "info")
				_rebuild_modal_body()
			)
			var b5 := _make_btn("Buy x5", "#ebd08a", "#342720", 10)
			b5.pressed.connect(func():
				var r := GameState.buy_shop_item(iid, 5)
				show_toast(r["message"], "reward" if r["ok"] else "info")
				_rebuild_modal_body()
			)
			row.add_child(b1); row.add_child(b5)
		return

	if _active_menu == "quests":
		for q in GameState.quests:
			_make_item_row("[%s %d/%d] %s — %s (+%dc)" % ["DONE" if q["done"] else "Active", q["progress"], q["goal"], q["title"], q["desc"], q["reward"]])
		for n in GameData.NPCS:
			_make_item_row("%s (%s) · Heart: %d/100" % [n["name"], n["role"], int(GameState.friendships.get(n["id"], 10))])
		return

	if _active_menu == "map":
		var mp := TextureRect.new()
		mp.texture = _tex_map
		mp.custom_minimum_size = Vector2(780, 380)
		mp.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		mp.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		_modal_body.add_child(mp)
		var zrow := HBoxContainer.new()
		for z in [["Farmstead", 11.2, 15.8], ["Lotus Pond", 24.0, 26.5], ["Square", 45.0, 27.5], ["Woods", 14.0, 7.5], ["Quarry", 48.0, 11.5], ["Lake", 50.0, 37.0]]:
			var bz := _make_btn(z[0], "#67bfa4", "#fffdf7", 10)
			var zx: float = z[1]; var zy: float = z[2]
			bz.pressed.connect(func():
				GameState.location = "world"
				GameState.player["x"] = zx; GameState.player["y"] = zy
				close_menu()
				GameState.location_changed.emit("world")
			)
			zrow.add_child(bz)
		_modal_body.add_child(zrow)
		return

	if _active_menu == "house" or _active_menu == "wardrobe":
		var b_in := _make_btn("Step Outside" if GameState.location != "world" else "Enter Farmhouse Indoors", "#67bfa4", "#fffdf7")
		b_in.pressed.connect(func():
			if GameState.location != "world": GameState.exit_building()
			else: GameState.enter_building("farmhouse", Vector2(11.2, 15.0))
			close_menu()
		)
		var b_gen := _make_btn("Switch Dress / Farmer Appearance (Male <-> Female)", "#e58d7e", "#fffdf7")
		b_gen.pressed.connect(func():
			GameState.appearance["gender"] = "male" if GameState.appearance["gender"] == "female" else "female"
			GameState.state_changed.emit()
			show_toast("Changed outfit to %s style!" % GameState.appearance["gender"].capitalize(), "success")
		)
		var b_kt := _make_btn("Open Kitchen Stove", "#f2bd3a", "#342720")
		b_kt.pressed.connect(func(): open_menu("kitchen"))
		var b_ch := _make_btn("Open Oak Storage Chest", "#d9b584", "#342720")
		b_ch.pressed.connect(func(): open_menu("chest"))
		_modal_body.add_child(b_in); _modal_body.add_child(b_gen); _modal_body.add_child(b_kt); _modal_body.add_child(b_ch)
		return

	if _active_menu == "settings":
		var b_mute := _make_btn("Sound: %s (Toggle)" % ("Muted" if GameState.settings["muted"] else "On"), "#67bfa4", "#fffdf7")
		b_mute.pressed.connect(func(): GameState.settings["muted"] = not GameState.settings["muted"]; AudioMgr.sync_volumes(); _rebuild_modal_body())
		var b_tmode := _make_btn("Touch Controls: %s (Auto/On/Off)" % GameState.settings["touch_mode"], "#fcf5e3", "#342720")
		b_tmode.pressed.connect(func():
			var modes := ["auto", "on", "off"]
			GameState.settings["touch_mode"] = modes[(modes.find(GameState.settings["touch_mode"]) + 1) % 3]
			_rebuild_modal_body(); _sync_all()
		)
		var b_tstyle := _make_btn("Touch Pad Style: %s" % GameState.settings["move_style"], "#fcf5e3", "#342720")
		b_tstyle.pressed.connect(func():
			GameState.settings["move_style"] = "dpad" if GameState.settings["move_style"] == "joystick" else "joystick"
			_rebuild_modal_body()
		)
		_modal_body.add_child(b_mute); _modal_body.add_child(b_tmode); _modal_body.add_child(b_tstyle)
		for kname in [["Use Tool", "key_use"], ["Interact", "key_interact"], ["Pet Companion", "key_pet"], ["Backpack", "key_inv"], ["Valley Map", "key_map"], ["Quest Journal", "key_quests"]]:
			var act: String = kname[1]
			var kb := _make_btn("%s: %s (Click to Remap)" % [kname[0], "PRESS KEY..." if _remapping_key == act else OS.get_keycode_string(int(GameState.settings[act]))], "#f5ebd4", "#342720", 10)
			kb.pressed.connect(func(): _remapping_key = act; _rebuild_modal_body())
			_modal_body.add_child(kb)

func _make_item_row(label_str: String) -> HBoxContainer:
	var pc := PanelContainer.new()
	pc.add_theme_stylebox_override("panel", _styled_panel("#fffaf0", "#d4c3a3", 12, 2))
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 8)
	pc.add_child(hb)
	var lb := Label.new()
	lb.text = label_str
	lb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	lb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lb.add_theme_color_override("font_color", Color("#342720"))
	lb.add_theme_font_size_override("font_size", 14)
	hb.add_child(lb)
	_modal_body.add_child(pc)
	return hb

func _build_fishing_overlay() -> void:
	_fish_panel = PanelContainer.new()
	_fish_panel.add_theme_stylebox_override("panel", _styled_panel("#fcf5e3", "#5e432f", 18, 3))
	_fish_panel.set_anchors_preset(Control.PRESET_CENTER)
	_fish_panel.position = Vector2(-180, -90)
	_fish_panel.custom_minimum_size = Vector2(360, 180)
	_fish_panel.visible = false
	_root_ctrl.add_child(_fish_panel)
	var vb := VBoxContainer.new()
	_fish_panel.add_child(vb)
	var lbl := Label.new(); lbl.text = "Hold SPACE or Click REEL to catch fish!"; lbl.add_theme_color_override("font_color", Color("#342720")); vb.add_child(lbl)
	_fish_bar = ProgressBar.new(); _fish_bar.max_value = 100.0; vb.add_child(_fish_bar)
	var b_reel := _make_btn("HOLD TO REEL IN!", "#67bfa4", "#fffdf7")
	b_reel.button_down.connect(func(): _fish_hold = true)
	b_reel.button_up.connect(func(): _fish_hold = false)
	vb.add_child(b_reel)

func start_fishing(_zone: String) -> void:
	_fish_progress = 38.0
	_fish_panel.visible = true
	if world_view != null: world_view.input_blocked = true

func _build_toast() -> void:
	_toast_panel = PanelContainer.new()
	_toast_panel.add_theme_stylebox_override("panel", _styled_panel("#eef5e6", "#5c8148", 14, 2))
	_toast_panel.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_toast_panel.position = Vector2(-210, 18)
	_toast_panel.custom_minimum_size = Vector2(420, 40)
	_toast_panel.visible = false
	_root_ctrl.add_child(_toast_panel)
	_toast_lbl = Label.new()
	_toast_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_toast_lbl.add_theme_color_override("font_color", Color("#324f25"))
	_toast_lbl.add_theme_font_size_override("font_size", 14)
	_toast_panel.add_child(_toast_lbl)

func show_toast(text: String, _tone := "info") -> void:
	_toast_lbl.text = text
	_toast_panel.visible = true
	get_tree().create_timer(2.8).timeout.connect(func(): _toast_panel.visible = false)

func _input(event: InputEvent) -> void:
	if _remapping_key != "" and event is InputEventKey and event.pressed:
		GameState.settings[_remapping_key] = event.keycode
		_remapping_key = ""
		_rebuild_modal_body()
		get_viewport().set_input_as_handled()
		return

	if GameState.screen == "playing" and event is InputEventKey and event.pressed and not event.echo:
		var kev: InputEventKey = event
		var kc: int = int(kev.keycode)
		if kc == KEY_ESCAPE:
			if _dialogue_panel.visible:
				_dialogue_panel.visible = false
				_sync_all()
			elif _modal_backdrop.visible:
				close_menu()
			else:
				GameState.screen = "paused"
				open_menu("pause")
		elif kc == KEY_F11:
			var fs := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if fs else DisplayServer.WINDOW_MODE_FULLSCREEN)
		elif not _dialogue_panel.visible and not _fish_panel.visible:
			if kc == int(GameState.settings["key_inv"]) or kc == KEY_TAB:
				if _active_menu == "inventory":
					close_menu()
				else:
					open_menu("inventory")
			elif kc == int(GameState.settings["key_map"]):
				if _active_menu == "map":
					close_menu()
				else:
					open_menu("map")
			elif kc == int(GameState.settings["key_quests"]):
				if _active_menu == "quests":
					close_menu()
				else:
					open_menu("quests")
			elif kc >= KEY_1 and kc <= KEY_9 and not _modal_backdrop.visible:
				GameState.player["selected_tool_idx"] = kc - KEY_1
				_sync_hotbar()

func _process(delta: float) -> void:
	if _fish_panel.visible:
		var holding := _fish_hold or Input.is_key_pressed(KEY_SPACE)
		_fish_progress += (58.0 if holding else -26.0) * delta
		_fish_bar.value = _fish_progress
		if _fish_progress >= 100.0:
			_fish_panel.visible = false
			var catch_id := "fish_koi" if GameState.player["zone"] == "lake" else "fish_trout" if GameState.player["zone"] == "river" else "fish_guppy"
			GameState.add_item(GameState.inventory, catch_id, 1)
			GameState.stats["fish"] += 1
			AudioMgr.play_sfx("sfx_fish_catch")
			show_toast("Caught %s!" % GameData.ITEMS[catch_id]["name"], "reward")
			_sync_all()
		elif _fish_progress <= 0.0:
			_fish_panel.visible = false
			show_toast("Fish slipped away!", "info")
			_sync_all()

	if GameState.screen == "playing" and world_view != null:
		var pr: String = world_view.get_context_prompt()
		_prompt_pill.visible = pr != ""
		_lbl_prompt.text = pr

func _sync_all() -> void:
	_title_screen.visible = GameState.screen == "title"
	_creator_screen.visible = GameState.screen == "creator"
	_hud_root.visible = GameState.screen in ["playing", "paused"]
	if _btn_continue != null:
		_btn_continue.visible = GameState.has_save()

	_lbl_coins.text = "%d Coins" % int(GameState.player["coins"])
	var h := int(GameState.time_state["hour"])
	var m := int(GameState.time_state["minute"])
	var suf := "PM" if h >= 12 else "AM"
	var h12 := 12 if (h % 12) == 0 else (h % 12)
	_lbl_clock.text = "%d:%02d %s · %s Day %d · %s" % [h12, m, suf, GameState.time_state["season"], GameState.time_state["day"], GameState.time_state["weather"]]
	_lbl_zone.text = GameData.INTERIORS[GameState.location]["title"] if GameState.location != "world" else GameData.ZONE_NAMES.get(GameState.player["zone"], "Meadow")
	_bar_energy.value = float(GameState.player["energy"])

	var tmode: String = GameState.settings["touch_mode"]
	_touch_container.visible = (tmode == "on") or (tmode == "auto" and OS.has_feature("mobile"))
	_sync_hotbar()

	if world_view != null:
		world_view.input_blocked = _modal_backdrop.visible or _dialogue_panel.visible or _fish_panel.visible or GameState.screen != "playing"

func _sync_hotbar() -> void:
	var sel := int(GameState.player["selected_tool_idx"])
	for i in range(_hotbar_btns.size()):
		var b: Button = _hotbar_btns[i]
		b.add_theme_stylebox_override("normal", _styled_panel("#ffe49e" if i == sel else "#fffaf0", "#d6684f" if i == sel else "#b8a68a", 12, 3 if i == sel else 1))
