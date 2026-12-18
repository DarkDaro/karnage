import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AR } from '../../src/data/arenas.js';
import { BOSS, CH, DUMMY } from '../../src/data/characters.js';
import { ENDINGS } from '../../src/data/endings.js';
import {
  DICT, LANGS, getLang, pick, pickArena, pickEnding, pickName, setLang, t
} from '../../src/data/i18n.js';

const broken = /[\u0000-\u001f\u007f\ufffd]|undefined|\bNaN\b/;
const command = /^[DURLPK]+$/;

function cleanText(value, label) {
  assert.equal(typeof value, 'string', label);
  assert.ok(value.trim().length > 0, label);
  assert.equal(value, value.trim(), `${label}: пробелы по краям`);
  assert.ok(!broken.test(value), `${label}: битый символ`);
  assert.ok(!/\s{2,}/.test(value), `${label}: двойной пробел`);
}

test('player-facing fighter text is complete', () => {
  for (const fighter of [...CH, BOSS]) {
    for (const field of ['name', 'en', 'specN', 'spec2N', 'sup', 'throwN']) {
      cleanText(fighter[field], `${fighter.id}:${field}`);
    }
    for (const field of ['spec', 'spec2', 'fat']) {
      assert.match(fighter[field], command, `${fighter.name}:${field}`);
      assert.ok(/[PK]$/.test(fighter[field]), `${fighter.name}:${field} без ударной кнопки`);
    }
  }
});

test('arena and ending text has no empty or broken lines', () => {
  for (const arena of AR) cleanText(arena.n, 'arena');
  for (const ending of ENDINGS) {
    cleanText(ending.title, 'ending title');
    assert.equal(ending.lines.length, 2);
    for (const line of ending.lines) cleanText(line, ending.title);
  }
});

test('every ending is tied to a fighter id', () => {
  assert.equal(ENDINGS.length, CH.length);
  for (let i = 0; i < CH.length; i += 1) {
    assert.equal(ENDINGS[i].id, CH[i].id, `ending ${i}`);
  }
  assert.equal(new Set(ENDINGS.map((ending) => ending.id)).size, ENDINGS.length);
});

test('dictionary keys and placeholders match across languages', () => {
  assert.deepEqual(LANGS, ['ru', 'en']);
  const ruKeys = Object.keys(DICT.ru).sort();
  assert.deepEqual(Object.keys(DICT.en).sort(), ruKeys);
  for (const lang of LANGS) {
    for (const key of ruKeys) {
      const value = DICT[lang][key];
      assert.equal(typeof value, 'string', `${lang}:${key}`);
      assert.ok(value.trim().length > 0, `${lang}:${key}: пустая строка`);
      assert.ok(!broken.test(value), `${lang}:${key}: битый символ`);
      const vars = (value.match(/\{\w+\}/g) || []).sort();
      const base = (DICT.ru[key].match(/\{\w+\}/g) || []).sort();
      assert.deepEqual(vars, base, `${lang}:${key}: плейсхолдеры`);
    }
  }
});

test('english game data is complete', () => {
  for (const fighter of [...CH, BOSS]) {
    for (const field of ['specNEn', 'spec2NEn', 'supEn', 'throwNEn', 'throwCmdNEn', 'fatNEn']) {
      cleanText(fighter[field], `${fighter.id}:${field}`);
    }
    cleanText(fighter.target.nEn, `${fighter.id}:target.nEn`);
    for (const [key, move] of Object.entries(fighter.cmd)) {
      cleanText(move.nEn, `${fighter.id}:cmd.${key}.nEn`);
    }
  }
  for (const field of ['throwNEn', 'throwCmdNEn']) cleanText(DUMMY[field], `dummy:${field}`);
  for (const arena of AR) cleanText(arena.nEn, 'arena en');
  for (const ending of ENDINGS) {
    cleanText(ending.titleEn, `ending en title ${ending.id}`);
    assert.equal(ending.linesEn.length, 2, `ending en lines ${ending.id}`);
    for (const line of ending.linesEn) cleanText(line, `ending en line ${ending.id}`);
  }
});

test('touch labels are localized and distinct', () => {
  const keys = [
    'touchPunch', 'touchKick', 'touchThrow', 'touchCmdThrow',
    'touchSpec1', 'touchSpec2', 'touchSuper', 'touchFullscreen',
    'touchRotate', 'touchRotateHint', 'touchNext', 'touchStart',
    'touchBack', 'touchMenu', 'touchFight', 'touchContinue', 'touchRematch'
  ];
  for (const key of keys) {
    cleanText(DICT.ru[key], `ru:${key}`);
    cleanText(DICT.en[key], `en:${key}`);
    assert.notEqual(DICT.ru[key], DICT.en[key], `${key}: перевод не отличается`);
    assert.equal(DICT.ru[key], DICT.ru[key].toUpperCase(), `ru:${key}: не капсом`);
    assert.equal(DICT.en[key], DICT.en[key].toUpperCase(), `en:${key}: не капсом`);
  }
  for (const key of ['touchPunchAria', 'touchKickAria', 'touchBlockAria', 'touchThrowAria', 'touchCmdThrowAria', 'touchSpec1Aria', 'touchSpec2Aria', 'touchSuperAria', 'touchPauseAria', 'touchFullscreenAria', 'touchRotateAria', 'touchDpadUp', 'touchDpadDown', 'touchDpadLeft', 'touchDpadRight']) {
    cleanText(DICT.ru[key], `ru:${key}`);
    cleanText(DICT.en[key], `en:${key}`);
  }
  for (const lang of LANGS) {
    const labels = ['touchPunch', 'touchKick', 'touchThrow', 'touchCmdThrow', 'touchSpec1', 'touchSpec2', 'touchSuper'].map((key) => DICT[lang][key]);
    assert.equal(new Set(labels).size, labels.length, `${lang}: подписи кнопок боя повторяются`);
    if (lang === 'ru') {
      assert.equal(/[A-Za-z]/.test(labels.join(' ')), false, 'ru: латиница в подписях боя');
      assert.ok(/^[А-ЯЁ0-9 ]+$/.test(labels.join(' ')), 'ru: посторонние символы в подписях боя');
    }
  }
  cleanText(DICT.ru.pauseDummyBlock.replace('{v}', DICT.ru.on), 'ru:pauseDummyBlock');
  cleanText(DICT.en.pauseDummyBlock.replace('{v}', DICT.en.on), 'en:pauseDummyBlock');
  assert.equal(DICT.ru.pauseReset, 'СБРОС ТРЕНИРОВКИ');
  assert.equal(DICT.en.pauseReset, 'RESET TRAINING');
});

test('language switch localizes ui and data', () => {
  try {
    assert.equal(getLang(), 'ru');
    assert.equal(t('menuSettings'), 'НАСТРОЙКИ');
    assert.equal(pickName(CH[0]), CH[0].name);
    setLang('en');
    assert.equal(getLang(), 'en');
    assert.equal(t('menuSettings'), 'SETTINGS');
    assert.equal(t('round', { n: 2 }), 'ROUND 2');
    assert.equal(pickName(CH[0]), 'EMBER');
    assert.equal(pick(CH[0], 'specN'), CH[0].specNEn);
    assert.equal(pickArena(AR[0]), AR[0].nEn);
    assert.equal(pickEnding(ENDINGS[0]).title, ENDINGS[0].titleEn);
    setLang('fr');
    assert.equal(getLang(), 'en');
  } finally {
    setLang('ru');
  }
  assert.equal(getLang(), 'ru');
});
