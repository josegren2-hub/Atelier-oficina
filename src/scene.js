import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {bots,floors} from './data.js';
import {createFurnishings} from './furnishings.js';
import {montarPersonal,PERSONAL_HOME} from './personal-ref/referencia.js';
import {montarJuridico,JURIDICO_HOME} from './juridico-ref/referencia.js';
import {montarProyectos,PROYECTOS_HOME} from './proyectos-ref/referencia.js';
import {montarMediosCoral,MEDIOS_HOME} from './medios-coral/referencia.js';
import {montarPenthouseTed,TED_NEON_HOME} from './ted-neon/referencia.js';
import {fitVolumes,fitOrthographic,applyBottomChromePad} from './camera-fit.js';
import {floorPose,viewVolumes,viewDirection,VIEW_MODES,findAvatarSpot,LIGHTING,stackedTargetYRange,floorLabelsShownFor,FLOOR_LABEL_ANCHOR,floorFramesVisible} from './view-layout.js';
import {createAvatarModels} from './avatar-models.js';
import {bindChibiEnvironment} from './avatars/chibi.js';
import {ATELIER_VISUAL_HEIGHT} from './avatars/chibi-roster.js';
import {mountFloorLabels} from './floor-labels.js';
import {createMovement,segmentClear,planRoute,BODY_RADIUS,PERSONAL_SPACE} from './movement.js';
import {attachDeskProps} from './desk-props.js';
import {createEntorno} from './entorno2.js';
import {montarTintaRosa,TINTA_ROSA_HOME} from './tinta-rosa-ref/referencia.js';
import {ENTORNO_KIND,entornoParam,entornoQualityFor,entornoVisibleFor,shadowBoxFor,fogFor,createFrameWatch} from './entorno-config.js';

export function createOffice(container,onBot,onAssets=()=>{},onAgenda=()=>{},onFloor=()=>{},onArchivero=()=>{}){
 const scene=new THREE.Scene();
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));const phone=typeof matchMedia==='function'&&matchMedia('(max-width:760px)').matches;const PR_REST=Math.min(devicePixelRatio,1.6),PR_MOVE=Math.min(devicePixelRatio,1.0);let prNow=PR_REST;function setPR(v){if(Math.abs(v-prNow)<.01)return;prNow=v;renderer.setPixelRatio(v);}renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;container.appendChild(renderer.domElement);
 const pmrem=new THREE.PMREMGenerator(renderer);const roomEnvironment=new RoomEnvironment();scene.environment=pmrem.fromScene(roomEnvironment,.04).texture;scene.environmentIntensity=.25;roomEnvironment.dispose();pmrem.dispose();
 let camera=new THREE.PerspectiveCamera(35,1,.1,1200);camera.position.set(40,30,43);
 // Enfoque Ted: vista centrada, límite de alejamiento y paneo acotado (aprobado por Rob).
 const BOCETO_ENFOQUE=true;
 const BOCETO_DIST_INICIAL=120,BOCETO_DIST_MAX=120,BOCETO_PAN={x:7,z0:-5,z1:9};
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,7,0);controls.enableDamping=true;controls.minDistance=12;controls.maxDistance=700;controls.maxPolarAngle=Math.PI*.48;
 // s21: la cámara no puede bajar del suelo (Rob t457u: al arrastrar hacia abajo se iba debajo y la ciudad desaparecía).
 const CAM_MIN_Y=2;
 function bocetoLimitarVista(){if(!BOCETO_ENFOQUE||floor>=0||mode!=='exterior'||camera.isOrthographicCamera)return;const t=controls.target;const cx=THREE.MathUtils.clamp(t.x,-BOCETO_PAN.x,BOCETO_PAN.x),cz=THREE.MathUtils.clamp(t.z,BOCETO_PAN.z0,BOCETO_PAN.z1);if(cx!==t.x||cz!==t.z){const dx=cx-t.x,dz=cz-t.z;t.x=cx;t.z=cz;camera.position.x+=dx;camera.position.z+=dz;}const d=camera.position.distanceTo(t);if(d>BOCETO_DIST_MAX){const o=camera.position.clone().sub(t).setLength(BOCETO_DIST_MAX);camera.position.copy(t).add(o);}}
 function clampViewToGround(){if(camera.position.y<CAM_MIN_Y){const lift=CAM_MIN_Y-camera.position.y;camera.position.y+=lift;controls.target.y+=lift;}if(controls.target.y<CAM_MIN_Y)controls.target.y=CAM_MIN_Y;}
 function updateControls(){controls.update();clampViewToGround();bocetoLimitarVista();}
 const ambient=new THREE.HemisphereLight(0xd7e0e7,0x655746,.65);scene.add(ambient);const sun=new THREE.DirectionalLight(0xffc78e,1.6);sun.position.set(-18,30,23);sun.castShadow=true;const shadowSize=matchMedia('(max-width:760px)').matches?1024:2048;sun.shadow.mapSize.set(shadowSize,shadowSize);Object.assign(sun.shadow.camera,{left:-34,right:34,top:35,bottom:-30,far:100});sun.shadow.normalBias=.035;scene.add(sun);const fill=new THREE.DirectionalLight(0xaecbe3,.4);fill.position.set(20,20,-12);scene.add(fill);
 // El mapa direccional depende de las piezas que proyectan sombra y de la luz, no de la cámara.
 function invalidateShadows(){
  sun.shadow.needsUpdate=true;
  renderer.shadowMap.needsUpdate=true;
 }
 invalidateShadows();
 const {M,mat,box,cyl,sphere,group,plant,tree,label,batch}=createFurnishings();
 // s17: entorno decorativo (fusión distrito + costa San Junipero, sin letrero). Solo en Edificio cerrado; no entra en el picking.
 // Las pruebas de node quitan los imports: sin createEntorno simplemente no hay entorno.
 let entorno=null,entornoWatch=null;
 if(typeof createEntorno==='function'&&typeof entornoParam==='function'){
  const ep=entornoParam(typeof location!=='undefined'?location.search:'');
  if(ep.on){try{entorno=createEntorno(ENTORNO_KIND,{quality:ep.quality||entornoQualityFor(globalThis.navigator)});scene.add(entorno.group);scene.fog=new THREE.Fog(0xc9d8ea,1e6,1e6+1);entornoWatch=ep.quality?null:createFrameWatch();globalThis.__entornoStats=entorno.stats;}catch(err){console.warn('[entorno] no se pudo crear',err);entorno=null;}}
 }

 const site=new THREE.Group();scene.add(site);box(site,0,-.6,2,38,.6,34,mat('base',0x5c6568));box(site,0,-.25,0,32,.18,22,mat('plaza',0xaeb4bc,.55));box(site,0,-.22,14,38,.12,8,mat('road',0x444b49,.3));
 // Paving, planted borders and architectural bollard lights.
 for(let x=-17;x<18;x+=2)for(let z=-10;z<11;z+=2){box(site,x,-.145,z,1.96,.025,1.96,mat('paver'+((x+z)%3),0xa6acb4,.5));}
 for(const x of [-17,17])for(const z of [-10,-3,5,11]){box(site,x,-.02,z,2.25,.3,2.7,M.stone,true);if(z===-10||z===5)tree(site,x,z,1.1);else plant(site,x,z,1.35);cyl(site,x-.7,.3,z+1,.08,.75,M.steel);cyl(site,x-.7,.7,z+1,.09,.06,M.glow);}
 for(let x=-14;x<16;x+=4){box(site,x,-.15,14,.05,.02,5,M.ivory);}
 for(let i=0;i<4;i++){const car=group(site,-12+i*5,14);const paint=mat('car'+i,[0xa8b7b6,0x33433f,0xd8d1c1,0x576e76][i],.18,.65);const profile=new THREE.Shape();profile.moveTo(-1.75,.22);profile.lineTo(-1.73,.48);profile.quadraticCurveTo(-1.5,.65,-1.05,.65);profile.lineTo(-.65,.99);profile.quadraticCurveTo(.1,1.13,.65,1.02);profile.lineTo(1.15,.66);profile.quadraticCurveTo(1.65,.65,1.75,.44);profile.lineTo(1.7,.22);profile.closePath();const body=new THREE.Mesh(new THREE.ExtrudeGeometry(profile,{depth:1.64,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.05,bevelThickness:.05}),paint);body.geometry.translate(0,0,-.82);body.rotation.y=Math.PI/2;body.castShadow=true;car.add(body);box(car,0,.93,-.05,1.44,.12,1.1,M.dark,true);const windshield=box(car,0,.8,.88,1.4,.42,.035,M.screen);windshield.rotation.x=.75;const rear=box(car,0,.8,-.95,1.4,.35,.035,M.screen);rear.rotation.x=-.75;for(const x of [-.87,.87]){box(car,x,.8,-.05,.015,.25,.95,M.screen);box(car,x,.78,-.08,.025,.3,.045,M.steel);}for(const x of [-.88,.88])for(const z of [-1.12,1.12]){const tire=cyl(car,x,.24,z,.28,.16,M.dark);tire.rotation.z=Math.PI/2;const hub=cyl(car,x*1.015,.24,z,.16,.17,M.steel);hub.rotation.z=Math.PI/2;}for(const x of [-.6,.6])box(car,x,.45,1.72,.32,.08,.02,M.glow,true);}
 for(let i=0;i<8;i++)box(site,11+i*.4,-.15,18,.2,.02,2,M.ivory);box(site,8,.6,12,.55,1.4,.35,M.steel,true);box(site,8,.85,12.19,.35,.55,.02,M.screen);
 // San Junípero Tower: bollards + LARGE beige stone monolith (phone-readable).
 const ledWarm=new THREE.MeshStandardMaterial({color:0xffe6b0,emissive:0xff8a18,emissiveIntensity:5.5,roughness:.32});
 // Transparent so picking rays pass (opaque panels broke avatar tests).
 // Down-facing soffit wash only (FrontSide). Hidden in isolated/stacked/2x2 and omitted on the top floor so it never draws over a floor plan or through roof skylights.
