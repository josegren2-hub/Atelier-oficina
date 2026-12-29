import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {canvasTexture, cylinder, mesh, oval, pivot, rounded, standard} from './geometria.js';
import {crearRellenoTed, lucesReferencia, tedFillFor} from './referencia-luz.js';
import {
  alfombra, colgante, flores, globo, lamparaDomo, libro,
  materialesReferencia, mesa, sillaCurva, sofaCurvo, tropical,
} from './referencia-muebles.js';

export const TED_NEON_HOME = [-4.35, 1.26];
const FLOOR_FINISH = .30;
const PLAN_SCALE = .984;
const HEIGHT_SCALE = .69;

function architecture(g, m, glazing, referenceFrame) {
  const glass = new THREE.MeshPhysicalMaterial({color: '#a496ae', opacity: .072, transparent: true,
    depthWrite: false, roughness: .22, clearcoat: .28, side: THREE.DoubleSide});
  const finishDepth = (FLOOR_FINISH - .14) / HEIGHT_SCALE;
  rounded(g, m.stone, 0, -finishDepth / 2, 0, 26 / PLAN_SCALE, finishDepth, 18 / PLAN_SCALE, .018);
  rounded(g, m.joint, 0, 3.015, -8.987, 26.01, 6.03, .155);
  const bays = [-12.92, -6.02, -4.94, .95, 2.80, 10.70, 12.92];
  for (let i = 0; i < bays.length - 1; i++) {
    const w = bays[i + 1] - bays[i];
    rounded(g, m.wall, bays[i] + w / 2, 2.99, -8.941, w - .017, 5.96, .187, .014);
  }
  rounded(referenceFrame, m.frame, 0, 6.042, -8.902, 26.07, .193, .296, .016);
  for (const x of [-12.92, 12.92]) {
    for (const y of [.071, 6.042]) {
      rounded(referenceFrame, m.frame, x, y, 0, .232, y < 1 ? .125 : .19, 18.05, .014).castShadow = false;
    }
    for (const z of [-8.916, -5.35, -1.78, 1.79, 5.35, 8.92]) {
      const edge = Math.abs(z) > 8 ? .182 : .067;
      rounded(referenceFrame, m.frame, x, 3.013, z, edge, 6.04, edge, .012).castShadow = false;
    }
    for (let i = 0; i < 5; i++) {
      const y = 3.01, z = -7.13 + i * 3.56;
      mesh(glazing, new THREE.BoxGeometry(.019, 5.86, 3.52), glass, x, y, z);
    }
  }
  for (const y of [.063, 1.76]) {
    rounded(referenceFrame, m.frame, 0, y, 8.98, 25.86, y < 1 ? .094 : .082, .112, .012).castShadow = false;
  }
  for (let i = 0; i <= 8; i++) {
    const x = -12.91 + i * 3.2275;
    rounded(referenceFrame, m.frame, x, .887, 8.98, .062, 1.742, .074, .011).castShadow = false;
    if (i === 8) break;
    mesh(glazing, new THREE.BoxGeometry(3.187, 1.63, .015), glass, x + 1.614, .887, 8.98);
  }
}

function dibujarAgendaTed(g, m) {
  const texture = canvasTexture(2048, 1180, (ctx, w, h) => {
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#161020');
    base.addColorStop(.51, '#27132d');
    base.addColorStop(1, '#110d1a');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    const aura = ctx.createRadialGradient(1080, 797, 30, 1080, 797, 1050);
    aura.addColorStop(0, '#b32fbc38');
    aura.addColorStop(.53, '#84219622');
    aura.addColorStop(1, '#160c2700');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);
    const wave = new Path2D();
    wave.moveTo(-50, 842);
    wave.bezierCurveTo(230, 627, 504, 657, 843, 801);
    wave.bezierCurveTo(1187, 942, 1515, 847, 1730, 757);
    wave.bezierCurveTo(1880, 705, 2008, 702, 2100, 730);
    for (const [width, opacity, blur] of [[27, .36, 60], [16, .54, 26], [13, .94, 9], [5, .88, 2]]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = `rgba(245,126,228,${opacity})`;
      ctx.shadowColor = '#ff67ee';
      ctx.shadowBlur = blur;
      ctx.stroke(wave);
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff1fc';
    ctx.font = '520 146px system-ui,sans-serif';
    ctx.letterSpacing = '8px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ABRIR AGENDA', w / 2, 354);
  });
  rounded(g, m.joint, -1.86, 3.31, -8.774, 5.42, 3.15, .17, .043);
  rounded(g, m.frame, -1.86, 3.31, -8.676, 5.34, 3.08, .072, .029);
  const display = new THREE.MeshBasicMaterial({map: texture, toneMapped: false});
  mesh(g, new THREE.PlaneGeometry(5.19, 2.96), display, -1.86, 3.31, -8.636).castShadow = false;
}

