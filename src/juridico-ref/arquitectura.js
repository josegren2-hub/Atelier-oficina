import * as THREE from 'three';
import {block} from '../proyectos-ref/arquitectura.js';
import {canvasTexture, cylinder, mesh, pivot, rounded} from '../ted-neon/geometria.js';

export function architecture(g, m) {
  block(g, m.concrete, 0, -.08, 0, 26, .16, 18);
  block(g, m.wall, 0, 2.08, -8.83, 26, 4.16, .26);
  block(g, m.trim, 0, 4.16, -8.83, 26, .15, .3);
  for (const [x, w, surface] of [[-12.18, 1.34, m.teal], [3.38, 1.42, m.teal], [6.72, 1.21, m.forest], [11.73, 1.14, m.forest]]) {
    block(g, surface, x, 2.04, -8.65, w, 3.99, .11);
  }
  for (const x of [-10.03, 1.37]) block(g, m.led, x, 3.81, -8.61, 1.93, .041, .049);
  block(g, m.led, 12.31, 2.03, -8.59, .041, 3.88, .05);

  const rail = pivot(g);
  rail.name = 'Barandal Jurídico y Finanzas';
  const sill = pivot(g);
  sill.name = 'Luz perimetral Jurídico y Finanzas';
  for (const [x, z, width, yaw, bays] of [[0, 8.86, 25.76, 0, 7], [12.86, 0, 17.73, Math.PI / 2, 5],
    [-12.70, 0, 17.73, Math.PI / 2, 5]]) {
    const strip = pivot(sill, x, 0, z, yaw);
    block(strip, m.led, 0, .043, 0, width, .042, .053);
    const span = pivot(rail, x, 0, z, yaw);
    block(span, m.glass, 0, .51, 0, width, .89, .025);
    for (const y of [.049, .98]) block(span, m.ink, 0, y, 0, width, .061, .075);
    for (let i = 0; i <= bays; i++) block(span, m.ink, (i / bays - .5) * width, .51, 0, .059, 1, .071);
  }
  return rail;
}

export function cabin(g, m) {
  const room = pivot(g);
  room.name = 'Cabina curva Jurídico y Finanzas';
  const left = 5.25, right = 11.58, back = -8.5, front = -.61, radius = .78;
  const path = new THREE.CurvePath();
  const v = (x, z) => new THREE.Vector3(x, 0, z);
  path.add(new THREE.LineCurve3(v(left, back), v(left, front - radius)));
  path.add(new THREE.QuadraticBezierCurve3(v(left, front - radius), v(left, front), v(left + radius, front)));
  path.add(new THREE.LineCurve3(v(left + radius, front), v(right - radius, front)));
  path.add(new THREE.QuadraticBezierCurve3(v(right - radius, front), v(right, front), v(right, front - radius)));
  path.add(new THREE.LineCurve3(v(right, front - radius), v(right, back)));
  const h = 3.91, points = path.getPoints(10);
  // Individual panels keep the walking bounds close to the curved wall.
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (a.equals(b)) continue;
    const middle = a.clone().lerp(b, .5), direction = b.clone().sub(a);
    const pane = block(room, m.glass, middle.x, h / 2, middle.z, direction.length(), h, .022);
    pane.rotation.y = -Math.atan2(direction.z, direction.x);
  }
  for (const [y, finish, size] of [[.052, m.led, .038], [.09, m.ink, .07], [h, m.ink, .075]]) {
    const outline = mesh(room, new THREE.TubeGeometry(path, 100, size, 8, false), finish, 0, y, 0);
    outline.castShadow = false;
  }
  for (const p of [v(left, back), v(right, back), v(left, -6.0), v(right, -6.0), v(left, -3.31), v(right, -3.31),
    v(left + radius, front), v(7.17, front), v(8.62, front), v(9.72, front), v(right - radius, front)]) {
    block(room, m.ink, p.x, h / 2, p.z, .065, h, .067);
  }
  rounded(room, m.trim, 6.98, 1.36, front + .088, .07, .62, .096, .03);
  return room;
}

export function pendantRing(g, m, x, y, z, radius) {
  for (const [r, vertical, material, thickness] of [[radius + .07, -.035, m.ink, .063], [radius, 0, m.led, .052]]) {
    const ring = mesh(g, new THREE.TorusGeometry(r, thickness, 10, 96), material, x, y + vertical, z);
    ring.rotation.x = -Math.PI / 2;
    ring.castShadow = false;
  }
  const size = radius + .31;
  const map = canvasTexture(384, 384, (ctx, w, h) => {
    const fade = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    fade.addColorStop((radius - .22) / size, 'rgba(255,241,216,0)');
    fade.addColorStop(radius / size, 'rgba(255,241,216,.50)');
    fade.addColorStop(1, 'rgba(255,241,216,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
  });
  const halo = mesh(g, new THREE.PlaneGeometry(size * 2, size * 2),
    new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}), x, y, z);
  halo.rotation.x = -Math.PI / 2;
  for (const angle of [Math.PI / 6, 5 * Math.PI / 6, Math.PI * 1.5]) {
    cylinder(g, m.trim, x + radius * Math.cos(angle), (4.23 + y) / 2, z + radius * Math.sin(angle), .013, 4.23 - y);
  }
}