const ceilWarm=new THREE.MeshBasicMaterial({color:0xffc878,transparent:true,opacity:.88,depthWrite:false,toneMapped:false,side:THREE.FrontSide,depthTest:true});
const ceilingWashes=[];
function soffitWash(g,x,y,z,w,d){
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),ceilWarm);
 mesh.rotation.x=Math.PI/2; // normal points down: visible from below/through facade glass, culled from above
 mesh.position.set(x,y,z);mesh.scale.set(w,d,1);mesh.userData.ceilingWash=true;mesh.renderOrder=1;g.add(mesh);return mesh;
}
function syncCeilingWash(){
 const show=floor<0&&mode==='exterior';
 ceilingWashes.forEach(n=>{n.visible=show;});
}
 for(let x=-13;x<=13;x+=2.4){cyl(site,x,.28,10.7,.07,.58,M.dark);cyl(site,x,.6,10.7,.11,.09,ledWarm);sphere(site,x,.72,10.7,.08,ledWarm);}
 // Monolith: ~half-bay wide, nearly GF tall, RIGHT of entrance (-8), facing parking.
 const monolith=group(site,-2.4,10.35);
 const monoStone=mat('mono-beige',0xe8dfd2,.42);
 box(monolith,0,2.2,0,4.4,4.4,1.0,monoStone,true);
 for(const y of [.95,2.0,3.05])box(monolith,0,y,.51,4.3,.04,.03,mat('mono-grout',0xcfc6ba,.7));
 for(const x of [-1.1,1.1])box(monolith,x,2.2,.51,.04,4.25,.03,mat('mono-grout2',0xcfc6ba,.7));
 // Warm uplights (3) — strong V-glow on stone
 for(const x of [-1.35,0,1.35]){box(monolith,x,.06,.62,.7,.1,.4,ledWarm);cyl(monolith,x,.2,.62,.14,.14,ledWarm);sphere(monolith,x,.32,.62,.12,ledWarm);}
 // Dark letters ON stone (transparent canvas — NOT a dark plaque)
 (function(){const c=document.createElement('canvas');c.width=1024;c.height=1280;const ctx=c.getContext('2d');
  ctx.clearRect(0,0,1024,1280);
  ctx.fillStyle='#1a1c20';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='800 280px Georgia,serif';ctx.fillText('SJ',512,300);
  ctx.fillRect(300,470,424,8);
  ctx.font='800 86px Inter,system-ui,sans-serif';ctx.fillText('SAN JUNÍPERO',512,600);
  ctx.font='700 64px Inter,system-ui,sans-serif';ctx.fillText('TOWER',512,710);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(3.6,4.0),new THREE.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false}));
  plate.position.set(0,2.25,.52);monolith.add(plate);})();
 // Planters in front (REF)
 box(monolith,-1.4,.32,1.05,1.3,.64,1.0,M.dark,true);plant(monolith,-1.4,1.05,1.15);
 box(monolith,1.5,.28,1.0,1.0,.55,.85,M.dark,true);plant(monolith,1.5,1.0,.9);
