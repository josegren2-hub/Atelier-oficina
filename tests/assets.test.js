import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('GLB original válido, texturas embebidas y presupuesto de geometría',()=>{const b=readFileSync(new URL('../public/assets/atelier-sofa.glb',import.meta.url));assert.equal(b.subarray(0,4).toString(),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);const length=b.readUInt32LE(12);const data=JSON.parse(b.subarray(20,20+length).toString());assert.ok(data.meshes.length>10);assert.ok(data.images.every(i=>Number.isInteger(i.bufferView)&&!i.uri));assert.ok(data.buffers.every(i=>!i.uri));const triangles=data.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+data.accessors[p.indices].count/3,0);assert.ok(triangles<20000);assert.ok(b.length<1000000);});
import * as THREE from 'three';
import {garden} from '../src/personal-ref/muebles.js';

test('el sofá curvo de PB mira hacia la mesa del lounge', () => {
  const room = new THREE.Group();
  const material = new THREE.MeshStandardMaterial();
  const materials = Object.fromEntries(
    ['sageRug', 'warm', 'ink', 'soil', 'trim', 'pot', 'wood', 'sage', 'sageBack', 'cream'].map(name => [name, material]),
  );
  materials.leaf = [material, material, material];
  garden(room, materials);
  room.updateMatrixWorld(true);
  const sofa = room.getObjectByName('Sofá curvo PB');
  const table = room.getObjectByName('Mesa de centro PB');
  const center = object => new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
  const seat = center(sofa.getObjectByName('Asiento'));
  const back = center(sofa.getObjectByName('Respaldo'));
  const front = seat.clone().sub(back).setY(0).normalize();
  const towardTable = center(table).sub(seat).setY(0).normalize();
  assert.ok(front.dot(towardTable) > .90, 'el respaldo queda detrás del asiento al mirar hacia la mesa');
});
