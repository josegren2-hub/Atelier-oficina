import * as THREE from 'three';
import {canvasTexture, cylinder, mesh, oval, pipe, pivot, rounded, standard} from './geometria.js';

export function materialesReferencia() {
  const texture = (kind, color, strength) => {
    const map = canvasTexture(512, 512, (ctx, w, h) => {
      let seed = 1891;
      const rng = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
      ctx.fillStyle = '#c0c0c0';
      ctx.fillRect(0, 0, w, h);
      if (kind === 'stone') {
        for (let i = 0; i < 150; i++) {
          const r = 14 + rng() * 38, x = rng() * w, y = rng() * h;
          const tone = i % 2 ? 53 : 246;
          for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
            const fade = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
            fade.addColorStop(0, `rgba(${tone},${tone},${tone},.11)`);
            fade.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
            ctx.fillStyle = fade;
            ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
          }
        }
      }
      for (let i = 0; i < 39000; i++) {
        ctx.fillStyle = i % 2 ? '#f8f8f837' : '#2525252a';
        ctx.fillRect(rng() * w, rng() * h, kind === 'stone' ? 2 : 1, 1 + rng() * 2);
      }
    });
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(kind === 'stone' ? 3 : 2, kind === 'stone' ? 2 : 2);
    return new THREE.MeshPhysicalMaterial({color, map, bumpMap: map, bumpScale: strength,
      roughness: kind === 'stone' ? .82 : .93, sheen: kind === 'stone' ? 0 : .5,
      sheenRoughness: .92, sheenColor: kind === 'stone' ? '#ffffff' : '#ad81a6'});
  };
  return {
    stone: texture('stone', '#685a6a', .029), rug: texture('cloth', '#716473', .023),
    graphite: standard('#3b333f', .80),
    furnitureGray: standard('#79707d', .80), furnitureTop: standard('#948c98', .72),
    seatGray: texture('cloth', '#a096a4', .015), seatPad: texture('cloth', '#ada3b0', .013),
    planter: standard('#827682', .72), wall: standard('#342b39', .9),
    frame: standard('#3d3748', .45, .31), joint: standard('#1c1822', .9),
    plum: texture('cloth', '#64215a', .011), purple: texture('cloth', '#623358', .011),
    ash: texture('cloth', '#6b5e70', .015), lavender: texture('cloth', '#d4aace', .011),
    cushionDark: texture('cloth', '#693755', .013),
    ceramic: standard('#655965', .66), pale: standard('#aa98aa', .72),
    laptop: standard('#a19aa6', .50, .25), pages: standard('#bdacaf', .85),
  };
}

export function alfombra(g, m, x, z, width, depth) {
  const edges = rounded(g, m.joint, x, .011, z, width + .018, .022, depth + .018, .009);
  const pile = rounded(g, m.rug, x, .030, z, width, .026, depth, .009);
  for (const item of [edges, pile]) {
    item.castShadow = false;
    item.userData.motionDecor = true;
  }
}

