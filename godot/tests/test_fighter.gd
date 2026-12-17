extends SceneTree

const FighterScript := preload("res://scripts/fighter.gd")

var failed := 0


func check(cond: bool, msg: String) -> void:
	if not cond:
		failed += 1
		push_error("FAIL: " + msg)


func _init() -> void:
	var Ember := Characters.by_id(0)
	var f := FighterScript.new(Ember)
	var foe := FighterScript.new(Characters.by_id(1))
	foe.reset(500.0, -1)
	check(f.state == "idle" and is_equal_approx(f.x, 200.0), "старт в стойке на x=200")
	var start_x := f.x
	for i in 10:
		f.update({"r": true}, foe)
	check(f.state == "walk", "ходьба вправо")
	check(is_equal_approx(f.x, start_x + 10.0 * Ember["spd"]), "скорость ходьбы равна spd")
	for i in 5:
		f.update({}, foe)
	check(f.state == "idle", "возврат в стойку")
	f.update({"pu": true}, foe)
	check(f.state == "jump", "прыжок по нажатию")
	var jump_y := f.y
	f.update({}, foe)
	check(f.y < jump_y, "подъём в прыжке")
	for i in 120:
		f.update({}, foe)
	check(f.state == "idle" and f.on_ground, "приземление")
	f.update({"d": true}, foe)
	check(f.state == "crouch", "присед")
	f.update({}, foe)
	check(f.state == "idle", "выход из приседа")
	for i in 600:
		f.update({"l": true}, foe)
	check(is_equal_approx(f.x, 16.0), "упор в левую стену")
	for i in 600:
		f.update({"r": true}, foe)
	check(is_equal_approx(f.x, 760.0 - 16.0), "упор в правую стену")
	if failed == 0:
		print("OK: fighter")
	quit(1 if failed > 0 else 0)
