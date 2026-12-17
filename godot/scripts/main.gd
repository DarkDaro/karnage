extends Node2D

const WORLD := Vector2(424, 240)
const FLOOR_Y := 206
const GROUND_H := 8

const SKY := [Color("0a0e18"), Color("0e1626"), Color("16243a"), Color("1e3448")]
const FAR := Color("0c141e")
const FLOOR_TOP := Color("33383c")
const FLOOR_MAIN := Color("25282c")
const BORDER := Color("0e0b08")


func _ready() -> void:
	queue_redraw()


func _draw() -> void:
	var band_h := float(FLOOR_Y) / SKY.size()
	for i in SKY.size():
		draw_rect(Rect2(0, i * band_h, WORLD.x, band_h + 1.0), SKY[i])
	draw_rect(Rect2(0, FLOOR_Y - 46, WORLD.x, 46), FAR)
	draw_rect(Rect2(0, FLOOR_Y, WORLD.x, GROUND_H), FLOOR_TOP)
	draw_rect(Rect2(0, FLOOR_Y + GROUND_H, WORLD.x, WORLD.y - FLOOR_Y - GROUND_H), FLOOR_MAIN)
	draw_rect(Rect2(0, 0, WORLD.x, WORLD.y), BORDER, false, 1.0)