function sectionMesh(center, shape, start, end, steps, seatWidth) {
  const positions = [], uv = [], indices = [];
  for (let j = 0; j <= steps; j++) {
    const t = j / steps, a = THREE.MathUtils.lerp(start, end, t);
    const {x, z, nx, nz} = center(a);
    for (let i = 0; i < shape.length; i++) {
      const [d, y] = shape[i];
      const offset = seatWidth && d < 0 ? d * seatWidth(a) : d;
      positions.push(x + nx * offset, y, z + nz * offset);
      uv.push(t * 3, i / shape.length);
      if (j === steps) continue;
      const n = j * shape.length + i, next = j * shape.length + (i + 1) % shape.length;
      indices.push(n, n + shape.length, next, next, n + shape.length, next + shape.length);
    }
  }
  // Both ends are capped beneath the ends of the upholstery.
  const last = steps * shape.length;
  for (let i = 1; i < shape.length - 1; i++) indices.push(0, i, i + 1, last, last + i + 1, last + i);
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

function elliptical(rx, rz, zOffset = 0) {
  return a => {
    const x = rx * Math.sin(a), z = -rz * Math.cos(a) + zOffset;
    const nx = Math.sin(a) / rx, nz = -Math.cos(a) / rz;
    const norm = Math.hypot(nx, nz);
    return {x, z, nx: nx / norm, nz: nz / norm};
  };
}

function outline(w, depth, height) {
  return [[-w + .13, .06], [-w + .035, .10], [-w, height * .42], [-w + .021, height * .79],
    [-w + .12, height * .95], [-w + .25, height], [depth - .11, height], [depth + .035, height * .89],
    [depth + .095, height * .64], [depth + .089, height * .31], [depth - .008, .08], [depth - .15, .06]];
}

export function sofaCurvo(root, m, l, x, z) {
  const g = pivot(root, x, .042, z, -.052);
  g.name = 'Sofá modular curvo';
  l.shadow(g, 0, 0.50, 10.4, 5.10, .008);
  const arc = elliptical(3.87, 1.93, .64);
  const upholstery = m.plum.clone();
  upholstery.color.set('#76275e');
  const center = a => {
    const point = arc(a);
    point.z += .37 * Math.max(0, Math.sin(a)) ** 3;
    return point;
  };
  const low = outline(1.50, .30, .65);
  // The inside of the seat tapers at the tight bend, so the swept contour
  // stays inside the local radius of curvature.
  const innerWidth = angle => 1 - .49 * Math.abs(Math.sin(angle)) ** 8;
  const edge = [[-.19, .06], [-.25, .23], [-.245, .62], [-.229, 1.11], [-.184, 1.36],
    [-.075, 1.48], [.056, 1.51], [.18, 1.468], [.278, 1.35], [.335, 1.14],
    [.382, .73], [.383, .26], [.325, .102], [.218, .06]];
  const back = edge.map(([d, y]) => [d * 1.12, .06 + (y - .06) * 1.15]);
  mesh(g, sectionMesh(center, back, -1.63, 1.91, 84), upholstery);
  mesh(g, sectionMesh(center, low, -1.62, 1.89, 84, innerWidth), upholstery);
  for (const [a, b] of [[-1.60, -.66], [-.642, -.06], [-.044, .572], [.589, 1.875]]) {
    const cushion = outline(1.52, .065, .33).map(([d, y]) => [d, y + .62]);
    mesh(g, sectionMesh(center, cushion, a, b, 32, innerWidth), upholstery);
  }
  for (const [a, size, shade] of [[-.53, .88, m.lavender], [-.28, .68, m.cushionDark],
    [.53, .93, m.lavender], [.8, .72, m.lavender]]) {
    const p = center(a);
    const cushion = rounded(g, shade, p.x - p.nx * .32, 1.245, p.z - p.nz * .32,
      size, size * .93, .34, .134);
    cushion.rotation.set(-.23, Math.atan2(-p.nx, -p.nz), a * .28);
  }
}

export function sillaCurva(root, m, l, x, z, angle) {
  const g = pivot(root, x, .042, z, angle);
  l.shadow(g, 0, .07, 2.88, 2.60, .007, .68);
  rounded(g, m.seatGray, 0, .357, .064, 1.87, .69, 1.77, .26);
  rounded(g, m.seatPad, 0, .717, .077, 1.41, .259, 1.39, .127);
  const curve = elliptical(.788, .72, .076);
  const profile = [[-.20, .45], [-.267, .64], [-.27, 1.08], [-.227, 1.31], [-.118, 1.42],
    [.034, 1.455], [.115, 1.38], [.172, 1.25], [.228, .968], [.256, .56], [.205, .45]];
  mesh(g, sectionMesh(curve, profile, -1.61, 1.61, 46), m.seatGray);
  const seat = rounded(g, m.seatPad, 0, 1.044, -.565, .917, .63, .264, .124);
  seat.rotation.x = -.22;
  return g;
}

export function libro(g, m, x, y, z, w, d, color = m.purple, angle = 0) {
  const book = pivot(g, x, y, z, angle);
  rounded(book, m.joint, 0, .027, 0, w, .054, d, .018);
  rounded(book, m.pages, .009, .064, .008, w - .055, .068, d - .029, .012);
  rounded(book, color, 0, .115, 0, w, .038, d, .011);
  return book;
}

export function mesa(g, m, l, x, z, w, depth) {
  const local = pivot(g, x, .043, z);
  l.shadow(local, 0, .03, w + .50, depth + .48, .007);
  const large = w > 3.2;
  for (const offset of (large ? [-.78, .8] : [-.51, .51])) {
    cylinder(local, m.ceramic, offset, .283, .04, .40, .565, .45);
  }
  const top = cylinder(local, m.pale, 0, .630, 0, w / 2, .124);
  top.scale.z = depth / w;
  return local;
}

const greens = ['#536426', '#637637', '#717f39', '#435329', '#7d8846'];
const leafMaterial = new THREE.MeshStandardMaterial({color: '#ffffff', side: THREE.DoubleSide, roughness: .72});

function leafGeometry() {
  const positions = [], indices = [], uv = [];
  const rows = 13;
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const width = Math.max(.001, Math.sin(Math.PI * (t ** .85)) * (.83 + .16 * t));
    for (let i = 0; i <= 4; i++) {
      const s = (i - 2) * .5;
      positions.push(.225 * width * s, Math.sin(t * 1.99) - .066 * width * Math.abs(s),
        t ** 1.35 * .78 + .055 * s * s * width);
      uv.push(i / 4, t);
      if (j < rows && i < 4) {
        const n = 5 * j + i;
        indices.push(n, n + 5, n + 1, n + 1, n + 5, n + 6);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}
const leaf = leafGeometry();

export function tropical(root, m, l, x, z, size = 1) {
  const g = pivot(root, x, 0, z);
  g.scale.setScalar(size);
  l.shadow(g, 0, 0.085, 2.14, 2.08);
  const pot = cylinder(g, m.planter, 0, .494, 0, .61, .99, .51);
  pot.geometry.dispose();
  const pts = [[0, 0], [.43, 0], [.50, .04], [.548, .13], [.582, .33], [.596, .66],
    [.571, .893], [.569, .979], [.554, 1.02], [.501, 1.024], [.484, .96], [.466, .876]];
  pot.geometry = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y - .494)), 38);
  cylinder(g, m.joint, 0, .905, 0, .483, .027);
  const foliage = new THREE.InstancedMesh(leaf, leafMaterial, 16);
  foliage.castShadow = true;
  foliage.receiveShadow = true;
  const stem = standard('#65733a', .83), vein = standard('#81924e', .91);
  const pose = new THREE.Object3D();
  for (let i = 0; i < 16; i++) {
    const a = i * 2.399963 + x * .10;
    const length = 1.23 + (i % 7) * .145, height = 1.45 + (i % 5) * .18;
    const reach = .131 + (i % 5) * .027;
    const base = [Math.sin(a) * reach, height, Math.cos(a) * reach];
    pipe(g, stem, [[0, .901, 0], [base[0] * .63, (height + .91) / 2, base[2] * .63], base], .014, 11);
    pose.position.set(...base);
    pose.rotation.set(0, a, 0);
    pose.scale.set(length * (1 - (i % 3) * .085), length * (.55 + (i % 6) * .10), length);
    pose.updateMatrix();
    foliage.setMatrixAt(i, pose.matrix);
    foliage.setColorAt(i, new THREE.Color(greens[i % greens.length]));
    const points = Array.from({length: 8}, (_, j) => {
      const t = j / 8;
      return new THREE.Vector3(0, Math.sin(t * 1.99) + .007, t ** 1.35 * .78)
        .applyMatrix4(pose.matrix).toArray();
    });
    pipe(g, vein, points, .007, 11);
  }
  g.add(foliage);
  return g;
}

