extends Node2D

const WORLD := Vector2(424, 240)
const FLOOR_Y := 206
const GROUND_H := 8

const SKY := [Color("0a0e18"), Color("0e1626"), Color("16243a"), Color("1e3448")]
const FAR := Color("0c141e")
const FLOOR_TOP := Color("33383c")
const FLOOR_MAIN := Color("25282c")
const BORDER := Color("0e0b08")
const OUTLINE := Color("0e0b08")
const SHADOW := Color(0, 0, 0, 0.35)

# 2026-12-23: действия перенесены в project.godot [input], ручная регистрация не нужна.
# const P1_KEYS := {
# 	"move_left": KEY_A,
# 	"move_right": KEY_D,
# 	"jump": KEY_W,
# 	"crouch": KEY_S,
# 	"punch": KEY_J,
# 	"kick": KEY_K,
# 	"block": KEY_L,
# 	"reset": KEY_R,
# }

var p1: Fighter
var p2: Fighter


func _ready() -> void:
	p1 = Fighter.new(Characters.by_id(0))
	p2 = Fighter.new(Characters.by_id(3))
	_reset()
	queue_redraw()


# 2026-12-23: действия перенесены в project.godot [input], ручная регистрация не нужна.
# func _setup_input() -> void:
# 	for action: String in P1_KEYS:
# 		if not InputMap.has_action(action):
# 			InputMap.add_action(action)
# 			var ev := InputEventKey.new()
# 			ev.physical_keycode = P1_KEYS[action]
# 			InputMap.action_add_event(action, ev)


func _reset() -> void:
	p1.reset(190.0, 1)
	p2.reset(258.0, -1)


func _read_player(prefix: String) -> Dictionary:
	return {
		"l": Input.is_action_pressed(prefix + "left"),
		"r": Input.is_action_pressed(prefix + "right"),
		"pu": Input.is_action_just_pressed(prefix + "jump"),
		"d": Input.is_action_pressed(prefix + "crouch"),
		"b": Input.is_action_pressed(prefix + "block"),
		"pP": Input.is_action_just_pressed(prefix + "punch"),
		"pK": Input.is_action_just_pressed(prefix + "kick"),
	}


func _physics_process(_delta: float) -> void:
	if Input.is_action_just_pressed("reset"):
		_reset()
	p1.update(_read_player("p1_"), p2)
	p2.update(_read_player("p2_"), p1)
	_separate(p1, p2)
	queue_redraw()


func _separate(a: Fighter, b: Fighter) -> void:
	if a.defeated or b.defeated:
		return
	var dx := a.x - b.x
	if absf(dx) < 16.0 and absf(a.y - b.y) < 40.0:
		var push := (16.0 - absf(dx)) / 2.0 * (-1.0 if dx < 0.0 else 1.0)
		a.x = clampf(a.x + push, Fighter.WALL, Fighter.STAGE_W - Fighter.WALL)
		b.x = clampf(b.x - push, Fighter.WALL, Fighter.STAGE_W - Fighter.WALL)


func _draw() -> void:
	var band_h := float(FLOOR_Y) / SKY.size()
	for i in SKY.size():
		draw_rect(Rect2(0, i * band_h, WORLD.x, band_h + 1.0), SKY[i])
	draw_rect(Rect2(0, FLOOR_Y - 46, WORLD.x, 46), FAR)
	draw_rect(Rect2(0, FLOOR_Y, WORLD.x, GROUND_H), FLOOR_TOP)
	draw_rect(Rect2(0, FLOOR_Y + GROUND_H, WORLD.x, WORLD.y - FLOOR_Y - GROUND_H), FLOOR_MAIN)
	_draw_fighter(p2)
	_draw_fighter(p1)
	_draw_hud()
	draw_rect(Rect2(0, 0, WORLD.x, WORLD.y), BORDER, false, 1.0)


