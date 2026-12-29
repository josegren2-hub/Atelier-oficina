import * as THREE from 'three';
import {canvasTexture, mesh} from '../ted-neon/geometria.js';
import {display} from '../tinta-rosa-ref/pantallas.js';

function inscription(g, x, y, width, height, draw) {
  const map = canvasTexture(1024, 240, (ctx, w) => {
    ctx.fillStyle = '#ead9cc';
    ctx.strokeStyle = '#ead9cc';
    ctx.lineWidth = 3;
    ctx.textAlign = 'center';
    draw(ctx, w / 2);
  });
  const material = new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false, toneMapped: false});
  mesh(g, new THREE.PlaneGeometry(width, height), material, x, y, -8.59);
}

export function signage(g, m) {
  inscription(g, -7.55, 3.63, 7.1, 1.25, (ctx, x) => {
    ctx.font = '54px system-ui';
    ctx.fillText('│  B I E N E S T A R', x + 42, 105);
    ctx.beginPath();
    ctx.moveTo(180, 111);
    ctx.quadraticCurveTo(147, 109, 146, 82);
    ctx.quadraticCurveTo(172, 81, 180, 111);
    ctx.quadraticCurveTo(190, 84, 215, 82);
    ctx.quadraticCurveTo(211, 109, 180, 111);
    ctx.moveTo(180, 105);
    ctx.quadraticCurveTo(161, 75, 180, 57);
    ctx.quadraticCurveTo(197, 75, 180, 105);
    ctx.stroke();
    ctx.font = '32px system-ui';
    ctx.fillText('SALUD Y BIENESTAR PERSONAL', x, 176);
  });
  inscription(g, -.10, 3.37, 6.65, 1.44, (ctx, x) => {
    ctx.beginPath();
    ctx.arc(x, 188, 162, 4.09, 5.34);
    ctx.stroke();
    ctx.font = '37px system-ui';
    ctx.fillText('S A N  J U N I P E R O  C O R P  P B', x, 120);
    ctx.font = '58px system-ui';
    ctx.fillText('—   P E R S O N A L   —', x, 199);
  });
  inscription(g, 7.45, 3.54, 8.1, 1.2, (ctx, x) => {
    ctx.font = '52px system-ui';
    ctx.fillText('☽ ☾  │  E S P I R I T U A L I D A D', x, 101);
    ctx.font = '37px system-ui';
    ctx.fillText('G U Í A   W I C C A N A', x, 172);
  });

  const map = canvasTexture(960, 440, ctx => {
    ctx.fillStyle = '#a7b59e';
    ctx.fillRect(0, 0, 960, 440);
    for (const [i, title] of ['Sueño', 'Actividad', 'Hábitos'].entries()) {
      const x = 26 + i * 311;
      ctx.fillStyle = '#cbd5c4';
      ctx.beginPath();
      ctx.roundRect(x, 30, 286, 358, 21);
      ctx.fill();
      ctx.fillStyle = '#31563a';
      ctx.textAlign = 'center';
      ctx.font = 'bold 42px system-ui';
      ctx.fillText(title, x + 143, 132);
      ctx.strokeStyle = '#55775b';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      if (i === 0) {
        [52, 88, 122, 109, 141].forEach((h, n) => {
          ctx.beginPath();
          ctx.roundRect(x + 38 + n * 44, 321 - h, 25, h, 12);
          ctx.fill();
        });
      } else if (i === 1) {
        ctx.beginPath();
        ctx.moveTo(x + 29, 294);
        ctx.bezierCurveTo(x + 90, 154, x + 129, 345, x + 175, 243);
        ctx.bezierCurveTo(x + 208, 175, x + 235, 244, x + 255, 193);
        ctx.stroke();
      } else {
        ctx.lineWidth = 27;
        ctx.strokeStyle = '#8b9d82';
        ctx.beginPath();
        ctx.arc(x + 143, 251, 67, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#3c6646';
        ctx.beginPath();
        ctx.arc(x + 143, 251, 67, -Math.PI / 2, 2.9);
        ctx.stroke();
      }
    }
  });
  display(g, m.ink, new THREE.MeshBasicMaterial({map, toneMapped: false}), -7.55, 1.97, -8.55, 6.5, 2.44);
}
