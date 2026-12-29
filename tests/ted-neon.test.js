import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {resolveLighting} from '../src/daylight.js';
import {tedFillFor} from '../src/ted-neon/referencia-luz.js';
import {montarPenthouseTed,TED_NEON_HOME} from '../src/ted-neon/referencia.js';

test('Ted Neon fits the native level, keeps local lights above its slab and retains the agenda hit surface', () => {
  const previousDocument = globalThis.document, previousPath = globalThis.Path2D;
  const ctx = new Proxy({
    createImageData: (w,h) => ({data:new Uint8ClampedArray(w*h*4)}),
  }, {get: (target,key) => target[key] ?? (() => ctx)});
  globalThis.document = {createElement: () => ({getContext: () => ctx})};
  globalThis.Path2D = class {moveTo(){} bezierCurveTo(){}};
  try {
    const floor = new THREE.Group();
    floor.position.y = 5 * 4.6;
    let agenda;
    const interior = montarPenthouseTed(floor,(parent,id) => {
      agenda = new THREE.Group();
      agenda.userData = {agenda:id,assetSlot:true};
      parent.add(agenda);
      return agenda;
    });
    floor.updateMatrixWorld(true);
    const inverse = floor.matrixWorld.clone().invert();
    const localLights = [];
    let rings = 0, material;
    interior.g.traverse(node => {
      if (node.isLight) {
        localLights.push(node);
        const y = floor.worldToLocal(node.getWorldPosition(new THREE.Vector3())).y;
        assert.ok(node.distance > 0 && y - node.distance >= 0, 'light range stays above the lower floor');
      }
      if (!node.isMesh) return;
      if (node.material.isMeshStandardMaterial && !node.material.transparent) material ??= node.material;
      const bounds = new THREE.Box3().setFromObject(node).applyMatrix4(inverse);
      assert.ok(bounds.min.x >= -13.001 && bounds.max.x <= 13.001);
      assert.ok(bounds.min.z >= -9.001 && bounds.max.z <= 9.001);
      assert.ok(bounds.min.y >= .139 && bounds.max.y <= 4.6);
      if (node.geometry.type === 'TorusGeometry' && node.userData.motionDecor) {
        const center = bounds.getCenter(new THREE.Vector3());
        assert.ok(Math.abs(center.x-TED_NEON_HOME[0]) < .001 && Math.abs(center.z-TED_NEON_HOME[1]) < .001);
        rings++;
      }
    });
    assert.equal(localLights.length,7);
    const day = resolveLighting('auto', new Date('2026-12-20T18:00:00Z'));
    const night = resolveLighting('auto', new Date('2026-12-21T04:00:00Z'));
    assert.ok(!day.isNight && night.isNight);
    const shader = {uniforms:{},fragmentShader:THREE.ShaderLib.physical.fragmentShader};
    material.onBeforeCompile(shader);
    assert.match(shader.fragmentShader,/inverseTransformDirection\( normal, viewMatrix \)/);
    assert.match(shader.fragmentShader,/reflectedLight.indirectDiffuse \+= BRDF_Lambert/);
    assert.ok(tedFillFor(night).gain > tedFillFor(day).gain * 2);
    interior.setLighting(day);
    const dayGain = shader.uniforms.tedRoomGain.value;
    const dayLights = localLights.map(light => light.intensity);
    interior.setLighting(night);
    assert.ok(shader.uniforms.tedRoomGain.value > dayGain);
    assert.ok(localLights.every((light,i) => light.intensity > dayLights[i]));
    interior.setLighting(day);
    assert.equal(shader.uniforms.tedRoomGain.value,dayGain);
    assert.deepEqual(localLights.map(light => light.intensity),dayLights);
    assert.equal(rings,2);
    interior.batch();
    floor.updateMatrixWorld(true);
    assert.equal(agenda.userData.agenda,'ted');
    const screen = agenda.children.find(child => child.geometry?.type === 'PlaneGeometry');
    const destination = screen.getWorldPosition(new THREE.Vector3());
    const ray = new THREE.Raycaster(destination.clone().add(new THREE.Vector3(0,.30,3)),new THREE.Vector3(0,-.30,-3).normalize());
    const hit = ray.intersectObject(floor,true).find(item => !item.object.material.transparent);
    assert.equal(hit.object,screen);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousPath === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = previousPath;
  }
});