function oficina(g, m, l) {
  alfombra(g, m, -6.60, -5.47, 9.29, 5.72);
  const desk = pivot(g, -6.97, .043, -5.38);
  l.shadow(desk, .03, .06, 9.18, 3.82, .006, .78);
  l.pool(desk, 0, .010, .66, 8.06, 3.84, '#f083d7', .55);
  rounded(desk, m.graphite, 0, .185, -.075, 5.44, .37, 1.66, .084);
  rounded(desk, m.graphite, 0, .656, -.17, 5.14, .66, 1.43, .08);
  rounded(desk, l.violet, 0, .295, .733, 5.45, .073, .083, .023);
  rounded(desk, l.neon, 0, .301, .781, 5.34, .038, .025, .011);
  for (const x of [-2.698, 2.698]) rounded(desk, l.neon, x, .30, -.014, .026, .039, 1.58, .009);
  rounded(desk, m.furnitureTop, 0, 1.207, 0, 7.84, .459, 2.58, .106);
  const bounce = new THREE.PointLight('#f368d5', .61, .56, 2);
  bounce.position.set(0, .45, 1.02);
  desk.add(bounce);

  const monitor = pivot(desk, -2.07, 1.436, -.19, -.02);
  rounded(monitor, m.ceramic, 0, .037, 0, .54, .072, .44, .032);
  rounded(monitor, m.ceramic, 0, .424, -.016, .141, .83, .134, .035).rotation.x = -.075;
  rounded(monitor, m.ceramic, 0, .747, -.12, .37, .345, .09, .035);
  rounded(monitor, m.laptop, 0, 1.01, -.209, 1.78, 1.04, .097, .053).rotation.x = -.055;
  rounded(monitor, m.graphite, 0, 1.01, -.258, 1.70, .96, .017, .035).rotation.x = -.055;
  rounded(desk, m.graphite, -.155, 1.485, .174, 1.31, .076, .861, .048);
  rounded(desk, m.laptop, -.155, 1.528, .174, 1.29, .042, .842, .027);
  libro(desk, m, 2.04, 1.438, .30, 1.29, .98, m.graphite, .012);
  libro(desk, m, 2.056, 1.548, .296, 1.15, .91, m.purple, -.036);

  const exec = pivot(g, -5.84, .043, -7.79);
  cylinder(exec, m.frame, 0, .075, .05, .46, .15);
  cylinder(exec, m.frame, 0, .345, .05, .109, .56);
  const cushion = rounded(exec, m.seatPad, 0, .68, .05, 1.31, .29, 1.18, .127);
  const back = pivot(exec, 0, .44, -.475);
  back.rotation.x = -.13;
  rounded(back, m.furnitureGray, 0, 1.090, -.089, 1.18, 1.974, .351, .16);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 3; i++) {
    rounded(back, m.seatGray, (i - 1) * .364, .463 + row * .612, .095, .358, .600, .239, .104);
  }
  for (const side of [-1, 1]) {
    rounded(exec, m.furnitureGray, side * .572, .864, .045, .163, .418, .83, .074);
    rounded(exec, m.seatPad, side * .572, 1.066, .046, .218, .113, .861, .052);
  }

  for (const x of [-8.96, -5.28]) {
    const chair = pivot(g, x, .043, -3.455, Math.PI);
    l.shadow(chair, 0, .02, 2.64, 2.18, .008);
    rounded(chair, m.plum, 0, .386, .034, 1.67, .77, 1.43, .217);
    rounded(chair, m.purple, 0, .746, .13, 1.30, .28, 1.08, .115);
    rounded(chair, m.plum, 0, .956, -.562, 1.67, .633, .347, .153);
    for (const side of [-1, 1]) rounded(chair, m.plum, side * .685, .858, .027, .348, .54, 1.425, .153);
  }

  const pendant = pivot(g, -7.21, 0, -5.91);
  rounded(pendant, m.frame, 0, 4.43, 0, 4.14, .228, .315, .112);
  const diffuser = new THREE.MeshBasicMaterial({color: '#fff0de', toneMapped: false});
  rounded(pendant, diffuser, 0, 4.298, .026, 4.03, .104, .265, .050);
  l.wash(pendant, 0, 4.313, .171, 4.12, .31, .35, '#ffdeb5', l.radial);
  for (const x of [-1.32, 1.32]) {
    cylinder(pendant, m.laptop, x, 5.268, 0, .016, 1.536);
    cylinder(pendant, m.frame, x, 6.039, 0, .059, .024);
  }
  l.point(pendant, '#ffd6b1', 13.64, 0, 4.23, .10, 2.25);
  tropical(g, m, l, -11.05, -7.19, 1.08);
  lamparaDomo(g, m, l, -11.56, -4.52);
  return {chair: exec, cushion, deskAnchor: pivot(desk, .94, 1.439, -.59)};
}

