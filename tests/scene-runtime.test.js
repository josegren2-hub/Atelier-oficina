import {bindChibiEnvironment} from '../src/avatars/chibi.js';
import {ATELIER_VISUAL_HEIGHT} from '../src/avatars/chibi-roster.js';
import {montarJuridico,JURIDICO_HOME} from '../src/juridico-ref/referencia.js';
import {montarPersonal,PERSONAL_HOME} from '../src/personal-ref/referencia.js';
import {montarProyectos,PROYECTOS_HOME} from '../src/proyectos-ref/referencia.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {montarTintaRosa,TINTA_ROSA_HOME} from '../src/tinta-rosa-ref/referencia.js';
import {montarMediosCoral,MEDIOS_HOME} from '../src/medios-coral/referencia.js';
import {montarPenthouseTed,TED_NEON_HOME} from '../src/ted-neon/referencia.js';
import {bots,floors} from '../src/data.js';
import {fitVolumes,fitOrthographic,applyBottomChromePad} from '../src/camera-fit.js';
import {createMovement,segmentClear,planRoute,BODY_RADIUS,PERSONAL_SPACE,pointSegmentDistance} from '../src/movement.js';
import * as layout from '../src/view-layout.js';
import {attachDeskProps, createDeskProp} from '../src/desk-props.js';

