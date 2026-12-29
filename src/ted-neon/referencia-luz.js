import * as THREE from 'three';
import {canvasTexture, mesh, rounded} from './geometria.js';

export function lucesReferencia() {
  const gradient = (w, h, kind) => canvasTexture(w, h, (ctx, width, height) => {
    const fade = kind === 'radial'
      ? ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width / 2)
      : ctx.createLinearGradient(0, 0, 0, height);
    if (kind === 'edge') {
      for (const [stop, alpha] of [[0, .94], [.08, .78], [.22, .45], [.44, .18], [.72, .04], [1, 0]]) {
        fade.addColorStop(stop, `rgba(255,255,255,${alpha})`);
      }
    } else {
      for (const [stop, alpha] of [[0, 1], [.20, .82], [.44, .40], [.72, .11], [1, 0]]) {
        fade.addColorStop(stop, `rgba(255,255,255,${alpha})`);
      }
    }
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
  });
  const radial = gradient(128, 128, 'radial');
  const edge = gradient(8, 192, 'edge');
  const magenta = '#f366d5';
  const neon = new THREE.MeshBasicMaterial({color: '#ffe0ff', toneMapped: false});
  const violet = new THREE.MeshBasicMaterial({color: '#d88cff', toneMapped: false});
  const warm = new THREE.MeshBasicMaterial({color: '#ffe5c9', toneMapped: false});
  function fadeMaterial(map, color, opacity, additive = true) {
    return new THREE.MeshBasicMaterial({map, color, transparent: true, depthWrite: false,
      opacity, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending});
  }
  function pool(g, x, y, z, w, d, color, opacity, cast = true) {
    const o = mesh(g, new THREE.PlaneGeometry(w, d), fadeMaterial(radial, color, opacity, cast), x, y, z);
    o.rotation.x = -Math.PI / 2;
    o.renderOrder = cast ? 4 : 2;
    return o;
  }
  function wash(g, x, y, z, w, h, opacity, color = magenta, map = edge) {
    const o = mesh(g, new THREE.PlaneGeometry(w, h), fadeMaterial(map, color, opacity), x, y, z);
    o.renderOrder = 4;
    return o;
  }
  function shadow(g, x, z, w, d, y = .011, strength = .68) {
    return pool(g, x, y, z, w, d, '#15101b', strength, false);
  }
  function point(g, color, watts, x, y, z, distance) {
    const light = new THREE.PointLight(color, watts, distance, 2);
    light.position.set(x, y, z);
    g.add(light);
  }
  function rear(g) {
    for (const [x, y, height] of [[-5.64, 3.58, 3.41], [1.94, 3.59, 3.41], [11.42, 3.57, 2.55]]) {
      const soft = wash(g, x, y, -8.843, height + .72, 1.13, .22, '#ef79df', radial);
      soft.rotation.z = Math.PI / 2;
      const hot = wash(g, x, y, -8.836, height + .24, .50, .46, magenta, radial);
      hot.rotation.z = Math.PI / 2;
      // A thin, high alpha core sits slightly proud of the inset channel.
      rounded(g, violet, x, y, -8.817, .105, height, .025, .025);
      rounded(g, neon, x, y, -8.796, .057, height - .045, .026, .019);
    }
    rounded(g, violet, 0, .078, -8.82, 25.67, .075, .032);
    rounded(g, neon, 0, .081, -8.79, 25.67, .034, .023, .01);
    wash(g, 0, .45, -8.839, 25.67, .75, .54).rotation.z = Math.PI;
    const floorWash = wash(g, 0, .018, -8.17, 25.67, 1.34, .56);
    floorWash.rotation.x = -Math.PI / 2;
    rounded(g, violet, 12.73, .053, 0, .060, .054, 17.57);
    rounded(g, neon, 12.705, .055, 0, .033, .032, 17.62, .012);
    const sideWash = wash(g, 12.20, .019, 0, 17.62, 1.05, .52);
    sideWash.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  }
  return {radial, neon, violet, warm, pool, wash, shadow, point, rear};
}

/** Continuous compensation, using the same inputs interpolated by Auto. */
export function tedFillFor({sun, ambient, fill, environment = .25, exposure}) {
  const exterior = .91 * sun + .65 * ambient + .45 * fill + .45 * environment;
  const gain = THREE.MathUtils.clamp(3.06 / exposure - exterior, .63, 2.88);
  return {gain, fixtures: .80 + .24 * gain};
}

/**
 * Wide, soft room illumination is applied only to Penthouse materials.
 * Short-range accents then light local objects with ordinary attenuation.
 */
export function crearRellenoTed(root) {
  const roomGain = {value: 1};
  const materials = new Set(), fixtures = [];
  root.traverse(node => {
    if (node.isPointLight) fixtures.push([node, node.intensity]);
    if (node.isMesh && node.material.isMeshStandardMaterial && !node.material.transparent) {
      materials.add(node.material);
    }
  });
  for (const material of materials) {
    material.onBeforeCompile = shader => {
      shader.uniforms.tedRoomGain = roomGain;
      shader.fragmentShader = 'uniform float tedRoomGain;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        vec3 roomNormal = inverseTransformDirection( normal, viewMatrix );
        float roomKey = max(0.0, dot(roomNormal, normalize(vec3(-0.46, 0.79, 0.49))));
        float roomBounce = max(0.0, dot(roomNormal, normalize(vec3(0.62, 0.36, -0.70))));
        vec3 roomIrradiance = tedRoomGain * (
          vec3(0.51, 0.43, 0.52)
          + roomKey * vec3(0.71, 0.67, 0.70)
          + roomBounce * vec3(0.19, 0.16, 0.23)
        );
        reflectedLight.indirectDiffuse += BRDF_Lambert( material.diffuseColor ) * roomIrradiance;
      `);
    };
  }
  return lighting => {
    const {gain, fixtures: intensity} = tedFillFor(lighting);
    roomGain.value = gain;
    for (const [light, base] of fixtures) light.intensity = base * intensity;
  };
}
