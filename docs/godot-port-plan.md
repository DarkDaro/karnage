---
дата: 2026-12-18
раздел: порт KARNAGE на Godot (папка godot/)
статус: этап 0 и каркас этапа 1 закрыты (данные, движение, бой, ввод P1/P2), следующий — выбор бойцов и экранный бой
---

# Порт KARNAGE на Godot — план и состояние

## Цель

Перенести браузерный файтинг KARNAGE с Canvas 2D (JavaScript) на движок Godot 4.x
на GDScript. Сохранить ростер (13 бойцов, босс, манекен), 10 арен, боевые правила,
режимы (аркада, VS CPU, 2P, тренировка), звук и мобильное управление.
JS-версия на GitHub Pages продолжает работать параллельно и не изменяется.

## Целевые платформы

- Windows (desktop, exe) — основная цель отладки и сборки.
- Web (HTML5) — экспорт Godot, проверить размер сборки и single-thread режим.
- Android / iOS — touch-управление, safe-area, fullscreen, portrait/landscape.
- Текущая стадия — прототип в редакторе, без экспорта.

## Соглашения

- Движок: Godot 4.8-stable, рендер GL Compatibility, GDScript.
- Логический мир: 424×240, пол на `y=206`, зона пола `GROUND_H=8`, бойцы `y=214`.
- Физика потактерная (60 Гц): константы из JS (`GRAVITY=0.42`, `spd`, `jmp`)
  считаются на кадр в `_physics_process`, без умножения на `delta`.
- Арена боя ограничена `WALL=16..AW-16` (`AW=760`), мир камеры — 424×240.
- Данные бойцов хранятся в `godot/data/characters.json` (генерируется из
  `src/data/characters.js`), цвета переводятся в `Color` загрузчиком `Characters`.
- Текст — UTF-8 без BOM. Новые файлы — LF.
- Исходники веб-версии (`src/`, `release/`, `tests/`, `tools/`) не трогать.
- Ничего не удалять из существующих файлов; устаревшее комментировать или архивировать.

## Структура Godot-проекта

```text
godot/
  project.godot              мир 424×240, окно 1272×720, stretch canvas_items/keep, nearest
  main.tscn                  главная сцена (Node2D + scripts/main.gd)
  scripts/
    main.gd                  ввод P1/P2, цикл боя, разделение бойцов, HUD, отрисовка-заглушка
    characters.gd            class_name Characters — загрузка JSON, by_id/roster/boss/dummy
    fighter.gd               class_name Fighter — состояния, физика, нормалы, попадания
    combat.gd                class_name Combat — resolve_hit, блок, стан, спад урона, нокдаун
  data/
    characters.json          CH (13), BOSS, DUMMY, weightMax из characters.js
  tests/
    test_characters.gd       headless-проверка данных и кириллицы
    test_fighter.gd          headless-проверка движения и приседания
    test_combat.gd           headless-проверка боя и правил против станлока
    test_input.gd            headless-проверка Input Map и управления P2
```

## Что уже сделано

### Каркас и мир
- `project.godot`: viewport 424×240, override окна 1272×720, stretch `canvas_items` / `keep`,
  `default_texture_filter=0` (nearest), `gl_compatibility`.
- `main.gd`: небо 4 полосами (палитра арены «ДОК»), дальний план, пол `y=206`, рамка.
  Пока процедурная заглушка, без слоёв ассетов.

### Данные
- `characters.json` получен из `src/data/characters.js`: 13 бойцов, `BOSS`, `DUMMY`,
  `weightMax`; сохранены `norm`, `cmd`, `target`, `roles`, `throw*`, `fat*`, `supT`.
- `Characters` читает JSON, ищет по id, кэширует; цвета (`skin`, `suit`, `acc`, `hair`,
  `throwC`, `fatC`) конвертируются в `Color`.
- Проверка `test_characters.gd`: 13 бойцов, имена «ЭМБЕР», «ВЕГА», «КАЙЗЕР-ПРАЙМ»,
  «МАНЕКЕН», скорость Эмбера 2.05, Базальт — грэпплер, цвета `Color`, нормалы на месте.

