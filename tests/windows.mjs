import fs from 'node:fs';import assert from 'node:assert/strict';import * as T from 'three';import{GLTFLoader}from 'three/addons/loaders/GLTFLoader.js';
async function load(path){let b=fs.readFileSync(path),l=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+l));for(const m of j.materials)delete m.pbrMetallicRoughness.baseColorTexture;j.images=[];j.textures=[];let s=Buffer.from(JSON.stringify(j));s=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]);let bin=b.subarray(20+l),head=Buffer.alloc(20);head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(20+s.length+bin.length,8);head.writeUInt32LE(s.length,12);head.writeUInt32LE(0x4e4f534a,16);let data=Buffer.concat([head,s,bin]);return new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');}



import {fileURLToPath} from 'node:url';import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cfg=JSON.parse(fs.readFileSync(path.join(root,'model-contract.json')));
function vertices(o){const vv=[];o.traverse(c=>{if(c.isMesh){const a=c.geometry.attributes.position;for(let i=0;i<a.count;i++)vv.push(c.getVertexPosition(i,new T.Vector3()).applyMatrix4(c.matrixWorld));}});return vv}
const S=4.774/3.1059186458587646,oz=-.002225067;
for(const file of ['ocean.glb','ocean-lite.glb']){
 const g=await load(path.join(root,'models',file));g.scene.updateMatrixWorld(true);
 const wind=g.scene.getObjectByName('Glass_Windscreen'),windRest=vertices(wind);
 assert.equal(wind.parent.name,'VehicleYaw');assert.equal(Object.keys(cfg.windows.panes).length,7);
 const panes=new Set(Object.values(cfg.windows.panes).map(c=>c.glass_node));
 g.scene.traverse(o=>{if(o.isMesh&&o.material?.name==='Glass_Smoked'){let p=o;while(p&&!panes.has(p.name)&&p!==wind)p=p.parent;assert(p,'duplicate glass outside controlled panes: '+o.name)}});
 for(const [key,c] of Object.entries(cfg.windows.panes)){
  const slider=g.scene.getObjectByName(c.node),pane=g.scene.getObjectByName(c.glass_node);assert.equal(slider.parent.name,c.parent);assert.equal(pane.parent,slider);
  const rest=slider.position.clone(),closed=vertices(pane);assert(closed.length>15);
  const basis=slider.parent.matrixWorld.clone();basis.setPosition(0,0,0);const shift=new T.Vector3(...c.translation_open).applyMatrix4(basis);
  const morph=f=>pane.traverse(o=>{if(o.isMesh){assert(c.morph_target in o.morphTargetDictionary,'cavity morph missing');o.morphTargetInfluences[o.morphTargetDictionary[c.morph_target]]=f;}});
  assert(shift.y<-.1,'window must lower');
  for(const f of [.5,1,0,1,0]){slider.position.copy(rest).addScaledVector(new T.Vector3(...c.translation_open),f);morph(f);g.scene.updateMatrixWorld(true);const after=vertices(pane);if(f===0)assert(after.every((v,i)=>v.distanceTo(closed[i])<1e-6),'non-absolute reset '+key);else assert(Math.max(...after.map(v=>v.y))<Math.max(...closed.map(v=>v.y))-.01,'pane did not retract '+key);assert(vertices(wind).every((v,i)=>v.distanceTo(windRest[i])<1e-6));}
  // The whole motion stays in the aperture. No concealed pane is allowed
  // to move below the belt into the body/cabin, at any sampled fraction.
  const restBox=new T.Box3().setFromPoints(closed);
  for(let step=0;step<=100;step++){
   const f=step/100;slider.position.copy(rest).addScaledVector(new T.Vector3(...c.translation_open),f);morph(f);g.scene.updateMatrixWorld(true);
   const vv=vertices(pane);assert(vv.every(v=>v.y>=restBox.min.y-1e-6&&v.y<=restBox.max.y+1e-6),'glazing leaves vertical aperture '+key+' at '+f);
   assert(vv.every(v=>v.x>=restBox.min.x-1e-6&&v.x<=restBox.max.x+1e-6),'glazing leaves horizontal aperture '+key+' at '+f);
   let area=0;pane.traverse(o=>{if(!o.isMesh)return;const ix=o.geometry.index;for(let t=0;t<ix.count;t+=3){const p=[0,1,2].map(k=>o.getVertexPosition(ix.getX(t+k),new T.Vector3()).applyMatrix4(o.matrixWorld));area+=p[1].sub(p[0]).cross(p[2].sub(p[0])).length()/2;}});
   if(step===100)assert(area<1e-6,'fully lowered pane still has rendered area '+key+': '+area);
  }
  console.log(file,key,'PASS 101 intermediate poses inside aperture; zero fully-open glass area');
  slider.position.copy(rest);morph(0);g.scene.updateMatrixWorld(true);
 }
 for(const key of ['FL','FR','RL','RR']){
  const door=g.scene.getObjectByName('Hinge_Door_'+key),frame=g.scene.getObjectByName('Frame_Door_'+key),cfgPane=cfg.windows.panes[key],slider=g.scene.getObjectByName(cfgPane.node),pane=g.scene.getObjectByName(cfgPane.glass_node);assert.equal(frame.parent,door);
  const frameRest=vertices(frame);slider.position.add(new T.Vector3(...cfgPane.translation_open));pane.traverse(o=>{if(o.isMesh)o.morphTargetInfluences[o.morphTargetDictionary[cfgPane.morph_target]]=1;});g.scene.updateMatrixWorld(true);assert(vertices(frame).every((v,i)=>v.distanceTo(frameRest[i])<1e-6),'frame lowered');
  const before=vertices(pane);door.rotation.y=T.MathUtils.degToRad(key.endsWith('L')?-68:68);g.scene.updateMatrixWorld(true);assert(vertices(pane).some((v,i)=>v.distanceTo(before[i])>.1),'pane detached from opening door');
  for(const side of ['L','R']){const q=g.scene.getObjectByName('Glass_Quarter_'+side);assert.equal(q.parent.parent.name,'VehicleYaw')}
  door.rotation.y=0;slider.position.set(0,0,0);pane.traverse(o=>{if(o.isMesh)o.morphTargetInfluences[o.morphTargetDictionary[cfgPane.morph_target]]=0;});g.scene.updateMatrixWorld(true);
 }
 const hatch=g.scene.getObjectByName('Hinge_Tailgate'),pane=g.scene.getObjectByName('Glass_Tailgate'),before=vertices(pane);hatch.rotation.x=T.MathUtils.degToRad(-82);g.scene.updateMatrixWorld(true);assert(vertices(pane).some((v,i)=>v.distanceTo(before[i])>.1),'hatch pane detached');hatch.rotation.x=0;g.scene.updateMatrixWorld(true);
 // Parametric front/rear panes have exactly straight horizontal edges and
 // straight sloped side edges in rear/front elevation, without sawtooth vertices.
 for(const [name,z0,z1,w0,w1]of [['Glass_Windscreen',.725,.963,.470,.395],['Glass_Tailgate',.772,.932,.387,.350]]){
  const points=vertices(g.scene.getObjectByName(name));for(const v of points){const z=v.y/S+oz,w=w0+(w1-w0)*(z-z0)/(z1-z0);assert(z>=z0-1e-6&&z<=z1+1e-6);assert(Math.abs(-v.x/S+(.5906234383583069-.5868747234344482)/2)<=w+1e-6)}
  assert(points.filter(v=>Math.abs(v.y/S+oz-z0)<1e-6).length>=40);assert(points.filter(v=>Math.abs(v.y/S+oz-z1)<1e-6).length>=40);
 }
 console.log(file+': PASS seven unique panes; 0/50/100% absolute travel; door/frame/body/hatch ownership; fixed and straight-edged windscreen/rear pane');
}
