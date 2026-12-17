import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CH } from '../../src/data/characters.js';
import { createInput } from '../../src/game/input.js';
import { createCombat } from '../../src/game/combat.js';
import { createFighter } from '../../src/game/fighter.js';

// Правила против станлока (TD-02): спад стана в серии, нокдаун с 4-го хита,
// неуязвимость вставания. Headless-окружение без DOM, как в симуляции.
// Пути попадания как в бою: melee проверяет foe.state!=='down' (fighter.js),
// autoHit сам пропускает лежащих и неуязвимых, resolveHit — внутренний API.

const AW = 760, FL = 206, GR = 8;
const noop = () => {};
const S = { battle: { phase: 'fight' }, freeze: 0, fx: [], projs: [], shake: 0, GAME: 'fight', FRAME: 0 };
const SFX = new Proxy({}, { get: () => noop });
const { resolveHit, autoHit } = createCombat({ S, SFX, P: noop, blood: noop, spriteFx: () => false, rnd: (a, b) => a + Math.random() * (b - a), pick: a => a[0] });
const F = createFighter({ S, FL, GR, AW, clamp: (v, a, b) => v < a ? a : v > b ? b : v, lerp: (a, b, t) => a + (b - a) * t, rnd: (a, b) => a + Math.random() * (b - a), pick: a => a[0], P: noop, blood: noop, spriteFx: () => false, SFX, smoke: noop, resolveHit, autoHit });
const { Ctrl, KM1: k1, KM2: k2 } = createInput();

function makePair() {
  const a = new F(CH[0], new Ctrl(k1));
  const v = new F(CH[9], new Ctrl(k2));
  a.foe = v; v.foe = a;
  a.reset(340, 1); v.reset(360, -1); // в 20px — в радиусе autoHit
  return [a, v];
}

// жертва снова стоит: сбросить состояние перед следующим хитом серии
function standUp(v) {
  v.state = 'idle'; v.st = 0; v.invuln = 0; v.hitStun = 0; v.vx = 0; v.vy = 0; v.hvx = 0;
}

test('hitstun decays with combo length, floor 8', () => {
  const [a, v] = makePair();
  const expect = [18, 15, 12, 9, 8, 8];
  for (let i = 0; i < expect.length; i++) {
    a.combo = i; a.comboT = 0;
    standUp(v);
    resolveHit(a, v, 5, {});
    assert.equal(v.hitStun, expect[i], `combo ${i}: hitStun ${v.hitStun}`);
  }
});

test('4th consecutive hit knocks the victim down and resets their combo', () => {
  const [a, v] = makePair();
  a.combo = 3; a.comboT = 0; // resolveHit инкрементирует combo до веток: пост-значение 4
  resolveHit(a, v, 5, {});
  assert.equal(v.state, 'down', `state ${v.state}`);
  assert.equal(v.combo, 0, `victim combo ${v.combo}`);
});

test('first three hits of a series keep the victim standing in stagger', () => {
  const [a, v] = makePair();
  for (let i = 0; i < 3; i++) {
    a.combo = i; a.comboT = 0;
    standUp(v);
    resolveHit(a, v, 5, {});
    assert.equal(v.state, 'hit', `combo ${i}: state ${v.state}`);
  }
});

test('4th hit knocks down even when the target-combo chain flag is set', () => {
  const [a, v] = makePair();
  a.combo = 3; a.comboT = 0;
  resolveHit(a, v, 5, { chain: true });
  assert.equal(v.state, 'down', `state ${v.state}`);
});

test('target-combo chain parts keep standing until the 4th hit', () => {
  const [a, v] = makePair();
  for (let i = 0; i < 3; i++) {
    a.combo = i; a.comboT = 0;
    standUp(v);
    resolveHit(a, v, 5, { chain: true });
    assert.equal(v.state, 'hit', `combo ${i}: state ${v.state}`);
  }
  a.combo = 3; a.comboT = 0;
  standUp(v);
  resolveHit(a, v, 5, { chain: true });
  assert.equal(v.state, 'down');
});

test('4th hit of a launch juggle knocks down instead of relaunching', () => {
  const [a, v] = makePair();
  a.combo = 3; a.comboT = 0;
  resolveHit(a, v, 15, { launch: true });
  assert.equal(v.state, 'down', `state ${v.state}`);
});

test('autoHit cannot touch a downed victim', () => {
  const [a, v] = makePair();
  a.combo = 3; a.comboT = 0;
  resolveHit(a, v, 5, {});
  assert.equal(v.state, 'down');
  const hpBefore = v.hp;
  autoHit(a, 5);
  assert.equal(v.hp, hpBefore, 'downed victim took autoHit damage');
  assert.equal(v.state, 'down', 'downed victim state changed');
});

test('a fighter getting up is invulnerable for the whole getup', () => {
  const [a, v] = makePair();
  v.state = 'down'; v.st = 41; v.invuln = 0;
  v.update(1, a);
  assert.equal(v.state, 'getup');
  assert.ok(v.invuln >= 18, `getup invuln ${v.invuln}`);
  a.combo = 0; a.comboT = 0;
  assert.equal(resolveHit(a, v, 5, {}), 'miss', 'hit during getup');
  autoHit(a, 5);
  assert.ok(v.invuln >= 18, 'getup invuln consumed by autoHit');
});

test('getup lasts 18 frames and the fighter returns to idle', () => {
  const [a, v] = makePair();
  v.state = 'down'; v.st = 41; v.invuln = 0;
  v.update(1, a);
  assert.equal(v.state, 'getup');
  let frames = 0;
  while (v.state === 'getup' && frames < 40) { v.update(1, a); frames++; }
  assert.equal(v.state, 'idle');
  assert.equal(frames, 19, `getup frames ${frames}`);
});

test('a full down-getup cycle is untouchable: 41 down + 19 getup frames', () => {
  const [a, v] = makePair();
  v.state = 'down'; v.st = 0; v.invuln = 0; v.hp = 100;
  a.combo = 0; a.comboT = 0;
  const hpBefore = v.hp;
  const missesAtGetup = [];
  let frames = 0;
  while (frames < 80) {
    v.update(1, a);
    frames++;
    if (v.state === 'idle') break; // встал — окно защиты кончилось, дальше его можно бить
    autoHit(a, 5); // авто-путь: лежащих и неуязвимых пропускает сам
    if (v.state === 'getup') missesAtGetup.push(resolveHit(a, v, 5, {}));
  }
  assert.equal(frames, 60, `recovery frames ${frames}`); // 41 кадр лежания + 19 вставания
  assert.ok(missesAtGetup.length >= 18, `getup frames with resolveHit ${missesAtGetup.length}`);
  assert.ok(missesAtGetup.every(r => r === 'miss'), 'resolveHit landed during getup');
  assert.equal(v.hp, hpBefore, 'victim took damage during recovery');
});