const movement=createMovement();
 const floorGroups=[],facades=[],structures=[],frames=[],interiorLights=[],botModels=[];const avatars=createAvatarModels({visualHeight:ATELIER_VISUAL_HEIGHT,onLoaded:({stats})=>{invalidateShadows();onAssets({...stats});}});
 // Dedicated groups stay outside instancing so screen picking retains its target.
 function agendaGroup(parent,id){
  const panel=new THREE.Group();panel.userData.agenda=id;panel.userData.assetSlot=true;parent.add(panel);
  return panel;
 }
 function floorObstacles(g){
  g.updateMatrixWorld(true);const inverse=g.matrixWorld.clone().invert(),bounds=[];
  g.traverse(o=>{if(!o.isMesh||o.isSprite||(g.userData.floorId===3&&!o.visible))return;
   const b=new THREE.Box3().setFromObject(o).applyMatrix4(inverse);
   // Exclude floor finishes, ceiling fittings and decorative flat shadows.
   if(b.max.y<=.32||b.min.y>=1.95)return;
   if(g.userData.floorId===5&&(o.material.transparent||o.userData.motionDecor))return;
   let ancestor=o,seat=null;while(ancestor&&ancestor!==g){if(ancestor.userData.motionSeat){seat=ancestor.userData.motionSeat;break;}ancestor=ancestor.parent;}
   bounds.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,seat});
  });return bounds;
 }
 // Floor programs follow the approved building distribution. Coordinates are design positions, not real activity.
 const positions={...MEDIOS_HOME,...TINTA_ROSA_HOME,...PROYECTOS_HOME,...PERSONAL_HOME,...JURIDICO_HOME,ted:TED_NEON_HOME};
 function mountFacadeGlass(facade,groundFloor){
  // Front glass: skip entrance bay on GF so doors read clearly
  for(let x=-11.3;x<12.8;x+=3.2){
   if(groundFloor&&x>-11.6&&x<-4.4){box(facade,x-1.6,2.35,8.9,.05,4.2,.07,M.steel);continue;}
   box(facade,x,2.35,8.9,3.14,4.05,.025,M.glass);box(facade,x-1.6,2.35,8.9,.05,4.2,.07,M.steel);
  }
  for(const x of [-12.9,12.9])for(let z=-7.3;z<9;z+=3.6){box(facade,x,2.35,z,.025,4.05,3.54,M.glass);box(facade,x,2.35,z-1.8,.07,4.2,.05,M.steel);}
 }
 function mountExteriorElevator(g,n){
  const medios=n===3;
  const platform=medios?mat('medios-elevator-slate',0x3f4857,.77):M.oak;
  const trim=medios?mat('medios-elevator-cobalt',0x2459da,.36,.42):M.gold;
  const threshold=medios?platform:M.stone;
  for(const x of [13.4,15.8])for(const z of [1.2,3.8])box(g,x,2.2,z,.08,4.4,.08,M.steel);
  box(g,14.6,.3,2.5,2.5,.12,2.7,platform);box(g,14.6,2.3,3.8,2.4,4.3,.025,M.glass);box(g,15.8,2.3,2.5,.025,4.3,2.6,M.glass);box(g,14.6,4.35,2.5,2.4,.06,2.6,trim);box(g,13.15,.2,2.5,.8,.12,2.1,threshold);label(g,String(n).padStart(2,'0'),14.6,3.7,3.85,.7);
 }
 let tedGlazing, tedReferenceFrame, setTedLighting, setMediosLighting, setTintaRosaLighting, tintaRosaRail, setProyectosLighting, proyectosRail, setPersonalLighting, personalRail, personalPendants, setJuridicoLighting, juridicoRail;
 for(let n=0;n<floors.length;n++){
  const g=new THREE.Group();g.userData.floorId=n;g.position.y=n*4.6;scene.add(g);floorGroups.push(g);
  const structure=new THREE.Group();g.add(structure);structures.push(structure);
  const frame=new THREE.Group();frame.userData.floorFrame=true;g.add(frame);frames.push(frame);
  const facade=new THREE.Group();facade.name='Fachada exterior';g.add(facade);facades.push(facade);
  box(g,0,0,0,26,.28,18,M.steel);
  const tedInterior=n===5?montarPenthouseTed(g,agendaGroup):null;
  const personalInterior=n===0?montarPersonal(g,M.fabric):null;
  if(personalInterior){
   setPersonalLighting=personalInterior.setLighting;
   personalRail=personalInterior.rail;
   personalPendants=personalInterior.pendants;
  }
  const juridicoInterior=n===1?montarJuridico(g,agendaGroup,M.fabric):null;
  if(juridicoInterior){
   setJuridicoLighting=juridicoInterior.setLighting;
   juridicoRail=juridicoInterior.rail;
  }
  const proyectosInterior=n===2?montarProyectos(g,structure,M.fabric):null;
  if(proyectosInterior){
   setProyectosLighting=proyectosInterior.setLighting;
   proyectosRail=proyectosInterior.rail;
   mountExteriorElevator(structure,n);
  }
  const mediosInterior=n===3?montarMediosCoral(g,agendaGroup):null;
  const tintaRosaInterior=n===4?montarTintaRosa(g,agendaGroup,M.fabric):null;
  if(tintaRosaInterior){
   setTintaRosaLighting=tintaRosaInterior.setLighting;
   tintaRosaRail=tintaRosaInterior.rail;
   mountExteriorElevator(structure,n);
  }
  if(mediosInterior){setMediosLighting=mediosInterior.setLighting;mountExteriorElevator(structure,n);}
  if(tedInterior){tedGlazing=tedInterior.glazing;tedReferenceFrame=tedInterior.referenceFrame;setTedLighting=tedInterior.setLighting;}
  // Exterior skeleton: slender charcoal uprights and full-height glass.
  for(const x of [-12.85,9.3,12.85])for(const z of [-8.8,8.8])box(frame,x,2.3,z,.14,4.5,.14,M.steel);
  for(const z of [-8.85,8.85])box(frame,0,4.45,z,26,.23,.2,M.steel);
  for(const x of [-12.85,12.85])box(frame,x,4.45,0,.2,.23,18,M.steel);
  mountFacadeGlass(facade,n===0);
  if(personalInterior||juridicoInterior)mountExteriorElevator(structure,n);
  // Entrance canopy belongs to exterior structure, not the isolated interior.
  if(n===0){
   // LARGE recessed glass entrance + thick dark canopy facing parking (REF).
   const canopyGlass=M.glass.clone();canopyGlass.color.set(0x0e1319);canopyGlass.opacity=.5;canopyGlass.transparent=true;canopyGlass.depthWrite=false;
   const doorGlass=M.glass.clone();doorGlass.color.set(0xffe8c8);doorGlass.opacity=.22;doorGlass.transparent=true;
   const lobbyGlow=new THREE.MeshStandardMaterial({color:0xffd9a0,emissive:0xff9a30,emissiveIntensity:3.6,roughness:.55,transparent:true,opacity:.9,depthWrite:false});
   // Thick projecting canopy (~8.4 wide × ~3.6 deep)
   box(structure,-8,3.95,10.8,8.6,.36,3.8,M.dark);
   box(structure,-8,3.78,10.8,8.1,.08,3.5,canopyGlass);
   // Warm downlights under canopy
   for(const x of [-11.2,-9.6,-8,-6.4,-4.8])box(structure,x,3.62,10.4,.65,.1,.65,ledWarm);
   for(const x of [-11.0,-4.95])box(structure,x,1.95,9.55,.16,3.9,.16,M.steel);
   // Recessed warm lobby behind doors
   box(structure,-8,1.95,8.45,7.2,3.8,.7,mat('lobby-dark',0x151a22,.5));
   box(structure,-8,3.55,8.35,6.8,.12,.35,lobbyGlow);
   box(structure,-8,2.0,8.2,6.5,3.2,.08,lobbyGlow);
   // Four tall glass door leaves + handles
   for(const x of [-10.55,-9.0,-7.0,-5.45]){box(facade,x,1.9,8.9,.1,3.7,.12,M.steel);box(facade,x,1.9,8.98,1.35,3.5,.04,doorGlass);box(facade,x+.45,1.7,9.02,.06,1.1,.05,M.dark);}
   box(facade,-8,3.8,8.92,7.0,.1,.12,M.steel);
   box(facade,-8,.12,8.95,7.0,.14,.4,M.stone);
   // Extra lobby point light (registered for dusk intensity)
   const lobbyPt=new THREE.PointLight(0xffb060,95,16,2);lobbyPt.position.set(-8,3.2,7.6);structure.add(lobbyPt);interiorLights.push(lobbyPt);
  }
  // Color accents remain on the inside of the front glass.
  if(personalInterior||juridicoInterior){
  for(let x=-11.3;x<12.8;x+=3.2){
   if(!(n===0&&x>-11.6&&x<-4.4)){
    const color=juridicoInterior?0x3eaf98:x<1?0xbbd49c:0xd8a5e3;
    const tint=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.14,depthWrite:false,toneMapped:false});
    const pane=new THREE.Mesh(new THREE.PlaneGeometry(3.0,3.6),tint);
    pane.position.set(x,2.5,8.72);pane.userData.windowGlow=true;pane.renderOrder=1;facade.add(pane);
   }
  }
  }
  // Keep the exterior ceiling wash within the occupied middle floor.
  if(juridicoInterior){
   const wash=new THREE.Group();wash.userData.ceilingWash=true;g.add(wash);ceilingWashes.push(wash);
   for(const z of [-6.0,-1.5,2.5,6.0])for(const x of [-8.5,-3.2,2.0,7.0])soffitWash(wash,x,4.05,z,4.6,2.2);
   for(const z of [-7,0,7])soffitWash(wash,0,4.12,z,23,.14);
  }
  // Reference interiors supply their chair anchors explicitly.
  const seats=[];
  g.updateMatrixWorld(true);
  if(tedInterior){
   const {chair,cushion}=tedInterior.seat;
   const id='5-seat-0';
   chair.userData.motionSeat=id;
   const point=g.worldToLocal(chair.getWorldPosition(new THREE.Vector3()));
   const seatTop=new THREE.Box3().setFromObject(cushion).max.y-g.getWorldPosition(new THREE.Vector3()).y;
   seats.push({id,position:[point.x,point.z],height:seatTop,angle:chair.rotation.y-Math.PI});
  }
  if(juridicoInterior)seats.push(...juridicoInterior.seats);
  if(personalInterior)seats.push(...personalInterior.seats);
  if(proyectosInterior)seats.push(...proyectosInterior.seats);
  if(mediosInterior)seats.push(...mediosInterior.seats);
  if(tintaRosaInterior)seats.push(...tintaRosaInterior.seats);
  // Lounge / café / waiting zones per floor (sofa + coffee areas from layout).
  const loungeByFloor={0:[-.45,.22],1:[-7.49,2.15],2:[2.42,6.55],4:[-1.75,6.65],5:[-.9,3.7]};
  const meetingByFloor={0:[4.9,-2.15],1:[3.62,-2.8],2:[3.25,-4.35],3:[1.50,1.35],4:[-5.3,-1.05],5:[-6.4,.6]};
  const obstacles=floorObstacles(g),occupied=[],assigned=[];
  for(const bot of bots.filter(b=>b.floor===n)){
   // A station and its nearby staging point are selected together so enclosed
   // rooms do not strand a character on the wrong side of a wall.
   let spot=null,assignedSeat=null;
   const candidates=seats.filter(s=>segmentClear(s.position,s.position,obstacles,BODY_RADIUS,s.id)).sort((a,b)=>Math.hypot(a.position[0]-positions[bot.id][0],a.position[1]-positions[bot.id][1])-Math.hypot(b.position[0]-positions[bot.id][0],b.position[1]-positions[bot.id][1]));
   if(juridicoInterior){
    spot=findAvatarSpot(positions[bot.id],obstacles,occupied);
    assignedSeat=`1-${bot.id}`;
   }
   if(personalInterior){
    spot=findAvatarSpot(positions[bot.id],obstacles,occupied);
    assignedSeat=`0-${bot.id}`;
   }
   if(proyectosInterior){
    spot=findAvatarSpot(positions[bot.id],obstacles,occupied);
    assignedSeat=`2-${bot.id}`;
   }
   if(mediosInterior){
    spot=findAvatarSpot(positions[bot.id],obstacles,occupied);
    assignedSeat=bot.id==='director'?'3-review':`3-${bot.id}`;
   }
   if(tintaRosaInterior){
    spot=findAvatarSpot(positions[bot.id],obstacles,occupied);
    assignedSeat=`4-${bot.id}`;
   }
   if(tedInterior && bot.id==='ted'){
    const home=positions.ted;
    if(segmentClear(home,home,obstacles,BODY_RADIUS))spot=[...home];
    if(spot){
     const seat=candidates.find(s=>planRoute(spot,s.position,obstacles,s.id));
     if(seat)assignedSeat=seat.id;
    }
   }
   for(const seat of spot?[]:candidates){
    if(assigned.some(s=>Math.hypot(s.position[0]-seat.position[0],s.position[1]-seat.position[1])<PERSONAL_SPACE))continue;
    for(let radius=1.5;radius<=3.6&&!spot;radius+=.3)for(let angle=0;angle<Math.PI*2&&!spot;angle+=Math.PI/12){
     const candidate=[seat.position[0]+Math.sin(angle)*radius,seat.position[1]+Math.cos(angle)*radius];
     if(!segmentClear(candidate,candidate,obstacles)||occupied.some(p=>Math.hypot(candidate[0]-p[0],candidate[1]-p[1])<PERSONAL_SPACE)||assigned.some(s=>Math.hypot(candidate[0]-s.position[0],candidate[1]-s.position[1])<PERSONAL_SPACE)||occupied.some(p=>Math.hypot(seat.position[0]-p[0],seat.position[1]-p[1])<PERSONAL_SPACE))continue;
     if(planRoute(candidate,seat.position,obstacles,seat.id)){spot=candidate;assignedSeat=seat.id;assigned.push(seat);}
    }
    if(spot)break;
   }
   if(!spot)spot=findAvatarSpot(positions[bot.id],obstacles,occupied);
   if(!spot){console.warn(`Sin posición segura para ${bot.id}`);continue;}
   occupied.push(spot);const[x,z]=spot,bg=group(g,x,z);bg.position.y=.3;bg.userData.bot=bot;
   const visual=new THREE.Group();bg.add(visual);sphere(visual,0,.45,0,.25,mat('loading',0x83929a));
   const label=new THREE.Object3D();label.position.y=1.7;visual.add(label);
   const selection=new THREE.Mesh(new THREE.RingGeometry(.7,.77,48),new THREE.MeshBasicMaterial({color:bot.color,side:THREE.DoubleSide}));selection.rotation.x=-Math.PI/2;selection.position.y=.015;selection.visible=false;bg.add(selection);
   movement.add({id:bot.id,floor:n,position:spot,obstacles,seats,assignedSeat,lounge:loungeByFloor[n]||null,meeting:meetingByFloor[n]||null});
   avatars.attach(bot,visual,label);botModels.push({group:bg,visual,base:.3,id:bot.id,floor:n,label,selection,deskAnchor:tedInterior?.seat.deskAnchor});
  }
  tedInterior?.batch();

 }
 const roof=new THREE.Group();roof.userData.floorId=floors.length-1;roof.position.y=floors.length*4.6;scene.add(roof);// Continuous graphite roof interrupted by three true glazed skylights, as in the approved concept.
 box(roof,0,0,-2.3,26.4,.22,13.8,M.steel);box(roof,0,.15,-2.3,25.8,.1,13.6,mat('roof',0x717874,.65));
 box(roof,0,0,8.3,26.4,.22,1.8,M.steel);
 for(const x of [-12.1,-4,4,12.1])box(roof,x,0,6,2.2,.22,3,M.steel);
 for(const x of [-8,0,8]){box(roof,x,.02,6,5.8,.035,2.8,M.glass);for(const z of [4.5,7.5])box(roof,x,.1,z,6.2,.12,.1,M.steel);for(const dx of [-3,0,3])box(roof,x+dx,.1,6,.08,.12,3,M.steel);}
 for(const x of [-12.8,12.8])box(roof,x,.25,0,.16,.35,17.2,M.steel);for(const z of [-8.8])box(roof,0,.25,z,25.5,.35,.16,M.steel); // rear only — front parapet is the crown
 // Minimal rooftop gear, low + rearward so parapet hides it from street/front.
 for(let i=0;i<3;i++)for(let j=0;j<2;j++){box(roof,-7+i*2.2,.18,-6.2+j*2.0,1.8,.06,1.7,mat('solar',0x263e58,.25,.6));}
 box(roof,6.5,.22,-6.0,1.5,.4,1.6,mat('hvac',0x9eaaa4,.45,.4));cyl(roof,6.5,.48,-6.0,.35,.05,M.steel);
 // Integrated parapet crown — same outer footprint as facade glass (z=8.9 / x=±12.9).
 // Sits ON the roof slab as the building's own parapet; no floating overhang box.
 const fasciaMat=mat('fascia-black',0x050607,.4,.14);
 const parapetH=2.28; // f1t: era 1.95 (+0.33, +16.9%) para aire arriba/abajo del letrero, sin destapar equipos
 // Front: outer face EXACTLY at glass plane z=8.9; depth inward only (~0.36)
 box(roof,0,parapetH/2,8.9-0.18,25.8,parapetH,.36,fasciaMat);
 // Coping flush with outer face (very slight top lip, not overhanging mass)
 box(roof,0,parapetH+.06,8.9-0.22,25.9,.12,.44,fasciaMat);
 // Dark slab edge under parapet — reads as top-floor plate meeting crown
 box(roof,0,.06,8.72,25.8,.12,.55,fasciaMat);
 // Side parapets flush with side glass planes x=±12.9
 box(roof,-12.9+0.18,parapetH/2,0,.36,parapetH,17.6,fasciaMat);
 box(roof,12.9-0.18,parapetH/2,0,.36,parapetH,17.6,fasciaMat);
 box(roof,-12.9+0.22,parapetH+.06,0,.44,.12,17.7,fasciaMat);
 box(roof,12.9-0.22,parapetH+.06,0,.44,.12,17.7,fasciaMat);
 // Vertical mullions continue from facade UP into parapet (column continuity)
 for(let x=-11.3;x<12.8;x+=3.2)box(roof,x-1.6,parapetH/2,8.9-.04,.07,parapetH+.08,.1,M.steel);
 // f1t: letrero «SJ | San Junipero» + neón violeta (aprobado en capturas 137–139).
 // Sustituye el LED dorado. Núcleo casi blanco-lila, halo que se derrama un poco
 // sobre el vidrio. Sin bloom de postproceso ni luces puntuales.
 const neonCore=new THREE.MeshBasicMaterial({color:0xfff8ff,toneMapped:false});
 const neonInner=new THREE.MeshBasicMaterial({color:0xf6e4ff,toneMapped:false,transparent:true,opacity:.96,depthWrite:false});
 const neonGlow=new THREE.MeshBasicMaterial({color:0xea78ff,toneMapped:false,transparent:true,opacity:.94,depthWrite:false});
 const neonHalo=new THREE.MeshBasicMaterial({color:0xcc55ff,toneMapped:false,transparent:true,opacity:.58,depthWrite:false});
 const neonSpill=new THREE.MeshBasicMaterial({color:0xd468ff,toneMapped:false,transparent:true,opacity:.38,depthWrite:false});
 box(roof,0,-0.12,8.9+.20,25.5,.32,.24,neonSpill);
 box(roof,0,.07,8.9+.15,25.78,.34,.36,neonHalo);
 box(roof,0,.055,8.9+.10,25.7,.22,.24,neonGlow);
 box(roof,0,.05,8.9+.07,25.62,.14,.14,neonInner);
 box(roof,0,.045,8.9+.05,25.55,.08,.08,neonCore);
 box(roof,-12.9-.20,-0.12,0,.24,.32,17.25,neonSpill);
 box(roof,-12.9-.15,.07,0,.36,.34,17.38,neonHalo);
 box(roof,-12.9-.10,.055,0,.24,.22,17.3,neonGlow);
 box(roof,-12.9-.07,.05,0,.14,.14,17.2,neonInner);
 box(roof,-12.9-.05,.045,0,.08,.08,17.16,neonCore);
 box(roof,12.9+.20,-0.12,0,.24,.32,17.25,neonSpill);
 box(roof,12.9+.15,.07,0,.36,.34,17.38,neonHalo);
 box(roof,12.9+.10,.055,0,.24,.22,17.3,neonGlow);
 box(roof,12.9+.07,.05,0,.14,.14,17.2,neonInner);
 box(roof,12.9+.05,.045,0,.08,.08,17.16,neonCore);
 const crownNeon={core:neonCore,inner:neonInner,glow:neonGlow,halo:neonHalo,spill:neonSpill};
 let crownSignTex=null,crownSignPaint=null,crownIsNight=true;
 const CROWN_FONT='SJSignSerif, "Playfair Display", Georgia, "Times New Roman", serif';
 const SIGN_PLANE_W=24.8, SIGN_PLANE_H=parapetH*0.96;
 const SIGN_TEX_MAX_W=Math.min(4096,renderer.capabilities?.maxTextureSize||4096); // f1u: 4096 cabe en la mayoría de celulares (MAX_TEXTURE_SIZE); se respeta la proporción del plano
 function paintCrownSign(ctx,W,H,isNight){
  ctx.clearRect(0,0,W,H);
  const sj='SJ', name='San Junipero';
  ctx.textAlign='left';
  ctx.textBaseline='alphabetic';
  if(ctx.letterSpacing!==undefined)ctx.letterSpacing='0px';
  const probe=200;
  ctx.font='500 '+probe+'px '+CROWN_FONT;
  const mS=ctx.measureText?.('S')||{}, mJ=ctx.measureText?.('J')||{}, mP=ctx.measureText?.('p')||{};
  const capRatio=(mS.actualBoundingBoxAscent||probe*0.70)/probe;
  const descRatio=Math.max(mJ.actualBoundingBoxDescent||0,mP.actualBoundingBoxDescent||0,probe*0.26)/probe;
  const capWorld=1.95*0.96*0.60*1.12;
  const capPx=(capWorld/SIGN_PLANE_H)*H;
  const size=Math.round(capPx/capRatio);
  ctx.font='500 '+size+'px '+CROWN_FONT;
  const cap=size*capRatio, desc=size*descRatio, glyph=cap+desc;
  const left=Math.round(W*0.17);
  const gap=size*0.40, barW=Math.max(6,size*0.028);
  const sjW=(ctx.measureText?.(sj)||{}).width||size*1.4;
  const neonReserve=Math.round(H*0.09);
  const signTop=parapetH/2+.02+SIGN_PLANE_H/2;
  const copingTop=parapetH+.06+.06;
  const extraTop=Math.max(0,copingTop-signTop);
  const copePx=Math.round(H*(extraTop/SIGN_PLANE_H));
  const rest=H-glyph-neonReserve;
  const air=Math.max(0,Math.round((rest-copePx)/2));
  const glyphTop=air;
  const baseline=Math.round(glyphTop+cap);
  const barX=left+sjW+gap;
  const barTop=baseline-cap*0.98, barH=cap*0.96;
  const nameX=barX+barW+gap;
  const blurK=H/1024;
  const glow=(color,blur,fn)=>{ctx.save();ctx.shadowColor=color;ctx.shadowBlur=blur*blurK;fn();ctx.restore();fn();};
  ctx.fillStyle=isNight?'#c45cff':'#b080d4';
  glow(isNight?'rgba(200,40,255,.95)':'rgba(150,60,200,.42)',isNight?42:16,()=>ctx.fillText(sj,left,baseline));
  ctx.fillStyle=isNight?'#e2a8ff':'#d0b0e8';
  ctx.fillText(sj,left,baseline);
  ctx.fillStyle=isNight?'#f7f9ff':'#eef2f8';
  glow(isNight?'rgba(230,240,255,.55)':'rgba(220,230,245,.28)',isNight?18:8,()=>ctx.fillRect(barX,barTop,barW,barH));
  ctx.fillRect(barX,barTop,barW,barH);
  ctx.fillStyle=isNight?'#f3f6ff':'#eef2f8';
  glow(isNight?'rgba(200,216,255,.62)':'rgba(190,205,230,.32)',isNight?28:12,()=>ctx.fillText(name,nameX,baseline));
  ctx.fillStyle=isNight?'#f8fbff':'#f5f7fb';
  ctx.fillText(name,nameX,baseline);
 }
 const CROWN_LETTERS=true;
 if(CROWN_LETTERS)(function(){
  let H=1024, W=Math.max(2048,Math.round(H*(SIGN_PLANE_W/SIGN_PLANE_H)));
  if(W>SIGN_TEX_MAX_W){W=SIGN_TEX_MAX_W;H=Math.max(256,Math.round(W*(SIGN_PLANE_H/SIGN_PLANE_W)));}
  const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
  paintCrownSign(ctx,W,H,true);
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  const phone=typeof matchMedia==='function'&&matchMedia('(max-width:760px)').matches;
  tex.anisotropy=Math.min(phone?4:8,renderer.capabilities?.getMaxAnisotropy?.()||1);
  tex.generateMipmaps=true;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.needsUpdate=true;
  const sign=new THREE.Mesh(
    new THREE.PlaneGeometry(SIGN_PLANE_W,SIGN_PLANE_H),
    new THREE.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false,color:0xffffff})
  );
  // Solo la cara frontal de la fascia (no techo ni costados).
  sign.position.set(0,parapetH/2+.02,8.9+.06);roof.add(sign);
  crownSignTex=tex;
  crownSignPaint=(isNight)=>{paintCrownSign(ctx,W,H,!!isNight);tex.needsUpdate=true;};
  let fontPaintTo=0;
  const applyFont=()=>{ // varios avisos de FontFace; un solo repintado
   if(typeof crownSignPaint!=='function')return;
   if(fontPaintTo)clearTimeout(fontPaintTo);
   fontPaintTo=setTimeout(()=>{fontPaintTo=0;crownSignPaint(crownIsNight);},0);
  };
  try{
   if(typeof FontFace!=='undefined'){
    const face=new FontFace('SJSignSerif','url(./fonts/PlayfairDisplay-VariableFont_wght.ttf)',{weight:'100 900',style:'normal',display:'swap'});
    face.load().then(f=>{document.fonts.add(f);applyFont();}).catch(()=>{});
   }
   document.fonts?.ready?.then?.(applyFont);
   document.fonts?.load?.('500 512px '+CROWN_FONT)?.then?.(applyFont);
  }catch{}
 })();
 function applyCrownLighting(isNight){
  const night=!!isNight;
  neonCore.color.set(night?0xfff8ff:0xf0e8f6);
  neonInner.color.set(night?0xf6e4ff:0xe4cef2);
  neonInner.opacity=night?.96:.40;
  neonGlow.color.set(night?0xea78ff:0xb068d8);
  neonGlow.opacity=night?.94:.36;
  neonHalo.color.set(night?0xcc55ff:0x8a50c0);
  neonHalo.opacity=night?.58:.22;
  neonSpill.color.set(night?0xd468ff:0xa060c8);
  neonSpill.opacity=night?.38:.10;
  // Solo se repinta el lienzo al cambiar día/noche. El tween de luz llama esto cada frame.
  if(night!==crownIsNight && typeof crownSignPaint==='function')crownSignPaint(night);
  crownIsNight=night;
 }
 // Si el celular pierde el contexto WebGL (memoria), pedimos restauración y reenviamos la textura.
 try{
  const glCanvas=renderer.domElement;
  glCanvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();try{console.warn('[atelier] WebGL context lost');}catch{}});
  glCanvas.addEventListener('webglcontextrestored',()=>{
   try{
    if(crownSignTex)crownSignTex.needsUpdate=true;
    if(typeof crownSignPaint==='function')crownSignPaint(crownIsNight);
    if(typeof applyCrownLighting==='function')applyCrownLighting(crownIsNight);
    renderer.resetGLState?.();
    invalidateShadows();
   }catch(err){try{console.warn('[atelier] WebGL restore failed',err);}catch{}}
  });
 }catch{}
