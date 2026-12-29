import * as THREE from 'three';
import {block} from '../proyectos-ref/arquitectura.js';
import {fallingPlant} from '../personal-ref/muebles.js';
import {planta} from '../tinta-rosa-ref/muebles.js';
import {cylinder, oval, pivot, rounded} from '../ted-neon/geometria.js';
import {display} from '../tinta-rosa-ref/pantallas.js';
import {pendantRing} from './arquitectura.js';

function rug(g, m, x, z, w, d) {
  rounded(g, m.rug, x, .008, z, w, .016, d, .008);
}

function papers(g, m, x, y, z, color = m.cream) {
  rounded(g, color, x, y, z, .63, .047, .47, .018).rotation.y = -.075;
}

export function library(g, m) {
  const palette = [m.cream, m.ink, m.teal, m.paper];
  for (let bay = 0; bay < 8; bay++) {
    const x = -11.19 + bay * 1.84;
    block(g, m.ink, x, 1.63, -8.43, 1.82, 3.20, .30);
    block(g, m.trim, x - .89, 1.62, -8.08, .091, 3.22, .68);
    for (let level = 0; level < 5; level++) {
      const y = .10 + level * .77;
      block(g, m.trim, x, y, -8.08, 1.84, .074, .72);
      if (level === 4) {
        block(g, m.led, x, y - .06, -7.80, 1.36, .024, .028);
        continue;
      }
      if (level === 3 && [1, 4, 7].includes(bay)) {
        fallingPlant(g, m, x - .18, y + .043, -7.98, .54);
        continue;
      }
      for (let j = 0; j < 7; j++) {
        const color = palette[(bay + level + Math.floor(j / 3)) % palette.length];
        const h = .44 + ((bay * 2 + j + level) % 5) * .045;
        const bookX = x - .69 + j * .21;
        block(g, color, bookX, y + .041 + h / 2, -7.96, .165, h, .43);
        if (j % 2 === 0) block(g, m.binding, bookX, y + .15, -7.742, .104, .026, .013);
      }
    }
  }
  block(g, m.trim, 2.62, 1.62, -8.08, .091, 3.22, .68);
}

function chair(g, m, x, z, angle, upholstery, id) {
  const seat = pivot(g, x, 0, z, angle);
  const cushion = rounded(seat, upholstery, 0, .59, 0, .94, .22, .87, .10);
  rounded(seat, upholstery, 0, .98, .36, .96, .64, .20, .095).rotation.x = -.10;
  if (id) {
    cylinder(seat, m.ink, 0, .31, 0, .065, .49);
    for (let i = 0; i < 5; i++) {
      const leg = pivot(seat, 0, 0, 0, i * Math.PI * 2 / 5);
      block(leg, m.ink, 0, .096, .245, .062, .071, .49);
      cylinder(leg, m.ink, 0, .058, .46, .056, .10);
    }
    for (const x of [-.47, .47]) {
      block(seat, m.ink, x, .77, .04, .064, .074, .56);
      block(seat, m.ink, x, .69, .20, .065, .19, .067);
    }
    seat.userData.motionSeat = `1-${id}`;
    return {id: seat.userData.motionSeat, position: [x, z], angle, height: .30 + cushion.position.y + .11};
  }
  for (const side of [-1, 1]) {
    for (const zz of [-.32, .35]) block(seat, m.ink, side * .38, .26, zz, .049, .52, .053);
    block(seat, m.ink, side * .38, .054, .015, .048, .048, .73);
  }
}

export function meeting(g, m) {
  const x = -5.41, z = -4.34;
  rug(g, m, x, z, 10.58, 5.19);
  rounded(g, m.trim, x, 1.17, z, 8.56, .19, 2.09, .092);
  for (const dx of [-3.37, 3.37]) rounded(g, m.ink, x + dx, .55, z, .34, 1.1, 1.70, .065);
  for (let i = 0; i < 4; i++) {
    const xx = x - 2.94 + i * 1.96;
    papers(g, m, xx, 1.294, z + .33, i === 2 ? m.sage : m.cream);
    chair(g, m, xx, z - 1.63, Math.PI, i % 2 ? m.forest : m.teal);
    chair(g, m, xx, z + 1.63, 0, i % 2 ? m.teal : m.forest);
  }
  for (const dx of [-1.55, 1.53]) planta(g, m, x + dx, z - .18, .39, false, 1.27);
  rounded(g, m.ink, x, 3.50, z, 6.67, .14, .23, .065);
  rounded(g, m.led, x, 3.48, z, 6.50, .055, .27, .027).castShadow = false;
  for (const dx of [-2.36, 2.36]) cylinder(g, m.trim, x + dx, 3.88, z, .013, .70);

  const xx = 8.35, zz = -4.40;
  cylinder(g, m.ink, xx, .56, zz, .34, 1.12, .44);
  cylinder(g, m.trim, xx, 1.15, zz, 1.29, .134);
  planta(g, m, xx, zz, .39, false, 1.22);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    chair(g, m, xx + Math.sin(a) * 1.8, zz + Math.cos(a) * 1.8, a, i % 2 ? m.teal : m.forest);
  }
  pendantRing(g, m, xx, 3.53, zz, 1.18);
}

