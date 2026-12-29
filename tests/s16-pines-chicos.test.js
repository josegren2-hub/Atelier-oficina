import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PIN, pinBox, rectsOverlap, pinBlockedByChrome, CHROME_SELECTORS, shouldPaintPins} from '../src/selection-labels.js';

const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../src/selection-labels.js', import.meta.url), 'utf8');

test('v0.28.0: cápsula de 32 px con foto de 26 px y texto de 13 px', () => {
  assert.equal(PIN.size, 26);
  assert.equal(PIN.height, 32);
  assert.equal(PIN.font, '600 13px Inter, system-ui, sans-serif');
  assert.equal(PIN.photoBorder, 1.2);
});

test('v0.28.0: la zona de toque está centrada en la cápsula y cubre todo el nombre', () => {
  const item = {x: 200, y: 400};
  assert.deepEqual(pinBox(item, 32), {x: 178, y: 359, w: 44, h: 44});
  assert.deepEqual(pinBox(item, 100), {x: 150, y: 359, w: 100, h: 44});
  const menu = {x: 40, y: 700, w: 310, h: 90};
  const under = pinBox({x: 120, y: 760});
  const open = pinBox({x: 200, y: 400});
  assert.equal(rectsOverlap(under, menu), true);
  assert.equal(pinBlockedByChrome(under, [menu]), true);
  assert.equal(pinBlockedByChrome(open, [menu]), false);
  assert.ok(CHROME_SELECTORS.includes('#vista-toolbar'));
  assert.ok(CHROME_SELECTORS.includes('#dock'));
});

test('s16: al abrir un menú se pinta una vez para ocultar pines; luego se congela', () => {
  assert.equal(shouldPaintPins(false, false), true);
  assert.equal(shouldPaintPins(true, false), true);
  assert.equal(shouldPaintPins(true, true), false);
  assert.equal(shouldPaintPins(false, true), true);
});

test('s16: con el menú abierto se reusa la posición y se sigue ocultando bajo el chrome', () => {
  assert.match(js, /opts\.reuse && lastProjected\.length/);
  assert.match(js, /startHideLoop/);
  assert.match(js, /paint\(\{ reuse: true \}\)/);
});

test('v0.28.0: el canvas dibuja una cápsula a DPR 3 y el botón usa su ancho', () => {
  assert.match(js, /Math.min\(window.devicePixelRatio \|\| 1, 3\)/);
  assert.match(js, /ctx.roundRect\(x, y, width, PIN.height, PIN.height \/ 2\)/);
  assert.match(js, /const box = pinBox\(item, width\)/);
  assert.match(css, /\.v17pin\{[^}]*border-radius:999px/);
});

test('s16: los pines siguen debajo del menú de vistas, el encabezado y el dock', () => {
  assert.match(css, /\.capa-sel\{[^}]*z-index:18/);
  assert.match(css, /\.capa-sel-draw\{[^}]*z-index:19/);
  assert.match(css, /#canvas-container #vista-toolbar\.vista-toolbar\{[^}]*z-index:30/);
  assert.match(css, /#dock\.dock\{[^}]*z-index:50/);
  assert.match(css, /#app>header\.chrome-top,#app>header\{[^}]*z-index:40/);
  const pinZ = 19;
  assert.ok(30 > pinZ && 40 > pinZ && 50 > pinZ);
});