batch(site);const skipBatch=new Set([...facades,...structures]);frames.forEach(f=>skipBatch.add(f));floorGroups.forEach(g=>batch(g,skipBatch));facades.forEach(g=>batch(g));structures.forEach(g=>batch(g));frames.forEach(g=>batch(g));batch(roof);
 let walls=true;let floor=-1,mode='exterior',selected=null,animateBots=false;const target=new THREE.Vector3(0,7,0),desired=camera.position.clone();let moving=false;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const VIEW_ANIM_MS=1050;
 const INITIAL_TED_ZOOM=1.35;
 let initialTedView=false;
 function easeInOutCubic(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
 let camTween=null,floorTween=null,lightTween=null;
 function startCamTween(toPos,toTarget,dur=VIEW_ANIM_MS){
  if(reduced){camera.position.copy(toPos);controls.target.copy(toTarget);camera.lookAt(toTarget);updateControls();camTween=null;moving=false;return;}
  camTween={t0:performance.now(),dur,fromPos:camera.position.clone(),toPos:toPos.clone(),fromTarget:controls.target.clone(),toTarget:toTarget.clone()};
  moving=true;
 }
 function startFloorTween(){
  const to=floorGroups.map((_,i)=>floorPose(i,mode,floor>=0));
  if(reduced){floorGroups.forEach((g,i)=>{g.position.set(to[i].x,to[i].y,to[i].z);});floorTween=null;return;}
  floorTween={t0:performance.now(),dur:VIEW_ANIM_MS,from:floorGroups.map(g=>({x:g.position.x,y:g.position.y,z:g.position.z})),to};
 }
 function hexOf(c){return '#'+c.getHexString();}
 function lerpHex(a,b,t){const pa=parseInt(String(a).replace('#',''),16),pb=parseInt(String(b).replace('#',''),16);const ar=(pa>>16)&255,ag=(pa>>8)&255,ab=pa&255,br=(pb>>16)&255,bg=(pb>>8)&255,bb=pb&255;const r=Math.round(ar+(br-ar)*t),g=Math.round(ag+(bg-ag)*t),bl=Math.round(ab+(bb-ab)*t);return '#'+((1<<24)+(r<<16)+(g<<8)+bl).toString(16).slice(1);}
 const daylightBackground=new THREE.Color(0xb8c4d2);
 function captureLight(){return {background:hexOf(daylightBackground),sunColor:hexOf(sun.color),ambientSky:hexOf(ambient.color),sun:sun.intensity,ambient:ambient.intensity,fill:fill.intensity,environment:scene.environmentIntensity??.25,chibiIntensity,exposure:renderer.toneMappingExposure,interior:interiorLights[0]?.intensity??28,isNight:document.documentElement?.dataset?.theme==='night'};}
 function fitCamera({animate=false}={}){
  const tedView=floor===5,orthographic=floor>=0||(floor<0&&mode==='spread'),aspect=container.clientWidth/container.clientHeight;
  controls.maxDistance=tedView?BOCETO_DIST_MAX:700;
  if(orthographic!==Boolean(camera.isOrthographicCamera)){const previous=camera;camera=orthographic?new THREE.OrthographicCamera(-1,1,1,-1,.1,1200):new THREE.PerspectiveCamera(35,aspect,.1,1200);camera.position.copy(previous.position);controls.object=camera;controls.minZoom=.35;controls.maxZoom=8;}
  camera.aspect=aspect;
  const fit=orthographic?fitOrthographic(viewVolumes(mode,floor),aspect,container.clientHeight,viewDirection(mode,floor)):fitVolumes(viewVolumes(mode,floor),aspect,container.clientHeight,35,viewDirection(mode,floor));
  if(orthographic&&mode==='spread'&&floor<0){
    // Mobile controls sit below the renderer. Desktop controls still overlay it.
    const chrome=container.getBoundingClientRect().bottom-
      (container.querySelector('#vista-toolbar')?.getBoundingClientRect().top ?? Infinity);
    if(chrome>0)applyBottomChromePad(fit,viewDirection(mode,floor),Math.min(.28,chrome/container.clientHeight));
  }
  if(tedView){
    const axis=fit.position.clone().sub(fit.center).setLength(82);
    fit.position.copy(fit.center).add(axis);
  }
  if(orthographic){
    camera.top=fit.halfHeight;camera.bottom=-fit.halfHeight;camera.left=-fit.halfHeight*aspect;camera.right=fit.halfHeight*aspect;
    const closeTed=initialTedView&&tedView&&matchMedia('(max-width:760px) and (orientation: portrait)').matches;
    camera.zoom=closeTed?INITIAL_TED_ZOOM:1;
    if(closeTed){
      const canvas=container.getBoundingClientRect();
      const headerBottom=document.querySelector('.chrome-top')?.getBoundingClientRect().bottom??canvas.top;
      const toolbarTop=document.querySelector('#vista-toolbar')?.getBoundingClientRect().top??canvas.bottom;
      const floorsTop=document.querySelector('#floors')?.getBoundingClientRect().top??canvas.bottom;
      const visibleTop=Math.max(canvas.top,headerBottom);
      const visibleBottom=Math.min(canvas.bottom,toolbarTop,floorsTop);
      if(visibleBottom>visibleTop&&canvas.height>0){
        const offset=(visibleTop+visibleBottom-canvas.top-canvas.bottom)*fit.halfHeight/(canvas.height*camera.zoom);
        const forward=fit.position.clone().sub(fit.center).normalize();
        const right=new THREE.Vector3().crossVectors(camera.up,forward).normalize();
        const up=new THREE.Vector3().crossVectors(forward,right);
        fit.center.addScaledVector(up,offset);
        fit.position.addScaledVector(up,offset);
      }
    }
  }
  camera.updateProjectionMatrix();target.copy(fit.center);desired.copy(fit.position);
  if(BOCETO_ENFOQUE&&floor<0&&mode==='exterior'&&!camera.isOrthographicCamera){const dv=desired.clone().sub(target);dv.setLength(BOCETO_DIST_INICIAL);desired.copy(target).add(dv);}
  if(!animate||reduced){
   const damping=controls.enableDamping;controls.enableDamping=false;
   controls.target.copy(target);camera.position.copy(desired);camera.lookAt(target);updateControls();
   controls.enableDamping=damping;camTween=null;moving=false;
  }else{
   startCamTween(desired,target,VIEW_ANIM_MS);
  }
 }
 function isStackOverview(){return mode==='stacked'&&floor<0;}
function syncStackControls(){const stacked=isStackOverview();controls.enableRotate=!stacked;controls.enablePan=!stacked;controls.enableZoom=true;controls.screenSpacePanning=true;controls.touches=floor>=0?{ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_ROTATE}:{ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};}

 let floorLabels=null;
 let painting=false;
 function paintNow(){
  // s9e: also move floor labels here. flushView used to update 3D+pins but
  // leave labels stale when rAF is paused during a touch.
  if(painting)return;
  painting=true;
  try{
   floorLabels?.update(projectFloorLabels(),labelPins());
   if(entorno&&scene.fog){const f=fogFor(camera.position.distanceTo(controls.target),{visible:entorno.group.visible,fogNear:entorno.fogNear,fogFar:entorno.fogFar});if(scene.background?.isColor)scene.fog.color.copy(scene.background);scene.fog.near=f.near;scene.fog.far=f.far;}
   if(entorno?.group.visible)entorno.occlusion?.update(camera);
   const dynamicShadows=fluidWas||animateBots||Boolean(floorTween);
   if(sun.shadow.autoUpdate&&!dynamicShadows)invalidateShadows();
   sun.shadow.autoUpdate=dynamicShadows;
   renderer.render(scene,camera);
   try{globalThis.__renderInfo={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}catch{}
   globalThis.__atelierAfterRender?.();
  }finally{painting=false;}
 }
 function flushView(){
  // Paint pins in the same turn as a camera/view change so they never sit one frame behind (t369u / t375u).
  updateControls();
  paintNow();
 }

function syncFrames(){
 const on=floorFramesVisible({floor,mode,walls});frames.forEach(g=>g.visible=on);
 if(tedReferenceFrame)tedReferenceFrame.visible=floor===5;
 if(tedGlazing)tedGlazing.visible=walls&&floor===5;
 if(personalPendants)personalPendants.visible=floor===0;
 if(juridicoRail)juridicoRail.visible=floor===1||(floor<0&&mode!=='exterior');
 if(personalRail)personalRail.visible=floor===0||(floor<0&&mode!=='exterior');
 if(proyectosRail)proyectosRail.visible=floor===2||(floor<0&&mode!=='exterior');
 if(tintaRosaRail)tintaRosaRail.visible=floor===4||(floor<0&&mode!=='exterior');
}
function setView(f=-1,{animate=true,initial=false}={}){floor=f;initialTedView=initial&&f===5;structures.forEach(g=>g.visible=f<0);facades.forEach(g=>g.visible=walls&&f<0);syncFrames();floorGroups.forEach((g,i)=>g.visible=f<0||i===f);{const st=f<0&&mode==='stacked',sp=f<0&&mode==='spread',sc=sun.shadow.camera,dy=st?34:0;sun.position.set(-18,30+dy,23);sun.target.position.set(0,dy,0);sun.target.updateMatrixWorld();const envOn=!!entorno&&f<0&&mode==='exterior';Object.assign(sc,st?{left:-60,right:60,top:62,bottom:-56,far:170}:sp?{left:-50,right:50,top:52,bottom:-48,far:140}:envOn?shadowBoxFor({entorno:true}):{left:-34,right:34,top:35,bottom:-30,far:100});sc.updateProjectionMatrix();}roof.visible=f<0&&mode==='exterior';site.visible=f<0&&mode==='exterior';if(entorno)entorno.group.visible=entornoVisibleFor(f,mode);syncCeilingWash();stackVy=0;syncStackControls();startFloorTween();fitCamera({animate});invalidateShadows();aplicarFondoEscena(daylightBackground);if(animate!==false)flushView();}
 function setMode(next){if(!VIEW_MODES.includes(next))throw new RangeError('Vista desconocida');mode=next;setView(-1,{animate:true});}
 function setNight(v){
  // Noche = deep night; off = dusk/blue-hour (fachada REF), not bright noon.
  applyLighting(v
   ?{...LIGHTING.night,sunColor:'#9bb7ff',ambientSky:'#7194c4',isNight:true}
   :{...LIGHTING.dusk,background:0xb8c4d2,sunColor:'#ff9a6a',ambientSky:'#8fa3b8',sun:.22,ambient:.42,fill:.35,environment:.1,exposure:1.05,interior:110,isNight:false});
 }
 function aplicarFondoEscena(background){
  /* f1m: el mismo color va al fondo, a la niebla y al clearColor (alpha 1).
     En algunos Android el canvas es transparente (alpha:true) y, si scene.background
     no pinta, Separación amplia y Plantas mostraban el lavado claro del CSS. */
  if(background!==daylightBackground)daylightBackground.set(background??LIGHTING.day.background);
  const color=floor===5?new THREE.Color(0x231c2b):daylightBackground.clone();
  scene.background=color;
  if(typeof renderer.setClearColor==='function')renderer.setClearColor(color,1);
  if(scene.fog&&scene.fog.color&&typeof scene.fog.color.copy==='function')scene.fog.color.copy(color);
  return color;
 }
 function applyLighting(p={}){
  const bg=p.background;
  aplicarFondoEscena(typeof bg==='string'||typeof bg==='number'?bg:bg??LIGHTING.day.background);
  if(p.sunColor)sun.color.set(p.sunColor); else sun.color.set(p.isNight?0x9bb7ff:0xffc78e);
  sun.intensity=p.sun??LIGHTING.day.sun;
  ambient.intensity=p.ambient??LIGHTING.day.ambient;
  if(p.ambientSky)ambient.color.set(p.ambientSky); else ambient.color.set(p.isNight?0x7194c4:0xd7e0e7);
  fill.intensity=p.fill??LIGHTING.day.fill;
  scene.environmentIntensity=p.environment??(p.isNight?LIGHTING.night.environment:LIGHTING.day.environment);
  chibiIntensity=p.chibiIntensity??(p.isNight ? .65 : .25);
  setChibiEnvironment(chibiIntensity);
  renderer.toneMappingExposure=p.exposure??LIGHTING.day.exposure;
  let ii=p.interior??(p.isNight?LIGHTING.night.interior:LIGHTING.day.interior);
  if(ii<5)ii*=65; // legacy daylight multipliers → absolute PointLight intensity
  interiorLights.forEach(l=>l.intensity=ii);
  setJuridicoLighting?.({sun:sun.intensity,ambient:ambient.intensity,exposure:renderer.toneMappingExposure});
  setPersonalLighting?.({sun:sun.intensity,ambient:ambient.intensity,exposure:renderer.toneMappingExposure});
  setProyectosLighting?.({sun:sun.intensity,ambient:ambient.intensity,exposure:renderer.toneMappingExposure});
  setMediosLighting?.({sun:sun.intensity,ambient:ambient.intensity,exposure:renderer.toneMappingExposure});
  setTintaRosaLighting?.({sun:sun.intensity,ambient:ambient.intensity,exposure:renderer.toneMappingExposure});
  setTedLighting?.({sun:sun.intensity,ambient:ambient.intensity,fill:fill.intensity,
   environment:scene.environmentIntensity,exposure:renderer.toneMappingExposure});
  try{if(globalThis.document?.documentElement)document.documentElement.dataset.theme=p.isNight?'night':'day';}catch{}
  try{entorno?.setNight?.(!!p.isNight);}catch{}
  try{applyCrownLighting?.(!!p.isNight);}catch{}
 }
 function setLighting(p){
  const dest=p||LIGHTING.day;
  if(reduced){applyLighting(dest);lightTween=null;return;}
  const from=captureLight();
  applyLighting(dest); // snap values into dest fields, then we tween from 'from'
  const to=captureLight();
  to.isNight=!!dest.isNight;
  // restore from, then animate to
  applyLighting(from);
  lightTween={t0:performance.now(),dur:900,from,to};
 }

 function setStatuses(records=[]){
  const entries=Array.isArray(records)?records:(records.bots??[]);
  const mode=Array.isArray(records)?undefined:records.mode;
  if(mode==='demo'){animateBots=true;if(!movement.isDemo)movement.setDemo(true);movement.setLive(false);movement.setStatuses(entries);}
  else if(mode==='live'){animateBots=true;if(!movement.isLive)movement.setLive(true);movement.setStatuses(entries);}
  else{animateBots=false;movement.setLive(false);movement.setDemo(false);movement.setUnknown();}
 }
 const setChibiEnvironment=bindChibiEnvironment(botModels.map(b=>b.visual),scene.environment);
 let chibiIntensity;
 const deskProps=attachDeskProps(botModels);
 let deskPropsVisible;
 // Default = dusk/blue-hour to match fachada REF (cool sky, warm interiors). Noche = deeper night.
 applyLighting({...LIGHTING.dusk,background:0xb8c4d2,sunColor:'#ff9a6a',ambientSky:'#8fa3b8',sun:.22,ambient:.42,fill:.35,environment:.1,exposure:1.05,interior:110,isNight:false});

 let lastFrame=performance.now()/1000,fpsFrames=0,fpsLast=performance.now(),fpsValue=0;
 let stackVy=0,stackDrag=null,stackTouches=0,lastInputAt=-1e9,lastUiRender=-1e9;
 if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){
  const markInput=e=>{const t=e&&e.target;if(t===renderer.domElement)return;lastInputAt=performance.now();};
  document.addEventListener('pointerdown',markInput,{capture:true,passive:true});
  document.addEventListener('pointerup',markInput,{capture:true,passive:true});
  document.addEventListener('touchend',markInput,{capture:true,passive:true});
 }
 function uiBusy(){
  if(typeof document==='undefined')return false;
  if(lastInputAt>0&&performance.now()-lastInputAt<220)return true;
  const b=document.body;
  if(b&&(b.classList.contains('equipo-abierto')||b.classList.contains('sheet-open')))return true;
  try{return !!document.querySelector('dialog[open],#mas-panel.open,#paneles-sheet.open,.proy-sheet.open');}catch{return false;}
 }
 let userDragging=false;
 function panelOpenNow(){if(typeof document==='undefined')return false;const b=document.body;if(b&&(b.classList.contains('equipo-abierto')||b.classList.contains('sheet-open')))return true;try{return !!document.querySelector('dialog[open],#mas-panel.open,#paneles-sheet.open,.proy-sheet.open');}catch{return false;}}
 function stackWorldFromDy(dy){
  const h=renderer.domElement.clientHeight||1;
  const dist=camera.position.distanceTo(controls.target);
  const visH=camera.isOrthographicCamera?(Math.abs(camera.top-camera.bottom)/Math.max(camera.zoom,.001)):2*Math.tan((camera.fov*Math.PI/180)/2)*dist;
  return (dy/h)*visH;
 }
 function applyStackDeltaY(dWorld,flush=false){
  if(!isStackOverview())return 0;
  const {min,max}=stackedTargetYRange();
  const next=Math.min(max,Math.max(min,controls.target.y+dWorld));
  const d=next-controls.target.y;
  camera.position.y+=d;
  controls.target.y=next;
  if(flush)flushView();
  return d;
 }
 function stepStackInertia(dt){
  if(!isStackOverview()||stackDrag||Math.abs(stackVy)<0.02){if(Math.abs(stackVy)<0.02)stackVy=0;return;}
  applyStackDeltaY(stackVy*dt);
  stackVy*=Math.pow(0.045,Math.min(Math.max(dt,0),0.05)*20);
  const {min,max}=stackedTargetYRange();
  if(controls.target.y<=min+1e-3||controls.target.y>=max-1e-3)stackVy=0;
 }
 function labelPins(){if(!floorLabelsShownFor(mode,floor)||typeof document==='undefined'||!document.body)return [];try{return projectBots().filter(i=>!i.hidden);}catch{return [];}}
 function projectFloorLabels(){
  const show=floorLabelsShownFor(mode,floor);
  const canvas=renderer.domElement;
  if(!show||typeof canvas.getBoundingClientRect!=='function'||typeof container.getBoundingClientRect!=='function'){
    return floors.map(()=>({visible:false}));
  }
  const rect=canvas.getBoundingClientRect();
  const crect=container.getBoundingClientRect();
  const tmp=new THREE.Vector3();
  return floors.map((_,i)=>{
   const g=floorGroups[i];
   if(!show||!g||!g.visible)return {visible:false};
   // s19 (Rob t436u): every name sits on the same spot — the front-left corner of its slab.
   tmp.set(FLOOR_LABEL_ANCHOR.x,FLOOR_LABEL_ANCHOR.y,FLOOR_LABEL_ANCHOR.z);
   g.localToWorld(tmp);
   tmp.project(camera);
   if(!Number.isFinite(tmp.x)||tmp.z>1||tmp.z<-1)return {visible:false};
   const x=(tmp.x*0.5+0.5)*rect.width+(rect.left-crect.left);
   const y=(-tmp.y*0.5+0.5)*rect.height+(rect.top-crect.top);
   if(y<-48||y>rect.height+48||x<-80||x>rect.width+120)return {visible:false,x,y};
   return {visible:true,x,y};
  });
 }
 // fluidez (Rob t537u): en celular, Separación amplia y Plantas (sin piso abierto) bajan la carga SIN cambiar cómo se ven en reposo.
 //  1) La caja de sombras se reutiliza: solo se repinta al cambiar la vista, durante el movimiento de pisos y ~4 veces por segundo si hay avatares caminando.
 //  2) Mientras el dedo mueve la vista (y 250 ms después) se dibuja a resolución 1.0; en reposo vuelve a la de siempre.
 //  3) Los avatares se quedan quietos mientras se mueve la vista; en reposo el dibujo va a 30 fps como mucho y, sin avatares animados, solo si algo cambió (o cada 700 ms).
 let fluidWas=false,fluidMoving=false,fluidDirty=true,fluidActiveAt=-1e9,fluidLast=0,fluidBeat=0,fluidShadowAt=0,fluidSkipDt=0,fluidSig='',fluidView='';
function tick(){
  requestAnimationFrame(tick);
  const nowMsTick=performance.now();
  const t=nowMsTick/1000,dt=t-lastFrame;lastFrame=t;
  if(document.hidden)return;
  if(entornoWatch&&entorno?.group.visible&&entornoWatch(dt*1000)){entorno.setLowPower();invalidateShadows();}
  // C7 kept: throttle while a panel is open or right after a UI tap — except during a running view transition (C45) or while the finger is moving the 3D behind a non-modal sheet (Rob t300).
 const busy=uiBusy()&&!userDragging&&!stackDrag&&!((camTween||floorTween||moving)&&!panelOpenNow());
  let step=Math.min(Math.max(0,dt),0.05);
  stepStackInertia(step);
  if(floorTween){const u=Math.min(1,(nowMsTick-floorTween.t0)/floorTween.dur),k=reduced?1:easeInOutCubic(u);floorGroups.forEach((g,i)=>{const a=floorTween.from[i],b=floorTween.to[i];g.position.set(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,a.z+(b.z-a.z)*k);});if(u>=1)floorTween=null;}
  if(camTween){const u=Math.min(1,(nowMsTick-camTween.t0)/camTween.dur),k=reduced?1:easeInOutCubic(u);camera.position.lerpVectors(camTween.fromPos,camTween.toPos,k);controls.target.lerpVectors(camTween.fromTarget,camTween.toTarget,k);camera.lookAt(controls.target);if(u>=1){camTween=null;moving=false;}}
  else if(moving){camera.position.lerp(desired,reduced?1:.12);controls.target.lerp(target,reduced?1:.12);if(camera.position.distanceTo(desired)<.05)moving=false;}
  if(lightTween){const u=Math.min(1,(nowMsTick-lightTween.t0)/lightTween.dur),k=reduced?1:easeInOutCubic(u);const a=lightTween.from,b=lightTween.to;applyLighting({background:lerpHex(a.background,b.background,k),sunColor:lerpHex(a.sunColor,b.sunColor,k),ambientSky:lerpHex(a.ambientSky,b.ambientSky,k),sun:a.sun+(b.sun-a.sun)*k,ambient:a.ambient+(b.ambient-a.ambient)*k,fill:a.fill+(b.fill-a.fill)*k,environment:a.environment+(b.environment-a.environment)*k,chibiIntensity:THREE.MathUtils.lerp(a.chibiIntensity,b.chibiIntensity,k),exposure:a.exposure+(b.exposure-a.exposure)*k,interior:a.interior+(b.interior-a.interior)*k,isNight:k>.5?b.isNight:a.isNight});if(u>=1)lightTween=null;}
  const fluidNow=phone&&floor<0&&(mode==='stacked'||mode==='spread');
  if(fluidNow!==fluidWas){fluidWas=fluidNow;fluidDirty=true;if(!fluidNow){renderer.shadowMap.autoUpdate=true;setPR(PR_REST);fluidMoving=false;fluidSkipDt=0;}}
  if(fluidNow){
   const act=!!(floorTween||camTween||moving||lightTween||userDragging||stackDrag||Math.abs(stackVy)>=0.02||stackTouches>0);
   if(act)fluidActiveAt=nowMsTick;
   const mv=act||nowMsTick-fluidActiveAt<250;
   if(fluidMoving&&!mv)fluidDirty=true;
   fluidMoving=mv;
   const vs=mode+'|'+floor+'|'+walls;if(vs!==fluidView){fluidView=vs;fluidDirty=true;}
   setPR(mv?PR_MOVE:PR_REST);
   renderer.shadowMap.autoUpdate=false;
   if(!act&&nowMsTick-fluidLast<33){fluidSkipDt+=step;return;}
   const sig=[camera.position.x,camera.position.y,camera.position.z,controls.target.x,controls.target.y,controls.target.z,camera.zoom||0,camera.aspect||0,renderer.domElement.width,selected||'',floor,mode,walls].map(v=>typeof v==='number'?v.toFixed(3):v).join('|');
   if(!act&&!animateBots&&!fluidDirty&&sig===fluidSig&&nowMsTick-fluidBeat<700){fluidSkipDt+=step;return;}
   fluidLast=nowMsTick;fluidBeat=nowMsTick;fluidSig=sig;
   step=Math.min(step+fluidSkipDt,0.1);fluidSkipDt=0;
   if(fluidDirty||((floorTween||(!mv&&animateBots&&!busy))&&nowMsTick-fluidShadowAt>(floorTween?120:260))){renderer.shadowMap.needsUpdate=true;fluidShadowAt=nowMsTick;fluidDirty=false;}
  }
  if(busy){
   if(nowMsTick-lastUiRender>120){
    lastUiRender=nowMsTick;
    updateControls();
    paintNow();
    fpsFrames++;
   }
   const nowMs=performance.now();if(nowMs-fpsLast>1000){fpsValue=fpsFrames*1000/(nowMs-fpsLast);fpsFrames=0;fpsLast=nowMs;}
   return;
  }
  // D17/D21/D25 (Rob t354u): avatars hold their spot while the view/level is changing; walking resumes after the transition.
  movement.update(step,{reducedMotion:reduced,paused:(!!floorTween||(fluidNow&&fluidMoving))&&!globalThis.__atelierTestNoPause});
  const overBudget=performance.now()-nowMsTick>8;
  if(overBudget){for(const b of botModels){const action=movement.getActivity(b.id);if(action){b.group.position.x=action.position[0];b.group.position.z=action.position[1];b.group.rotation.y=action.angle;}}updateControls();paintNow();fpsFrames++;const nowMs=performance.now();if(nowMs-fpsLast>1000){fpsValue=fpsFrames*1000/(nowMs-fpsLast);fpsFrames=0;fpsLast=nowMs;}return;}
  for(const b of botModels){
   const action=movement.getActivity(b.id);
   if(action){
    b.group.position.x=action.position[0];
    b.group.position.z=action.position[1];
    b.group.rotation.y=action.angle;
    avatars.setActivity?.(b.id,{clip:action.clip,seated:action.seated,expression:action.expression,phase:action.moving?1:0});
    const support=action.seated?avatars.getSeatSupport?.(b.id,{seated:true}):null;
    const seatOffset=support?Math.max(0,action.seatHeight-b.base-support.bottomY):0;
    const previousY=b.visual.position.y;
    b.visual.position.y=THREE.MathUtils.lerp(previousY,seatOffset,reduced?1:Math.min(1,Math.max(0,Number.isFinite(dt)?dt:0)*7));
    if(!animateBots&&Math.abs(b.visual.position.y-previousY)>.001)invalidateShadows();
   }
   b.group.position.y=b.base;
   b.selection.visible=selected===b.id;
  }
  const phoneFar=reduced||(!animateBots)||(container.clientWidth<760&&floor<0&&mode==='exterior'&&camera.position.distanceTo(controls.target)>40);if(deskPropsVisible!==!phoneFar){
   deskPropsVisible=!phoneFar;
   deskProps.setVisible(deskPropsVisible);
   invalidateShadows();
  }
  avatars.update(t,animateBots?'idle':false,phoneFar);updateControls();paintNow();fpsFrames++;const nowMs=performance.now();if(nowMs-fpsLast>1000){fpsValue=fpsFrames*1000/(nowMs-fpsLast);fpsFrames=0;fpsLast=nowMs;}
 }

 const resize=()=>{camera.aspect=container.clientWidth/container.clientHeight;camera.updateProjectionMatrix();renderer.setSize(container.clientWidth,container.clientHeight);fitCamera({animate:false});};new ResizeObserver(resize).observe(container);resize();const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
 renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];moving=false;camTween=null;stackTouches+=1;if(isStackOverview()&&e.isPrimary&&stackTouches===1){stackDrag={id:e.pointerId,y:e.clientY,t:performance.now(),vy:0};stackVy=0;try{e.target.setPointerCapture?.(e.pointerId);}catch{}}});
 renderer.domElement.addEventListener('pointermove',e=>{if(!stackDrag||e.pointerId!==stackDrag.id||!isStackOverview())return;if(stackTouches>1){stackDrag=null;stackVy=0;return;}const dy=e.clientY-stackDrag.y;const now=performance.now();const dt=Math.max(0.008,(now-stackDrag.t)/1000);const world=stackWorldFromDy(dy);applyStackDeltaY(world);stackDrag.vy=world/dt;stackDrag.y=e.clientY;stackDrag.t=now;e.preventDefault();},{passive:false});
