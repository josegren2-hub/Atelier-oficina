import * as THREE from 'three';
import {canvasTexture, mesh} from '../ted-neon/geometria.js';
import {display} from '../tinta-rosa-ref/pantallas.js';

function image(w, h, draw) {
  return new THREE.MeshBasicMaterial({map: canvasTexture(w, h, draw), toneMapped: false});
}

export function signage(g) {
  const material = image(1536, 160, (ctx, w, h) => {
    ctx.fillStyle = '#f8f7f2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 103px system-ui';
    ctx.fillText('JURÍDICO Y FINANZAS', w / 2, h / 2);
  });
  material.transparent = true;
  material.depthWrite = false;
  mesh(g, new THREE.PlaneGeometry(8.9, .91), material, -4.31, 3.78, -8.625);
}

export function finance(g, m, agendaGroup) {
  const chart = image(720, 440, (ctx, w, h) => {
    ctx.fillStyle = '#101b21';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a6e0d9';
    ctx.font = '600 23px system-ui';
    ctx.fillText('FINANZAS', 35, 43);
    for (const [x, arc] of [[83, 4.7], [193, 3.1]]) {
      for (const [stroke, end] of [['#244b50', Math.PI * 2], ['#37e5ce', arc]]) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(x, 113, 37, 0, end);
        ctx.stroke();
      }
    }
    for (const [i, height] of [28, 54, 47, 81, 73, 111, 137].entries()) {
      ctx.fillStyle = i % 2 ? '#20a89e' : '#2bd8c6';
      ctx.fillRect(37 + i * 34, 327 - height, 19, height);
    }
    ctx.strokeStyle = '#27454c';
    ctx.lineWidth = 2;
    for (let y = 100; y <= 322; y += 55) ctx.strokeRect(320, y, 366, 1);
    ctx.strokeStyle = '#40d9ca';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(325, 297);
    for (const [x, y] of [[380, 281], [443, 248], [510, 260], [559, 180], [619, 154], [674, 101]]) ctx.lineTo(x, y);
    ctx.stroke();
    for (const [y, width] of [[360, 541], [384, 465], [408, 348]]) {
      ctx.fillStyle = '#257f80';
      ctx.fillRect(37, y, width, 7);
    }
  });
  display(agendaGroup(g, 'julian'), m.ink, chart, 9.07, 2.73, -8.49, 3.38, 1.94);
}

export function monitor() {
  return image(480, 280, (ctx, w, h) => {
    ctx.fillStyle = '#081b22';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      const light = ctx.createLinearGradient(0, 55, 0, 266);
      light.addColorStop(0, ['#0e7478', '#189d9e', '#05515c'][i]);
      light.addColorStop(1, '#071b23');
      ctx.fillStyle = light;
      ctx.strokeStyle = ['#17989d', '#2ac5c1', '#147780'][i];
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 98 + i * 45);
      ctx.bezierCurveTo(172, 218 - i * 65, 291, 65 + i * 64, w, 114 + i * 35);
      ctx.stroke();
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();
    }
  });
}