func _draw_hud() -> void:
	var font := ThemeDB.fallback_font
	_draw_hp_bar(Rect2(12, 10, 176, 10), p1, Color("7ac83a"))
	_draw_hp_bar(Rect2(236, 10, 176, 10), p2, Color("d84a2a"))
	draw_string(font, Vector2(12, 30), str(p1.def["name"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 8, Color("e8e0c0"))
	draw_string(font, Vector2(236, 30), str(p2.def["name"]), HORIZONTAL_ALIGNMENT_RIGHT, 176, 8, Color("e8e0c0"))
	if p1.defeated or p2.defeated:
		draw_string(font, Vector2(0, 128), "K.O.", HORIZONTAL_ALIGNMENT_CENTER, WORLD.x, 24, Color("e02020"))
		draw_string(font, Vector2(0, 146), "R — заново", HORIZONTAL_ALIGNMENT_CENTER, WORLD.x, 8, Color("e8e0c0"))


func _draw_hp_bar(r: Rect2, f: Fighter, col: Color) -> void:
	draw_rect(r.grow(1.5), OUTLINE)
	draw_rect(r, Color("2a2a2a"))
	var lag_w: float = r.size.x * clampf(f.hp_lag / 100.0, 0.0, 1.0)
	draw_rect(Rect2(r.position.x, r.position.y, lag_w, r.size.y), Color("f0c040"))
	var w: float = r.size.x * clampf(f.hp / 100.0, 0.0, 1.0)
	draw_rect(Rect2(r.position.x, r.position.y, w, r.size.y), col)


func _draw_fighter(f: Fighter) -> void:
	var d := f.def
	var bulk := float(d["bulk"])
	var h := float(d["h"]) * (0.55 if f.state == "crouch" else 1.0)
	var feet_y := f.y
	var top_y := feet_y - h
	var suit: Color = d["suit"]
	var skin: Color = d["skin"]
	var hair: Color = d["hair"]
	var acc: Color = d["acc"]
	if f.flash > 0:
		suit = suit.lerp(Color.WHITE, 0.7)
		skin = skin.lerp(Color.WHITE, 0.7)
	draw_circle(Vector2(f.x, feet_y), 10.0 * bulk, SHADOW)
	if f.defeated or f.state == "down" or f.state == "getup":
		var lie := Rect2(f.x - 16.0 * bulk, feet_y - 12.0, 32.0 * bulk, 12.0)
		draw_rect(lie.grow(1.5), OUTLINE)
		draw_rect(lie, suit)
		draw_circle(Vector2(f.x + f.face * 18.0 * bulk, feet_y - 6.0), 6.0, skin)
		return
	var hip_y := top_y + h * 0.55
	draw_line(Vector2(f.x - 4.0 * bulk, hip_y), Vector2(f.x - 5.0 * bulk, feet_y), OUTLINE, 7.0)
	draw_line(Vector2(f.x + 4.0 * bulk, hip_y), Vector2(f.x + 5.0 * bulk, feet_y), OUTLINE, 7.0)
	draw_line(Vector2(f.x - 4.0 * bulk, hip_y), Vector2(f.x - 5.0 * bulk, feet_y), suit, 4.0)
	draw_line(Vector2(f.x + 4.0 * bulk, hip_y), Vector2(f.x + 5.0 * bulk, feet_y), suit, 4.0)
	var torso := Rect2(f.x - 9.0 * bulk, top_y + h * 0.22, 18.0 * bulk, h * 0.38)
	draw_rect(torso.grow(1.5), OUTLINE)
	draw_rect(torso, suit)
	draw_rect(Rect2(f.x - 9.0 * bulk, top_y + h * 0.22, 18.0 * bulk, 3.0), acc)
	var head_c := Vector2(f.x, top_y + h * 0.12)
	draw_circle(head_c, 7.5, OUTLINE)
	draw_circle(head_c, 6.0, skin)
	draw_circle(head_c + Vector2(f.face * 2.0, -5.0), 3.5, hair)
	draw_rect(Rect2(head_c.x + f.face * 2.0 - 1.0, head_c.y - 1.0, 2.5, 2.0), OUTLINE)
	if f.state == "block":
		var arm_x := f.x + f.face * 9.0 * bulk
		draw_line(Vector2(arm_x, top_y + h * 0.34), Vector2(arm_x + f.face * 2.0, top_y + h * 0.62), OUTLINE, 6.0)
		draw_line(Vector2(arm_x, top_y + h * 0.34), Vector2(arm_x + f.face * 2.0, top_y + h * 0.62), acc, 3.0)
	if f.state == "atk" and f.atk != null:
		_draw_strike(f, top_y, h, feet_y, bulk, skin, acc)


func _draw_strike(f: Fighter, top_y: float, h: float, feet_y: float, bulk: float, skin: Color, acc: Color) -> void:
	var A: Dictionary = f.atk["A"]
	var wd: int = int(A["wd"])
	var ac: int = int(A["ac"])
	var total: int = maxi(1, wd + ac)
	var phase := clampf(float(f.st) / float(total), 0.0, 1.0)
	var reach: float = float(A.get("hw", A["rng"])) * bulk * (0.35 + 0.65 * phase)
	var t: String = f.atk["t"]
	var active: bool = f.st > wd and f.st <= wd + ac
	var col: Color = Color("fff8d8") if active else (acc if t in ["kick", "sweep", "rh", "jkick"] else skin)
	var from := Vector2(f.x + f.face * 4.0 * bulk, top_y + h * 0.34)
	if t in ["kick", "sweep", "rh", "jkick"]:
		from = Vector2(f.x + f.face * 4.0 * bulk, feet_y - 6.0 if t == "sweep" else top_y + h * 0.72)
	var to := from + Vector2(f.face * reach, 0.0)
	if t == "upper":
		to = from + Vector2(f.face * reach * 0.6, -h * 0.35)
	draw_line(from, to, OUTLINE, 9.0)
	draw_line(from, to, col, 5.0)
