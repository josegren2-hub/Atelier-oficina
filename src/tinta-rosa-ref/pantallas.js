import * as THREE from 'three';
import {canvasTexture, mesh, rounded} from '../ted-neon/geometria.js';

export function editorial(index, light = false) {
  const map = canvasTexture(640, 384, (ctx, w, h) => {
    const paper = '#f9d9e3', plum = '#351624', pink = '#b73569';
    ctx.fillStyle = light ? paper : plum;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = light || index === 2 ? pink : '#74334f';
    ctx.fillRect(0, 0, w, light ? 60 : 34);
    ctx.font = '600 17px system-ui';
    ctx.fillStyle = '#fff2f5';
    ctx.fillText(['TINTA ROSA', 'CULTURA', 'PORTADA', 'ARTE', 'COMUNIDAD', 'OPINIÓN'][index], 26, 24);

    const bands = [
      [22, 58, 594, 138], [22, 204, 594, 152], [22, 165, 594, 190],
      [22, 55, 594, 168], [22, 217, 594, 138], [22, 194, 594, 8],
    ];
    const [x, y, width, height] = light ? [24, 86, 192, 264] : bands[index];
    ctx.fillStyle = index === 1 && !light ? pink : light ? '#e9a0b9' : '#edacc2';
    ctx.fillRect(x, y, width, height);
    if (index === 2) {
      ctx.fillStyle = '#ad5579';
      ctx.beginPath();
      ctx.moveTo(x, y + height);
      ctx.lineTo(x + width * .34, y + 35);
      ctx.lineTo(x + width * .51, y + 120);
      ctx.lineTo(x + width * .77, y + 61);
      ctx.lineTo(x + width, y + height);
      ctx.fill();
    }
    ctx.fillStyle = light ? '#ae5a7c' : '#d789a7';
    const textX = light ? 240 : 24;
    const textY = light ? 87 : index === 0 || index === 3 ? y + height + 24 : 64;
    for (let line = 0; line < (light ? 9 : index === 5 ? 9 : 4); line++) {
      ctx.fillRect(textX, textY + line * 28, (light ? 350 : 422) - (line % 4) * 52, line === 0 ? 13 : 7);
    }
    if (light) {
      ctx.fillStyle = '#f8c6d5';
      ctx.fillRect(24, 205, 192, 14);
    }
  });
  return new THREE.MeshBasicMaterial({map, toneMapped: false});
}

export function display(g, frame, image, x, y, z, w, h) {
  rounded(g, frame, x, y, z, w, h, .12, .055);
  return mesh(g, new THREE.PlaneGeometry(w - .14, h - .14), image, x, y, z + .065);
}

export function sign(g, m) {
  rounded(g, m.wine, 5.23, 3.49, -8.48, 4.65, .91, .21, .105);
  const map = canvasTexture(1024, 192, (ctx, w, h) => {
    ctx.font = '700 116px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ff80aa';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#fff1f5';
    ctx.fillText('TINTA ROSA', w / 2, h / 2, 910);
  });
  mesh(g, new THREE.PlaneGeometry(4.42, .8),
    new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false, toneMapped: false}),
    5.23, 3.49, -8.364);
}
