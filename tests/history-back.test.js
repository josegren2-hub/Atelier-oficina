import test from 'node:test';
import assert from 'node:assert/strict';
import {mountHistoryBack} from '../src/history-back.js';
import {createSheetManager} from '../src/ui-sheets.js';

test('Atrás cierra el desbloqueo y luego la hoja cifrada antes de volver al menú', t => {
  const sheets = createSheetManager();
  const calls = [];
  const layers = new Set();
  for (const name of ['nav', 'busqueda', 'mando']) sheets.register(name, {
    open: () => layers.add(name),
    close: () => { layers.delete(name); calls.push(name); },
    isOpen: () => layers.has(name),
  });
  const stack = [null];
  let index = 0;
  let observer;
  let onPopState;
  const hist = {
    replaceState(state) { stack[index] = state; },
    pushState(state) { stack.splice(++index, Infinity, state); },
    get state() { return stack[index]; },
    go(delta) { index += delta; onPopState({state: this.state}); },
  };
  const globals = {
    history: hist, document: {body: {}},
    addEventListener(type, fn) { if (type === 'popstate') onPopState = fn; },
    removeEventListener() {},
    MutationObserver: class {
      constructor(fn) { observer = fn; }
      observe() {}
      disconnect() {}
    },
  };
  const saved = Object.fromEntries(Object.keys(globals).map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, {value, configurable: true});
  let back;
  t.after(() => {
    back?.destroy();
    for (const [name, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  });

  let menuParent = true;
  back = mountHistoryBack({
    readLayers: () => menuParent ? ['nav', ...sheets.openNames()] : sheets.openNames(),
    closeLayer: name => sheets.close(name),
    restoreParent(depth) {
      if (depth === 1 && menuParent && !sheets.anyOpen()) {
        menuParent = false;
        sheets.open('nav');
      }
    },
  });
  sheets.open('busqueda');
  observer();
  layers.add('mando');
  observer();
  assert.equal(hist.state.atelierBack.depth, 3);

  hist.go(-1);
  assert.deepEqual(calls, ['mando']);
  assert.deepEqual(sheets.openNames(), ['busqueda']);

  hist.go(-1);
  assert.deepEqual(calls, ['mando', 'busqueda']);
  assert.deepEqual(sheets.openNames(), ['nav']);

  hist.go(-1);
  assert.deepEqual(calls, ['mando', 'busqueda', 'nav']);
  assert.equal(hist.state.atelierBack.depth, 0);
});