export function colgante(g, m, x, y, z, turning) {
  const p = pivot(g, x, y, z, turning);
  cylinder(p, m.ceramic, 0, .19, -.065, .273, .38, .214);
  cylinder(p, m.joint, 0, .382, -.063, .245, .023);
  const leaves = new THREE.InstancedMesh(leaf, leafMaterial, 65);
  leaves.castShadow = leaves.receiveShadow = true;
  const pose = new THREE.Object3D();
  const stem = standard('#50602b', .85);
  let id = 0;
  for (let trail = 0; trail < 5; trail++) {
    const x = (trail - 2) * .103, length = .82 + (trail % 3) * .19;
    pipe(p, stem, [[x * .62, .39, .04], [x, .245, .267], [x + .06, -.11, .35],
      [x + .035, -length, .338]], .012, 16);
    for (let j = 0; j < 13; j++) {
      const side = j % 2 ? 1 : -1, t = j / 13;
      pose.position.set(x + t * .045, .38 - t * (length + .29), .16 + .17 * Math.min(1, t * 4));
      pose.rotation.set(2.25 + .37 * (j % 3), side * (.40 + .48 * (j % 3)), .15 * side);
      const s = .34 - t * .13;
      pose.scale.set(s, s * .87, s);
      pose.updateMatrix();
      leaves.setMatrixAt(id, pose.matrix);
      leaves.setColorAt(id++, new THREE.Color(greens[(j + trail) % greens.length]));
    }
  }
  p.add(leaves);
}

