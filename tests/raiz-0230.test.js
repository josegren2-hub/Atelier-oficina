import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
import {RELEASE, VERSION_RE} from '../src/release-notice.js';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const rd = (p) => readFileSync(join(root, p), 'utf8');

test('0.29.0: versión coherente en paquete, release, version.json, SW, pie y marca de build', () => {
  assert.equal(RELEASE, '0.29.0');
  assert.equal(VERSION_RE.test('0.29.0'), true);
  assert.equal(JSON.parse(rd('package.json')).version, '0.29.0');
  const lock = JSON.parse(rd('package-lock.json'));
  assert.equal(lock.version, RELEASE);
  assert.equal(lock.packages[''].version, RELEASE);
  const rel = JSON.parse(rd('public/release.json')), ver = JSON.parse(rd('public/version.json'));
  assert.equal(rel.version, '0.29.0'); assert.equal(ver.version, '0.29.0');
  assert.equal(rel.build, ver.build);
  assert.match(rd('public/sw.js'), /const CACHE = 'atelier-prueba-v0\.29\.0-icons';/);
  assert.match(rd('public/sw.js'), /startsWith\('atelier-prueba-'\)/);
  assert.match(rd('index.html'), /Versión 0\.29\.0/);
  assert.match(rd('index.html'), new RegExp(`<meta name="atelier-build" content="${ver.build}">`));
  assert.doesNotMatch(rd('index.html'), /prueba-badge|PRUEBA ·/);
});

test('0.29.0: el SW se registra sin caché HTTP y recarga si cambia la versión; no cachea datos vivos', () => {
  const boot = rd('src/bootstrap.js'), sw = rd('public/sw.js');
  assert.match(boot, /updateViaCache: 'none'/);
  assert.match(boot, /controllerchange/);
  assert.match(boot, /location\.reload\(\)/);
  assert.match(boot, /atelier-build/);
  assert.match(sw, /version\\\.json/);
  assert.match(sw, /uso\\\.enc/);
  assert.match(sw, /tintarosa\\\.enc/);
});

test('0.28.0: sin ganchos de boceto en el código publicado', () => {
  const scene = rd('src/scene.js');
  assert.doesNotMatch(scene, /freezeView|\?boceto=|__fluidezDebug/);
});
