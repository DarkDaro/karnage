class_name Fighter
extends RefCounted

const FLOOR_Y := 206.0
const GROUND_H := 8.0
const GRAVITY := 0.42
const STAGE_W := 760.0
const WALL := 16.0

const ATK := {
	"punch": {"d": 6.0, "wd": 5, "ac": 3, "rc": 8, "rng": 28.0, "hh": 0.72},
	"kick": {"d": 9.0, "wd": 7, "ac": 4, "rc": 11, "rng": 36.0, "hh": 0.6},
	"upper": {"d": 15.0, "wd": 6, "ac": 4, "rc": 15, "rng": 24.0, "hh": 0.5, "launch": true},
	"sweep": {"d": 10.0, "wd": 6, "ac": 3, "rc": 13, "rng": 38.0, "hh": 0.12, "low": true},
	"jkick": {"d": 10.0, "wd": 4, "ac": 8, "rc": 20, "rng": 34.0, "hh": 0.4, "overhead": true},
	"rh": {"d": 12.0, "wd": 8, "ac": 4, "rc": 15, "rng": 40.0, "hh": 0.55, "knock": true},
}

var def: Dictionary
var x := 0.0
var y := 0.0
var vx := 0.0
var vy := 0.0
var face := 1
var state := "idle"
var st := 0
var hp := 100.0
var hp_lag := 100.0
var rage := 0.0
var combo := 0
var combo_t := 99
var hit_stun := 18
var atk: Variant = null
var invuln := 0
var block_stun := 0
var block_low := false
var hvx := 0.0
var flash := 0
var defeated := false
var damage_taken := 0.0
var tilt := 0.0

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
	hp = 100.0
	hp_lag = 100.0
	rage = 0.0
	combo = 0
	combo_t = 99
	hit_stun = 18
	atk = null
	invuln = 0
	block_stun = 0
	block_low = false
	hvx = 0.0
	flash = 0
	defeated = false
	damage_taken = 0.0
	tilt = 0.0


func box() -> Rect2:
	var d := def
	var bh: float = float(d["h"]) * (0.55 if state == "crouch" else 1.0)
	return Rect2(x - 9.0 * float(d["bulk"]), y - bh, 18.0 * float(d["bulk"]), bh)


func atk_box() -> Variant:
	if atk == null:
		return null
	var A: Dictionary = atk["A"]
	var d := def
	var w: float = float(A.get("hw", A["rng"])) * float(d["bulk"])
	var t: String = atk["t"]
	if t == "jkick":
		return Rect2(x + (4.0 if face > 0 else -4.0 - w), y - float(d["h"]) * 0.05, w + 6.0, float(d["h"]) * 0.6)
	var hh: float = 12.0 if t == "sweep" else (34.0 if t == "upper" else 14.0)
	var top_off: float = 0.0 if t == "sweep" else 6.0
	return Rect2(x + (4.0 if face > 0 else -4.0 - w), y - float(d["h"]) * float(A["hh"]) - top_off, w + 6.0, hh)


func start_atk(type: String, key: String = "") -> void:
	var d := def
	var type2 := type
	var name := ""
	var stats: Dictionary = {}
	if key != "" and d.has("cmd") and d["cmd"].has(key):
		stats = d["cmd"][key]
		type2 = str(stats.get("t", type))
		name = str(stats.get("n", ""))
	var A: Dictionary = ATK[type2].duplicate()
	if d.has("norm") and d["norm"].has(type2):
		A.merge(d["norm"][type2], true)
	if not stats.is_empty():
		A.merge(stats, true)
		A.erase("n")
		A.erase("t")
	state = "atk"
	st = 0
	atk = {"t": type2, "name": name, "A": A, "hit": false, "blocked": false, "connected": false}


