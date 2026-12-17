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

const P1_KEYS := {
	"move_left": KEY_A,
	"move_right": KEY_D,
	"jump": KEY_W,
	"crouch": KEY_S,
	"punch": KEY_J,
	"kick": KEY_K,
	"block": KEY_L,
}

var fighter: Fighter


func _ready() -> void:
	_setup_input()
	fighter = Fighter.new(Characters.by_id(0))
	fighter.reset(200.0, 1)
	queue_redraw()


func _setup_input() -> void:
	for action: String in P1_KEYS:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
			var ev := InputEventKey.new()
			ev.physical_keycode = P1_KEYS[action]
			InputMap.action_add_event(action, ev)


func _physics_process(_delta: float) -> void:
	var inp := {
		"l": Input.is_action_pressed("move_left"),
		"r": Input.is_action_pressed("move_right"),
		"pu": Input.is_action_just_pressed("jump"),
		"d": Input.is_action_pressed("crouch"),
	}
	fighter.update(inp)
	queue_redraw()


func _draw() -> void:
	var band_h := float(FLOOR_Y) / SKY.size()
	for i in SKY.size():
		draw_rect(Rect2(0, i * band_h, WORLD.x, band_h + 1.0), SKY[i])
	draw_rect(Rect2(0, FLOOR_Y - 46, WORLD.x, 46), FAR)
	draw_rect(Rect2(0, FLOOR_Y, WORLD.x, GROUND_H), FLOOR_TOP)
	draw_rect(Rect2(0, FLOOR_Y + GROUND_H, WORLD.x, WORLD.y - FLOOR_Y - GROUND_H), FLOOR_MAIN)
	_draw_fighter(fighter)
	draw_rect(Rect2(0, 0, WORLD.x, WORLD.y), BORDER, false, 1.0)


func _draw_fighter(f: Fighter) -> void:
	var d := f.def
	var bulk := float(d["bulk"])
	var h := float(d["h"]) * (0.55 if f.state == "crouch" else 1.0)
	var feet_y := f.y
	var top_y := feet_y - h
	var suit: Color = d["suit"]
	var skin: Color = d["skin"]
	var acc: Color = d["acc"]
	draw_circle(Vector2(f.x, feet_y), 10.0 * bulk, SHADOW)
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
	draw_circle(head_c + Vector2(f.face * 2.0, -5.0), 3.5, d["hair"])
	draw_rect(Rect2(head_c.x + f.face * 2.0 - 1.0, head_c.y - 1.0, 2.5, 2.0), OUTLINE)
