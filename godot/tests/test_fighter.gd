extends SceneTree

const FighterScript := preload("res://scripts/fighter.gd")
const Ember := preload("res://scripts/characters.gd").EMBER

var failed := 0


func check(cond: bool, msg: String) -> void:
	if not cond:
		failed += 1
		push_error("FAIL: " + msg)


func _init() -> void:
	var f := FighterScript.new(Ember)
	check(f.state == "idle" and is_equal_approx(f.x, 200.0), "старт в стойке на x=200")
	var start_x := f.x
	for i in 10:
		f.update({"r": true})
	check(f.state == "walk", "ходьба вправо")
	check(is_equal_approx(f.x, start_x + 10.0 * Ember["spd"]), "скорость ходьбы равна spd")
	for i in 5:
		f.update({})
	check(f.state == "idle", "возврат в стойку")
	f.update({"pu": true})
	check(f.state == "jump", "прыжок по нажатию")
	var jump_y := f.y
	f.update({})
	check(f.y < jump_y, "подъём в прыжке")
	for i in 120:
		f.update({})
	check(f.state == "idle" and f.on_ground, "приземление")
	f.update({"d": true})
	check(f.state == "crouch", "присед")
	f.update({})
	check(f.state == "idle", "выход из приседа")
	for i in 600:
		f.update({"l": true})
	check(is_equal_approx(f.x, 16.0), "упор в левую стену")
	for i in 600:
		f.update({"r": true})
	check(is_equal_approx(f.x, 760.0 - 16.0), "упор в правую стену")
	if failed == 0:
		print("OK: fighter")
	quit(1 if failed > 0 else 0)