renderer.domElement.addEventListener('pointerup',e=>{stackTouches=Math.max(0,stackTouches-1);if(stackDrag&&e.pointerId===stackDrag.id){stackVy=stackDrag.vy||0;stackDrag=null;}const start=down;down=null;if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)return;if(performance.now()-(globalThis.__atelierSwallowPickAt||-1e9)<700)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);const roots=floorGroups.filter(g=>g.visible);if(roof.visible)roots.push(roof);const hits=ray.intersectObjects(roots,true);const first=hits.find(hit=>{let visible=true,node=hit.object;while(node){if(!node.visible){visible=false;break;}node=node.parent;}return visible&&(!hit.object.material?.transparent);});if(first){const targetOf=object=>{let node=object;while(node&&!node.userData.bot&&!node.userData.agenda&&!node.userData.archivero&&!Number.isInteger(node.userData.floorId))node=node.parent;return node;};let node=targetOf(first.object);
 // Small avatars need the same 12 px aiming tolerance for mouse, pen and touch.
 // Each sample still stops at its first opaque surface; exact bots/agendas win.
 if(Number.isInteger(node?.userData.floorId)&&!node?.userData.archivero){
  const pickRadii=container.clientWidth<760?[6,12,18,24]:[6,12];for(const radius of pickRadii){if(node?.userData.bot||node?.userData.archivero)break;for(let i=0;i<8;i++){const a=i*Math.PI/4;pointer.set((e.clientX-rect.left+Math.cos(a)*radius)/rect.width*2-1,-(e.clientY-rect.top+Math.sin(a)*radius)/rect.height*2+1);ray.setFromCamera(pointer,camera);const nearby=ray.intersectObjects(roots,true).find(hit=>{let o=hit.object;while(o){if(!o.visible)return false;o=o.parent;}return !hit.object.material?.transparent;});const candidate=nearby&&targetOf(nearby.object);if(candidate?.userData.bot){const botFloor=candidate.userData.bot.floor;if(!Number.isInteger(node?.userData.floorId)||botFloor===node.userData.floorId){node=candidate;break;}}}}
 }
 if(node?.userData.archivero)onArchivero(node.userData.archivero);else if(node?.userData.agenda)onAgenda(node.userData.agenda);else if(node?.userData.bot)onBot(node.userData.bot.id);else if(Number.isInteger(node?.userData.floorId))onFloor(node.userData.floorId);}});renderer.domElement.addEventListener('pointercancel',e=>{down=null;stackTouches=Math.max(0,stackTouches-1);if(stackDrag&&e.pointerId===stackDrag.id){stackVy=stackDrag.vy||0;stackDrag=null;}});
 renderer.domElement.addEventListener('wheel',e=>{if(!isStackOverview())return;e.preventDefault();const world=stackWorldFromDy(e.deltaY);applyStackDeltaY(world,true);stackVy=0;},{passive:false});
 controls.addEventListener('start',()=>{moving=false;camTween=null;userDragging=true;});controls.addEventListener('end',()=>{userDragging=false;});
 // s9f: do not preventDefault/paint on every touch or OrbitControls change — that made
 // pan and pinch feel sticky (Rob t377u). Pins are painted in the existing rAF tick.

 floorLabels=mountFloorLabels(container);
 tick();
 function focusBot(id,{openFloor=true}={}){
  const bot=botModels.find(b=>b.id===id);if(!bot)return false;
  selected=id;
  if(openFloor&&floor!==bot.floor)setView(bot.floor,{animate:true});
  const world=new THREE.Vector3();bot.group.getWorldPosition(world);world.y+=1.2;
  const dist=camera.isOrthographicCamera?null:THREE.MathUtils.clamp(camera.position.distanceTo(controls.target)*0.55,8,28);
  target.copy(world);
  if(camera.isOrthographicCamera){
   if(floor===5){
    const axis=camera.position.clone().sub(controls.target).setLength(82);
    desired.copy(world).add(axis);
    camera.zoom=Math.max(camera.zoom,1.65);camera.updateProjectionMatrix();
   }else desired.copy(world).add(new THREE.Vector3(0,18,22));
  }
  else{
   const dir=camera.position.clone().sub(controls.target);if(dir.lengthSq()<1e-6)dir.set(0,12,18);dir.setLength(dist??16);
   desired.copy(world).add(dir);
  }
  startCamTween(desired,target,VIEW_ANIM_MS);return true;
 }
 function projectBots(){
  // s9d / Oficina-bots: map NDC into the WebGL canvas box, in coordinates relative
  // to #canvas-container (where #capa-sel is position:absolute). Using document
  // coords on a position:fixed overlay in #viewport slipped during finger pan/zoom.
  const canvas=renderer.domElement;
  const rect=canvas.getBoundingClientRect();
  const crect=container.getBoundingClientRect();
  const w=rect.width,h=rect.height;if(w<=0||h<=0)return [];
  const out=[];const v=new THREE.Vector3();
  const far=camera.position.distanceTo(controls.target)>34&&floor<0&&mode==='exterior'; // C21: bubbles stay visible in separated views
  document.body.classList.toggle('v17lejos',far);
  for(const b of botModels){
   let vis=b.group.visible;for(let p=b.group.parent;p&&vis;p=p.parent)if(p.visible===false)vis=false;if(!vis){out.push({id:b.id,hidden:true});continue;}
   // When a floor filter is active, hide other floors' labels
   if(floor>=0&&b.floor!==floor){out.push({id:b.id,hidden:true});continue;}
   b.label.getWorldPosition(v);v.project(camera);
   if(v.z>1){out.push({id:b.id,hidden:true});continue;}
   const x=(v.x*.5+.5)*w+(rect.left-crect.left),y=(-v.y*.5+.5)*h+(rect.top-crect.top);
   if(y<40||y>h-20){out.push({id:b.id,hidden:true});continue;}
   out.push({id:b.id,name:b.group.userData.bot.name,x,y,hidden:false});
  }
  return out;
 }
 function getViewState(){return {floor,mode,selected};}
 function debugBots(){const v=new THREE.Vector3();return botModels.map(b=>{b.group.getWorldPosition(v);return {id:b.id,x:+v.x.toFixed(3),y:+v.y.toFixed(3),z:+v.z.toFixed(3)};});}
 return {setView,setMode,setExploded(v){setMode(v?'stacked':'exterior');},setWalls(v){walls=Boolean(v);facades.forEach(g=>g.visible=walls&&floor<0);syncFrames();invalidateShadows();},getOcclusionState(){return entorno?.occlusion?.state?.()||null;},getFrameInfo(){return {walls,mode,floor,frames:frames.length,framesVisible:frames.filter(g=>g.visible).length,facadesVisible:facades.filter(g=>g.visible).length,structuresVisible:structures.filter(g=>g.visible).length};},setNight,setLighting,setStatuses,select(id){selected=id;},focusBot,projectBots,getViewState,debugBots,setDemo(v){movement.setDemo(v);animateBots=Boolean(v)||movement.isLive;},getActivity(id){return movement.getActivity(id);},getMovementStats(){return movement.getStats();},getFps(){return fpsValue;},getCameraInfo(){const d=camera.position.distanceTo(controls.target);return {distance:+d.toFixed(3),min:controls.minDistance,max:controls.maxDistance,zoom:camera.zoom,ortho:!!camera.isOrthographicCamera,azimuth:+controls.getAzimuthalAngle().toFixed(3),polar:+controls.getPolarAngle().toFixed(3),camY:+camera.position.y.toFixed(3),targetY:+controls.target.y.toFixed(3),minY:CAM_MIN_Y,maxPolar:controls.maxPolarAngle};},setPolar(phi){moving=false;camTween=null;const off=camera.position.clone().sub(controls.target);const sph=new THREE.Spherical().setFromVector3(off);sph.phi=THREE.MathUtils.clamp(Number(phi),0.05,controls.maxPolarAngle);camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));flushView();},nudgeTargetY(dy){moving=false;camTween=null;camera.position.y+=Number(dy)||0;controls.target.y+=Number(dy)||0;flushView();},rotate(d){moving=false;const o=camera.position.clone().sub(controls.target);const before=o.clone();o.applyAxisAngle(new THREE.Vector3(0,1,0),d);if(isStackOverview()){/* C43: back off so the rotated floors fit the phone width (footprint 29×18) */const f=desired.clone().sub(target);const k=v=>{const a=Math.atan2(v.x,v.z)-Math.atan2(f.x,f.z);return Math.max(1,(Math.abs(14.5*Math.cos(a))+Math.abs(9*Math.sin(a)))/14.5);};o.setLength(o.length()/k(before)*k(o));}camera.position.copy(controls.target).add(o);flushView();},zoom(s){moving=false;if(camera.isOrthographicCamera){camera.zoom=THREE.MathUtils.clamp(camera.zoom/s,.35,8);camera.updateProjectionMatrix();flushView();return;}const o=camera.position.clone().sub(controls.target);o.setLength(THREE.MathUtils.clamp(o.length()*s,12,BOCETO_ENFOQUE&&floor<0&&mode==='exterior'?BOCETO_DIST_MAX:700));camera.position.copy(controls.target).add(o);flushView();},reset(){setView(floor);},get renderer(){return renderer;}};
}
