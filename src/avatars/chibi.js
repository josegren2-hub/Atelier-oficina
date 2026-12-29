import * as THREE from 'three';

export const CHIBI_PRESETS = {
  rizado: {
    skin: '#c98c69', blush: '#c47868', hair: '#624132', hairstyle: 'rizos',
    clothing: { type: 'sudadera', color: '#22242f', trim: '#353842', legs: '#928987' },
    accessories: ['audífonos'],
  },
  chongo: {
    skin: '#ad6d50', blush: '#a95854', hair: '#201b26', hairstyle: 'chongo',
    clothing: { type: 'vestido', color: '#824266', trim: '#a75c82' },
    accessories: [],
  },
};

const sphere = new THREE.SphereGeometry(1, 40, 28);
const sides = [-1, 1];
const thighLength = .19;
const shinLength = .165;
const shoeHeight = .085;
const hipHeight = thighLength + shinLength + shoeHeight;

function mesh(parent, geometry, material, position, name = '') {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(...position);
  part.name = name;
  parent.add(part);
  return part;
}

function oval(parent, material, position, scale) {
  const part = mesh(parent, sphere, material, position);
  part.scale.set(...scale);
  return part;
}

function tube(parent, material, points, radius) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return mesh(parent, new THREE.TubeGeometry(curve, 40, radius, 10), material, [0, 0, 0]);
}

function lathe(parent, material, profile, depth, name) {
  const curve = new THREE.SplineCurve(profile.map(p => new THREE.Vector2(...p)));
  const points = curve.getPoints(60);
  points.forEach(point => { point.x = Math.max(0, point.x); });
  const part = mesh(parent, new THREE.LatheGeometry(points, 72), material, [0, 0, 0], name);
  part.scale.z = depth;
  return part;
}

function direction(polar, angle) {
  return new THREE.Vector3(Math.sin(polar) * Math.sin(angle), Math.cos(polar), Math.sin(polar) * Math.cos(angle));
}

const SCULPTED_HAIR = {
  ted: { curl:[.174,36], crown:.071 },
  luca: { curl:[.203,29], crown:.064, sides:.056 },
  joss: { curl:[.116,66], crown:.029 },
  dany: { curl:[.111,139], crown:.036 },
  charly: { curl:[.115,62], crown:.021 },
  mateo: { ridge:[.071,5,2.4], crown:.071 },
  naim: { ridge:[.093,6,1.25], crown:.123 },
  tadeo: { ridge:[.085,4,2.95], crown:.097, sweep:.42 },
  tommy: { ridge:[.043,8,2.35], crown:.052 },
  rodrigo: { ridge:[.106,5,3.1], crown:.103, sweep:-.34 },
  julian: { ridge:[.077,6,2.75], crown:.065 },
  emiliano: { ridge:[.063,7,2.02], crown:.079, sweep:.39 },
};

