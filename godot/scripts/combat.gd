class_name Combat
extends RefCounted

# Правила боя из src/game/combat.js: спад урона, стан, блок, нокдаун.


static func combo_scale(f) -> float:
	var chain: int = f.combo if f.combo_t < 60 else 0
	return maxf(0.55, 1.0 - chain * 0.07)


static func hit_stun_for(att, opts: Dictionary = {}) -> int:
	var combo: int = att.combo if att.combo_t < 60 else 0
	if opts.get("launch", false):
		return 18
	return maxi(8, 18 - combo * 3)


static func mass_scale(f) -> float:
	var w: float = float(f.def.get("weight", 1.0))
	return clampf(1.12 - (w - 1.0) * 0.16, 0.82, 1.15)


static func resolve_hit(att, def, dmg: float, opts: Dictionary = {}) -> String:
	if def.defeated:
		return "miss"
	if def.invuln > 0:
		return "miss"
	var low_whiff: bool = opts.get("low", false) and not def.block_low
	var over_whiff: bool = opts.get("overhead", false) and def.block_low
	if def.state == "block" and not opts.get("throw", false) and not low_whiff and not over_whiff:
		def.hp = maxf(1.0, def.hp - 1.0)
		def.block_stun = 6
		def.damage_taken += 1.0
		att.rage = minf(100.0, att.rage + 1.0)
		def.rage = minf(100.0, def.rage + 1.0)
		def.vx = att.face * 2.0
		def.hvx = 0.0
		return "block"
	var d: float = dmg * float(att.def["dmg"]) * combo_scale(att)
	def.hp = maxf(0.0, def.hp - d)
	def.hit_stun = hit_stun_for(att, opts)
	def.block_stun = 0
	def.damage_taken += d
	def.atk = null
	att.combo = (att.combo if att.combo_t < 60 else 0) + 1
	att.combo_t = 0
	def.combo = 0
	att.rage = minf(100.0, att.rage + d * 1.1)
	def.rage = minf(100.0, def.rage + d * 0.9)
	if att.combo >= 3:
		att.rage = minf(100.0, att.rage + att.combo)
	def.flash = 4
	if def.hp <= 0.0:
		def.defeated = true
		def.state = "down"
		def.st = 0
		def.vx = 0.0
		def.hvx = 0.0
		def.vy = 0.0
		def.y = Fighter.FLOOR_Y + Fighter.GROUND_H
		return "hit"
	var mass := mass_scale(def)
	var kb: float = float(opts.get("kb", 5)) * (mass if opts.get("knock", false) else 1.0)
	var combo_knock: bool = att.combo >= 4
	if opts.get("launch", false) and not combo_knock:
		def.vy = -8.0
		def.vx = att.face * minf(3.0, kb)
		def.state = "hit"
		def.st = 0
		def.hvx = att.face * minf(3.0, kb)
	elif combo_knock or ((opts.get("knock", false) or d > 9.0) and not opts.get("chain", false)):
		def.state = "down"
		def.st = 0
		def.vx = att.face * kb
		def.vy = -5.0
		def.hvx = att.face * 3.0
	else:
		def.state = "hit"
		def.st = 0
		var pc: int = mini(6, att.combo)
		def.hvx = 0.0 if opts.get("still", false) else att.face * minf(5.2, 2.4 + pc * 0.5)
		if not opts.get("still", false) and att.on_ground:
			att.x = clampf(att.x - att.face * (1.2 + pc * 0.3), Fighter.WALL, Fighter.STAGE_W - Fighter.WALL)
		def.vy = -2.0 if def.on_ground else 0.0
	return "hit"