### Движение (Эмбер)
- `Fighter`: состояния `idle`, `walk`, `crouch`, `jump`, `block`, `atk`, `hit`, `down`, `getup`;
  гравитация 0.42, прыжок `-jmp`, присед, стены 16..744, разворот к противнику.
- Ввод: P1 — `A/D` ходьба, `W` прыжок, `S` присед, `L` блок, `J` рука, `K` нога;
  P2 — стрелки `←/→` ходьба, `↑` прыжок, `↓` присед, `P` блок, `I` рука, `O` нога;
  `R` — сброс боя. Действия `p1_*`, `p2_*`, `reset` объявлены в `project.godot` (`[input]`,
  физические клавиши), `main.gd` читает их через `_read_player(prefix)`.
- `test_fighter.gd`: скорость ходьбы, прыжок и приземление, присед, упор в обе стены.
- `test_input.gd`: все 15 действий и их клавиши в Input Map, P2 ходит, бьёт, прыгает и
  блокирует по реальным событиям клавиш, ввод P2 не двигает P1.

### Бой
- `Combat` (порт `src/game/combat.js`): `resolve_hit`, `combo_scale`, `hit_stun_for`,
  `mass_scale`; блок режет урон до 1 и даёт блокстан 6; спад урона 7% за хит (минимум 0.55);
  стан `max(8, 18 - combo*3)`, launch — 18; 4-й хит серии валит; масса гасит отброс
  при knock; отдача атакующего при попадании; неуязвимость (`invuln`) отменяет удар.
- `Fighter`: таблица `ATK`, старт нормалов (`punch`, `kick`, `upper`, `sweep`, `jkick`, `rh`),
  командные нормалы `fP`/`fK`/`bP` из `def.cmd`, `norm`-профили из JSON, хитбоксы `box()` /
  `atk_box()`, активные кадры `wd..wd+ac`, серия `atk` → `idle` через `wd+ac+rc`.
- Нокдаун: `down` 40 кадров → `getup` 19 кадров с неуязвимостью 19 (`invuln`), затем `idle`.
- `main.gd`: P1 — Эмбер (управление), P2 — Базальт (статичный манекен), оба на арене;
  разделение корпусов (pushbox 16 px), HUD: полосы HP с отстающей жёлтой полосой, имена,
  надпись «K.O.» и подсказка сброса. Бойцы рисуются упрощёнными фигурами (`_draw`),
  поза удара и блока, вспышка при попадании, лежачая поза при нокдауне/KO.
- `test_combat.gd`: попадание, урон 7, блок до 1 и блокстан, спад урона, спад стана,
  нокдаун с 4-го хита, неуязвимость, KO, удар по вводу `J`, командный нормал вперёд+P,
  блок по вводу `L`, вставание и 19 кадров неуязвимости.

### Упрощения текущей стадии
- KO помечается сразу в `Combat.resolve_hit`: `hp<=0` → `defeated`, `down`, тело у пола.
  Полноценные раунды/фазы/победитель появятся в отдельном модуле матча.
- Нет спецприёмов, снарядов, суперов, бросков, фаталити, частиц, звука, UI-экранов.
- Арена — процедурная заглушка; ассеты не подключены.
- P2 не управляется и не имеет ИИ (стоит в стойке, разворачивается к P1).

## Карта переноса JS → Godot

