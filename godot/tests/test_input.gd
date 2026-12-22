extends SceneTree

var failed := 0


func check(cond: bool, msg: String) -> void:
	if not cond:
		failed += 1
		push_error("FAIL: " + msg)


func _key(code: Key, pressed: bool) -> void:
	var ev := InputEventKey.new()
	ev.physical_keycode = code
	ev.keycode = code
	ev.pressed = pressed
	Input.parse_input_event(ev)


func _tick() -> void:
	await physics_frame
	await physics_frame


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var expected := {
		"p1_left": KEY_A,
		"p1_right": KEY_D,
		"p1_jump": KEY_W,
		"p1_crouch": KEY_S,
		"p1_punch": KEY_J,
		"p1_kick": KEY_K,
		"p1_block": KEY_L,
		"p2_left": KEY_LEFT,
		"p2_right": KEY_RIGHT,
		"p2_jump": KEY_UP,
		"p2_crouch": KEY_DOWN,
		"p2_punch": KEY_I,
		"p2_kick": KEY_O,
		"p2_block": KEY_P,
		"reset": KEY_R,
	}
	for action: String in expected:
		check(InputMap.has_action(action), "действие объявлено: " + action)
		if not InputMap.has_action(action):
			continue
		var found := false
		for ev: InputEvent in InputMap.action_get_events(action):
			if ev is InputEventKey and (ev as InputEventKey).physical_keycode == expected[action]:
				found = true
		check(found, "клавиша привязана: " + action)

	var main_scene: PackedScene = load("res://main.tscn")
	var main: Node = main_scene.instantiate()
	root.add_child(main)
	await _tick()
	check(main.p1 != null and main.p2 != null, "бойцы созданы")
	if main.p1 == null or main.p2 == null:
		main.free()
		if failed == 0:
			print("OK: input")
		quit(1 if failed > 0 else 0)
		return

	var p1_x: float = main.p1.x
	var p2_x: float = main.p2.x
	Input.action_press("p2_right")
	await _tick()
	check(main.p2.state == "walk", "P2 идёт вправо по стрелке")
	check(main.p2.x > p2_x, "P2 сдвинулся вправо")
	check(main.p1.state == "idle" and is_equal_approx(main.p1.x, p1_x), "ввод P2 не двигает P1")
	Input.action_release("p2_right")
	await _tick()
	check(main.p2.state == "idle", "P2 останавливается без ввода")

	main._reset()
	await _tick()
	_key(KEY_I, true)
	await _tick()
	check(main.p2.state == "atk" and main.p2.atk["t"] == "punch", "I запускает удар P2")
	_key(KEY_I, false)
	await _tick()

	main._reset()
	await _tick()
	_key(KEY_UP, true)
	await _tick()
	check(main.p2.state == "jump", "стрелка вверх запускает прыжок P2")
	_key(KEY_UP, false)
	await _tick()

	main._reset()
	await _tick()
	_key(KEY_P, true)
	await _tick()
	check(main.p2.state == "block", "P включает блок P2")
	_key(KEY_P, false)
	await _tick()

	root.remove_child(main)
	main.free()
	if failed == 0:
		print("OK: input")
	quit(1 if failed > 0 else 0)
