/* global window, document, localStorage, CanvasRenderingContext2D */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before, test } from 'node:test';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '..', '..');
const port = 8717;
const entry = `http://127.0.0.1:${port}/dev.html?debug=1`;

let browser;
let page;
let server;

async function ready() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/dev.html`);
      if (response.ok) return;
    } catch {
      // server is still starting
    }
    await delay(100);
  }
  throw new Error('dev server did not start');
}

async function waitGame(target) {
  await target.waitForFunction(() => Boolean(window.KARNAGE), null, { polling: 100 });
}

async function tapLogical(target, x, y) {
  const pt = await target.evaluate(([lx, ly]) => {
    const K = window.KARNAGE;
    const rect = document.getElementById('cv').getBoundingClientRect();
    return { x: rect.left + lx * rect.width / K.RW, y: rect.top + ly * rect.height / K.RH };
  }, [x, y]);
  await target.touchscreen.tap(pt.x, pt.y);
}

async function render(target = page) {
  await target.evaluate(() => window.KARNAGE.render());
}

async function resetMenu(target = page) {
  await target.evaluate(() => {
    localStorage.removeItem('karnageArcRun');
    window.KARNAGE.toLobby('menu');
  });
  await render(target);
}

async function startBattle(target = page) {
  await target.evaluate(() => {
    const K = window.KARNAGE;
    K.newBattle(0, new K.Ctrl(K.KM1), 1, new K.Ctrl(K.KM2), 9);
    const battle = K.battle;
    battle.mode = '2p';
    battle.phase = 'fight';
    battle.phaseT = 200;
    battle.p1.state = 'idle';
    battle.p1.specCd = 0;
    battle.p1.rage = 50;
    K.setDebug({ GAME: 'fight', paused: false });
  });
  await render(target);
}

async function captureTexts(target = page) {
  return target.evaluate(() => {
    const K = window.KARNAGE;
    const proto = CanvasRenderingContext2D.prototype;
    const original = proto.fillText;
    const texts = [];
    proto.fillText = function (text, ...args) { texts.push(String(text)); return original.call(this, text, ...args); };
    try {
      K.render();
    } finally {
      proto.fillText = original;
    }
    return texts;
  });
}

async function startTraining(target = page) {
  await resetMenu(target);
  const rw = await target.evaluate(() => window.KARNAGE.RW);
  await tapLogical(target, 120, 112);
  await tapLogical(target, 29, 57);
  await tapLogical(target, rw / 2 + 68, 217);
  await render(target);
}

before(async () => {
  server = spawn(process.execPath, ['tools/serve.mjs'], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  await ready();
  browser = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
  });
  await page.goto(entry, { waitUntil: 'load' });
  await waitGame(page);
});

after(async () => {
  await browser?.close();
  server?.kill();
});

test('mobile layout exposes touch controls and fills landscape width', async () => {
  const state = await page.evaluate(() => {
    const K = window.KARNAGE;
    const canvas = document.getElementById('cv').getBoundingClientRect();
    const visible = (sel) => document.querySelector(sel).checkVisibility();
    return {
      touch: Boolean(document.getElementById('touch')),
      body: document.body.className,
      fullscreen: Boolean(document.querySelector('[data-action="fullscreen"]')),
      more: Boolean(document.querySelector('[data-action="more"]')),
      visibleFullscreen: visible('.fullscreen'),
      visibleDpad: visible('.dpad'),
      visibleActions: visible('.actions'),
      visiblePause: visible('.pause'),
      cmdLabel: document.querySelector('.cmdthrow').textContent,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      canvas: { width: canvas.width, height: canvas.height },
      rw: K.RW,
      rh: K.RH,
      baseRW: K.baseRW
    };
  });
  assert.equal(state.touch, true);
  assert.equal(state.fullscreen, true);
  assert.equal(state.more, false);
  assert.match(state.body, /touch/);
  assert.ok(state.rw > state.baseRW);
  assert.ok(Math.abs(state.canvas.width - state.viewport.width) <= 1);
  assert.ok(Math.abs(state.canvas.height - state.viewport.height) <= 1);
  assert.ok(Math.abs(state.rw / state.rh - state.viewport.width / state.viewport.height) < .01);
  assert.equal(state.visibleDpad, false);
  assert.equal(state.visibleActions, false);
  assert.equal(state.visiblePause, false);
  assert.equal(state.visibleFullscreen, true);
  assert.equal(state.cmdLabel, 'ЗАХВАТ');
});

test('touch menu taps open settings, controls and top, and rows react', async () => {
  await resetMenu();
  const rw = await page.evaluate(() => window.KARNAGE.RW);
  const visible = await page.evaluate(() =>
    [...document.querySelectorAll('#touch button')]
      .filter((button) => button.checkVisibility())
      .map((button) => button.className)
  );
  assert.deepEqual(visible, ['fullscreen']);

  await tapLogical(page, 120, 134);
  const opened = await page.evaluate(() => window.KARNAGE.snapshot().GAME);
  assert.equal(opened, 'settings');

  const before = await page.evaluate(() => ({
    voice: window.KARNAGE.AU.voice,
    vol: window.KARNAGE.AU.vol
  }));
  await tapLogical(page, 200, 86);
  const voiceAfter = await page.evaluate(() => window.KARNAGE.AU.voice);
  assert.equal(voiceAfter, !before.voice);
  await tapLogical(page, 200, 86);
  const voiceBack = await page.evaluate(() => window.KARNAGE.AU.voice);
  assert.equal(voiceBack, before.voice);

  const volStart = await page.evaluate(() => window.KARNAGE.AU.vol);
  await tapLogical(page, rw / 2 - 40, 102);
  const volDown = await page.evaluate(() => window.KARNAGE.AU.vol);
  await tapLogical(page, rw / 2 + 40, 102);
  const volUp = await page.evaluate(() => window.KARNAGE.AU.vol);
  assert.ok(volDown < volStart || volStart === 0);
  assert.ok(volUp > volDown || volDown === 100);

  await tapLogical(page, 200, 198);
  assert.equal(await page.evaluate(() => window.KARNAGE.snapshot().GAME), 'menu');

  await tapLogical(page, 120, 149);
  assert.equal(await page.evaluate(() => window.KARNAGE.snapshot().GAME), 'controls');
  const controlsText = await captureTexts();
  assert.ok(controlsText.includes('КНОПКИ БОЯ'));
  assert.ok(controlsText.includes('D-PAD — ХОДЬБА, ПРЫЖОК, ПРИСЕД'));
  assert.ok(controlsText.includes('ЗАХВАТ — КОМАНДНЫЙ БРОСОК'));
  assert.equal(controlsText.some((text) => text.includes('A/D — ХОДЬБА') || text.includes('J — УДАР') || text.includes('I/O')), false);
  await tapLogical(page, rw / 2, 220);
  assert.equal(await page.evaluate(() => window.KARNAGE.snapshot().GAME), 'menu');

  await tapLogical(page, 120, 164);
  assert.equal(await page.evaluate(() => window.KARNAGE.snapshot().GAME), 'top');
  await tapLogical(page, rw / 2, 222);
  assert.equal(await page.evaluate(() => window.KARNAGE.snapshot().GAME), 'menu');
});

test('touch select taps fighter, setup rows and on-screen buttons', async () => {
  await resetMenu();
  const rw = await page.evaluate(() => window.KARNAGE.RW);
  await tapLogical(page, 120, 72);
  const selectState = await page.evaluate(() => ({
    game: window.KARNAGE.snapshot().GAME,
    mode: window.KARNAGE.sel.mode,
    ph: window.KARNAGE.sel.ph
  }));
  assert.deepEqual(selectState, { game: 'select', mode: 'arcade', ph: 0 });
  await tapLogical(page, 29, 103);
  assert.equal(await page.evaluate(() => window.KARNAGE.sel.c1), 5);
  await tapLogical(page, rw / 2 + 68, 217);
  assert.equal(await page.evaluate(() => window.KARNAGE.sel.ph), 2);
  await render();
  const diff = await page.evaluate(() => window.KARNAGE.sel.diff);
  await tapLogical(page, 300, 114);
  const diffDown = await page.evaluate(() => window.KARNAGE.sel.diff);
  await tapLogical(page, 390, 114);
  const diffUp = await page.evaluate(() => window.KARNAGE.sel.diff);
  assert.ok(diffDown <= diff);
  assert.ok(diffUp >= diffDown);
  await tapLogical(page, rw / 2 - 68, 217);
  assert.equal(await page.evaluate(() => window.KARNAGE.sel.ph), 0);
  await tapLogical(page, rw / 2 + 68, 217);
  await tapLogical(page, rw / 2 + 68, 217);
  const vsState = await page.evaluate(() => ({ game: window.KARNAGE.snapshot().GAME, mode: window.KARNAGE.battle.mode }));
  assert.deepEqual(vsState, { game: 'vs', mode: 'arcade' });
  await render();
  await tapLogical(page, 40, 16);
  assert.equal(await page.evaluate(() => window.KARNAGE.snapshot().GAME), 'vs');
  await tapLogical(page, 40, 16);
  assert.equal(await page.evaluate(() => window.KARNAGE.snapshot().GAME), 'menu');

  await resetMenu();
  await tapLogical(page, 120, 112);
  assert.deepEqual(await page.evaluate(() => ({ game: window.KARNAGE.snapshot().GAME, mode: window.KARNAGE.sel.mode })), { game: 'select', mode: 'training' });
  await tapLogical(page, 103, 57);
  assert.equal(await page.evaluate(() => window.KARNAGE.sel.c1), 2);
  await tapLogical(page, rw / 2 + 68, 217);
  const training = await page.evaluate(() => ({
    game: window.KARNAGE.snapshot().GAME,
    mode: window.KARNAGE.battle.mode,
    id: window.KARNAGE.battle.p1.def.id,
    expected: window.KARNAGE.CH[2].id
  }));
  assert.equal(training.game, 'fight');
  assert.equal(training.mode, 'training');
  assert.equal(training.id, training.expected);
});

test('touch menu hides 2P and training hints use touch words', async () => {
  await resetMenu();
  const menuTexts = await captureTexts();
  assert.equal(menuTexts.some((text) => text.includes('БОЙ НА ДВОИХ')), false);
  assert.ok(menuTexts.includes('КОСНИСЬ ПУНКТА'));
  await startTraining();
  const trainingTexts = await captureTexts();
  assert.ok(trainingTexts.some((text) => text.includes('ВБЛИЗИ: БРОСОК ИЛИ ЗАХВАТ') || text.includes('ПОДОЙДИ БЛИЖЕ ДЛЯ БРОСКА')));
  assert.equal(trainingTexts.some((text) => text.includes('B — БЛОК') || text.includes('Ⅱ — ПРИЁМЫ') || text.includes('T — БЛОК') || text.includes('R — СБРОС') || text.includes('ESC')), false);
});

test('fight cluster has human labels, always available grab and state cues', async () => {
  await startBattle();
  const state = await page.evaluate(() => {
    const pick = (sel) => {
      const el = document.querySelector(sel);
      return { text: el.textContent, aria: el.getAttribute('aria-label'), cls: el.className };
    };
    const visible = [...document.querySelectorAll('#touch button')].filter((b) => b.checkVisibility()).map((b) => b.classList[0]).sort();
    return {
      body: document.body.className,
      labels: {
        spec1: pick('.spec1'),
        spec2: pick('.spec2'),
        super: pick('.super'),
        block: pick('.block'),
        punch: pick('.punch'),
        kick: pick('.kick'),
        throw: pick('.throw'),
        cmdthrow: pick('.cmdthrow'),
        pause: pick('.pause')
      },
      visible,
      fullscreen: document.querySelector('.fullscreen').checkVisibility(),
      more: Boolean(document.querySelector('[data-action="more"]')),
      adv: document.body.classList.contains('touch-advanced'),
      allText: [...document.querySelectorAll('#touch .actions button')].map((b) => b.textContent).join(' ')
    };
  });
  assert.match(state.body, /is-fighting/);
  assert.equal(state.labels.spec1.text, 'ПРИЁМ 1');
  assert.equal(state.labels.spec2.text, 'ПРИЁМ 2');
  assert.equal(state.labels.super.text, 'СУПЕР');
  assert.equal(state.labels.block.text, 'БЛОК');
  assert.equal(state.labels.punch.text, 'УДАР');
  assert.equal(state.labels.kick.text, 'НОГА');
  assert.equal(state.labels.throw.text, 'БРОСОК');
  assert.equal(state.labels.cmdthrow.text, 'ЗАХВАТ');
  assert.equal(state.more, false);
  assert.equal(state.adv, false);
  assert.equal(state.fullscreen, false);
  assert.equal(state.allText.includes('P+K'), false);
  assert.equal(state.allText.includes('↓'), false);
  assert.equal(state.allText.includes('Ⅱ'), false);
  assert.equal(state.visible.length, 13);
  for (const name of ['up', 'left', 'down', 'right', 'spec1', 'spec2', 'super', 'block', 'punch', 'kick', 'throw', 'cmdthrow', 'pause']) {
    assert.ok(state.visible.includes(name), `в бою должна быть видна кнопка ${name}`);
  }

  const cues = await page.evaluate(() => {
    const K = window.KARNAGE;
    K.battle.p1.rage = 0;
    K.battle.p1.specCd = 90;
    K.render();
    const low = {
      superLocked: document.querySelector('.super').classList.contains('locked'),
      superReady: document.querySelector('.super').classList.contains('ready'),
      specLocked: document.querySelector('.spec1').classList.contains('locked')
    };
    K.battle.p1.rage = 100;
    K.battle.p1.specCd = 0;
    K.render();
    const high = {
      superLocked: document.querySelector('.super').classList.contains('locked'),
      superReady: document.querySelector('.super').classList.contains('ready'),
      specLocked: document.querySelector('.spec1').classList.contains('locked')
    };
    return { low, high };
  });
  assert.deepEqual(cues.low, { superLocked: true, superReady: false, specLocked: true });
  assert.deepEqual(cues.high, { superLocked: false, superReady: true, specLocked: false });
});

test('touch fight buttons hold, release and cast without dead controls', async () => {
  await startBattle();
  const press = async (selector, pointerId) => {
    await page.locator(selector).dispatchEvent('pointerdown', { pointerId, pointerType: 'touch' });
  };
  const release = async (selector, pointerId) => {
    await page.locator(selector).dispatchEvent('pointerup', { pointerId, pointerType: 'touch' });
  };

  await press('[data-key="P"]', 1);
  assert.equal(await page.evaluate(() => window.KARNAGE.TOUCH.P), 1);
  await release('[data-key="P"]', 1);
  assert.equal(await page.evaluate(() => window.KARNAGE.TOUCH.P), 0);

  await press('.kick', 2);
  const kickHeld = await page.evaluate(() => ({ K: window.KARNAGE.TOUCH.K, on: document.querySelector('.kick').classList.contains('on') }));
  await release('.kick', 2);
  const kickReleased = await page.evaluate(() => ({ K: window.KARNAGE.TOUCH.K, on: document.querySelector('.kick').classList.contains('on') }));
  assert.deepEqual(kickHeld, { K: 1, on: true });
  assert.deepEqual(kickReleased, { K: 0, on: false });

  await press('.block', 3);
  assert.equal(await page.evaluate(() => window.KARNAGE.TOUCH.B), 1);
  await release('.block', 3);
  assert.equal(await page.evaluate(() => window.KARNAGE.TOUCH.B), 0);

  await press('.throw', 4);
  const chord = await page.evaluate(() => ({ P: window.KARNAGE.TOUCH.P, K: window.KARNAGE.TOUCH.K }));
  await release('.throw', 4);
  assert.deepEqual(chord, { P: 1, K: 1 });
  assert.deepEqual(await page.evaluate(() => ({ P: window.KARNAGE.TOUCH.P, K: window.KARNAGE.TOUCH.K })), { P: 0, K: 0 });

  await startBattle();
  await press('.cmdthrow', 5);
  const cmdHeld = await page.evaluate(() => ({ d: window.KARNAGE.TOUCH.d, P: window.KARNAGE.TOUCH.P, K: window.KARNAGE.TOUCH.K }));
  const cmdStarted = await page.evaluate(() => {
    const K = window.KARNAGE;
    K.step();
    return Boolean(K.battle.p1.atk?.cmdThrow);
  });
  await release('.cmdthrow', 5);
  const cmdReleased = await page.evaluate(() => ({ d: window.KARNAGE.TOUCH.d, P: window.KARNAGE.TOUCH.P, K: window.KARNAGE.TOUCH.K }));
  assert.deepEqual(cmdHeld, { d: 1, P: 1, K: 1 });
  assert.equal(cmdStarted, true);
  assert.deepEqual(cmdReleased, { d: 0, P: 0, K: 0 });

  for (const [selector, key] of [['.up', 'u'], ['.left', 'l'], ['.down', 'd'], ['.right', 'r']]) {
    await press(`.dpad ${selector}`, 60);
    assert.equal(await page.evaluate((name) => window.KARNAGE.TOUCH[name], key), 1, selector);
    await release(`.dpad ${selector}`, 60);
    assert.equal(await page.evaluate((name) => window.KARNAGE.TOUCH[name], key), 0, selector);
  }

  await press('.pause', 6);
  const paused = await page.evaluate(() => ({ paused: window.KARNAGE.paused, fighting: document.body.classList.contains('is-fighting') }));
  assert.deepEqual(paused, { paused: true, fighting: false });
});

test('touch special buttons cast both specials and the super', async () => {
  const reset = async () => {
    await startBattle();
    await page.evaluate(() => {
      const K = window.KARNAGE;
      K.battle.p1.state = 'idle';
      K.battle.p1.specCd = 0;
      K.battle.p1.rage = 100;
      K.render();
    });
  };
  const cast = async (action, pointerId) => {
    await page.locator(`[data-action="${action}"]`).dispatchEvent('pointerdown', { pointerId, pointerType: 'touch' });
    return page.evaluate(() => ({
      state: window.KARNAGE.battle.p1.state,
      spec2go: window.KARNAGE.battle.p1.spec2go
    }));
  };

  await reset();
  const first = await cast('spec1', 31);
  assert.equal(first.state, 'cast');
  assert.equal(first.spec2go, 0);

  await reset();
  const second = await cast('spec2', 32);
  assert.equal(second.state, 'cast');
  assert.equal(second.spec2go, 1);

  await reset();
  const superState = await cast('super', 33);
  assert.equal(superState.state, 'super');
});

test('touch button releases when pointerup lands outside it', async () => {
  await startBattle();
  const button = page.locator('[data-key="P"]');
  await button.dispatchEvent('pointerdown', { pointerId: 7, pointerType: 'touch' });
  const held = await page.evaluate(() => window.KARNAGE.TOUCH.P);
  await page.evaluate(() => {
    window.dispatchEvent(new window.PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true }));
  });
  const released = await page.evaluate(() => ({
    touch: window.KARNAGE.TOUCH.P,
    on: document.querySelector('[data-key="P"]').classList.contains('on')
  }));
  assert.equal(held, 1);
  assert.deepEqual(released, { touch: 0, on: false });
});

test('touch button releases when pointer is canceled or capture is lost', async () => {
  await startBattle();
  const button = page.locator('[data-key="P"]');
  await button.dispatchEvent('pointerdown', { pointerId: 21, pointerType: 'touch' });
  const held = await page.evaluate(() => window.KARNAGE.TOUCH.P);
  await button.dispatchEvent('pointercancel', { pointerId: 21, pointerType: 'touch' });
  const canceled = await page.evaluate(() => ({
    touch: window.KARNAGE.TOUCH.P,
    on: document.querySelector('[data-key="P"]').classList.contains('on')
  }));
  await button.dispatchEvent('pointerdown', { pointerId: 22, pointerType: 'touch' });
  await button.dispatchEvent('lostpointercapture', { pointerId: 22, pointerType: 'touch' });
  const lost = await page.evaluate(() => ({
    touch: window.KARNAGE.TOUCH.P,
    on: document.querySelector('[data-key="P"]').classList.contains('on')
  }));
  assert.equal(held, 1);
  assert.deepEqual(canceled, { touch: 0, on: false });
  assert.deepEqual(lost, { touch: 0, on: false });
});

test('dpad slides between directions without lifting the finger', async () => {
  await startBattle();
  const box = await page.evaluate(() => {
    const rect = document.querySelector('.dpad').getBoundingClientRect();
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  });
  const dpad = page.locator('.dpad');
  await page.locator('.dpad .right').dispatchEvent('pointerdown', {
    pointerId: 51,
    pointerType: 'touch',
    clientX: box.left + box.width * 0.83,
    clientY: box.top + box.height * 0.5
  });
  const heldRight = await page.evaluate(() => ({ r: window.KARNAGE.TOUCH.r, l: window.KARNAGE.TOUCH.l }));
  await dpad.dispatchEvent('pointermove', {
    pointerId: 51,
    pointerType: 'touch',
    clientX: box.left + box.width * 0.17,
    clientY: box.top + box.height * 0.5
  });
  const slidLeft = await page.evaluate(() => ({ r: window.KARNAGE.TOUCH.r, l: window.KARNAGE.TOUCH.l }));
  await dpad.dispatchEvent('pointermove', {
    pointerId: 51,
    pointerType: 'touch',
    clientX: box.left + box.width * 0.5,
    clientY: box.top + box.height * 0.17
  });
  const slidUp = await page.evaluate(() => ({ l: window.KARNAGE.TOUCH.l, u: window.KARNAGE.TOUCH.u }));
  await dpad.dispatchEvent('pointerup', { pointerId: 51, pointerType: 'touch' });
  const released = await page.evaluate(() => ({ u: window.KARNAGE.TOUCH.u, l: window.KARNAGE.TOUCH.l, r: window.KARNAGE.TOUCH.r }));
  assert.deepEqual(heldRight, { r: 1, l: 0 });
  assert.deepEqual(slidLeft, { r: 0, l: 1 });
  assert.deepEqual(slidUp, { l: 0, u: 1 });
  assert.deepEqual(released, { u: 0, l: 0, r: 0 });
});

test('training pause taps toggle block, adjust volume, reset and resume', async () => {
  await startTraining();
  assert.equal(await page.evaluate(() => window.KARNAGE.battle.mode), 'training');
  await page.evaluate(() => {
    const K = window.KARNAGE;
    K.battle.p1.x = 360;
    K.battle.p1.state = 'walk';
    K.render();
  });

  const pauseWithButton = async () => {
    await page.locator('.pause').dispatchEvent('pointerdown', { pointerId: 71, pointerType: 'touch' });
    await render();
  };
  const pauseVisible = async () => page.evaluate(() => ({
    paused: window.KARNAGE.paused,
    fighting: document.body.classList.contains('is-fighting'),
    dpad: document.querySelector('.dpad').checkVisibility(),
    actions: document.querySelector('.actions').checkVisibility(),
    pause: document.querySelector('.pause').checkVisibility(),
    fullscreen: document.querySelector('.fullscreen').checkVisibility()
  }));

  await pauseWithButton();
  assert.deepEqual(await pauseVisible(), { paused: true, fighting: false, dpad: false, actions: false, pause: false, fullscreen: true });
  const pauseItems = await page.evaluate(() => window.KARNAGE.pauseItems);
  assert.equal(pauseItems.length, 7);
  assert.equal(pauseItems[0], 'ПРОДОЛЖИТЬ');
  assert.equal(pauseItems[4], 'БЛОК МАНЕКЕНА: ВЫКЛ');
  assert.equal(pauseItems[5], 'СБРОС ТРЕНИРОВКИ');
  const pauseTexts = await captureTexts();
  assert.ok(pauseTexts.includes('БЛОК МАНЕКЕНА: ВЫКЛ'));
  assert.ok(pauseTexts.includes('СБРОС ТРЕНИРОВКИ'));

  const soundBefore = await page.evaluate(() => window.KARNAGE.AU.on);
  await tapLogical(page, 80, 109);
  assert.equal(await page.evaluate(() => window.KARNAGE.AU.on), !soundBefore);
  await tapLogical(page, 80, 109);
  assert.equal(await page.evaluate(() => window.KARNAGE.AU.on), soundBefore);

  const volBefore = await page.evaluate(() => window.KARNAGE.AU.vol);
  await tapLogical(page, 170, 139);
  const volLower = await page.evaluate(() => window.KARNAGE.AU.vol);
  await tapLogical(page, 250, 139);
  const volHigher = await page.evaluate(() => window.KARNAGE.AU.vol);
  assert.ok(volLower <= volBefore);
  assert.ok(volHigher >= volLower);

  await tapLogical(page, 300, 120);
  assert.equal(await page.evaluate(() => window.KARNAGE.paused), true);

  await tapLogical(page, 80, 160);
  const blockOn = await page.evaluate(() => ({ paused: window.KARNAGE.paused, block: window.KARNAGE.battle.trainBlock }));
  assert.deepEqual(blockOn, { paused: true, block: true });
  await render();
  const blockTexts = await captureTexts();
  assert.ok(blockTexts.includes('БЛОК МАНЕКЕНА: ВКЛ'));

  await tapLogical(page, 80, 177);
  const afterReset = await page.evaluate(() => ({
    paused: window.KARNAGE.paused,
    block: window.KARNAGE.battle.trainBlock,
    x: window.KARNAGE.battle.p1.x,
    state: window.KARNAGE.battle.p1.state
  }));
  assert.equal(afterReset.paused, false);
  assert.equal(afterReset.block, false);
  assert.equal(afterReset.x, 300);
  assert.equal(afterReset.state, 'idle');
  await render();
  assert.match(await page.evaluate(() => document.body.className), /is-fighting/);

  await pauseWithButton();
  await tapLogical(page, 80, 92);
  assert.equal(await page.evaluate(() => window.KARNAGE.paused), false);
  await render();
  await pauseWithButton();
  await tapLogical(page, 80, 190);
  assert.equal(await page.evaluate(() => window.KARNAGE.snapshot().GAME), 'menu');

  const normalPause = await page.evaluate(() => {
    const K = window.KARNAGE;
    K.newBattle(0, new K.Ctrl(K.KM1), 1, new K.Ctrl(K.KM2), 9);
    K.battle.phase = 'fight';
    K.setDebug({ GAME: 'fight', paused: false });
    K.onKey('Escape');
    const items = K.pauseItems;
    K.onKey('Enter');
    return { items, paused: K.paused };
  });
  assert.equal(normalPause.items.length, 5);
  assert.equal(normalPause.items[0], 'ПРОДОЛЖИТЬ');
  assert.equal(normalPause.paused, false);
});

test('short touch landscape keeps every control inside the viewport and clear of HUD', async () => {
  const short = await browser.newPage({
    viewport: { width: 568, height: 320 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2
  });
  await short.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
  });
  try {
    await short.goto(entry, { waitUntil: 'load' });
    await waitGame(short);
    await startBattle(short);
    const layout = await short.evaluate(() => {
      const rect = (selector) => {
        const box = document.querySelector(selector).getBoundingClientRect();
        return { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height };
      };
      const selectors = ['.dpad', '.actions', '.pause', '.up', '.left', '.down', '.right', '.spec1', '.spec2', '.super', '.block', '.punch', '.kick', '.throw', '.cmdthrow'];
      const controls = Object.fromEntries(selectors.map((selector) => [selector, rect(selector)]));
      const K = window.KARNAGE;
      return {
        body: document.body.className,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        canvas: rect('#cv'),
        fullscreen: document.querySelector('.fullscreen').checkVisibility(),
        hudBottom: rect('#cv').top + 40 / K.RH * rect('#cv').height,
        controls,
        overflow: document.documentElement.scrollWidth - window.innerWidth
      };
    });
    assert.match(layout.body, /touch/);
    assert.doesNotMatch(layout.body, /portrait/);
    assert.ok(Math.abs(layout.canvas.width - layout.viewport.width) <= 1);
    assert.ok(Math.abs(layout.canvas.height - layout.viewport.height) <= 1);
    assert.ok(layout.overflow <= 1);
    assert.equal(layout.fullscreen, false);
    for (const [selector, control] of Object.entries(layout.controls)) {
      const min = selector === '.dpad' || ['.up', '.left', '.down', '.right'].includes(selector) ? 36 : 44;
      assert.ok(control.width >= min && control.height >= min, `${selector}: ${JSON.stringify(control)}`);
      assert.ok(control.left >= 0 && control.top >= 0, `${selector}: ${JSON.stringify(control)}`);
      assert.ok(control.right <= layout.viewport.width && control.bottom <= layout.viewport.height, `${selector}: ${JSON.stringify(control)}`);
    }
    assert.ok(layout.controls['.dpad'].right < layout.controls['.actions'].left);
    assert.ok(layout.controls['.pause'].bottom <= layout.controls['.actions'].top);
    assert.ok(layout.controls['.pause'].top >= layout.hudBottom);
    await resetMenu(short);
    const menu = await short.evaluate(() => {
      const full = document.querySelector('.fullscreen');
      const box = full.getBoundingClientRect();
      const canvas = document.getElementById('cv').getBoundingClientRect();
      return {
        visible: [...document.querySelectorAll('#touch button')].filter((button) => button.checkVisibility()).map((button) => button.className),
        fullscreen: box,
        panelTop: canvas.top + 54 / window.KARNAGE.RH * canvas.height
      };
    });
    assert.deepEqual(menu.visible, ['fullscreen']);
    assert.ok(menu.fullscreen.bottom <= menu.panelTop);
  } finally {
    await short.close();
  }
});

test('portrait touch layout shows localized rotate screen and hides fight controls', async () => {
  const portrait = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 3
  });
  await portrait.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
  });
  try {
    await portrait.goto(entry, { waitUntil: 'load' });
    await waitGame(portrait);
    await startBattle(portrait);
    const ru = await portrait.evaluate(() => {
      const touch = document.getElementById('touch');
      const box = document.querySelector('.rotate').getBoundingClientRect();
      return {
        body: document.body.className,
        canvasWidth: document.getElementById('cv').getBoundingClientRect().width,
        viewportWidth: window.innerWidth,
        dpad: document.querySelector('.dpad').checkVisibility(),
        actions: document.querySelector('.actions').checkVisibility(),
        pause: document.querySelector('.pause').checkVisibility(),
        fullscreen: document.querySelector('.fullscreen').checkVisibility(),
        msg: document.querySelector('.portrait-msg').checkVisibility(),
        text: document.querySelector('.portrait-text').textContent,
        rotateText: document.querySelector('.rotate').textContent,
        rotateVisible: document.querySelector('.rotate').checkVisibility(),
        noFs: touch.classList.contains('no-fs'),
        rotateBox: { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height },
        viewport: { width: window.innerWidth, height: window.innerHeight },
        filter: window.getComputedStyle(document.getElementById('cv')).filter,
        before: window.getComputedStyle(touch, '::before').content,
        overflow: document.documentElement.scrollWidth - window.innerWidth
      };
    });
    assert.match(ru.body, /portrait/);
    assert.match(ru.body, /touch/);
    assert.ok(ru.canvasWidth <= ru.viewportWidth);
    assert.ok(ru.overflow <= 1);
    assert.equal(ru.dpad, false);
    assert.equal(ru.actions, false);
    assert.equal(ru.pause, false);
    assert.equal(ru.fullscreen, false);
    assert.equal(ru.msg, true);
    assert.equal(ru.text, 'ПОВЕРНИТЕ ТЕЛЕФОН');
    assert.equal(ru.rotateText, 'РАЗВЕРНУТЬ');
    assert.equal(ru.noFs, false);
    assert.equal(ru.rotateVisible, true);
    assert.ok(ru.rotateBox.width >= 44 && ru.rotateBox.height >= 44);
    assert.ok(ru.rotateBox.left >= 0 && ru.rotateBox.bottom <= ru.viewport.height);
    assert.match(ru.filter, /brightness/);
    assert.equal(ru.before === 'none' || ru.before === 'normal', true);

    await portrait.evaluate(() => { localStorage.setItem('karnageLang', 'en'); });
    await portrait.reload({ waitUntil: 'load' });
    await waitGame(portrait);
    await startBattle(portrait);
    const en = await portrait.evaluate(() => ({
      text: document.querySelector('.portrait-text').textContent,
      rotateText: document.querySelector('.rotate').textContent,
      msg: document.querySelector('.portrait-msg').checkVisibility(),
      rotateVisible: document.querySelector('.rotate').checkVisibility(),
      noFs: document.getElementById('touch').classList.contains('no-fs')
    }));
    assert.equal(en.msg, true);
    assert.equal(en.text, 'ROTATE YOUR PHONE');
    assert.equal(en.rotateText, 'ROTATE');
    assert.equal(en.rotateVisible, !en.noFs);
    await portrait.evaluate(() => { localStorage.setItem('karnageLang', 'ru'); });
  } finally {
    await portrait.close();
  }
});

test('language switch relabels touch controls immediately', async () => {
  await resetMenu();
  await tapLogical(page, 120, 134);
  await tapLogical(page, 200, 182);
  const en = await page.evaluate(() => {
    const K = window.KARNAGE;
    K.render();
    return {
      lang: K.lang,
      labels: ['.spec1', '.spec2', '.super', '.block', '.punch', '.kick', '.throw', '.cmdthrow'].map((sel) => document.querySelector(sel).textContent),
      aria: ['.pause', '.fullscreen', '.up'].map((sel) => document.querySelector(sel).getAttribute('aria-label')),
      portrait: document.querySelector('.portrait-text').textContent,
      rotate: document.querySelector('.rotate').textContent,
      full: document.querySelector('.fullscreen').textContent
    };
  });
  assert.equal(en.lang, 'en');
  assert.deepEqual(en.labels, ['MOVE 1', 'MOVE 2', 'SUPER', 'BLOCK', 'PUNCH', 'KICK', 'THROW', 'GRAB']);
  assert.deepEqual(en.aria, ['Pause', 'Fullscreen', 'Up']);
  assert.equal(en.portrait, 'ROTATE YOUR PHONE');
  assert.equal(en.rotate, 'ROTATE');
  assert.equal(en.full, 'FULL');

  await startBattle();
  const enPause = await page.evaluate(() => {
    const K = window.KARNAGE;
    K.onKey('Escape');
    const items = K.pauseItems;
    K.onKey('Escape');
    return items.join(' | ');
  });
  assert.equal(/[А-Яа-яЁё]/.test(enPause), false);

  await resetMenu();
  await tapLogical(page, 120, 134);
  await tapLogical(page, 200, 182);
  const ru = await page.evaluate(() => {
    const K = window.KARNAGE;
    K.render();
    return {
      lang: K.lang,
      labels: ['.punch', '.kick', '.throw', '.cmdthrow'].map((sel) => document.querySelector(sel).textContent),
      aria: document.querySelector('.up').getAttribute('aria-label'),
      portrait: document.querySelector('.portrait-text').textContent,
      full: document.querySelector('.fullscreen').textContent
    };
  });
  assert.equal(ru.lang, 'ru');
  assert.deepEqual(ru.labels, ['УДАР', 'НОГА', 'БРОСОК', 'ЗАХВАТ']);
  assert.equal(ru.aria, 'Вверх');
  assert.equal(ru.portrait, 'ПОВЕРНИТЕ ТЕЛЕФОН');
  assert.equal(ru.full, 'ЭКРАН');
});
