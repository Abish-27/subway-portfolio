import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Box3,Vector3,Texture,Group,Mesh,BoxGeometry,MeshStandardMaterial} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {TRAIN_MODELS,TrainFleet,buildTrainModel,readTrainChoice,saveTrainChoice,DEFAULT_TRAIN} from '../src/trains/train-fleet.js';
import {createRailParticles} from '../src/stations/rail-particles.js';

globalThis.ProgressEvent=class{};
async function geometryOnly(name){
  const bytes=fs.readFileSync(`public/models/${name}.glb`),length=bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.subarray(20,20+length).toString());
  json.buffers[0].uri=`data:application/octet-stream;base64,${bytes.subarray(28+length).toString('base64')}`;
  for(const mesh of json.meshes)for(const primitive of mesh.primitives)delete primitive.material;
  delete json.materials;delete json.textures;delete json.images;
  return (await new GLTFLoader().parseAsync(JSON.stringify(json),'')).scene;
}
assert.deepEqual(TRAIN_MODELS.map(model=>model.id),['bullet','square','steam','double']);
assert.equal(readTrainChoice({getItem:()=>null}),DEFAULT_TRAIN);
assert.equal(readTrainChoice({getItem:()=> 'invalid'}),DEFAULT_TRAIN);
assert.equal(readTrainChoice({getItem:()=>{throw Error('Blocked storage');}}),DEFAULT_TRAIN);
let stored;saveTrainChoice({setItem:(key,id)=>stored=id},'steam');assert.equal(stored,'steam');
assert.doesNotThrow(()=>saveTrainChoice({setItem:()=>{throw Error('Quota');}},'double'));
const palette=new Texture();let paletteDisposed=0;palette.addEventListener('dispose',()=>paletteDisposed++);
for(const definition of TRAIN_MODELS){
  assert.ok(fs.existsSync(`public${definition.image}`));
  const sources=Object.fromEntries(await Promise.all([...new Set(definition.cars)].map(async name=>[name,await geometryOnly(name)])));
  const bundle=buildTrainModel(definition,sources,palette);
  const bounds=new Box3().setFromObject(bundle.root),size=bounds.getSize(new Vector3());
  assert.ok(size.x<=2.701&&size.y<=4.451&&size.z<=10.401,`${definition.id}: platform/roof/length clearance`);
  assert.ok(Math.abs(bounds.min.y)<.001&&Math.abs(bounds.getCenter(new Vector3()).x)<.001);
  for(const car of bundle.root.children){
    const facing=new Vector3(0,0,1).transformDirection(car.matrixWorld);
    const rearCab=car.name==='rear-car'&&definition.id!=='steam';
    assert.ok(rearCab?facing.z>.999:facing.z<-.999,`${definition.id}: cab ends must face outward`);
  }
  if(definition.id==='steam'){
    assert.ok(bundle.root.children[0].getObjectByName('train-locomotive-a'),'Steam engine must lead its passenger coach');
    assert.ok(bundle.root.getObjectByName('coach-rear-window'),'Steam coach must retain its source-derived rear window');
  }
  assert.equal(bundle.railContacts.bogies.length,4);
  assert.ok(bundle.railContacts.bogies.every((z,index,all)=>Number.isFinite(z)&&z>=bounds.min.z&&z<=bounds.max.z&&(!index||z>=all[index-1])));
  assert.ok(bundle.railContacts.halfGauge>=.65&&bundle.railContacts.halfGauge<=1.08);
  assert.ok(bundle.stats.meshes<=16&&bundle.stats.triangles<5500,'Train draw/triangle budget');
  bundle.root.traverse(node=>{if(node.isMesh)for(const material of [node.material].flat())assert.equal(material.map,palette);});
  const particles=createRailParticles({random:()=>0});
  particles.update(.05,0,{contacts:bundle.railContacts});
  for(let i=1;i<=4;i++)particles.update(.05,-i*.5,{contacts:bundle.railContacts});
  const cubes=particles.root.getObjectByName('generated-rail-sparks');
  assert.ok(cubes.count>0);
  assert.ok(cubes.instanceMatrix.array[14]>bundle.railContacts.bogies[0],'Trail must follow the selected train wheels');
  particles.dispose();
  console.log(`${definition.name}: ${size.x.toFixed(2)} x ${size.y.toFixed(2)} x ${size.z.toFixed(2)} m; ${bundle.stats.triangles} triangles; four wheel contacts`);
  bundle.dispose();bundle.dispose();assert.equal(paletteDisposed,0,'A train must never dispose the shared palette');
}
function synthetic(){const root=new Group();root.add(new Mesh(new BoxGeometry(1,1,2),new MeshStandardMaterial()));return root;}
for(const cacheLimit of [1,2]){
  let loads=0;const fleet=new TrainFleet({loadModel:async()=>{loads++;return synthetic();},sharedTexture:palette,cacheLimit});
  const bullet=await fleet.select('bullet');assert.equal(loads,1,'Repeated motor cars should load one file');
  assert.equal(await fleet.select('bullet'),bullet);assert.equal(loads,1);
  let disposed=0;bullet.root.traverse(node=>{if(node.isMesh)node.material.addEventListener('dispose',()=>disposed++);});
  await fleet.select('square');await fleet.select('steam');await fleet.select('double');
  assert.ok(fleet.cache.size<=cacheLimit);
  assert.equal(fleet.current.id,'double');assert.ok(disposed>0,'Eviction must release unused model materials');
  fleet.dispose();assert.equal(fleet.cache.size,0);
}
// Newer selections win even when older files finish later.
const pending=new Map();
const fleet=new TrainFleet({sharedTexture:palette,cacheLimit:1,loadModel:name=>new Promise((resolve,reject)=>pending.set(name,{resolve,reject}))});
const slow=fleet.select('bullet'),fast=fleet.select('square');
pending.get('train-electric-square-a').resolve(synthetic());
assert.equal((await fast).id,'square');
pending.get('train-electric-bullet-a').resolve(synthetic());
assert.equal(await slow,null);assert.equal(fleet.current.id,'square');assert.equal(fleet.cache.size,1);
const failed=fleet.select('double');pending.get('train-electric-double-a').reject(Error('Test network failure'));
await assert.rejects(failed);assert.equal(fleet.current.id,'square','A failed switch must keep the current train');
const cancelled=fleet.select('bullet');fleet.cancel();pending.get('train-electric-bullet-a').resolve(synthetic());
assert.equal(await cancelled,null);assert.equal(fleet.current.id,'square');assert.equal(fleet.cache.size,1);
fleet.dispose();palette.dispose();assert.equal(paletteDisposed,1);
console.log('Train picker: exact chosen models, real model clearances, wheel alignment, shared texture, lazy loading, bounded cache, stale loads, errors, cancellation and persistence verified');