| Источник JS | Строк | Куда в Godot | Статус |
|---|---|---|---|
| `src/game/core/state.js` | 77 | `scripts/state.gd` | не начато |
| `src/game/fighter.js` | 219 | `scripts/fighter.gd` | частично: движение, нормалы, станы, нокдаун; нет спецов/суперов/бросков |
| `src/game/combat.js` | 76 | `scripts/combat.gd` | ядро перенесено (без `autoHit`, grab/throw/finish) |
| `src/game/input.js` | 19 | `scripts/input.gd` + Input Map | частично: P1-клавиши в `main.gd`; нет буфера, touch, P2 |
| `src/game/fx/particles.js` | 78 | `scripts/particles.gd` | не начато |
| `src/game/world/arena.js` | 234 | `scripts/arena.gd` | не начато (заглушка в `main.gd`) |
| `src/game/karnage.js` | 880 | `scripts/match.gd`, `scripts/screens/*.gd` | не начато |
| `src/render/render.js` | 321 | `scripts/render/*.gd` | не начато |
| `src/render/fighter-art.js` | 564 | `scripts/render/fighter_art.gd` | не начато (простая заглушка в `main.gd`) |
| `src/render/ability-fx.js` | 796 | `scripts/render/ability_fx.gd` | не начато |
| `src/render/ui-art.js` | 528 | `scripts/render/ui_art.gd` | не начато |
| `src/audio/audio.js` | 187 | `scripts/audio.gd` (autoload) | не начато |
| `src/data/characters.js` | 246 | `data/characters.json` + `characters.gd` | готово |
| `src/data/arenas.js`, `endings.js` | 31 | `data/arenas.json`, `data/endings.json` | не начато |
| `src/assets/*` (манифесты, загрузчики) | 513 | `scripts/assets.gd` | не начато |
| `localStorage` | — | `user://settings.cfg`, `user://arcade.json` | не начато |

## Этапы

### Этап 0 — план и окружение (закрыт)
- Godot 4.8-stable, проект `godot/`, пустая сцена, проверка headless-запуска.

### Этап 1 — вертикальный срез (в работе)
- [x] Мир 424×240, пол, рамка.
- [x] Данные бойцов в JSON и загрузчик.
- [x] Движение и ввод P1.
- [x] Два бойца на арене, нормалы, блок, HP, HUD, KO.
- [x] Управление P2 (стрелки/I/O/P) и вынос Input Map в `project.godot`.
- [ ] Выбор бойцов и экранный прогон боя на реальном окне.

### Этап 2 — боевое ядро
- [ ] Буфер ввода и относительные направления (`matchRel`, окна бросков, hitstop-очередь).
- [ ] Спецприёмы `spec`/`spec2`, снаряды всех типов и `cast`/`frozen`/`net` состояния.
- [ ] Суперы (`supT`), армор, `rage`.
- [ ] Броски `P+K` / `D+P+K`, захват, удержание, именное добивание.
- [ ] Target-combo, special cancel, damage scaling в полном объёме.
- [ ] Фаталити: окно FINISH HIM, ввод комбинаций, защита жертвы.
- [ ] Матч: фазы intro/fight/finish/ko/over, 3 раунда, двойной KO, победитель.
- [ ] Headless-тесты на все правила (аналог `tests/unit/combat.test.mjs`).

### Этап 3 — рендер
- [ ] `fighter_art.gd`: процедурные бойцы, лица, гир, портреты (через `_draw()`).
- [ ] `ability_fx.gd`: снаряды, суперы, фаталити.
- [ ] `render.gd`: HUD, шкалы ярости, комбо-счётчик, ударные эффекты.
- [ ] `ui_art.gd`: титул, логотип, фон меню.
- [ ] Кэш портретов (SubViewport/ImageTexture), не более 2 портретов за кадр.

### Этап 4 — UI, режимы, сохранения
- [ ] Меню, выбор бойца, VS, пауза, зал славы, финал, настройки.
- [ ] Аркада: 11 противников + «КАЙЗЕР-ПРАЙМ», продолжение, рекорды (`user://`).
- [ ] VS CPU (7 тестовых боёв как ориентир), 2P, тренировка (`T`/`R`).
- [ ] 13 концовок на экране победителя.
- [ ] Язык интерфейса русский; английская локализация — позже по `docs/ROADMAP.md`.

### Этап 5 — ассеты, FX, арены, звук
- [ ] `data/arenas.json` + 10 арен × 4 слоя (`assets/arenas/0..9`), параллакс, свет,
      туман, погода; передний слой не перекрывает бойцов.