export function flores(g, m, x, y, z) {
  const base = pivot(g, x, y, z);
  cylinder(base, m.ceramic, 0, .175, 0, .226, .351, .192);
  cylinder(base, m.joint, 0, .352, 0, .194, .02);
  const stem = standard('#545d38', .8);
  const petal = new THREE.SphereGeometry(1, 9, 7);
  const clusters = 16, petals = 11;
  const blooms = new THREE.InstancedMesh(petal, standard('#ffffff', .8), clusters * petals);
  blooms.castShadow = true;
  const pose = new THREE.Object3D(), tint = ['#ad72a5','#865385','#ba7faf','#95618c'];
  let id = 0;
  for (let j = 0; j < clusters; j++) {
    const a = j * 2.399963, sphereHeight = 1 - (j + .5) / clusters;
    const r = Math.sqrt(1 - sphereHeight ** 2) * .352;
    const fx = Math.cos(a) * r, fz = Math.sin(a) * r, fy = .655 + sphereHeight * .325;
    pipe(base, stem, [[0, .28, 0], [fx * .54, .49, fz * .54], [fx, fy, fz]], .012, 8);
    for (let i = 0; i < petals; i++) {
      const theta = i * 2.399963, u = i / petals;
      const width = .107 * Math.sin(.3 + u * 2.6);
      pose.position.set(fx + Math.cos(theta) * width, fy + .06 - .104 * u, fz + Math.sin(theta) * width);
      pose.scale.set(.083, .072, .080);
      pose.updateMatrix();
      blooms.setMatrixAt(id, pose.matrix);
      blooms.setColorAt(id++, new THREE.Color(tint[(i + j) % tint.length]));
    }
  }
  base.add(blooms);
}

export function lamparaDomo(root, m, l, x, z) {
  const g = pivot(root, x, 0, z);
  l.shadow(g, 0, 0, 1.20, 1.10);
  cylinder(g, m.frame, 0, .05, 0, .343, .10);
  cylinder(g, m.graphite, 0, .85, 0, .238, 1.58);
  cylinder(g, m.pale, 0, 1.63, 0, .223, .082);
  cylinder(g, m.frame, 0, 2.08, 0, .058, .906);
  const shape = [[0, 2.99], [.14, 2.984], [.25, 2.949], [.38, 2.880],
    [.49, 2.766], [.552, 2.64], [.572, 2.57], [.545, 2.53], [.505, 2.555]];
  const shell = standard('#231e29', .88);
  mesh(g, new THREE.LatheGeometry(shape.slice().reverse().map(([r, y]) => new THREE.Vector2(r, y)), 48), shell);
  cylinder(g, l.warm, 0, 2.538, 0, .468, .025);
  oval(g, l.warm, 0, 2.527, 0, .143, .064, .143);
  l.pool(g, 0, .051, 0, 3.27, 3.27, '#f4b184', .27);
  l.point(g, '#ffd0a0', 6.448, 0, 2.45, 0, 1.75);
}

export function globo(g, m, l, x, y, z, size = .32) {
  cylinder(g, m.ceramic, x, y + .054, z, size * .75, .108);
  oval(g, l.warm, x, y + size + .079, z, size, size, size);
  l.pool(g, x, y + .013, z, size * 4.45, size * 2.46, '#ffd29e', .39);
}
