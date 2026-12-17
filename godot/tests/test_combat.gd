extends SceneTree

var failed := 0


func check(cond: bool, msg: String) -> void:
	if not cond:
		failed += 1
		push_error("FAIL: " + msg)


func _init() -> void:
	var att := Fighter.new(Characters.by_id(0))
	var def := Fighter.new(Characters.by_id(3))
	att.reset(200.0, 1)
	def.reset(228.0, -1)
	var res := Combat.resolve_hit(att, def, 7.0, {})
	check(res == "hit", "прямой удар попадает")
	check(is_equal_approx(def.hp, 93.0), "урон 7 по Базальту")
	check(def.state == "hit" and att.combo == 1, "жертва в стане, комбо 1")

	att.reset(200.0, 1)
	def.reset(228.0, -1)
	def.state = "block"
	res = Combat.resolve_hit(att, def, 7.0, {})
	check(res == "block" and is_equal_approx(def.hp, 99.0), "блок режет урон до 1")
	check(def.block_stun == 6, "блокстан 6 кадров")

	att.reset(200.0, 1)
	def.reset(228.0, -1)
	att.combo = 2
	att.combo_t = 0
	check(is_equal_approx(Combat.combo_scale(att), 0.86), "спад урона на 3-м хите")
	att.combo = 4
	check(Combat.hit_stun_for(att) == 8, "стан падает до 8 на длинной серии")
	check(Combat.hit_stun_for(att, {"launch": true}) == 18, "launch даёт 18 стана")

	att.reset(200.0, 1)
	def.reset(228.0, -1)
	att.combo = 3
	att.combo_t = 0
	res = Combat.resolve_hit(att, def, 7.0, {})
	check(att.combo == 4 and def.state == "down", "4-й хит серии валит")

	att.reset(200.0, 1)
	def.reset(228.0, -1)
	att.combo = 3
	att.combo_t = 0
	res = Combat.resolve_hit(att, def, 7.0, {"chain": true})
	check(res == "hit" and def.state == "down", "4-й хит валит даже в target-цепочке")

	att.reset(200.0, 1)
	def.reset(228.0, -1)
	att.combo = 3
	att.combo_t = 0
	res = Combat.resolve_hit(att, def, 15.0, {"launch": true})
	check(res == "hit" and def.state == "down", "4-й хит launch-серии валит вместо подброса")

	att.reset(200.0, 1)
	def.reset(228.0, -1)
	def.invuln = 5
	res = Combat.resolve_hit(att, def, 7.0, {})
	check(res == "miss" and is_equal_approx(def.hp, 100.0), "неуязвимость отменяет удар")

	att.reset(200.0, 1)
	def.reset(228.0, -1)
	def.hp = 3.0
	res = Combat.resolve_hit(att, def, 7.0, {})
	check(def.hp == 0.0 and def.defeated and def.state == "down", "KO валит и помечает defeated")

	att.reset(200.0, 1)
	def.reset(230.0, -1)
	att.update({"pP": true}, def)
	check(att.state == "atk" and att.atk["t"] == "punch", "J запускает прямой удар")
	for i in 12:
		att.update({}, def)
		def.update({}, att)
	check(def.hp < 100.0 and att.combo == 1, "удар по вводу доходит и наносит урон")

	att.reset(200.0, 1)
	def.reset(230.0, -1)
	def.update({"b": true}, att)
	check(def.state == "block", "L включает блок")
	var hp_before := def.hp
	att.update({"r": true, "pP": true}, def)
	check(att.atk["name"] == "ПЛАМЕННЫЙ ПРЯМОЙ", "вперёд+P даёт командный нормал")
	for i in 14:
		att.update({}, def)
		def.update({"b": true}, att)
	check(is_equal_approx(def.hp, hp_before - 1.0), "блок по вводу пропускает 1 урона")

	att.reset(200.0, 1)
	def.reset(230.0, -1)
	def.state = "down"
	def.st = 0
	for i in 41:
		def.update({}, att)
	check(def.state == "getup" and def.invuln == 19, "вставание даёт 19 кадров неуязвимости")
	for i in 19:
		def.update({}, att)
	check(def.state == "idle" and def.invuln == 0, "после вставания возврат в стойку без неуязвимости")

	if failed == 0:
		print("OK: combat")
	quit(1 if failed > 0 else 0)