- [ ] 10 FX-атласов (`assets/fx/fx.json`), nearest-neighbor, те же имена.
- [ ] Аудио: банк `assets/audio`, приоритетная загрузка SFX, музыка через один плеер,
      голос диктора, громкость/выкл, сохранение настроек.
- [ ] Шрифты `assets/fonts` (WOFF2): проверить загрузку `FontFile`; при отказе
      конвертировать в TTF с сохранением OFL-лицензий.
- [ ] UI-кит: 9-slice из `assets/ui`.

### Этап 6 — платформы и экспорт
- [ ] Windows exe (экспорт-шаблоны 4.8-stable).
- [ ] Web (HTML5): размер сборки, заголовки/потоки; проверить single-thread режим.
- [ ] Android: touch D-pad/кнопки, safe-area, fullscreen, orientation, раскладка
      landscape/portrait (в JS landscape расширяет ширину мира к 20:9, portrait — 424×240).
- [ ] iOS: проверить ограничения fullscreen/orientation-lock.
- [ ] PWA-манифест и установка на домашний экран — только если требуется для Web.

## Проверка и тесты

Запуск сцены без окна:

```bash
godot --headless --path godot --quit-after 5
```

Тесты (должны печатать `OK: <имя>` и возвращать код 0):

```bash
godot --headless --path godot --script res://tests/test_characters.gd
godot --headless --path godot --script res://tests/test_fighter.gd
godot --headless --path godot --script res://tests/test_combat.gd
godot --headless --path godot --script res://tests/test_input.gd
```

После правки скриптов — `--import --quit` перед тестами, если менялись `class_name`.

## Инварианты

- `reset()` очищает `combo`, `comboT`, `spec2go`, `pale`, `netT`, `frozen`, `defeated`,
  `damageTaken`, `invuln`, `blockStun`, `grabbedBy`, `throwTarget`.
- Фаталити не прерывается уроном; побеждённый не встаёт до `startRound`.
- Спецприёмы и фаталити читают `←`/`→` относительно взгляда.
- Рендер не меняет боевое состояние.
- Длинная серия: стан падает до 8 кадров, 4-й хит валит, вставание неуязвимо.
- Урон масштабируется `max(0.55, 1 - combo*0.07)`, масса гасит knockback.

## Риски и решения

- **Процедурный рендер (~2200 строк JS)** — переносить в `CanvasItem._draw()`
  в тех же координатах 424×240; `globalCompositeOperation` (`lighter`, `screen`) —
  через `CanvasItemMaterial`/шейдер; радиальные и линейные градиенты —
  шейдер или предрендер текстуры. Скелеты/ноды — только после паритета.
- **Web-экспорт** — сборка весит десятки МБ, потоки требуют COOP/COEP (GitHub Pages
  их не отдаёт); проверить single-thread. До подтверждения браузерная версия — JS.
- **WOFF2** — проверить `FontFile` в Godot 4.8; резерв — TTF.
- **Тесты** — Playwright/Node не переносятся; правила боя проверять headless GDScript.

## Следующие шаги

1. ~~P2-управление (стрелки, `I`/`O`/`P`), разворот по вводу и Input Map в
   `project.godot`~~ — сделано 2026-12-23.
2. Экранный прогон на реальном окне и выбор бойцов (P1/P2).
3. Буфер ввода, `matchRel`, спецприёмы и снаряды (сначала Эмбер: `DRP` и `DRK`).
4. Раунды и фазы матча в `scripts/match.gd` вместо локального KO в `combat.gd`.
5. Перенос рендера бойцов (`fighter_art.gd`) и HUD из `render.js`.
6. Арена из ассетов + FX-атласы + аудиобанк.
7. Экспорт Windows exe, затем Web и mobile-проверка.

## Ссылки

- Витрина/запуск порта: `godot/README.md`.
- Веб-версия: корневой `README.md`, `docs/STATUS.md`, `docs/HANDOFF.md`.
- Исходные данные и правила: `src/data/characters.js`, `src/game/combat.js`,
  `src/game/fighter.js`, `src/game/karnage.js`.
