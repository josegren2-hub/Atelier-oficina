import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function standard(color, roughness = .68, metalness = 0) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness});
}

export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = !material.transparent;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

export function rounded(parent, m, x, y, z, w, h, d, radius = .04) {
  return mesh(parent, new RoundedBoxGeometry(w, h, d, 3, radius), m, x, y, z);
}

const sphere = new THREE.SphereGeometry(1, 40, 28);
export function oval(parent, m, x, y, z, w, h, d) {
  const object = mesh(parent, sphere, m, x, y, z);
  object.scale.set(w, h, d);
  return object;
}

export function cylinder(parent, m, x, y, z, radius, height, bottom = radius) {
  return mesh(parent, new THREE.CylinderGeometry(radius, bottom, height, 48), m, x, y, z);
}

export function pipe(parent, m, points, radius, segments = 36) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return mesh(parent, new THREE.TubeGeometry(path, segments, radius, 8), m);
}

export function pivot(parent, x = 0, y = 0, z = 0, angle = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = angle;
  parent.add(group);
  return group;
}

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
