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
import {createMovement,segmentClear,planRoute,BODY_RADIUS,PERSONAL_SPACE} from '../src/movement.js';
import {createAvatarModels} from '../src/avatar-models.js';
import * as layout from '../src/view-layout.js';
import {attachDeskProps, createDeskProp} from '../src/desk-props.js';

function withScene(width,height,run,{left=0,top=0}={}){
 const saved=new Map();let frameCallback,frameTime=0,scene,camera,movement;
 const set=(key,value)=>{saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});};
 const context=new Proxy({}, {get:(o,k)=>k==='createImageData'?((w,h)=>({data:new Uint8ClampedArray(w*h*4)})):
  (k==='createRadialGradient'||k==='createLinearGradient')?()=>({addColorStop(){}}):()=>{},set:()=>true});
 set('Path2D',class{moveTo(){}bezierCurveTo(){}});
 set('performance',{now:()=>frameTime});set('document',{hidden:false,createElement:()=>({getContext:()=>context})});set('devicePixelRatio',1);set('matchMedia',()=>({matches:false}));set('requestAnimationFrame',callback=>frameCallback=callback);set('ResizeObserver',class{observe(){}});
 const listeners={};
 class Renderer {constructor(){this.shadowMap={};this.domElement={addEventListener:(k,v)=>listeners[k]=v,getBoundingClientRect:()=>({left,top,width,height})};}setPixelRatio(){}setSize(){}render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}}
 class Controls {
  constructor(camera){this.object=camera;this.target=new THREE.Vector3();}
  update(){this.object.lookAt(this.target);}
  addEventListener(){}
  getAzimuthalAngle(){return new THREE.Spherical().setFromVector3(this.object.position.clone().sub(this.target)).theta;}
  getPolarAngle(){return new THREE.Spherical().setFromVector3(this.object.position.clone().sub(this.target)).phi;}
 }
 const engine={...THREE,WebGLRenderer:Renderer,PMREMGenerator:class{fromScene(){return {texture:null};}dispose(){}}};
 const furnishingsText=readFileSync(new URL('../src/furnishings.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace('export function','function').replaceAll('import.meta.env.BASE_URL',"'/'");
 const createFurnishings=new Function('THREE','RoundedBoxGeometry','GLTFLoader',`${furnishingsText};return createFurnishings;`)(THREE,RoundedBoxGeometry,class{load(){}});
 const source=readFileSync(new URL('../src/scene.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace('export function','function');
 const deps={bindChibiEnvironment,ATELIER_VISUAL_HEIGHT,montarJuridico,JURIDICO_HOME,montarPersonal,PERSONAL_HOME,montarProyectos,PROYECTOS_HOME,montarTintaRosa,TINTA_ROSA_HOME,montarMediosCoral,MEDIOS_HOME,montarPenthouseTed,TED_NEON_HOME,createMovement:()=>{movement=createMovement();return movement;},segmentClear,planRoute,BODY_RADIUS,PERSONAL_SPACE,THREE:engine,OrbitControls:Controls,RoomEnvironment:class{dispose(){}},bots,floors,createFurnishings,fitVolumes,fitOrthographic,applyBottomChromePad,...layout,attachDeskProps,createDeskProp,mountFloorLabels:()=>({update(){},destroy(){}}),createAvatarModels};
 try{
  const createOffice=new Function(...Object.keys(deps),`${source};return createOffice;`)(...Object.values(deps));
  const selected=[],agendas=[],floorClicks=[];
  const office=createOffice({clientWidth:width,clientHeight:height,appendChild(){}},id=>selected.push(id),()=>{},id=>agendas.push(id),id=>floorClicks.push(id));
  const advanceMovement=count=>{for(let i=0;i<count;i++)movement.update(.05);};
  const frames=count=>{for(let i=0;i<count;i++){frameTime+=50;frameCallback();}};
  const hosts=[];scene.traverse(o=>{if(o.userData.bot&&Number.isInteger(o.parent?.userData.floorId))hosts.push(o);});
  const project=point=>{const p=point.clone().project(camera);return {clientX:left+(p.x+1)*width/2,clientY:top+(1-p.y)*height/2};};
  const hitAt=e=>{const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-left)/width*2-1,1-(e.clientY-top)/height*2),camera);return ray.intersectObject(scene,true).filter(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return !h.object.material?.transparent;});};
  const click=e=>{listeners.pointerdown(e);listeners.pointerup(e);};
  run({office,frames,advanceMovement,hosts,project,hitAt,click,selected,agendas,floorClicks,get camera(){return camera;},scene});
 }finally{for(const[key,descriptor]of saved)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
}