// Exercise the real furniture, batching and scene graph with just GPU/DOM/loaders
// stubbed. Browser screenshot/picking checks remain a separate integration step.
for(const [width,height]of [[1000,600],[390,600]])test(`real scene ${width}×${height}: safe avatars, floor clicks and screen targets after batching`,()=>{
 const saved=new Map();let frameCallback,frameTime=0;
 const set=(key,value)=>{saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});};
 const context=new Proxy({}, {get:(o,k)=>k==='createImageData'?((w,h)=>({data:new Uint8ClampedArray(w*h*4)})):
  (k==='createRadialGradient'||k==='createLinearGradient')?()=>({addColorStop(){}}):()=>{},set:()=>true});
 set('Path2D',class{moveTo(){}bezierCurveTo(){}});
 set('performance',{now:()=>frameTime});
 set('document',{hidden:false,createElement:()=>({getContext:()=>context})});set('devicePixelRatio',1);set('matchMedia',q=>({matches:q.includes('max-width')}));set('requestAnimationFrame',callback=>frameCallback=callback);set('ResizeObserver',class{observe(){}});
 let scene,renderedCamera,shadowRenders=0;const listeners={};
 class Renderer {constructor(){this.shadowMap={};this.domElement={addEventListener:(k,v)=>listeners[k]=v,getBoundingClientRect:()=>({left:0,top:0,width,height})};}setPixelRatio(){}setSize(){}render(s,c){
  renderedCamera=c;
  const {shadow}=s.children.find(light=>light.isDirectionalLight&&light.castShadow);
  if((this.shadowMap.autoUpdate??true)||this.shadowMap.needsUpdate){
   if(shadow.autoUpdate||shadow.needsUpdate)shadowRenders++;
   shadow.needsUpdate=false;
   this.shadowMap.needsUpdate=false;
  }
 }}
 class Controls {constructor(camera){this.object=camera;this.target=new THREE.Vector3();}update(){}addEventListener(){}}
 const engine={...THREE,Scene:class extends THREE.Scene{constructor(){super();scene=this;}},WebGLRenderer:Renderer,PMREMGenerator:class{fromScene(){return {texture:null};}dispose(){}}};
 const furnishingsText=readFileSync(new URL('../src/furnishings.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace('export function','function').replaceAll('import.meta.env.BASE_URL',"'/'");
 const createFurnishings=new Function('THREE','RoundedBoxGeometry','GLTFLoader',`${furnishingsText};return createFurnishings;`)(THREE,RoundedBoxGeometry,class{load(){}});
 const source=readFileSync(new URL('../src/scene.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace('export function','function');
 const deps={bindChibiEnvironment,ATELIER_VISUAL_HEIGHT,montarJuridico,JURIDICO_HOME,montarPersonal,PERSONAL_HOME,montarProyectos,PROYECTOS_HOME,montarTintaRosa,TINTA_ROSA_HOME,montarMediosCoral,MEDIOS_HOME,montarPenthouseTed,TED_NEON_HOME,createMovement,segmentClear,planRoute,BODY_RADIUS,PERSONAL_SPACE,pointSegmentDistance,THREE:engine,OrbitControls:Controls,RoomEnvironment:class{dispose(){}},bots,floors,createFurnishings,fitVolumes,fitOrthographic,applyBottomChromePad,...layout,attachDeskProps,createDeskProp,mountFloorLabels:()=>({update(){},destroy(){}}),createAvatarModels:()=>({attach(){},update(){},getSeatSupport(){return {bottomY:.25};}})};
 try{
  const createOffice=new Function(...Object.keys(deps),`${source};return createOffice;`)(...Object.values(deps));
  const opened=[],floorClicks=[],botClicks=[],archiveClicks=[];
  const office=createOffice({clientWidth:width,clientHeight:height,appendChild(){}},id=>botClicks.push(id),()=>{},id=>opened.push(id),id=>floorClicks.push(id),id=>archiveClicks.push(id));
  frameTime+=50;frameCallback();
  const cachedShadows=shadowRenders;
  frameTime+=50;frameCallback();
  assert.equal(shadowRenders,cachedShadows,'static scene reuses the directional shadow map');
  office.setWalls(false);
  frameTime+=50;frameCallback();
  assert.ok(shadowRenders>cachedShadows,'changing the facade invalidates the map');
  office.setWalls(true);
  const hosts=[],panels=[];
  scene.traverse(o=>{if(o.isGroup&&o.userData.bot)hosts.push(o);if(o.userData.agenda)panels.push(o);});
  assert.equal(hosts.length,16);assert.equal(new Set(hosts.map(h=>h.parent)).size,6);assert.equal(hosts.filter(h=>h.userData.bot.floor===2).length,4);assert.equal(hosts.filter(h=>h.userData.bot.floor===3).length,3);assert.deepEqual(panels.map(p=>p.userData.agenda),['julian','director','rulo','vale','tr-cm','mateo','tr-editor','tadeo','ted']);
  const displayFace=panel=>panel.getObjectsByProperty('isMesh',true).find(o=>o.geometry.type==='PlaneGeometry');
  for(const panel of panels)assert.ok(displayFace(panel));
  for(const agent of office.getMovementStats().agents.filter(a=>a.floor===0)){
   assert.deepEqual(agent.home,PERSONAL_HOME[agent.id]);
   assert.equal(agent.seat?.id,`0-${agent.id}`,`${agent.id} can reach the assigned chair`);
   assert.ok(planRoute(agent.home,agent.seat.position,agent.obstacles,agent.seat.id),agent.id);
  }
  for(const agent of office.getMovementStats().agents.filter(a=>a.floor===1)){
   assert.deepEqual(agent.home,JURIDICO_HOME[agent.id]);
   assert.equal(agent.seat?.id,`1-${agent.id}`,`${agent.id} can reach the assigned chair`);
   assert.ok(planRoute(agent.home,agent.seat.position,agent.obstacles,agent.seat.id),agent.id);
  }
  for(const agent of office.getMovementStats().agents.filter(a=>a.floor===2)){
   assert.deepEqual(agent.home,PROYECTOS_HOME[agent.id]);
   assert.equal(agent.seat?.id,`2-${agent.id}`,`${agent.id} can reach the assigned chair`);
   assert.ok(planRoute(agent.home,agent.seat.position,agent.obstacles,agent.seat.id),agent.id);
  }
  for(const agent of office.getMovementStats().agents.filter(a=>a.floor===3)){
   assert.deepEqual(agent.home,MEDIOS_HOME[agent.id]);
   assert.ok(agent.seat&&planRoute(agent.home,agent.seat.position,agent.obstacles,agent.seat.id),agent.id);
  }
  for(const agent of office.getMovementStats().agents.filter(a=>a.floor===4)){
   assert.deepEqual(agent.home,TINTA_ROSA_HOME[agent.id]);
   assert.equal(agent.seat?.id,`4-${agent.id}`,`${agent.id} can reach the assigned chair`);
   assert.ok(planRoute(agent.home,agent.seat.position,agent.obstacles,agent.seat.id),agent.id);
  }
  for(const host of hosts){
   assert.equal(host.position.y,.3);
   for(const other of hosts.filter(o=>o!==host&&o.parent===host.parent))assert.ok(host.position.distanceTo(other.position)>=1.85);
   // Reconstruct obstacles from remaining non-instanced furnishings. Batched
   // boxes are checked via their individual instance matrices below.
   if(host.userData.bot.id==='ted'){
    const agent=office.getMovementStats().agents.find(a=>a.id==='ted');
    assert.deepEqual(agent.home,TED_NEON_HOME);
    assert.ok(segmentClear(agent.home,agent.home,agent.obstacles,BODY_RADIUS));
    assert.ok(agent.seat && planRoute(agent.home,agent.seat.position,agent.obstacles,agent.seat.id));
    continue;
   }
   const floor=host.parent;floor.updateMatrixWorld(true);const inverse=floor.matrixWorld.clone().invert();
   floor.traverse(o=>{
    let ancestor=o;while(ancestor&&ancestor!==floor){if(ancestor.userData.bot)return;ancestor=ancestor.parent;}
    if(!o.isMesh||!o.visible)return;
    const matrices=[];
    if(o.isInstancedMesh){for(let i=0;i<o.count;i++){const m=new THREE.Matrix4();o.getMatrixAt(i,m);matrices.push(inverse.clone().multiply(o.matrixWorld).multiply(m));}}
    else matrices.push(inverse.clone().multiply(o.matrixWorld));
    o.geometry.computeBoundingBox();
    for(const matrix of matrices){const b=o.geometry.boundingBox.clone().applyMatrix4(matrix);if(b.max.y<=.32||b.min.y>=1.95)continue;
     const {x,z}=host.position;assert.ok(x<b.min.x-.84||x>b.max.x+.84||z<b.min.z-.84||z>b.max.z+.84,`${host.userData.bot.id} overlaps ${o.geometry.type}`);
    }
   });
  }
  office.setStatuses({mode:'demo',bots:bots.map(b=>({id:b.id,status:'working'}))});
  const verifyFrames=count=>{
   let previous=office.getMovementStats().agents;const walked=new Set(),travelled=new Map();
   for(let i=0;i<count;i++){
    frameTime+=50;frameCallback();const current=office.getMovementStats().agents;
    for(let j=0;j<current.length;j++){
     const a=current[j],old=previous[j];
     assert.ok(segmentClear(old.position,a.position,a.obstacles,BODY_RADIUS,a.seat?.id),`${a.id}: swept obstacle safety`);
     assert.ok(Math.hypot(a.position[0]-old.position[0],a.position[1]-old.position[1])<=.043,'bounded velocity, no teleport');
     if(a.moving)walked.add(a.id);travelled.set(a.id,(travelled.get(a.id)??0)+Math.hypot(a.position[0]-old.position[0],a.position[1]-old.position[1]));
     for(let k=j+1;k<current.length;k++){const b=current[k];if(a.floor!==b.floor)continue;const before=[old.position[0]-previous[k].position[0],old.position[1]-previous[k].position[1]],after=[a.position[0]-b.position[0],a.position[1]-b.position[1]];assert.ok(pointSegmentDistance([0,0],before,after)>=PERSONAL_SPACE-1e-8,`${a.id}/${b.id}: swept personal space`);}
    }
    previous=current;
   }
   walked.travelled=travelled;return walked;
  };
  office.setDemo(true);assert.equal(verifyFrames(1000).size,16,'all 16 walk to their own seats');
  const seated=office.getMovementStats().agents;for(const a of seated){const host=hosts.find(h=>h.userData.bot.id===a.id),visual=host.children.find(o=>o.isGroup);assert.ok(Math.abs(host.position.y+visual.position.y+.25-a.seat.height)<.001,`${a.id}: torso supported by seat cushion`);}assert.equal(seated.filter(a=>a.seated&&a.clip==='work'&&a.completedSeats===1).length,16,'all 16 finish and remain seated');
  office.setStatuses({mode:'demo',bots:bots.map(b=>({id:b.id,status:'idle'}))});
  assert.equal(verifyFrames(1000).size,16,'all 16 leave their seats for idle activities');
  const cycling=verifyFrames(1200);for(const [id,total]of cycling.travelled)assert.ok(total>.5,`${id}: sustained idle displacement > .5`);assert.equal(cycling.size,16,'all 16 continue genuinely walking during the idle cycle');
  office.setStatuses({mode:'demo',bots:bots.map(b=>({id:b.id,status:'working'}))});verifyFrames(1000);
  assert.equal(office.getMovementStats().agents.filter(a=>a.seated).length,16,'all 16 can resume work after idle');
  const frozen=office.getMovementStats().agents.map(a=>a.position);office.setDemo(false);verifyFrames(20);
  assert.deepEqual(office.getMovementStats().agents.map(a=>a.position),frozen,'demo exit preserves positions');
  office.setDemo(true);office.setStatuses({mode:'disconnected',bots:[]});verifyFrames(20);assert.deepEqual(office.getMovementStats().agents.map(a=>a.position),frozen,'source disconnect stops any active demo');
  office.setNight(true);assert.equal(scene.background.getHex(),layout.LIGHTING.night.background);
  office.setNight(false);assert.equal(scene.background.getHex(),layout.LIGHTING.dusk.background);
  const shown=o=>{let n=o;while(n){if(n.visible===false)return false;n=n.parent;}return true;};
  const floorOf=id=>hosts.find(host=>host.parent.userData.floorId===id).parent;
  const exterior=level=>floorOf(level).getObjectByName('Fachada exterior');
  const exteriorFrame=level=>floorOf(level).children.find(group=>group.userData.floorFrame);
  const tedGlass=floorOf(5).getObjectByName('Vidrios de referencia de Ted');
  const tedFrame=floorOf(5).getObjectByName('Marcos de referencia de Ted');
  const juridicoRail=floorOf(1).getObjectByName('Barandal Jurídico y Finanzas');
  const personalPendants=floorOf(0).getObjectByName('Barras suspendidas PB Personal');
  const projectsRail=floorOf(2).getObjectByName('Barandal de Proyectos');
  const rosaRail=floorOf(4).getObjectByName('Barandilla baja');
  const rosaCabin=floorOf(4).getObjectByName('Oficina privada acristalada');
  assert.equal(rosaCabin.children.filter(o=>o.material?.transparent).length,6);

  function boxes(group){
   const panes=[], mullions=[], matrix=new THREE.Matrix4();
   const put=(mesh,transform)=>{
    const pos=new THREE.Vector3(), rotation=new THREE.Quaternion(), scale=new THREE.Vector3();
    transform.decompose(pos,rotation,scale);
    (mesh.material.transparent?panes:mullions).push([...pos.toArray(),...scale.toArray()].map(value=>+value.toFixed(3)));
   };
   group.updateMatrixWorld(true);
   for(const child of group.children){
    if(child.userData.windowGlow)continue;
    if(child.isInstancedMesh){
     for(let i=0;i<child.count;i++){child.getMatrixAt(i,matrix);put(child,matrix);}
    }else if(child.isMesh)put(child,child.matrix);
   }
   return {panes,mullions};
  }
  const standardFacade=boxes(exterior(4));
  assert.equal(standardFacade.panes.length,18);
  assert.equal(standardFacade.mullions.length,18);
  assert.deepEqual(boxes(exterior(1)),standardFacade);
  assert.deepEqual(boxes(exterior(2)),standardFacade);
  assert.deepEqual(boxes(exteriorFrame(2)),boxes(exteriorFrame(4)));
  assert.deepEqual(boxes(exterior(3)),standardFacade);
  assert.deepEqual(boxes(exteriorFrame(3)),boxes(exteriorFrame(4)));
  assert.deepEqual(boxes(exterior(5)),standardFacade);
  assert.deepEqual(boxes(exteriorFrame(5)),boxes(exteriorFrame(4)));
  for(const mode of ['exterior','stacked','spread']){
   office.setMode(mode);
   for(const walls of [false,true]){
    office.setWalls(walls);
    assert.equal(shown(exterior(1)),walls);
    assert.equal(shown(juridicoRail),mode!=='exterior');
    assert.equal(shown(personalPendants),false);
    assert.equal(shown(exterior(2)),walls);
    assert.equal(shown(projectsRail),mode!=='exterior');
    assert.equal(shown(exterior(3)),walls);
    assert.equal(shown(exterior(4)),walls);
    assert.equal(shown(rosaRail),mode!=='exterior');
    assert.equal(shown(exteriorFrame(3)),mode==='exterior'||walls);
    assert.equal(shown(exterior(5)),walls);
    assert.equal(shown(exteriorFrame(5)),mode==='exterior'||walls);
    assert.equal(shown(tedGlass),false);
    assert.equal(shown(tedFrame),false);
    assert.equal(shown(exterior(5)),shown(exterior(4)));
   }
  }
  office.setView(4);
  assert.equal(shown(exterior(4)),false);
  assert.equal(shown(rosaRail),true);
  assert.equal(shown(rosaCabin),true);
  assert.equal(renderedCamera.isOrthographicCamera,true);
  office.setView(5);
  assert.equal(shown(exterior(5)),false);
  assert.equal(shown(exteriorFrame(5)),false);
  assert.equal(shown(tedGlass),true);
  assert.equal(shown(tedFrame),true);
  office.setWalls(false);
  assert.equal(shown(tedGlass),false);
  assert.equal(shown(tedFrame),true);
  office.setWalls(true);
  const ceilingWashes=[];scene.traverse(o=>{if(o.userData?.ceilingWash&&o.isGroup)ceilingWashes.push(o);});
  assert.ok(ceilingWashes.length>0,'soffit wash exists on lower floors');
  office.setView(0);assert.ok(ceilingWashes.every(w=>shown(w)===false),'isolated floor hides soffit wash');
  office.setView(1);assert.ok(ceilingWashes.every(w=>shown(w)===false),'Jurídico hides soffit wash');
  office.setMode('stacked');assert.ok(ceilingWashes.every(w=>shown(w)===false),'stacked hides soffit wash');
  office.setMode('spread');assert.ok(ceilingWashes.every(w=>shown(w)===false),'2x2 hides soffit wash');
  office.setMode('exterior');assert.ok(ceilingWashes.every(w=>shown(w)===true),'closed building keeps soffit wash');
  office.setView(1);assert.equal(hosts.filter(h=>h.parent.visible).length,bots.filter(b=>b.floor===1).length);
  office.setMode('stacked');assert.equal(hosts.filter(h=>h.parent.visible).length,16);
  for(const [floor,id]of [[5,'ted'],[1,'julian'],[3,'director'],[3,'rulo'],[3,'vale'],[4,'tr-cm'],[4,'mateo'],[4,'tr-editor'],[4,'tadeo']]){
   office.setView(floor);frameTime+=1100;frameCallback();scene.updateMatrixWorld(true);renderedCamera.updateMatrixWorld(true);
   const panel=panels.find(p=>p.userData.agenda===id),face=displayFace(panel);
   const point=face.getWorldPosition(new THREE.Vector3()).project(renderedCamera);
   const e={clientX:(point.x+1)*width/2,clientY:(1-point.y)*height/2};listeners.pointerdown(e);listeners.pointerup(e);
   assert.equal(opened.at(-1),id,`${id} screen must be clickable`);assert.equal(floorClicks.length,0,'agenda has priority over floor');
  }
  const clickPoint=point=>{const p=point.clone().project(renderedCamera),e={clientX:(p.x+1)*width/2,clientY:(1-p.y)*height/2};listeners.pointerdown(e);listeners.pointerup(e);return e;};
  office.setView(3);frameTime+=1100;frameCallback();scene.updateMatrixWorld(true);renderedCamera.updateMatrixWorld(true);
  const archive=floorOf(3).getObjectByName('Archivero de Rulo');
  clickPoint(archive.localToWorld(new THREE.Vector3(0,1.25,.56)));
  assert.deepEqual(archiveClicks,['rulo']);
  office.setView(4);frameTime+=1100;frameCallback();scene.updateMatrixWorld(true);renderedCamera.updateMatrixWorld(true);
  for(const id of Object.keys(TINTA_ROSA_HOME)){
   const cabinet=floorOf(4).getObjectByName(`Archivero Tinta Rosa · ${id}`);
   clickPoint(cabinet.localToWorld(new THREE.Vector3(0,1.43,.524)));
   assert.equal(archiveClicks.at(-1),id);
  }
  office.setView(2);frameTime+=1100;frameCallback();scene.updateMatrixWorld(true);renderedCamera.updateMatrixWorld(true);
  assert.equal(shown(exterior(2)),false);
  assert.equal(shown(projectsRail),true);
  assert.equal(renderedCamera.isOrthographicCamera,true);
  for(const id of ['apps','libro']){
   const cabinet=floorOf(2).getObjectByName(`Archivero de Proyectos · ${id}`);
   clickPoint(cabinet.localToWorld(new THREE.Vector3(0,1.64,.56)));
   assert.equal(archiveClicks.at(-1),id);
  }
  office.setView(0);frameTime+=1100;frameCallback();scene.updateMatrixWorld(true);renderedCamera.updateMatrixWorld(true);
  assert.equal(renderedCamera.isOrthographicCamera,true);
  assert.ok(shown(personalPendants));
  const personalArchive=floorOf(0).getObjectByName('Archivero PB Personal · luna');
  clickPoint(personalArchive.localToWorld(new THREE.Vector3(0,.83,.722)));
  assert.equal(archiveClicks.at(-1),'luna');
  assert.equal(shown(exterior(0)),false);
  assert.ok(shown(floorOf(0).getObjectByName('Mampara de vidrio ahumado')));
  office.setView(1);frameTime+=1100;frameCallback();scene.updateMatrixWorld(true);renderedCamera.updateMatrixWorld(true);
  assert.ok(shown(juridicoRail));
  for(const id of ['julian','ines']){
   const cabinet=floorOf(1).getObjectByName(`Archivero Jurídico · ${id}`);
   clickPoint(cabinet.localToWorld(new THREE.Vector3(0,.76,.615)));
   assert.equal(archiveClicks.at(-1),id);
  }
  for(const mode of ['exterior','stacked','spread']){
   office.setMode(mode);frameTime+=1100;frameCallback();scene.updateMatrixWorld(true);renderedCamera.updateMatrixWorld(true);
   assert.equal(hosts.filter(h=>h.parent.visible).length,16);
   for(const f of floors){
    const group=hosts.find(h=>h.userData.bot.floor===f.id).parent;
    const point=group.localToWorld(new THREE.Vector3(0,.07,9));
    const before=floorClicks.length;clickPoint(point);
    assert.equal(floorClicks.length,before+1,`${mode} floor ${f.id} geometry responds`);
    assert.equal(floorClicks.at(-1),f.id,`${mode} opens the clicked floor`);
   }
  }
  office.setView(5);assert.equal(hosts.filter(h=>h.parent.visible).length,1,'penthouse remains reachable from spread');frameTime+=1100;frameCallback();scene.updateMatrixWorld(true);renderedCamera.updateMatrixWorld(true);
  const ted=hosts.find(h=>h.userData.bot.id==='ted'),beforeFloor=floorClicks.length;
  clickPoint(ted.children.find(o=>o.isSprite).getWorldPosition(new THREE.Vector3()));
  assert.equal(botClicks.at(-1),'ted');assert.equal(floorClicks.length,beforeFloor,'avatar has priority over floor');
  const touchPoint=ted.children.find(o=>o.isSprite).getWorldPosition(new THREE.Vector3()).project(renderedCamera);const touch={clientX:(touchPoint.x+1)*width/2,clientY:(1-touchPoint.y)*height/2+7,pointerType:'touch'};const beforeTouch=botClicks.length;listeners.pointerdown(touch);listeners.pointerup(touch);assert.equal(botClicks.length,beforeTouch+1,'touch near the avatar opens its card');assert.equal(botClicks.at(-1),'ted');
  const before= floorClicks.length,point=ted.parent.localToWorld(new THREE.Vector3(0,.07,9)).project(renderedCamera),e={clientX:(point.x+1)*width/2,clientY:(1-point.y)*height/2};
  listeners.pointerdown(e);listeners.pointerup({...e,clientX:e.clientX+20});assert.equal(floorClicks.length,before,'drag must not navigate');
  listeners.pointerup(e);assert.equal(floorClicks.length,before,'old pointerdown cannot be reused');
  listeners.pointerdown(e);listeners.pointercancel();listeners.pointerup(e);assert.equal(floorClicks.length,before,'cancel must not navigate');
 }finally{for(const[key,descriptor]of saved)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
});