function librero(g, m, l) {
  const cabinet = pivot(g, 6.27, .46, -8.44);
  const width = 7.18, height = 4.05, depth = .70;
  const cell = (width - .22) / 4, row = (height - .22) / 3;
  const back = standard('#3d313d', .90);
  rounded(cabinet, m.graphite, 0, height / 2, -.387, width, height, .132, .025);
  rounded(cabinet, back, 0, height / 2, -.344, width - .23, height - .13, .066);
  for (let i = 0; i <= 3; i++) {
    rounded(cabinet, m.frame, 0, .110 + i * row, .024, width, .110, depth, .017);
  }
  for (let i = 0; i <= 4; i++) {
    rounded(cabinet, m.graphite, (i - 2) * cell, height / 2, .023, .127, height, depth, .015);
  }

  const cone = canvasTexture(160, 192, (ctx, w, h) => {
    const amber = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const t = y / (h - 1);
      const spread = .088 + t * .72;
      for (let x = 0; x < w; x++) {
        const distance = Math.abs((x / (w - 1) - .5) * 2);
        const shaft = Math.exp(-Math.pow(distance / spread, 2.25));
        const edge = Math.max(0, 1 - distance ** 5);
        const vertical = (1 - t) ** 1.12;
        const index = (y * w + x) * 4;
        amber.data[index] = 255;
        amber.data[index + 1] = 255;
        amber.data[index + 2] = 255;
        amber.data[index + 3] = Math.round(240 * shaft * vertical * edge);
      }
    }
    ctx.putImageData(amber, 0, 0);
  });

  const books = ['#c4b1b0', '#ad999d', '#c4ada9', '#9b898e'].map(color => standard(color, .89));
  function upright(x, y, index) {
    for (let i = 0; i < 5; i++) {
      const w = .125 + (i % 2) * .022, h = .53 + ((i * 3 + index) % 4) * .056;
      rounded(cabinet, books[(i + index) % books.length], x + i * .170, y + h / 2, .034, w, h, .378, .012);
      rounded(cabinet, m.pages, x + i * .170, y + h + .003, .030, w - .038, .012, .32, .004);
    }
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * cell, lower = .167 + j * row;
    const ceiling = .110 + (j + 1) * row - .056;
    const bezel = cylinder(cabinet, m.frame, x, ceiling - .022, -.145, .098, .051);
    bezel.castShadow = false;
    const bulb = cylinder(cabinet, l.warm, x, ceiling - .048, -.145, .076, .021);
    bulb.castShadow = false;
    l.wash(cabinet, x, (lower + ceiling) / 2, -.306, cell - .14, ceiling - lower, .89, '#ffd4a7', cone);
    l.wash(cabinet, x, ceiling - .098, -.299, .61, .35, .46, '#ffe6bb', l.radial);
    l.pool(cabinet, x, lower + .014, -.032, 1.49, .63, '#ffd39e', .42);
    if (j === 2 && (i === 0 || i === 3)) colgante(cabinet, m, x + (i === 0 ? -.08 : .05), lower, .07, i === 3 ? .46 : -.36);
    else if (j === 1 && i === 2) globo(cabinet, m, l, x + .07, lower, .056, .271);
    else if (j === 0 && i === 2) {
      oval(cabinet, m.purple, x + .12, lower + .236, .079, .227, .237, .205);
      cylinder(cabinet, m.purple, x + .12, lower + .468, .079, .077, .118, .095);
      cylinder(cabinet, m.joint, x + .12, lower + .531, .079, .051, .017);
    } else if (j === 2 && i === 2) {
      libro(cabinet, m, x - .10, lower, -.018, .72, .393, m.graphite, .05);
      libro(cabinet, m, x - .07, lower + .114, -.020, .54, .372, m.purple, -.12);
    } else upright(x - .39, lower, i + j);
  }
}

