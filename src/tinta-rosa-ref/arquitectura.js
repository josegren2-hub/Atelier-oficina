import * as THREE from 'three';
import {canvasTexture, mesh, rounded} from '../ted-neon/geometria.js';

function wood(g, m) {
  const texture = canvasTexture(1024, 768, (ctx, w, h) => {
    for (let row = 0; row < 24; row++) {
      const y = row * 32;
      for (let col = -1; col < 6; col++) {
        const x = col * 212 + (row % 4) * 52;
        const shade = 151 + ((row * 13 + col * 7 + 19) % 21);
        ctx.fillStyle = `rgb(${shade},${shade - 8},${shade - 8})`;
        ctx.fillRect(x, y, 212, 32);
        ctx.fillStyle = 'rgba(35,24,30,.34)';
        ctx.fillRect(x, y, 211, 1);
        ctx.fillRect(x, y, 1, 32);
        ctx.fillStyle = 'rgba(255,229,224,.095)';
        for (let line = 0; line < 7; line++) {
          ctx.fillRect(x + 18 + line * 5, y + 4 + line * 3, 150 - (line * 29 + row * 7) % 105, 1);
        }
      }
    }
  });
  m.wood.map = texture;
  m.wood.bumpMap = texture;
  m.wood.bumpScale = .012;
  const floor = mesh(g, new THREE.PlaneGeometry(25.95, 17.95), m.wood);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
}

function glass(color, opacity) {
  return new THREE.MeshPhysicalMaterial({
    color, transparent: true, opacity, roughness: .17, clearcoat: .8,
    metalness: .12, depthWrite: false, side: THREE.DoubleSide,
  });
}

export function arquitectura(g, m) {
  rounded(g, m.wall, 0, -.083, 0, 25.95, .162, 17.95, .012);
  wood(g, m);
  rounded(g, m.wall, 0, 2.08, -8.82, 25.96, 4.16, .29);
  for (const [x, w, material] of [
    [-9.30, 2.65, m.rose], [-3.1, 3.3, m.panel], [5.35, 5.8, m.rose], [10.65, 4.2, m.wine],
  ]) {
    rounded(g, material, x, 2.08, -8.657, w, 4.1, .08, .014);
  }
  for (let i = 0; i < 19; i++) {
    rounded(g, i % 3 === 0 ? m.panel : m.rose, 8.77 + i * .223, 2.08, -8.53, .137, 4.11, .25, .034);
  }

  const halo = canvasTexture(8, 128, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, 'rgba(255,137,166,0)');
    gradient.addColorStop(.5, 'rgba(255,137,166,.46)');
    gradient.addColorStop(1, 'rgba(255,137,166,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  });
  const spill = new THREE.MeshBasicMaterial({
    map: halo, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  for (const z of [-8.39, 8.81]) {
    rounded(g, m.led, 0, .027, z, 25.42, .027, .032).castShadow = false;
    mesh(g, new THREE.PlaneGeometry(25.42, .58), spill, 0, .005, z).rotation.x = -Math.PI / 2;
  }
  for (const x of [-12.64, 12.69]) {
    rounded(g, m.led, x, .027, .21, .032, .027, 17.22).castShadow = false;
    const wash = mesh(g, new THREE.PlaneGeometry(17.22, .58), spill, x, .006, .21);
    wash.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  }
  mesh(g, new THREE.PlaneGeometry(25.28, .65), spill, 0, .095, -8.38);

  const rail = new THREE.Group();
  rail.name = 'Barandilla baja';
  g.add(rail);
  const pane = glass('#f4dee5', .12);
  const edge = new THREE.MeshBasicMaterial({color: '#e8c4cc', transparent: true, opacity: .58, depthWrite: false});
  for (const [x, z, width, angle] of [
    ...Array.from({length: 8}, (_, i) => [-11.13 + i * 3.18, 8.83, 3.18, 0]),
    ...Array.from({length: 5}, (_, i) => [12.72, -6.68 + i * 3.44, 3.44, Math.PI / 2]),
    ...Array.from({length: 5}, (_, i) => [-12.72, -6.68 + i * 3.44, 3.44, Math.PI / 2]),
  ]) {
    mesh(rail, new THREE.PlaneGeometry(width - .025, .68), pane, x, .37, z).rotation.y = angle;
    rounded(rail, edge, x, .72, z, width - .02, .018, .018, .006).rotation.y = angle;
    rounded(rail, edge, x - Math.cos(angle) * width / 2, .37, z + Math.sin(angle) * width / 2,
      .023, .71, .023, .006);
  }
  return rail;
}

export function cabina(g, m) {
  const left = 3.14, right = 10.71, rear = -8.29, front = -3.25, h = 2.91;
  const pane = glass('#f5dee5', .105);
  const width = (right - left) / 4;
  const office = new THREE.Group();
  office.name = 'Oficina privada acristalada';
  g.add(office);
  for (let i = 0; i < 4; i++) {
    mesh(office, new THREE.PlaneGeometry(width - .065, h - .12), pane,
      left + (i + .5) * width, h / 2, front);
  }
  for (let i = 0; i <= 4; i++) {
    rounded(office, m.ink, left + i * width, h / 2, front, .072, h, .08, .012);
  }
  for (const x of [left, right]) {
    mesh(office, new THREE.PlaneGeometry(front - rear - .045, h - .12), pane,
      x, h / 2, (front + rear) / 2).rotation.y = Math.PI / 2;
    rounded(office, m.ink, x, h / 2, rear, .072, h, .08, .012);
    for (const y of [.04, h]) {
      rounded(office, m.ink, x, y, (front + rear) / 2, .075, .075, front - rear, .012);
    }
  }
  for (const y of [.04, h]) {
    rounded(office, m.ink, (left + right) / 2, y, front, right - left, .075, .08, .012);
  }
  rounded(office, m.ink, left + width - .19, 1.35, front + .065, .052, .34, .09);
}
