import * as THREE from 'three';
import {cylinder, mesh, pivot, rounded} from '../ted-neon/geometria.js';
import {barra, planta} from './muebles.js';

export function cabina(g, m, l) {
  const left = 2.15, right = 10.4, rear = -8.61, front = .12, radius = 1.55, height = 3.86;
  const arc = (x, start, end) => Array.from({length: 21}, (_, i) => {
    const a = start + (end - start) * i / 20;
    return [x + radius * Math.cos(a), front - radius + radius * Math.sin(a)];
  });
  const sections = [
    [[left, rear], [left, -6.1], [left, -3.7], [left, front - radius]],
    arc(left + radius, Math.PI, Math.PI / 2),
    [[left + radius, front], [5.17, front], [7.04, front], [right - radius, front]],
    arc(right - radius, Math.PI / 2, 0),
    [[right, front - radius], [right, -3.7], [right, -6.1], [right, rear]],
  ];
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#D5E6F2', metalness: .15, roughness: .16, clearcoat: .65,
    transparent: true, opacity: .105, depthWrite: false, side: THREE.DoubleSide,
  });
  function ribbon(points, bottom, top, material, offset = 0) {
    const positions = [], indices = [];
    for (const [x, z] of points) {
      const nx = x < left + radius ? (x - left - radius) / radius : Math.max(0, (x - right + radius) / radius);
      const nz = z >= front - radius ? (z - front + radius) / radius : 0;
      positions.push(x + nx * offset, bottom, z + nz * offset, x + nx * offset, top, z + nz * offset);
    }
    for (let p = 0; p < positions.length / 3 - 2; p += 2) indices.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return mesh(g, geo, material);
  }
  const glow = m.cyan.clone();
  glow.side = THREE.DoubleSide;
  const track = m.ink.clone();
  track.side = THREE.DoubleSide;
  for (const points of sections) {
    // Divide straight panels at mullions. The corner panes are each one continuous surface.
    const panels = points.length > 4 ? [points] : points.slice(1).map((p, i) => [points[i], p]);
    for (const panel of panels) ribbon(panel, .09, height - .09, glass).renderOrder = 3;
    for (const y of [.08, height]) {
      ribbon(points, y - .065, y + .065, track, .065);
      ribbon(points, y - .065, y + .065, track, -.065);
      for (let i = 1; i < points.length; i++) {
        const [x, z] = points[i - 1], [xx, zz] = points[i];
        barra(g, m.ink, [x, y, z], [xx, y, zz], .057, 8);
      }
    }
    ribbon(points, .022, .052, glow, .093);
  }
  const uprights = sections.flatMap(points => points.length > 4 ? [points[0], points[10]] : points);
  for (const [x, z] of uprights) rounded(g, m.ink, x, height / 2, z, .086, height, .086);
  // The first flat panel is a separate glazed door leaf.
  for (const x of [left + radius + .075, 5.095]) rounded(g, m.ink, x, height / 2, front + .012, .045, height - .18, .071);
  for (const y of [.155, height - .155]) rounded(g, m.ink, 4.45, y, front + .012, 1.33, .05, .071);
  for (const z of [front + .095, front - .095]) {
    rounded(g, m.metal, 4.95, 1.48, z, .055, .91, .065);
    for (const y of [1.12, 1.84]) rounded(g, m.ink, 4.95, y, (z + front) / 2, .045, .045, .132);
  }

  const panels = [
    [2.38, .21, 1.04, 3.52, m.graphite], [3.46, .21, 1.21, 1.84, m.steelBlue],
    [3.46, 2.10, 1.21, 1.63, m.cobalt], [4.71, .21, 1.12, 3.52, m.indigo],
    [5.87, .21, 1.34, 1.22, m.graphite], [5.87, 1.47, 1.34, 2.26, m.steelBlue],
    [7.25, .21, 1.39, 1.95, m.graphite], [8.68, .21, 1.49, 1.95, m.indigo],
    [7.25, 2.20, 2.92, 1.53, m.cobalt],
  ];
  for (const [x, y, w, h, material] of panels) {
    rounded(g, material, x + w / 2, y + h / 2, rear + .13, w, h, .18, .018);
  }

  const x = 6.28, z = -4.10;
  const table = pivot(g, x, 0, z);
  cylinder(table, m.ink, 0, .065, 0, .64, .13);
  cylinder(table, m.graphite, 0, .56, 0, .27, .99);
  cylinder(table, m.desk, 0, 1.10, 0, 1.44, .14);
  planta(table, m, l, 0, 0, .21, 1.17);
  for (const a of [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4]) {
    const chair = pivot(g, x + Math.sin(a) * 2.04, 0, z + Math.cos(a) * 2.04, a);
    rounded(chair, m.cobalt, 0, .60, 0, .87, .19, .86, .085);
    rounded(chair, m.cobalt, 0, .99, .40, .88, .65, .18, .085).rotation.x = -.13;
    for (const side of [-1, 1]) {
      const foot = side * .42, frame = side * .34;
      barra(chair, m.ink, [foot, .04, -.40], [frame, .55, -.34], .028);
      barra(chair, m.ink, [foot, .04, .47], [frame, .60, .34], .028);
      barra(chair, m.ink, [foot, .04, -.40], [foot, .04, .47], .028);
    }
  }
  const lampY = 3.15;
  const ring = mesh(g, new THREE.TorusGeometry(1.48, .055, 16, 96), m.ice, x, lampY, z);
  ring.rotation.x = Math.PI / 2;
  ring.castShadow = false;
  const rim = mesh(g, new THREE.TorusGeometry(1.535, .025, 12, 96), m.cyan, x, lampY, z);
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = false;
  for (const a of [Math.PI / 6, 5 * Math.PI / 6, 3 * Math.PI / 2]) {
    cylinder(g, m.ink, x + 1.48 * Math.cos(a), 3.65, z + 1.48 * Math.sin(a), .012, .91);
  }
  const spot = new THREE.SpotLight(m.blueLight, 56, 3.75, 1.07, .67, 2);
  spot.position.set(x, lampY - .14, z);
  spot.target.position.set(x, .1, z);
  g.add(spot, spot.target);
  for (const [px, pz] of [[3.85, .17], [6.15, .22], [8.43, .16]]) {
    l.pool(g, px, .007, pz, 3.77, .81, m.spill, .39);
  }
}
