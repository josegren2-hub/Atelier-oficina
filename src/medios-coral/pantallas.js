import * as THREE from 'three';
import {canvasTexture, mesh, rounded} from '../ted-neon/geometria.js';

function onda(ctx, x, y, w, h) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const fondo = ctx.createLinearGradient(0, 0, 0, 1);
  fondo.addColorStop(0, '#101932');
  fondo.addColorStop(1, '#0B1942');
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, 1, 1);
  ctx.beginPath();
  ctx.rect(0, 0, 1, 1);
  ctx.clip();
  for (const [start, end, c1, c2, color] of [
    [.12, .46, .16, 1.04, '#214AC4'],
    [.49, .18, .38, 1.10, '#2473FF'],
    [.88, .53, 1.13, .35, '#3DEAFF'],
  ]) {
    const fill = ctx.createLinearGradient(0, 0, 0, 1);
    fill.addColorStop(0, color);
    fill.addColorStop(1, '#0B1C53');
    ctx.beginPath();
    ctx.moveTo(0, start);
    ctx.bezierCurveTo(.38, c1, .49, c2, .69, (c2 + end) / 2);
    ctx.quadraticCurveTo(.88, end - .08, 1, end);
    ctx.lineWidth = .0035;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.lineTo(1, 1);
    ctx.lineTo(0, 1);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.restore();
}

function editar(ctx, w, h) {
  const rect = (color, x, y, width, height) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };
  const text = (value, x, y, size = 18, color = '#BBCBE1') => {
    ctx.font = `500 ${size}px system-ui`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };
  rect('#101622', 0, 0, w, h);
  rect('#1C273C', 0, 0, w, 54);
  text('ATELIER  /  MEDIOS Y PRODUCCIÓN', 25, 34, 19, '#E5F2FF');
  text('MONTAJE     COLOR     ENTREGA', 815, 34);
  rect('#193666', 1718, 8, 302, 38);
  text('ABRIR AGENDA  ↗', 1770, 34, 19, '#8CF3FF');
  text('CLIPS  /  PROYECTO', 26, 98);
  for (let i = 0; i < 9; i++) {
    const x = 26 + i % 3 * 139, y = 126 + Math.floor(i / 3) * 148;
    onda(ctx, x, y, 124, 98);
    text(`TOMA 0${i + 1}`, x, y + 119, 14);
  }
  onda(ctx, 452, 91, 1072, 453);
  text('01:12:08:16    ▷    ●', 880, 579, 18);
  text('RUEDAS DE COLOR', 1560, 98);
  for (const [i, label] of ['SOMBRAS', 'MEDIOS', 'LUCES'].entries()) {
    const x = i === 0 ? 1780 : 1653 + (i - 1) * 256;
    const y = i === 0 ? 235 : 425;
    for (let j = 0; j < 48; j++) {
      ctx.beginPath();
      ctx.arc(x, y, 66, j * Math.PI / 24, (j + 1.06) * Math.PI / 24);
      ctx.lineWidth = 7;
      ctx.strokeStyle = `hsl(${182 + j * 1.16}, 92%, 64%)`;
      ctx.stroke();
    }
    rect('#C5E1FF', x - 5, y - 1, 10, 2);
    rect('#C5E1FF', x - 1, y - 5, 2, 10);
    text(label, x - 33, y + 94, 14);
  }
  rect('#1B2A44', 0, 608, w, 40);
  text('SECUENCIA 01', 24, 634);
  for (let row = 0; row < 5; row++) {
    const y = 653 + row * 72;
    rect(row % 2 ? '#172137' : '#1C2840', 0, y, w, 69);
    text(['V3  •  Títulos', 'V2  •  Corrección', 'V1  •  Montaje', 'A1  •  Diálogo', 'A2  •  Música'][row], 23, y + 40);
    let x = 236 + (row % 3) * 57;
    for (let k = 0; k < 6; k++) {
      const width = 110 + ((k * 73 + row * 37) % 234);
      rect(['#224CA8', '#245ECD', '#2377BB', '#1D638C', '#244473'][row], x, y + 12, width, 45);
      text(`0${k + 1}  /  ${row > 2 ? 'AUDIO' : 'CLIP'}`, x + 10, y + 40, 14, '#E1F6FF');
      x += width + 8;
    }
  }
  rect('#E7FAFF', 1166, 641, 4, 367);
}

export function pantallas() {
  return {
    montaje: new THREE.MeshBasicMaterial({map: canvasTexture(2048, 1024, editar), toneMapped: false}),
    onda: new THREE.MeshBasicMaterial({map: canvasTexture(768, 400, (ctx, w, h) => onda(ctx, 0, 0, w, h)), toneMapped: false}),
  };
}

export function pantalla(g, marco, display, x, y, z, w, h) {
  rounded(g, marco, x, y, z, w, h, .10, .035);
  const face = mesh(g, new THREE.PlaneGeometry(w - .11, h - .09), display, x, y, z + .053);
  face.castShadow = false;
  face.receiveShadow = false;
}
