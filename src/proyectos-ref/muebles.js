import * as THREE from 'three';
import {canvasTexture, cylinder, mesh, oval, pivot, rounded} from '../ted-neon/geometria.js';
import {planta} from '../tinta-rosa-ref/muebles.js';
import {display} from '../tinta-rosa-ref/pantallas.js';
import {block} from './arquitectura.js';

function drawers(g, m, x, z, width, height, depth, colors, id) {
  const cabinet = pivot(g, x, 0, z);
  if (id) {
    cabinet.name = `Archivero de Proyectos · ${id}`;
    cabinet.userData.archivero = id;
  }
  rounded(cabinet, m.ink, 0, .045, 0, width, .09, depth);
  rounded(cabinet, id ? m.cream : m.ink, 0, (height + .09) / 2, 0, width, height - .09, depth);
  const step = (height - .13) / 3;
  for (const [i, color] of colors.entries()) {
    const y = .09 + step * (i + .5);
    rounded(cabinet, color, 0, y, depth / 2, width - .07, step - .024, .067, .022);
    block(cabinet, m.ink, 0, y + step * .19, depth / 2 + .036, width * .33, .037, .015);
  }
}

function swivel(g, m, upholstery, x, z, angle, id, floorY) {
  const chair = pivot(g, x, 0, z, angle);
  const cushion = rounded(chair, upholstery, 0, .61, 0, 1.08, .24, 1.02, .114);
  rounded(chair, upholstery, 0, 1.02, .432, 1.02, .78, .25, .124).rotation.x = -.12;
  for (const side of [-1, 1]) {
    rounded(chair, upholstery, side * .52, .79, .11, .153, .25, .76, .071);
  }
  cylinder(chair, m.trim, 0, .33, 0, .076, .48);
  for (let i = 0; i < 5; i++) {
    const leg = pivot(chair, 0, 0, 0, i * Math.PI * 2 / 5);
    block(leg, m.trim, 0, .12, .24, .058, .06, .48);
    cylinder(leg, m.ink, 0, .063, .45, .062, .10);
  }
  if (id) {
    chair.userData.motionSeat = `2-${id}`;
    return {id: chair.userData.motionSeat, position: [x, z], angle, height: floorY + cushion.position.y + .12};
  }
}

export function workstations(g, m, screens, floorY) {
  const stations = [
    ['ceo', -8.4, -3.37, false],
    ['libro', -3.05, -3.37, true],
    ['apps', -8.4, 3.15, true],
    ['luca', -3.05, 3.15, false],
  ];
  const seats = stations.map(([id, x, z, gold]) => {
    const desk = pivot(g, x, 0, z);
    rounded(desk, m.ink, 0, 1.22, 0, 4.18, .17, 1.63, .08);
    rounded(desk, m.ink, -1.94, .59, 0, .29, 1.18, 1.58, .059);
    drawers(desk, m, 1.40, .05, 1.17, 1.13, 1.4,
      gold ? [m.cream, m.orange, m.rust] : [m.rust, m.gold, m.cream]);
    block(desk, m.amber, 2.02, .64, .775, .042, .95, .05);
    for (const [i, dx] of [-.74, .68].entries()) {
      const monitor = pivot(desk, dx, 0, -.4, i ? -.046 : .046);
      rounded(monitor, m.trim, 0, 1.337, 0, .47, .064, .32, .025);
      block(monitor, m.trim, 0, 1.54, 0, .08, .33, .074);
      display(monitor, m.ink, screens[i], 0, 1.98, 0, 1.37, .85);
    }
    rounded(desk, m.ink, -.23, 1.33, .339, .89, .045, .30, .019);
    for (const z of [.25, .31, .37, .43]) block(desk, m.trim, -.23, 1.355, z, .77, .009, .02);
    rounded(desk, m.cream, .72, 1.32, .43, .35, .024, .35, .012).rotation.y = -.15;
    cylinder(desk, m.trim, 1.58, 1.43, .37, .12, .23);
    for (const dx of [-.06, 0, .065]) block(desk, m.gold, 1.58 + dx, 1.59, .37, .025, .22, .022);
    if (x > -8) lamp(desk, m, 1.76, -.39, 1.305);
    return swivel(g, m, gold ? m.chairOchre : m.chairOrange, x, z + 1.78, 0, id, floorY);
  });
  drawers(g, m, -5.72, -3.5, .92, 2.0, 1.04, [m.gold, m.peach, m.cream], 'apps');
  drawers(g, m, -5.72, 3.01, .92, 2.0, 1.04, [m.gold, m.peach, m.cream], 'libro');
  return seats;
}

function ring(g, material, x, y, z, radius, tube) {
  const torus = mesh(g, new THREE.TorusGeometry(radius, tube, 10, 96), material, x, y, z);
  torus.rotation.x = -Math.PI / 2;
  torus.castShadow = false;
}

