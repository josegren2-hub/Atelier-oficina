import * as THREE from 'three';
import {canvasTexture, mesh} from '../ted-neon/geometria.js';
import {display} from '../tinta-rosa-ref/pantallas.js';

function screen(width, height, paint) {
  return new THREE.MeshBasicMaterial({map: canvasTexture(width, height, paint), toneMapped: false});
}

function tile(ctx, color, x, y, w, h, radius = 8) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

export function charts() {
  return [false, true].map(bars => screen(384, 224, (ctx, w, h) => {
    ctx.fillStyle = '#201915';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#513323';
    for (let y = 44; y < h - 20; y += 35) ctx.fillRect(24, y, 336, 1);
    const values = [44, 86, 65, 104, 82, 138, 101, 150];
    const amber = ctx.createLinearGradient(0, 44, 0, 190);
    amber.addColorStop(0, '#ffad20');
    amber.addColorStop(1, '#bf4d0c');
    ctx.fillStyle = amber;
    if (bars) {
      values.forEach((height, i) => ctx.fillRect(31 + i * 42, 191 - height, 27, height));
    } else {
      ctx.beginPath();
      ctx.moveTo(27, 192);
      values.forEach((height, i) => ctx.lineTo(27 + i * 47, 191 - height));
      ctx.lineTo(356, 192);
      ctx.closePath();
      ctx.fill();
    }
  }));
}

export function projectWall(g, m) {
  const name = canvasTexture(1024, 150, (ctx, w, h) => {
    ctx.fillStyle = '#fff9f2';
    ctx.font = '700 96px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#fff0d8';
    ctx.shadowBlur = 14;
    ctx.fillText('P R O Y E C T O S', w / 2, h / 2);
  });
  mesh(g, new THREE.PlaneGeometry(5.6, .76),
    new THREE.MeshBasicMaterial({map: name, transparent: true, depthWrite: false, toneMapped: false}),
    .55, 3.79, -8.61);
  const board = screen(1200, 356, (ctx, w, h) => {
    ctx.fillStyle = '#1e1916';
    ctx.fillRect(0, 0, w, h);
    tile(ctx, '#332722', 12, 14, 565, h - 28, 8);
    ctx.fillStyle = '#ffe1c0';
    ctx.font = '600 23px system-ui';
    ctx.fillText('Gantt', 31, 51);
    for (let i = 0; i < 5; i++) {
      const y = 77 + i * 49;
      ctx.fillStyle = '#52392c';
      ctx.fillRect(31, y + 36, 525, 1);
      tile(ctx, '#ad9382', 57, y + 10, 70, 8);
      tile(ctx, '#ff9a21', 31, y + 5, 14, 14);
      tile(ctx, i % 2 ? '#f46f14' : '#ff9816', 176 + [0, 84, 174, 22, 110][i], y, [162, 148, 169, 175, 192][i], 25, 12);
    }
    for (const [i, label] of ['Por hacer', 'En progreso', 'Entregado'].entries()) {
      const x = 592 + i * 199;
      tile(ctx, i === 0 ? '#57473e' : '#bd4d0c', x, 14, 187, 50);
      ctx.fillStyle = '#fff1de';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + 93, 47);
      for (let row = 0; row < (i === 2 ? 2 : 3); row++) {
        const y = 78 + row * 82;
        tile(ctx, '#493a32', x, y, 187, 64);
        tile(ctx, row === 1 ? '#ffcd80' : '#ff951e', x + 13, y + 17, 22, 22, 11);
        tile(ctx, '#cdb3a0', x + 47, y + 18, 102, 7);
        tile(ctx, '#a88874', x + 47, y + 34, 66, 6);
      }
    }
  });
  display(g, m.orange, board, .55, 1.83, -8.59, 9.65, 2.94);
}