function hairGeometry(style, sculpt) {
  const profile = SCULPTED_HAIR[sculpt];
  const curls = [];
  const curly = ['rizos','torcido','recogido rizado'].includes(style);
  const hairline = angle => {
    const front = Math.cos(angle);
    const back = (1 - front) / 2;
    const sweep = .10 * Math.sin(2 * angle + .35) * Math.max(0, front);
    if (style === 'torcido') return .86 + .74 * back;
    if (style === 'atrás') return .95 + 1.22 * back + sweep * .4;
    if (style === 'corto') return .98 + .92 * back + sweep;
    if (style === 'fleco') return 1.04 + 1.08 * back + sweep + .21 * Math.max(0, Math.cos(angle-.37)) ** 14;
    if (style === 'onda') return 1.01 + 1.17 * back + sweep * 1.65;
    if (style === 'medio chongo') return 1.11 + 1.41 * back + sweep;
    if (style === 'melena') return 1.05 + 1.58 * Math.pow(back, .56) + sweep;
    const fringeSweep = curly ? .075 * Math.max(0, front) ** 2 : 0;
    return 1.02 + 1.27 * back + sweep + fringeSweep;
  };
  if (curly) {
    const rows = sculpt === 'dany'
      ? [[.19,6],[.42,11],[.64,15],[.87,17],[1.10,18],[1.32,16]]
      : [[.20,2],[.52,7],[.91,10],[1.30,11],[1.68,11],[2.05,9]];
    for (const [polar, count] of rows) {
      for (let i = 0; i < count; i++) {
        const angle = (i + polar) * Math.PI * 2 / count;
        if (polar >= .91 && Math.cos(angle) > .48) continue;
        curls.push(direction(polar + .04 * Math.sin(i * 22), angle));
      }
    }
    // Sculpt the frontal curls independently of the smooth hairline.
    for (const [polar, angle] of [[1.17251,-.77],[1.02351,-.43],[1.08945,-.09],[1.14064,.28],[1.28278,.63],[1.31728,.94]]) {
      if (sculpt !== 'dany') curls.push(direction(polar, angle));
    }
    for (const [polar, angle] of [[.69,-.61],[.61,-.22],[.72,.12],[.64,.51],[.77,.84]]) {
      if (sculpt !== 'dany') curls.push(direction(polar, angle));
    }
  }
  const positions = [], indices = [];
  const rings = 48, segments = 144;
  for (let row = 0; row <= rings; row++) {
    const fraction = row / rings;
    for (let col = 0; col < segments; col++) {
      const angle = col / segments * Math.PI * 2;
      const v = direction(Math.max(.0001, hairline(angle) * fraction), angle);
      let bulge = 0;
      for (const curl of curls) {
        const bump = Math.exp((v.dot(curl) - 1) * (profile?.curl?.[1] ?? 56));
        bulge += bump * bump * bump;
      }
      const frontCurl = curly ? THREE.MathUtils.smoothstep(v.z, .35, .84) : 0;
      const rim = THREE.MathUtils.smoothstep(fraction, .967 - .081 * frontCurl, 1);
      const wave = ['onda','atrás','fleco','melena'].includes(style)
        ? .031 * Math.sin(angle * 5 + fraction * 3) * Math.sin(Math.PI * fraction) : 0;
      const [ridgeHeight, ridgeCount, sweep] = profile?.ridge ?? [0,0,0];
      const flow = angle * ridgeCount + sweep * fraction + .65 * Math.sin(angle*2);
      const ridges = ridgeHeight * (.5 + .5*Math.cos(flow)) ** 1.7 * Math.sin(Math.PI * fraction);
      const crown = (profile?.crown ?? 0) * Math.max(0,v.y) ** 1.45
        * (1 + (profile?.sweep ?? 0)*v.x + .46*Math.max(0,v.z));
      const sideVolume = (profile?.sides ?? 0) * Math.abs(v.x) * Math.sin(Math.PI*fraction);
      const base = sculpt === 'dany' ? .008 + .034*Math.max(0,v.y) : .042;
      const curlsHeight = (profile?.curl?.[0] ?? .091) + .025*frontCurl;
      const shell = base + wave + crown + ridges + sideVolume + curlsHeight * Math.cbrt(bulge);
      const scale = 1 + THREE.MathUtils.lerp(shell, -.015, rim);
      const drop = style === 'melena' ? .105 * Math.pow(fraction, 4) * Math.sin(angle / 2) : 0;
      positions.push(v.x * .401 * scale, v.y * .382 * scale - drop, v.z * .386 * scale);
      if (row < rings) {
        const a = row * segments + col;
        const b = row * segments + (col + 1) % segments;
        indices.push(a, a + segments, b, b, a + segments, b + segments);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // The north pole is a tiny ring, so use a common normal there.
  const normals = geometry.getAttribute('normal');
  for (let i = 0; i < segments; i++) normals.setXYZ(i, 0, 1, 0);
  return geometry;
}

const hairMeshes = new Map();

function addIdentity(upper, head, bot, matte, skinMat, hairMat) {
  const trim = matte(bot.trim);
  const gold = matte('#d5ad75');
  const black = matte('#25232b');
  const faceZ = (x,y) => .386 * Math.sqrt(Math.max(0, 1-(x/.401)**2-(y/.382)**2));
  const faceLine = (material, points, thickness) => tube(head, material,
    points.map(([x,y]) => [x,y,faceZ(x,y)+thickness*.25]), thickness);
  const ring = (parent, material, radii, position, thickness) => {
    const part = mesh(parent, new THREE.TorusGeometry(1, thickness, 10, 42), material, position);
    part.scale.set(...radii);
    return part;
  };
  const faceHair = matte(bot.facialHair ?? bot.hair);
  if (['corta','completa'].includes(bot.beard) && bot.sculpt !== 'mateo') {
    const full = bot.beard === 'completa';
    oval(head, faceHair, [0,-.269,.225], full ? [.235,.113,.108] : [.163,.090,.098]);
    for (const s of sides) {
      faceLine(faceHair, [[s*.072,-.297],[s*.165,-.267],[s*(full?.248:.208),-.206],[s*(full?.305:.25),-.128]], full ? .021 : .013);
    }
  }
  if (bot.moustache || (bot.beard && bot.beard !== 'sombra')) {
    for (const s of sides) {
      const mo = faceLine(faceHair, [[s*.010,-.176],[s*.053,-.174],[s*.109,-.201]], bot.beard === 'bigote' ? .020 : .014);
      mo.name = 'Bigote suave';
    }
  }
  if (bot.hat && bot.temples && bot.beard === 'completa') {
    const gray = oval(head,matte(bot.temples),[.017,-.335,.271],[.097,.038,.055]);
    gray.rotation.z = -.12;
  }
  const mouthTint = matte(new THREE.Color(bot.skin).lerp(new THREE.Color('#6a3934'),.45));
  faceLine(mouthTint, [[-.026,-.217],[0,-.222],[.026,-.217]], .0035);

  if (bot.glasses) {
    const frame = matte(({carey:'#543529',metal:'#857b72',geométricos:'#dedfe6',oscuro:'#30282d',dorado:'#e4bb75'})[bot.glasses]);
    for (const s of sides) {
      const x = s*.150;
      if (bot.glasses === 'geométricos') {
        const points = [[-.085,.032],[-.066,.071],[.063,.071],[.086,.035],[.068,-.064],[-.056,-.074],[-.085,.032]];
        tube(head, frame, points.map(([dx,dy]) => [x+dx,-.085+dy,.391-s*dx*.32]), .009);
      } else {
        const lens = ring(head, frame, [.092,.079,.091], [x,-.086,bot.glasses === 'dorado' ? .387 : .380], bot.glasses === 'carey' ? .115 : bot.glasses === 'dorado' ? .111 : .082);
        lens.rotation.y = s*.31;
      }
      tube(head,frame,[[s*.233,-.066,.366],[s*.312,-.070,.245],[s*.381,-.081,.010]],.007);
    }
    tube(head,frame,[[-.065,-.076,.394],[0,-.065,.403],[.065,-.076,.394]],.007);
  }
  if (bot.brows) for (const s of sides) {
    faceLine(hairMat, [[s*.076,.008],[s*.116,.025],[s*.166,.028],[s*.216,.012]], .015);
  }
  if (bot.hat) {
    const knit = matte(bot.hat);
    oval(head,knit,[0,.175,-.026],[.414,.255,.405]);
    lathe(head,knit,[[.384,.122],[.401,.138],[.414,.18],[.408,.214],[.392,.228]],.979,'Dobladillo del gorro');
  }
  if (bot.temples && !bot.hat) for (const s of sides) {
    const gray = matte(new THREE.Color(bot.hair).lerp(new THREE.Color(bot.temples),.77));
    for (const offset of [0,.026,.051]) {
      tube(head,gray,[[s*.386,.111+offset,.103],[s*.381,.174+offset,.101],[s*.350,.233+offset,.087]],.010);
    }
  }
  if (bot.hairstyle === 'medio chongo' || bot.hairstyle === 'recogido rizado') {
    oval(head,hairMat,[0,.328,-.172],[.187,.155,.157]);
    for (const s of sides) {
      const lock = [[s*.225,.197,.320],[s*.285,.101,.300],[s*.297,-.012,.273],[s*.325,-.105,.180]];
      if (bot.hairstyle === 'recogido rizado') lock.splice(2,0,[s*.251,.026,.326]);
      tube(head,hairMat,lock,.029);
    }
    if (bot.hairstyle === 'medio chongo') {
      const fringe = oval(head,hairMat,[-.081,.205,.326],[.153,.071,.062]);
      fringe.rotation.z = .23;
    }
  }
  if (bot.hairstyle === 'melena') for (const s of sides) {
    const lock = oval(head,hairMat,[s*.313,-.184,-.106],[.115,.320,.218]);
    lock.rotation.z = s*.19;
  }
  if (bot.jewelry === 'stud') oval(head,gold,[.415,-.131,.031],[.016,.016,.016]);
  if (bot.jewelry === 'aros') for (const s of sides) {
    ring(head,gold,[.036,.053,.035],[s*.405,-.175,.028],.15).rotation.y = s*.55;
  }

  if (bot.outfit === 'hoodie' || bot.outfit === 'borrego') {
    oval(upper,bot.inner ? matte(bot.inner) : trim,[0,.818,-.136],[.175,.105,.119]);
    for (const s of sides) tube(upper,trim,[[s*.054,.85,.147],[s*.058,.752,.174],[s*.063,.677,.223]],.008);
    if (bot.outfit === 'hoodie') oval(upper,trim,[0,.491,.258],[.141,.053,.034]);
  }
  if (['saco','borrego','bufanda'].includes(bot.outfit)) {
    if (bot.inner) oval(upper,matte(bot.inner),[0,.670,.178],[.107,.222,.057]);
    if (bot.outfit !== 'bufanda') for (const s of sides) {
      const lapel = oval(upper,trim,[s*.117,.750,.186],[.051,.125,.037]);
      lapel.rotation.z = s*.36;
    }
  }
  if (bot.outfit === 'bufanda') {
    oval(upper,trim,[0,.839,.028],[.177,.082,.177]);
    const drape = oval(upper,trim,[.095,.726,.194],[.066,.137,.043]);
    drape.rotation.z = -.27;
    if (bot.stripe) {
      const stripe = matte(bot.stripe);
      for (const y of [.677,.722,.767]) oval(upper,stripe,[.095+(y-.726)*.27,y,.222],[.059,.013,.016]);
    }
  }
  if (bot.plaid) for (const s of sides) {
    const plaid = matte(bot.plaid);
    tube(upper,plaid,[[s*.150,.695,.176],[s*.164,.565,.243],[s*.174,.479,.240]],.006);
    tube(upper,plaid,[[s*.078,.558,.273],[s*.163,.558,.244],[s*.245,.558,.182]],.006);
  }
  if (bot.outfit === 'polo') for (const s of sides) {
    const collar = oval(upper,trim,[s*.063,.836,.132],[.077,.041,.041]);
    collar.rotation.z = -s*.43;
  }
  if (bot.outfit === 'grecas') for (const s of sides) {
    tube(upper,trim,[[s*.030,.650,.242],[s*.078,.691,.218],[s*.127,.650,.215],[s*.176,.691,.169],[s*.215,.650,.155]],.009);
  }
  if (['suéter','blusa','grecas'].includes(bot.outfit)) oval(upper,trim,[0,.86,.053],[.138,.038,.120]);
  if (bot.necklace) {
    tube(upper,gold,[[-.092,.855,.116],[-.070,.793,.173],[0,.754,.197],[.070,.793,.173],[.092,.855,.116]],.006);
    oval(upper,gold,[0,.746,.201],[.018,.021,.010]);
  }
  if (bot.headphones) {
    tube(upper,black,[[-.168,.780,.100],[-.099,.758,-.114],[0,.771,-.155],[.099,.758,-.114],[.168,.780,.100]],.018);
    for (const s of sides) oval(upper,black,[s*.133,.769,.147],[.056,.073,.051]);
  }
}

export function bindChibiEnvironment(roots, environmentMap) {
  const materials = new Set();
  for (const root of roots) {
    root.traverse(object => {
      if (!object.isMesh) return;
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (material.isMeshPhysicalMaterial) materials.add(material);
      }
    });
  }
  // An explicit map lets these materials use their own intensity in Three.js.
  for (const material of materials) {
    material.envMap = environmentMap;
    material.needsUpdate = true;
  }
  return intensity => {
    for (const material of materials) material.envMapIntensity = intensity;
  };
}

export function createChibiModel(preset, proposal = 'A') {
  const { skin, blush, hair, hairstyle, clothing, accessories, identity } = preset;
  const expressive = proposal === 'B';
  const dress = clothing.type === 'vestido';
  const matte = (color, extra = {}) => new THREE.MeshPhysicalMaterial({
    color, roughness: expressive ? .78 : .91, specularIntensity: expressive ? .15 : .08, ...extra,
  });
  const skinMat = matte(skin);
  const hairMat = matte(hair, { roughness: .83 });
  const fabric = matte(expressive && !dress ? '#353544' : clothing.color, { sheen: expressive ? .48 : 0, sheenColor: new THREE.Color(clothing.trim), sheenRoughness: .87 });
  const trim = matte(expressive && !dress ? '#545465' : clothing.trim);
  const eyeMat = matte('#34282b', { specularIntensity: 0, roughness: 1 });
  const dark = matte('#20212a');
  const pad = matte('#2d303d');
  const outsole = matte('#e6dfe0');
  const sneaker = matte('#f7f0eb');

  const root = new THREE.Group();
  const upper = new THREE.Group();
  root.add(upper);
  const torsoProfile = [
    [0,.334],[.11,.334],[.203,.346],[.262,.367],[.306,.406],[.329,.457],
    [.329,.515],[.306,.620],[.249,.745],[.169,.864],[.091,.912],[0,.920],
  ];
  if (!dress) torsoProfile.forEach(point => { point[0] *= 1.012; });
  lathe(upper, fabric, torsoProfile, dress ? .81 : .85, 'Rounded stuffed body');
  oval(upper, skinMat, [0,.927,0], [.096,.078,.095]);

  if (!dress && !identity) {
    const hood = oval(upper, expressive ? trim : fabric, [0,.827,-.141], expressive ? [.202,.113,.142] : [.156,.078,.097]);
    hood.rotation.x = -.27;
    if (expressive) {
      const pocket = oval(upper, trim, [0,.491,.257], [.171,.074,.043]);
      pocket.rotation.x = -.13;
      for (const side of sides) {
        tube(upper, fabric, [[side*.124,.526,.284],[side*.115,.495,.302],[side*.097,.478,.306]], .008);
        tube(upper, trim, [[side*.043,.880,.101],[side*.053,.813,.157],[side*.062,.736,.189]], .011);
        oval(upper, matte('#b8a297'), [side*.062,.733,.191], [.012,.018,.011]);
      }
      oval(upper, fabric, [0,.845,-.251], [.146,.068,.047]);
    }
  } else if (dress && expressive) {
    const bolero = [[0,.684],[.267,.684],[.284,.698],[.253,.774],[.183,.871],[.094,.929],[0,.937]];
    lathe(upper, trim, bolero, .86, 'Bolero');
    for (const side of sides) {
      const collar = oval(upper, fabric, [side*.077,.827,.136], [.085,.039,.065]);
      collar.rotation.z = -side*.30;
    }
    oval(upper, matte('#e0b68d'), [0,.721,.243], [.022,.022,.010]);
    const belt = [[.318,.565],[.326,.571],[.325,.597],[.310,.604]];
    lathe(upper, matte('#61374f'), belt, .827, 'Cinturón');
    oval(upper, matte('#dfad88'), [.079,.585,.258], [.034,.020,.012]);
  }

  const head = new THREE.Group();
  head.position.y = 1.295;
  head.scale.set(.978,1.068,1.024);
  upper.add(head);
  const faceGeometry = sphere.clone();
  const facePosition = faceGeometry.getAttribute('position');
  const skinColor = new THREE.Color(skin);
  const blushColor = new THREE.Color(blush);
  const faceColors = [];
  const stubble = identity?.beard === 'sombra' || identity?.beard === 'bigote';
  const saltAndPepper = identity?.sculpt === 'mateo';
  const beardTint = new THREE.Color(identity?.facialHair ?? hair);
  const grayTint = new THREE.Color('#a19a90');
  for (let i = 0; i < facePosition.count; i++) {
    const x = facePosition.getX(i), y = facePosition.getY(i), z = facePosition.getZ(i);
    const amount = .27 * THREE.MathUtils.smoothstep(z, .45, .8) * Math.exp(
      -((Math.abs(x) - .52) ** 2 / .056 + (y + .27) ** 2 / .043)
    );
    const color = skinColor.clone().lerp(blushColor, amount);
    if (stubble || saltAndPepper) {
      const alongJaw = -.78 + .73 * Math.abs(x) ** 1.7;
      const jaw = Math.exp(-((y-alongJaw)**2)/(saltAndPepper ? .041 : .026))
        * THREE.MathUtils.smoothstep(z,.10,.53);
      const chin = Math.exp(-(x*x/.16 + (y+.79)**2/.042))
        * THREE.MathUtils.smoothstep(z,.18,.48);
      const grain = .5 + .5 * Math.sin(72*x+3*y)*Math.sin(78*y+9*z);
      const beardColor = saltAndPepper ? beardTint.clone().lerp(grayTint,.22+.55*grain) : beardTint;
      color.lerp(beardColor, Math.min(1,jaw+chin*.6) * (saltAndPepper ? .67 : .14));
    }
    faceColors.push(color.r, color.g, color.b);
  }
  faceGeometry.setAttribute('color', new THREE.Float32BufferAttribute(faceColors, 3));
  mesh(head, faceGeometry, matte('#ffffff', { vertexColors: true }), [0,0,0]).scale.set(.401,.382,.386);
  if (hairstyle !== 'gorro') {
    const key = identity?.sculpt ?? hairstyle;
    if (!hairMeshes.has(key)) hairMeshes.set(key,hairGeometry(hairstyle,identity?.sculpt));
    mesh(head,hairMeshes.get(key),hairMat,[0,0,0]);
  }
  if (hairstyle === 'chongo') {
    const bun = oval(head, hairMat, [.018,.345,-.163], [.153,.132,.150]);
    bun.rotation.x = -.27;
    if (expressive) oval(head, trim, [.018,.270,-.152], [.143,.038,.13]);
  }

  const eyes = [];
  for (const side of sides) {
    oval(head, skinMat, [side*.375,-.094,-.004], [.052,.073,.048]);
    const eye = oval(head, eyeMat, [side*.151,-.091,identity ? .353 : .347], identity ? [.033,.044,.015] : expressive ? [.016,.021,.011] : [.012,.015,.010]);
    eye.rotation.y = side*.29;
    eye.userData.open = eye.scale.y;
    if (identity) oval(eye,matte('#b2a6a0'),[-.24,.29,.91],[.14,.11,.095]);
    eyes.push(eye);
    if (expressive && dress) oval(head, matte('#e8bd91'), [side*.42,-.13,.019], [.017,.019,.017]);
  }
  if (accessories.includes('audífonos') || identity?.overEar) {
    // A rounded ribbon follows the crown. Its broad axis runs front to back.
    const ribbon = new THREE.TorusGeometry(1, .061, 16, 80, Math.PI);
    const p = ribbon.getAttribute('position');
    const ted = Boolean(identity?.overEar);
    const bandWidth = ted ? .493 : .475;
    const bandHeight = ted ? .480 : .428;
    for (let i = 0; i < p.count; i++) p.setXYZ(i,p.getX(i)*bandWidth,p.getY(i)*bandHeight,p.getZ(i)*.85);
    ribbon.computeVertexNormals();
    mesh(head, ribbon, dark, [0,-.008,-.064]);
    for (const side of sides) {
      const cupShift = ted ? .018 : 0;
      oval(head, pad, [side*(.422+cupShift),-.084,-.060], [.069,.133,.123]);
      oval(head, dark, [side*(.473+cupShift),-.084,-.060], [.056,.114,.105]);
      if (expressive || ted) {
        const ring = mesh(head, new THREE.TorusGeometry(.074,.009,12,52), matte(identity?.overEar ?? '#8b8185'), [side*(.521+cupShift),-.084,-.060]);
        ring.rotation.y = Math.PI/2;
        oval(head, pad, [side*(.519+cupShift),-.084,-.060], [.024,.069,.069]);
      }
    }
  }
  if (accessories.includes('lentes delgados')) {
    for (const side of sides) {
      mesh(head, new THREE.TorusGeometry(.082,.008,10,40), dark, [side*.12,-.033,.365]).rotation.y = side*.23;
      tube(head, dark, [[side*.195,-.028,.347],[side*.299,-.032,.247],[side*.367,-.05,.015]], .007);
    }
    tube(head, dark, [[-.043,-.026,.368],[0,-.014,.375],[.043,-.026,.368]], .007);
  }
  if (accessories.includes('bigote') || accessories.includes('barba suave')) {
    oval(head, hairMat, [0,-.167,.329], [.104,.019,.022]);
    if (accessories.includes('barba suave')) oval(head, hairMat, [0,-.245,.274], [.122,.061,.031]);
  }

  if (identity) addIdentity(upper, head, identity, matte, skinMat, hairMat);

  const arms = [], feet = [], knees = [], ankles = [], shoes = [];
  for (const [index, side] of sides.entries()) {
    const name = index ? 'Right' : 'Left';
    const arm = new THREE.Group();
    arm.name = name + ' plush arm pivot';
    arm.position.set(side*.206,.755,.048);
    upper.add(arm);
    const sleeve = oval(arm, expressive ? trim : fabric, [side*.076,-.135,.024], [.083,.178,.084]);
    sleeve.rotation.z = side*.34;
    oval(arm, skinMat, [side*.135,-.286,.024], [.056,.060,.056]);
    arm.userData.rest = arm.position.toArray();
    arms.push(arm);

    const leg = new THREE.Group();
    leg.name = name + ' plush foot pivot';
    leg.position.set(side*.113,hipHeight,0);
    leg.userData.rest = leg.position.toArray();
    root.add(leg);
    const pants = clothing.legs ? matte(clothing.legs) : skinMat;
    oval(leg, pants, [0,-.069,0], [.095,.140,.090]);
    const knee = new THREE.Group();
    knee.position.y = -thighLength;
    leg.add(knee);
    lathe(knee, skinMat, [[0,-.191],[.053,-.18],[.073,-.15],[.079,-.078],[.085,-.005],[.081,.042],[.065,.063],[0,.074]], .94, 'Pantorrilla');
    const ankle = new THREE.Group();
    ankle.position.y = -shinLength;
    knee.add(ankle);
    const sole = oval(ankle, outsole, [0,-shoeHeight+.026,.039], [.092,.026,.109]);
    oval(ankle, sneaker, [0,-.030,.041], [.089,.052,.105]);
    feet.push(leg);
    knees.push(knee);
    ankles.push(ankle);
    shoes.push(sole);
    sole.userData.halfHeight = .026;
  }
  root.userData.plushRig = { eyes, arms, feet };
  root.userData.chibiRig = { upper, knees, ankles, shoes, seatedDrop: thighLength };
  return root;
}

export function animateChibiModel(root, { time = 0, clip = 'idle', seated = false, phase = 0, reducedMotion = false, expression = 'neutro' } = {}) {
  const { eyes, arms, feet } = root.userData.plushRig;
  const { upper, knees, ankles, shoes } = root.userData.chibiRig;
  const sitting = seated || clip === 'seated';
  const walking = clip === 'walk' && !sitting;
  const t = reducedMotion ? (walking ? .14 : 0) : time + phase;
  upper.position.y = sitting ? -thighLength : 0;
  upper.rotation.z = !sitting && clip === 'idle' ? Math.sin(t*1.7)*.009 : 0;
  const blink = !reducedMotion && t % 5.2 > 5.08;
  for (const eye of eyes) {
    const openness = expression === 'cansado' ? .58 : expression === 'sorprendido' ? 1.18 : 1;
    eye.scale.y = eye.userData.open * (blink ? .15 : openness);
  }
  for (const [i, foot] of feet.entries()) {
    const swing = walking ? Math.cos(t*6+i*Math.PI) : 0;
    const lift = walking ? Math.max(0, Math.sin(t*6+i*Math.PI)) : 0;
    foot.position.fromArray(foot.userData.rest);
    foot.position.y += upper.position.y;
    foot.rotation.x = sitting ? -Math.PI/2 : swing*.30;
    knees[i].rotation.x = sitting ? Math.PI/2 : lift*.48;
    ankles[i].rotation.x = -foot.rotation.x-knees[i].rotation.x;
    // Recover the natural ground height on the planted foot, and give the swing foot clearance.
    if (walking) {
      foot.position.y += thighLength*(Math.cos(foot.rotation.x)-1)
        + shinLength*(Math.cos(foot.rotation.x+knees[i].rotation.x)-1) + lift*.075;
    }
    const arm = arms[i];
    arm.rotation.set(-swing*.28, 0, 0);
    if (sitting) arm.rotation.x = -.49;
    if (clip === 'wave' && i === 0) arm.rotation.z = -2.05 + Math.sin(t*6)*.16;
    if (clip === 'work' || clip === 'read') arm.rotation.x = clip === 'work' ? -.91 : -.72;
  }
}
