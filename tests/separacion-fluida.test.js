import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const scene = readFileSync(join(root, 'src/scene.js'), 'utf8');

test('Fluidez: el modo fluido es solo celular + Separación amplia/Plantas (sin pisos aislados)', () => {
  assert.match(scene, /const phone=typeof matchMedia==='function'&&matchMedia\('\(max-width:760px\)'\)\.matches/);
  assert.match(scene, /const fluidNow=phone&&floor<0&&\(mode==='stacked'\|\|mode==='spread'\)/);
});

test('Fluidez: en reposo se ve igual (misma resolución que f1z) y solo baja mientras se mueve', () => {
  assert.match(scene, /renderer\.setPixelRatio\(Math\.min\(devicePixelRatio,1\.6\)\)/);
  assert.match(scene, /PR_REST=Math\.min\(devicePixelRatio,1\.6\)/);
  assert.match(scene, /PR_MOVE=Math\.min\(devicePixelRatio,1\.0\)/);
  assert.match(scene, /setPR\(mv\?PR_MOVE:PR_REST\)/);
});

test('Fluidez: sombras no se repintan cada cuadro, tope de 30 fps en reposo, latido bajo demanda', () => {
  assert.match(scene, /renderer\.shadowMap\.autoUpdate=false/);
  assert.match(scene, /renderer\.shadowMap\.needsUpdate=true/);
  assert.match(scene, /renderer\.shadowMap\.autoUpdate=true;setPR\(PR_REST\)/);
  assert.match(scene, /33/);
  assert.match(scene, /700/);
});

test('Fluidez: los avatares se pausan mientras se mueve la vista en modo fluido', () => {
  assert.match(scene, /paused:\(!!floorTween\|\|\(fluidNow&&fluidMoving\)\)&&!globalThis\.__atelierTestNoPause/);
});

test('Fluidez: no se cuelan ganchos de captura ni de depuración en el código', () => {
  assert.doesNotMatch(scene, /__fluidezDebug/);
  assert.doesNotMatch(scene, /import\.meta/);
  assert.doesNotMatch(scene, /freezeView/);
  assert.doesNotMatch(scene, /\?boceto=/);
});
