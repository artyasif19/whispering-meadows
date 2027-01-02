extends Node

var _bgm_player: AudioStreamPlayer
var _amb_player: AudioStreamPlayer
var _sfx_players := []
var _current_bgm := ""
var _sfx_cache := {}
var _bgm_cache := {}

func _ready() -> void:
	_bgm_player = AudioStreamPlayer.new()
	add_child(_bgm_player)
	_amb_player = AudioStreamPlayer.new()
	add_child(_amb_player)
	for i in range(6):
		var sp := AudioStreamPlayer.new()
		add_child(sp)
		_sfx_players.append(sp)
	if GameState.has_signal("state_changed"):
		GameState.state_changed.connect(_on_state_changed)
	sync_volumes()

func _load_wav(res_path: String) -> AudioStream:
	if not ResourceLoader.exists(res_path):
		return null
	var st = load(res_path)
	if st is AudioStreamWAV:
		st.loop_mode = AudioStreamWAV.LOOP_FORWARD
	return st

func update_music(track_key := "") -> void:
	if track_key == "":
		if GameState.screen in ["title", "creator"]:
			track_key = "bgm_title"
		elif GameState.location != "world":
			track_key = "bgm_cottage_hearth"
		elif GameState.time_state["season"] == "Winter":
			track_key = "bgm_winter_snow"
		elif int(GameState.time_state["hour"]) >= 18 or int(GameState.time_state["hour"]) < 6:
			track_key = "bgm_night_lanterns"
		elif GameState.player["zone"] == "village":
			track_key = "bgm_village_square"
		else:
			track_key = "bgm_summer_day"

	if _bgm_player == null:
		return
	if _current_bgm == track_key and _bgm_player.playing:
		return
	_current_bgm = track_key
	var res_path := "res://assets/audio/bgm/%s.wav" % track_key
	if not _bgm_cache.has(res_path):
		var s = _load_wav(res_path)
		if s != null:
			_bgm_cache[res_path] = s
	var stream = _bgm_cache.get(res_path, null)
	if stream != null:
		_bgm_player.stream = stream
		_bgm_player.play()
	sync_volumes()

func play_sfx(name: String) -> void:
	if _sfx_players.is_empty() or GameState.settings["muted"]:
		return
	var res_path := "res://assets/audio/sfx/%s.wav" % name
	if not _sfx_cache.has(res_path) and ResourceLoader.exists(res_path):
		_sfx_cache[res_path] = load(res_path)
	var stream = _sfx_cache.get(res_path, null)
	if stream == null:
		return
	for p in _sfx_players:
		if not p.playing:
			p.stream = stream
			p.volume_db = linear_to_db(maxf(0.01, float(GameState.settings["sfx_vol"])))
			p.play()
			return
	_sfx_players[0].stream = stream
	_sfx_players[0].play()

func sync_volumes() -> void:
	if _bgm_player == null or _amb_player == null:
		return
	var muted: bool = GameState.settings["muted"]
	var m_vol: float = 0.0 if muted else float(GameState.settings["music_vol"])
	_bgm_player.volume_db = linear_to_db(maxf(0.0001, m_vol * 0.75))
	_amb_player.volume_db = linear_to_db(maxf(0.0001, m_vol * 0.35))

func _on_state_changed() -> void:
	update_music("")
	sync_volumes()
