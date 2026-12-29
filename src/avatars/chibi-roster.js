import { createChibiModel } from './chibi.js';

export const CHIBI_SCALE = 1.22;
export const ATELIER_VISUAL_HEIGHT = 1.35;

export function chibiVisualHeight(id, visualHeight = ATELIER_VISUAL_HEIGHT) {
  return visualHeight * (id === 'ted' ? 1.15 : 1) * CHIBI_SCALE;
}

export const CHIBI_ROSTER = {
  ted: { name:'Ted', skin:'#cd9b78', hair:'#34241e', hairstyle:'rizos', sculpt:'ted', color:'#682b36', trim:'#dcbdaa', outfit:'grecas', beard:'sombra', overEar:'#956078' },
  mateo: { name:'Mateo', skin:'#c39473', hair:'#433a36', hairstyle:'onda', sculpt:'mateo', temples:'#8b827c', color:'#b76b87', trim:'#edc2d2', outfit:'borrego', inner:'#87495f', glasses:'carey', beard:'corta', facialHair:'#71615a' },
  'tr-cm': { name:'Dany', skin:'#ad7952', hair:'#231d20', hairstyle:'torcido', sculpt:'dany', color:'#dfcfaf', trim:'#f3e6cb', outfit:'polo', beard:'sombra', moustache:true, jewelry:'stud' },
  'tr-editor': { name:'Naim', skin:'#c59b7d', hair:'#241f23', hairstyle:'atrás', sculpt:'naim', color:'#32323a', trim:'#af8662', outfit:'bufanda', inner:'#24232a', brows:true },
  tadeo: { name:'Tadeo', skin:'#d2a184', hair:'#3a2720', hairstyle:'fleco', sculpt:'tadeo', color:'#9b543c', trim:'#b66f51', outfit:'suéter', beard:'bigote' },
  director: { name:'Joss', skin:'#d5a383', hair:'#997051', hairstyle:'rizos', sculpt:'joss', color:'#26394e', trim:'#ae562d', outfit:'bufanda', glasses:'metal', beard:'corta', plaid:'#536274' },
  rulo: { name:'Rulo', skin:'#c69170', hair:'#7a4733', hairstyle:'gorro', hat:'#535340', color:'#775641', trim:'#ccb488', outfit:'borrego', inner:'#383039', glasses:'carey', beard:'completa', facialHair:'#985c43', temples:'#b8a18d', headphones:true },
  vale: { name:'Valery', skin:'#e4af93', hair:'#9a4d37', hairstyle:'medio chongo', color:'#e6d7bb', trim:'#cdb99c', outfit:'suéter', jewelry:'aros', necklace:true },
  ceo: { name:'Tommy', skin:'#d9ac8c', hair:'#493328', hairstyle:'corto', sculpt:'tommy', color:'#26374c', trim:'#41546a', outfit:'saco', inner:'#be872c' },
  libro: { name:'Rodrigo', skin:'#d1a585', hair:'#443026', hairstyle:'onda', sculpt:'rodrigo', color:'#c9b99e', trim:'#e3d6bd', outfit:'saco', inner:'#eadbc3', glasses:'geométricos', beard:'sombra' },
  luca: { name:'Luca', skin:'#b7805b', hair:'#29242b', hairstyle:'rizos', sculpt:'luca', color:'#35333c', trim:'#775490', outfit:'bufanda', inner:'#302536', stripe:'#30233e', beard:'completa' },
  apps: { name:'Charly', skin:'#b68362', hair:'#35231f', hairstyle:'recogido rizado', sculpt:'charly', color:'#713844', trim:'#925163', outfit:'suéter', jewelry:'aros' },
  julian: { name:'Julián', skin:'#c99d7b', hair:'#252027', hairstyle:'onda', sculpt:'julian', color:'#692f40', trim:'#f2e9db', outfit:'polo', glasses:'oscuro', beard:'completa' },
  ines: { name:'Inés', skin:'#deb194', hair:'#ad8359', hairstyle:'melena', color:'#4c543b', trim:'#697255', outfit:'blusa', glasses:'dorado', jewelry:'aros' },
  emiliano: { name:'Emiliano', skin:'#cb9775', hair:'#302526', hairstyle:'corto', sculpt:'emiliano', color:'#238195', trim:'#51a4ad', outfit:'hoodie' },
  luna: { name:'Luna', skin:'#c99d7e', hair:'#272128', hairstyle:'melena', color:'#59603e', trim:'#777d51', outfit:'blusa', jewelry:'aros', necklace:true },
};

export const CHIBI_SHEETS = [
  ['ted','mateo','tr-cm','tr-editor','tadeo','director','rulo','vale'],
  ['ceo','libro','luca','apps','julian','ines','emiliano','luna'],
];

export function createChibiAvatar(modelId) {
  if (!Object.hasOwn(CHIBI_ROSTER, modelId)) throw new RangeError(`Avatar chibi desconocido: ${modelId}`);
  const identity = CHIBI_ROSTER[modelId];
  const avatar = createChibiModel({
    ...identity,
    identity,
    blush: '#b97972',
    clothing: { type:'sudadera', color:identity.color, trim:identity.trim, legs:'#504854' },
    accessories: [],
  });
  avatar.name = identity.name;
  avatar.userData.modelId = modelId;
  return avatar;
}

export { animateChibiModel } from './chibi.js';