// Unlike scene-runtime.test.js, these tests keep the actual local Chibi models,
// animation poses and raycasting geometry. Only WebGL, DOM and the sofa loader
// are stubbed. Movement can advance independently to avoid rendering 1,000
// identical frames while retaining its real routes and eventual seated state.
const targetOf=object=>{let node=object;while(node&&!node.userData.bot&&!node.userData.agenda&&!node.userData.archivero&&!Number.isInteger(node.userData.floorId))node=node.parent;return node;};
// t354u: this harness mixes fake frame time with real performance.now(), so floor tweens never finish here; keep walking active during them for this geometry test only.
globalThis.__atelierTestNoPause=true;
for(const [width,height,top]of [[1037,700,0],[375,350.90625,465.6875]])test(`real Chibi picking ${width}×${height}: small mouse/touch targets while moving and seated`,()=>withScene(width,height,h=>{
 const {office,frames,advanceMovement,hosts,project,hitAt,click,selected,agendas,floorClicks,scene}=h;
 const torsoOf=host=>host.getObjectByName('Rounded stuffed body')??host.getObjectByName('Soft extruded silhouette')??host.getObjectByName('Round stuffed body');
 const firstTarget=e=>targetOf(hitAt(e)[0]?.object);
 function verifyAvatar(id,phase){
  const host=hosts.find(o=>o.userData.bot.id===id),torso=torsoOf(host);
  assert.ok(torso?.isMesh,'test uses actual avatar body geometry');
  // Exclude name labels/status lamps so the body alone must be selectable.
  const decorations=host.children.filter(o=>o.isSprite||o.userData.status);
  decorations.forEach(o=>o.visible=false);scene.updateMatrixWorld(true);
  for(const y of [.58,1.295]){
   const e=project(torso.localToWorld(new THREE.Vector3(0,y,0)));
   assert.equal(firstTarget(e)?.userData.bot?.id,id,`${phase}: body/head is visible, not occluded`);
   for(const pointerType of ['mouse','touch']){
    const before=selected.length,beforeFloor=floorClicks.length;click({...e,pointerType});
    assert.equal(selected.length,before+1,`${phase}: exact ${pointerType} body/head`);assert.equal(selected.at(-1),id);assert.equal(floorClicks.length,beforeFloor);
   }
  }
  const center=project(torso.localToWorld(new THREE.Vector3(0,.58,0)));
  // Find an adjacent floor pixel within the picker’s tolerance. Furniture can
  // obscure one side of the visible body in the furnished floor.
  let edge;
  for(const radius of [6,12,...Array.from({length:30},(_,i)=>i+1)]){
   if(edge)break;
   for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    const e={clientX:center.clientX+radius*Math.cos(angle),clientY:center.clientY+radius*Math.sin(angle)};
    if(Number.isInteger(firstTarget(e)?.userData.floorId)){edge=e;break;}
   }
  }
  assert.ok(edge,`${phase}: nearby floor pixel exists`);
  for(const pointerType of ['mouse','touch','pen']){
   const before=selected.length,beforeFloor=floorClicks.length;click({...edge,pointerType});
   assert.equal(selected.length,before+1,`${phase}: ${pointerType} near body edge`);assert.equal(selected.at(-1),id);assert.equal(floorClicks.length,beforeFloor);
  }
  decorations.forEach(o=>o.visible=true);
  return {host,torso,center};
 }
 office.setView(5);frames(26);
 const view=office.getCameraInfo();
 assert.equal(view.ortho,true);
 assert.equal(view.max,120);
 assert.ok(Math.abs(view.azimuth-.374)<.02 && Math.abs(view.polar-1.081)<.03,'approved three-quarter angle');
 for(const x of [-13,13])for(const y of [22.86,27.6])for(const z of [-9,9]){
  const point=new THREE.Vector3(x,y,z).project(h.camera);
  assert.ok(Math.abs(point.x)<.99&&Math.abs(point.y)<.99,'Penthouse fits through the actual camera');
 }
 office.setStatuses({mode:'demo',bots:bots.map(b=>({id:b.id,status:'working'}))});office.setDemo(true);frames(8);
 assert.equal(office.getActivity('ted').moving,true);verifyAvatar('ted','walking Ted');
 advanceMovement(1000);frames(45);
 assert.equal(office.getActivity('ted').seated,true);const {host:ted,torso}=verifyAvatar('ted','seated Ted');
 // Opaque geometry must block every helper ray as well as the central ray.
 const body=torso.localToWorld(new THREE.Vector3(0,.58,0)),towardCamera=h.camera.position.clone().sub(body).normalize();
 const wall=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshBasicMaterial({color:0x333333,side:THREE.DoubleSide}));
 wall.position.copy(ted.parent.worldToLocal(body.clone().add(towardCamera)));wall.quaternion.copy(h.camera.quaternion);ted.parent.add(wall);scene.updateMatrixWorld(true);
 const blocked=project(body);assert.equal(hitAt(blocked)[0].object,wall);
 for(const pointerType of ['mouse','touch']){const before=selected.length;click({...blocked,pointerType});assert.equal(selected.length,before,'opaque wall prevents avatar selection');}
 wall.removeFromParent();wall.geometry.dispose();wall.material.dispose();
 // Existing agenda/floor interactions retain priority and meaning.
 let panel;scene.traverse(o=>{if(o.userData.agenda==='ted')panel=o;});
 const face=panel.children.find(o=>o.geometry?.type==='PlaneGeometry'),agendaPoint=project(face.getWorldPosition(new THREE.Vector3()));
 const beforeAgendaFloor=floorClicks.length;click({...agendaPoint,pointerType:'mouse'});assert.equal(agendas.at(-1),'ted');assert.equal(floorClicks.length,beforeAgendaFloor);
 const beforeFloor=floorClicks.length;click({...project(ted.parent.localToWorld(new THREE.Vector3(0,.07,9))),pointerType:'mouse'});assert.equal(floorClicks.length,beforeFloor+1);assert.equal(floorClicks.at(-1),5);
 // Spread uses a different camera, scale and animated floor transforms.
 office.setMode('spread');frames(150);office.setStatuses({mode:'demo',bots:bots.map(b=>({id:b.id,status:'idle'}))});frames(20);
 assert.equal(office.getActivity('ceo').moving,true);verifyAvatar('ceo','walking Tommy in spread');
 for(let i=0;i<500&&office.getActivity('ceo').clip!=='rest';i++)advanceMovement(1);
 frames(1);
 assert.equal(office.getActivity('ceo').clip,'rest');verifyAvatar('ceo','resting Tommy in spread');
},{top}));