function archive(g, m, x, z, id) {
  const cabinet = pivot(g, x, 0, z);
  cabinet.name = `Archivero Jurídico · ${id}`;
  cabinet.userData.archivero = id;
  rounded(cabinet, m.ink, 0, .52, 0, 1.13, 1.04, 1.12, .055);
  for (const y of [.31, .77]) {
    rounded(cabinet, m.trim, 0, y, .566, 1.02, .41, .058, .027);
    block(cabinet, m.binding, 0, y + .052, .604, .61, .034, .031);
  }
  for (let i = 0; i < 3; i++) {
    block(cabinet, i % 2 ? m.teal : m.ink, -.31 + i * .292, 1.34, -.04, .24, .60, .63);
    block(cabinet, m.paper, -.31 + i * .292, 1.56, .282, .15, .09, .014);
  }
}

export function workstations(g, m, graphics) {
  return [['julian', 2.57, 4.15], ['ines', -4.28, 4.15]].map(([id, x, z]) => {
    const desk = pivot(g, x, 0, z);
    rounded(desk, m.trim, 0, 1.15, 0, 4.10, .17, 1.50, .081);
    for (const xx of [-1.81, 1.81]) rounded(desk, m.ink, xx, .56, 0, .26, 1.12, 1.26, .064);
    block(desk, m.led, 0, .99, -.47, 3.36, .039, .062);
    for (const [i, xx] of [-.74, .64].entries()) {
      const monitor = pivot(desk, xx, 0, -.35, i ? -.065 : .065);
      block(monitor, m.ink, 0, 1.27, 0, .51, .063, .33);
      block(monitor, m.ink, 0, 1.48, 0, .09, .38, .077);
      display(monitor, m.ink, graphics, 0, 1.96, 0, 1.32, .84);
    }
    rounded(desk, m.ink, -.06, 1.26, .33, .91, .046, .31, .018);
    for (const z of [.24, .30, .36, .42]) block(desk, m.trim, -.06, 1.287, z, .77, .010, .017);
    oval(desk, m.ink, .72, 1.283, .33, .11, .042, .155);
    cylinder(desk, m.ink, -1.49, 1.37, .30, .126, .25);
    for (const dx of [-.06, 0, .064]) block(desk, m.binding, -1.49 + dx, 1.54, .30, .018, .21, .02);
    archive(g, m, x + 2.73, z + .023, id);
    return chair(g, m, x, z + 1.85, 0, m.chair, id);
  });
}

export function lounge(g, m) {
  rug(g, m, -9.71, 5.48, 5.50, 5.82);
  const sofa = pivot(g, -11.62, 0, 5.34, Math.PI / 2);
  rounded(sofa, m.teal, 0, .30, 0, 4.48, .57, 1.52, .18);
  for (const x of [-1.33, 0, 1.33]) {
    rounded(sofa, m.teal, x, .65, .08, 1.30, .30, 1.25, .13);
    rounded(sofa, m.teal, x, .96, -.59, 1.30, .80, .38, .158);
  }
  for (const x of [-2.03, 2.03]) rounded(sofa, m.teal, x, .67, 0, .40, .99, 1.52, .16);
  const table = cylinder(g, m.trim, -8.96, .35, 5.41, 1, .36);
  table.scale.set(.76, 1, 1.18);
  cylinder(g, m.ink, -8.96, .12, 5.41, .49, .23);
  papers(g, m, -8.99, .58, 5.72);
  cylinder(g, m.ink, -8.96, .65, 4.82, .14, .22);
  oval(g, m.led, -8.96, .80, 4.82, .256, .147, .256).castShadow = false;
}