function salas(g, m, l) {
  alfombra(g, m, -9.045, 4.15, 7.00, 5.25);
  sillaCurva(g, m, l, -10.58, 2.44, .53);
  const table = mesa(g, m, l, -8.20, 4.68, 2.79, 1.99);
  flores(table, m, -.06, .692, 0);
  const lantern = pivot(g, -10.60, .043, 6.08);
  l.shadow(lantern, 0, 0, 1.05, .98, .008);
  l.pool(lantern, 0, .011, 0, 3.0, 2.88, '#ffc394', .30);
  cylinder(lantern, m.frame, 0, .06, 0, .368, .12);
  cylinder(lantern, l.warm, 0, .478, 0, .303, .83);
  const ring = mesh(lantern, new THREE.TorusGeometry(.321, .026, 9, 38), m.frame, 0, .887, 0);
  ring.rotation.x = Math.PI / 2;
  for (const a of [0, 2.094, 4.189]) {
    cylinder(lantern, m.frame, Math.cos(a) * .312, .468, Math.sin(a) * .312, .023, .84);
  }
  tropical(g, m, l, -10.98, 5.78, 1.09);

  alfombra(g, m, 5.34, 4.45, 11.94, 7.48);
  const bench = pivot(g, 3.55, .012, -2.77);
  l.shadow(bench, 0, .10, 7.20, 2.20, .006);
  rounded(bench, m.furnitureGray, 0, .387, 0, 6.37, .770, 1.457, .064);
  rounded(bench, m.furnitureTop, 0, .765, 0, 6.35, .094, 1.45, .038);
  libro(bench, m, -1.87, .813, .018, 1.20, .91, m.ash, -.047);
  libro(bench, m, -1.879, .931, -.012, 1.12, .83, m.purple, .049);
  const bowl = [[0,.014],[.24,.014],[.35,.051],[.425,.132],[.456,.201],
    [.449,.226],[.431,.228],[.408,.193],[.374,.142],[.276,.096],[0,.085]];
  mesh(bench, new THREE.LatheGeometry(bowl.map(([r, y]) => new THREE.Vector2(r, y)), 48), m.ceramic, 1.69, .813, 0);

  sofaCurvo(g, m, l, 4.81, 1.50);
  sillaCurva(g, m, l, .30, 5.38, .61);
  const coffee = mesa(g, m, l, 4.92, 5.06, 4.22, 2.27);
  libro(coffee, m, -.87, .691, .048, 1.01, .73, m.graphite, .18);
  libro(coffee, m, -.881, .806, .035, .911, .64, m.purple, .22);
  globo(coffee, m, l, .77, .691, -.145, .327);
  const ottoman = pivot(g, 8.56, .043, 6.67);
  l.shadow(ottoman, .03, .06, 2.57, 2.47, .008);
  cylinder(ottoman, m.plum, 0, .374, 0, 1.075, .748, 1.017);
  const top = oval(ottoman, m.plum, 0, .741, 0, 1.076, .181, 1.076);
  top.castShadow = true;
  tropical(g, m, l, 10.28, -2.44, 1.15);
  lamparaDomo(g, m, l, 10.49, 3.83);
}