function lamp(g, m, x, z, y, mushroom = false) {
  cylinder(g, m.ink, x, y + .045, z, .2, .09);
  if (mushroom) {
    cylinder(g, m.trim, x, y + .2, z, .053, .32);
    oval(g, m.warm, x, y + .42, z, .36, .19, .36).castShadow = false;
  } else {
    cylinder(g, m.warm, x, y + .29, z, .16, .43).castShadow = false;
    cylinder(g, m.trim, x, y + .52, z, .164, .037);
  }
}

export function meeting(g, m) {
  const table = pivot(g, 7.62, 0, -4.35);
  cylinder(table, m.rug, 0, .012, 0, 3.08, .024);
  cylinder(table, m.ink, 0, .62, 0, .73, 1.18, .89);
  cylinder(table, m.trim, 0, 1.24, 0, 1.76, .14);
  lamp(table, m, 0, 0, 1.31);
  for (const sign of [-1, 1]) {
    swivel(table, m, m.chairRust, sign * 1.61, -1.63, sign * 2.45);
    swivel(table, m, m.chairOchre, sign * 1.61, 1.63, sign * .69);
  }
  const ringY = 3.54, radius = 1.73, haloRadius = 2.05;
  ring(table, m.ink, 0, ringY - .026, 0, 1.81, .064);
  ring(table, m.warm, 0, ringY, 0, radius, .058);
  const map = canvasTexture(512, 512, (ctx, w, h) => {
    const halo = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    halo.addColorStop((radius - .26) / haloRadius, 'rgba(255,175,91,0)');
    halo.addColorStop(radius / haloRadius, 'rgba(255,198,129,.56)');
    halo.addColorStop(1, 'rgba(255,175,91,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
  });
  const halo = mesh(table, new THREE.PlaneGeometry(haloRadius * 2, haloRadius * 2),
    new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}),
    0, ringY - .006, 0);
  halo.rotation.x = -Math.PI / 2;
  for (const angle of [Math.PI / 6, 5 * Math.PI / 6, 3 * Math.PI / 2]) {
    cylinder(table, m.trim, 1.78 * Math.cos(angle), 3.94, 1.78 * Math.sin(angle), .013, .7);
  }
}

export function lounge(g, m) {
  const area = pivot(g, 7.13, 0, 4.63);
  rounded(area, m.rug, 0, .013, 1.1, 8.3, .026, 5.06, .013);
  rounded(area, m.rust, 0, .385, -.54, 6.1, .67, 1.86, .19);
  for (const dx of [-2.74, 2.74]) rounded(area, m.rust, dx, .68, -.54, .57, 1.18, 1.96, .19);
  for (const dx of [-1.81, 0, 1.81]) {
    rounded(area, m.rust, dx, 1.02, -1.25, 1.75, 1.0, .54, .22).rotation.x = -.12;
    rounded(area, m.rust, dx, .61, -.37, 1.76, .34, 1.40, .16);
  }
  for (const [x, tilt, color] of [[-1.91, -.18, m.cream], [-.95, .12, m.orange], [1.91, .24, m.cream]]) {
    rounded(area, color, x, 1.05, -.96, .76, .68, .27, .125).rotation.set(-.28, 0, tilt);
  }
  for (let i = 0; i < 9; i++) {
    const x = 1.84 + i * .077;
    rounded(area, i % 2 ? m.gold : m.orange, x, .791, .19, .10, .056, .65, .027);
    rounded(area, i % 2 ? m.gold : m.orange, x, .50, .515, .10, .58, .057, .028);
  }
  rounded(area, m.trim, -.45, .29, 1.91, 3.36, .54, 1.81, .23);
  rounded(area, m.peach, -1.1, .598, 1.99, .92, .075, .56, .025);
  rounded(area, m.orange, -1.12, .676, 1.97, .73, .083, .47, .03).rotation.y = -.12;
  planta(area, m, .29, 1.91, .43, false, .56);
  cylinder(area, m.trim, -3.55, .45, -.12, .41, .9);
  lamp(area, m, -3.55, -.12, .9, true);
}

export function plants(g, m) {
  for (const [x, z, scale] of [[-11.9, -7.95, 1.15], [11.9, -7.1, 1.37], [11.58, 2.25, 1.27]]) {
    planta(g, m, x, z, scale, true);
  }
  oval(g, m.pot, 11.63, .35, 7.28, .59, .36, .59);
  ring(g, m.amber, 11.63, .19, 7.28, .53, .035);
  planta(g, m, 11.63, 7.28, 1.34, false, .61);
  block(g, m.amber, 11.58, .054, 3.01, 1.45, .045, .047);
}
