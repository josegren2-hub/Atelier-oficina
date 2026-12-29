import * as THREE from 'three';
import {canvasTexture, mesh} from '../ted-neon/geometria.js';

const cube = new THREE.BoxGeometry();

export function block(g, material, x, y, z, width, height, depth) {
  const box = mesh(g, cube, material, x, y, z);
  box.scale.set(width, height, depth);
  if (material.isMeshBasicMaterial) box.castShadow = false;
  return box;
}

export function room(g, m) {
  block(g, m.concrete, 0, -.08, 0, 25.9, .16, 17.94);
  block(g, m.wall, 0, 2.06, -8.83, 25.9, 4.12, .26);
  block(g, m.trim, 0, 4.12, -8.83, 26, .14, .31);
  for (const x of [-11.9, -10.3, -8.7, -7.1, -5.5, 5.6]) {
    block(g, m.ink, x, 2.07, -8.68, .026, 4.02, .025);
  }
  for (let i = 0; i < 31; i++) {
    block(g, i % 3 ? m.rust : m.orange, 6.12 + i * .216, 2.05, -8.59, .137, 3.96, .15);
  }
  block(g, m.amber, 3.5, .047, -8.48, 18.7, .035, .06);
  for (const x of [-4.55, 5.65]) block(g, m.warm, x, 2.76, -8.51, .044, 2.55, .045);
  for (const x of [-3.15, 4.25]) block(g, m.warm, x, 3.79, -8.57, 1.14, .043, .057);
  const rail = new THREE.Group();
  rail.name = 'Barandal de Proyectos';
  g.add(rail);
  const glass = new THREE.MeshStandardMaterial({
    color: '#ccbcb0', roughness: .15, transparent: true, opacity: .13, depthWrite: false,
  });
  for (const y of [.055, .99]) {
    block(rail, m.ink, 0, y, 8.85, 25.8, .065, .08);
    for (const x of [-12.84, 12.84]) block(rail, m.ink, x, y, 0, .08, .065, 17.7);
  }
  block(rail, glass, 0, .52, 8.85, 25.7, .88, .028);
  for (const x of [-12.84, 12.84]) {
    block(rail, glass, x, .52, 0, .028, .88, 17.65);
    for (let i = 0; i <= 5; i++) block(rail, m.ink, x, .52, -8.81 + i * 3.53, .07, 1, .06);
  }
  for (let i = 0; i <= 6; i++) block(rail, m.ink, -12.84 + i * 4.28, .52, 8.85, .06, 1, .07);
  return rail;
}

export function racks(g, m) {
  const rackFace = new THREE.MeshBasicMaterial({toneMapped: false, map: canvasTexture(256, 490, ctx => {
    ctx.fillStyle = '#211d1b';
    ctx.fillRect(0, 0, 256, 490);
    for (let row = 0; row < 12; row++) {
      const y = 17 + row * 38;
      ctx.fillStyle = '#47403c';
      ctx.fillRect(12, y, 232, 31);
      ctx.fillStyle = '#211e1a';
      for (let line = 1; line <= 4; line++) ctx.fillRect(20, y + line * 6, 215, 2);
      if (row >= 1 && row <= 6) {
        ctx.shadowColor = '#ff7700';
        ctx.shadowBlur = 13;
        ctx.fillStyle = '#ffae46';
        ctx.beginPath();
        ctx.arc(213, y + 15, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#e8d1bf';
        ctx.fillRect(28, y + 13, 6, 5);
      }
    }
  })});
  for (let i = 0; i < 4; i++) {
    const x = -10.48 + i * 1.46;
    block(g, m.ink, x, 1.56, -7.95, 1.33, 3.12, 1.39);
    block(g, m.trim, x, 3.13, -7.95, 1.37, .11, 1.44);
    mesh(g, new THREE.PlaneGeometry(1.2, 2.71), rackFace, x, 1.65, -7.245);
    block(g, m.amber, x, .215, -7.24, 1.02, .067, .055);
  }
}
