class_name Characters
extends RefCounted

const DATA_PATH := "res://data/characters.json"
const COLOR_KEYS := ["skin", "suit", "acc", "hair", "throwC", "fatC"]

static var _cache: Dictionary = {}


static func data() -> Dictionary:
	if _cache.is_empty():
		var text := FileAccess.get_file_as_string(DATA_PATH)
		var parsed: Variant = JSON.parse_string(text)
		if typeof(parsed) != TYPE_DICTIONARY:
			push_error("Не удалось прочитать " + DATA_PATH)
			return {}
		_convert(parsed)
		_cache = parsed
	return _cache


static func roster() -> Array:
	return data().get("ch", [])


static func by_id(id: int) -> Dictionary:
	for c: Dictionary in roster():
		if int(c["id"]) == id:
			return c
	return {}


static func boss() -> Dictionary:
	return data().get("boss", {})


static func dummy() -> Dictionary:
	return data().get("dummy", {})


static func _convert(node: Variant) -> void:
	if typeof(node) == TYPE_DICTIONARY:
		for key in node:
			var v: Variant = node[key]
			if key in COLOR_KEYS and typeof(v) == TYPE_STRING and (v as String).begins_with("#"):
				node[key] = Color(v)
			else:
				_convert(v)
	elif typeof(node) == TYPE_ARRAY:
		for item: Variant in node:
			_convert(item)
