extends SceneTree

var failed := 0


func check(cond: bool, msg: String) -> void:
	if not cond:
		failed += 1
		push_error("FAIL: " + msg)


func _init() -> void:
	var roster := Characters.roster()
	check(roster.size() == 13, "в ростере 13 бойцов")
	check(Characters.by_id(0)["name"] == "ЭМБЕР", "имя Эмбера не искажено")
	check(Characters.by_id(12)["name"] == "ВЕГА", "имя Веги не искажено")
	check(Characters.boss()["name"] == "КАЙЗЕР-ПРАЙМ", "имя босса не искажено")
	check(Characters.dummy()["name"] == "МАНЕКЕН", "имя манекена не искажено")
	check(is_equal_approx(float(Characters.by_id(0)["spd"]), 2.05), "скорость Эмбера 2.05")
	check(Characters.by_id(3)["grappler"] == true, "Базальт — грэпплер")
	check(Characters.by_id(0)["skin"] is Color, "цвета переведены в Color")
	check(Characters.by_id(0)["norm"].has("punch") and Characters.by_id(0)["cmd"].has("fP"), "нормалы и командные нормалы на месте")
	if failed == 0:
		print("OK: characters")
	quit(1 if failed > 0 else 0)
