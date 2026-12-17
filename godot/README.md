# KARNAGE — Godot

Порт браузерного файтинга KARNAGE на Godot 4.8 (GDScript, GL Compatibility).

**План порта и текущее состояние:** [docs/godot-port-plan.md](../docs/godot-port-plan.md)

## Запуск

Открыть `project.godot` в Godot 4.8 или из корня репозитория:

```bash
godot --headless --path godot --quit-after 5
```

## Управление (P1)

| Действие | Клавиша |
|---|---|
| Ходьба | `A` / `D` |
| Прыжок | `W` |
| Присед | `S` |
| Удар рукой | `J` (с вперёд/назад — командные нормалы, в приседе — апперкот) |
| Удар ногой | `K` (в приседе — подсечка, назад — roundhouse) |
| Блок | `L` |
| Сброс боя | `R` |

## Тесты

```bash
godot --headless --path godot --script res://tests/test_characters.gd
godot --headless --path godot --script res://tests/test_fighter.gd
godot --headless --path godot --script res://tests/test_combat.gd
```