function anilloTed(g, l) {
  const [x, z] = TED_NEON_HOME.map(value => value / PLAN_SCALE);
  l.shadow(g, x, z, 2.28, 2.15, .008, .66);
  l.pool(g, x, .013, z, 2.54, 2.44, '#ea7ee0', .246);
  for (const [r, tr, m] of [[.805, .029, l.violet], [.809, .013, l.neon]]) {
    const ring = mesh(g, new THREE.TorusGeometry(r, tr, 10, 70), m, x, .034, z);
    ring.rotation.x = -Math.PI / 2;
    ring.castShadow = false;
    ring.raycast = () => {};
    ring.userData.motionDecor = true;
  }
}

// Static props share materials but keep their original position and shadow flags.
function agruparOpacos(root, referenceFrame) {
  const groups = new Map();
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  root.traverse(node => {
    if (node.parent === referenceFrame || node.parent?.userData.assetSlot || node.userData.motionDecor) return;
    if (!node.isMesh || node.isInstancedMesh || node.material.transparent || Array.isArray(node.material)) return;
    const key = `${node.material.uuid}/${node.castShadow}/${node.receiveShadow}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(node);
  });
  for (const nodes of groups.values()) {
    if (nodes.length < 4) continue;
    const source = nodes.map(node => {
      const geometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
      geometry.clearGroups();
      geometry.applyMatrix4(inverse.clone().multiply(node.matrixWorld));
      return geometry;
    });
    const joined = mergeGeometries(source, false);
    source.forEach(geometry => geometry.dispose());
    if (!joined) continue;
    const batch = mesh(root, joined, nodes[0].material);
    batch.castShadow = nodes[0].castShadow;
    batch.receiveShadow = nodes[0].receiveShadow;
    for (const node of nodes) node.removeFromParent();
  }
}

export function montarPenthouseTed(floor, makeAgendaGroup) {
  const g = pivot(floor, 0, FLOOR_FINISH, 0);
  g.scale.set(PLAN_SCALE, HEIGHT_SCALE, PLAN_SCALE);
  const glazing = pivot(g);
  glazing.name = 'Vidrios de referencia de Ted';
  const referenceFrame = pivot(g);
  referenceFrame.name = 'Marcos de referencia de Ted';
  const materials = materialesReferencia(), lights = lucesReferencia();
  architecture(g, materials, glazing, referenceFrame);
  lights.rear(g);
  // Two interior fills: the desk and lounge. Each falls off before the
  // lower slab, including when the floors are stacked or spread.
  for (const [x, y, z, watts] of [[-4.9, 4.89, -1.35, 15], [4.7, 4.88, 2.31, 17]]) {
    lights.point(g, '#edc9e7', watts, x, y, z, 3.55);
  }
  const panel = makeAgendaGroup(g, 'ted');
  dibujarAgendaTed(panel, materials);
  const seat = oficina(g, materials, lights);
  librero(g, materials, lights);
  salas(g, materials, lights);
  anilloTed(g, lights);
  const roomLighting = crearRellenoTed(g);
  // The soft front fill reaches Ted's face from above the ring. Its cutoff
  // stays inside this floor; only the light responds to the Auto curve.
  const tedLight = new THREE.PointLight('#ffe7db', 0, 2.12, 2);
  tedLight.position.set(TED_NEON_HOME[0] / PLAN_SCALE + .48, 2.93, TED_NEON_HOME[1] / PLAN_SCALE + 1.10);
  g.add(tedLight);
  function setLighting(p) {
    roomLighting(p);
    const darkness = THREE.MathUtils.clamp((tedFillFor(p).gain - .75) / 2.1, 0, 1);
    tedLight.intensity = .12 + .98 * darkness;
  }
  return {g, glazing, referenceFrame, seat, setLighting, batch: () => agruparOpacos(g, referenceFrame)};
}
