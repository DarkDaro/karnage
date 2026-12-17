class_name Fighter
extends RefCounted

const FLOOR_Y := 206.0
const GROUND_H := 8.0
const GRAVITY := 0.42
const STAGE_W := 760.0
const WALL := 16.0

var def: Dictionary
var x := 0.0
var y := 0.0
var vx := 0.0
var vy := 0.0
var face := 1
var state := "idle"
var st := 0

var on_ground: bool:
	get:
		return y >= FLOOR_Y + GROUND_H - 0.5


func _init(character: Dictionary) -> void:
	def = character
	reset(200.0, 1)


func reset(px: float, pface: int) -> void:
	x = px
	y = FLOOR_Y + GROUND_H
	vx = 0.0
	vy = 0.0
	face = pface
	state = "idle"
	st = 0


func update(inp: Dictionary) -> void:
	var d := def
	st += 1
	var mv := 0
	if inp.get("l", false) and not inp.get("r", false):
		mv = -1
	elif inp.get("r", false) and not inp.get("l", false):
		mv = 1
	vx = mv * float(d["spd"])
	if mv != 0 and on_ground and state == "idle":
		state = "walk"
	if mv == 0 and state == "walk":
		state = "idle"
	if on_ground and inp.get("d", false) and state in ["idle", "walk"]:
		state = "crouch"
	if state == "crouch" and not inp.get("d", false):
		state = "idle"
	if inp.get("pu", false) and on_ground and state in ["idle", "walk"]:
		vy = -float(d["jmp"])
		state = "jump"
	vy += GRAVITY
	x += vx
	y += vy
	if y > FLOOR_Y + GROUND_H:
		y = FLOOR_Y + GROUND_H
		vy = 0.0
		if state == "jump":
			state = "idle"
	x = clampf(x, WALL, STAGE_W - WALL)