func update(inp: Dictionary, foe) -> void:
	var d := def
	var stunned := block_stun > 0
	if stunned:
		block_stun -= 1
	st += 1
	if combo_t < 99:
		combo_t += 1
	flash = maxi(0, flash - 1)
	hp_lag = maxf(hp, hp_lag - 0.4)
	if invuln > 0:
		invuln -= 1
	if defeated:
		tilt = lerpf(tilt, -1.4, 0.2)
		return
	if state == "hit" and st > hit_stun and on_ground:
		state = "idle"
		vx = 0.0

	if state in ["idle", "walk", "crouch", "block", "atk", "jump"]:
		var mv := 0
		if not stunned and state in ["idle", "walk", "jump"]:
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
		if on_ground and inp.get("b", false) and state in ["idle", "walk", "crouch"]:
			state = "block"
		elif state == "block" and not inp.get("b", false):
			state = "crouch" if inp.get("d", false) else "idle"
		block_low = state == "block" and inp.get("d", false)
		if not stunned and on_ground and state in ["idle", "walk", "crouch", "block"] and (inp.get("pP", false) or inp.get("pK", false)):
			_ground_press(inp)
		if state == "jump" and (inp.get("pP", false) or inp.get("pK", false)):
			start_atk("jkick")

	if state == "hit":
		vx = hvx
	if state == "down":
		tilt = lerpf(tilt, -1.4, 0.2)
		vx *= 0.9
		if st > 40:
			state = "getup"
			st = 0
			invuln = 19
	elif state == "getup":
		tilt = lerpf(tilt, 0.0, 0.15)
		if st > 18:
			state = "idle"
			tilt = 0.0
	elif on_ground:
		tilt = lerpf(tilt, 0.0, 0.3)

	vy += GRAVITY
	x += vx
	y += vy
	if y > FLOOR_Y + GROUND_H:
		y = FLOOR_Y + GROUND_H
		vy = 0.0
		if state == "jump":
			state = "idle"
		if state == "atk" and atk != null and atk["t"] == "jkick":
			state = "idle"
			atk = null
	x = clampf(x, WALL, STAGE_W - WALL)
	if state in ["idle", "walk", "crouch", "block"]:
		face = -1 if foe.x < x else 1

	if state == "atk" and atk != null:
		_attack_tick(foe)


func _ground_press(inp: Dictionary) -> void:
	var btn := "P" if inp.get("pP", false) else "K"
	var fwd: bool = inp.get("r", false) if face > 0 else inp.get("l", false)
	var back: bool = inp.get("l", false) if face > 0 else inp.get("r", false)
	var crouch: bool = inp.get("d", false)
	if not crouch and fwd and btn == "P":
		start_atk("punch", "fP")
	elif not crouch and fwd and btn == "K":
		start_atk("kick", "fK")
	elif not crouch and back and btn == "P":
		start_atk("punch", "bP")
	elif btn == "P":
		start_atk("upper" if crouch else "punch")
	elif crouch:
		start_atk("sweep")
	else:
		var back_k: bool = (inp.get("l", false) and not inp.get("r", false) and face > 0) or (inp.get("r", false) and not inp.get("l", false) and face < 0)
		start_atk("rh" if back_k else "kick")


func _attack_tick(foe) -> void:
	var A: Dictionary = atk["A"]
	var wd: int = int(A["wd"])
	var ac: int = int(A["ac"])
	var rc: int = int(A["rc"])
	if st > wd and st <= wd + ac and not atk["hit"] and foe.state != "down":
		var hb: Variant = atk_box()
		if hb != null and (hb as Rect2).intersects(foe.box()):
			var opts := {}
			for k in ["launch", "low", "overhead", "knock"]:
				if A.get(k, false):
					opts[k] = true
			opts["kb"] = float(A.get("kb", 5))
			var res: String = Combat.resolve_hit(self, foe, float(A["d"]), opts)
			atk["hit"] = true
			atk["blocked"] = res == "block"
			atk["connected"] = res == "hit"
	if st > wd + ac + rc:
		state = "idle"
		atk = null
