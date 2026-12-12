import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Box3,Vector3,Group,Raycaster,PerspectiveCamera,Texture,Mesh,PlaneGeometry,MeshStandardMaterial} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {architectureKit,architectureNames} from '../src/stations/architecture.js';
import {buildTicketHall,ticketHallView} from '../src/stations/build-ticket-hall.js';
import {buildEnvironment} from '../src/stations/build-environment.js';
import {cities} from '../src/stations/cities.js';
import {prepareStationBench,prepareStationClock,shareStationAtlas} from '../src/stations/station-props.js';
import {renderingProfile} from '../src/stations/performance.js';

// Parse the production mesh buffers and material layout. Omit image decoding
// for Node, retaining every primitive, transform, UV and material slot.
globalThis.ProgressEvent=class{};
const context=new Proxy({}, {get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
globalThis.Path2D=class{};
async function load(file){
  const bytes=fs.readFileSync(file),length=bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.subarray(20,20+length));
  json.buffers[0].uri=`data:application/octet-stream;base64,${bytes.subarray(28+length).toString('base64')}`;
  for(const material of json.materials||[]){
    delete material.pbrMetallicRoughness?.baseColorTexture;
    delete material.pbrMetallicRoughness?.metallicRoughnessTexture;
    delete material.emissiveTexture;delete material.normalTexture;delete material.occlusionTexture;
    delete material.extensions;
  }
  delete json.textures;delete json.images;
  const gltf=await new GLTFLoader().parseAsync(JSON.stringify(json),'');gltf.scene.animations=gltf.animations;return gltf.scene;
}
const atlasA=new Texture(),atlasB=new Texture();atlasA.name=atlasB.name='atlas';
const sampleA=new Mesh(new PlaneGeometry(),new MeshStandardMaterial({map:atlasA}));
const sampleB=new Mesh(new PlaneGeometry(),new MeshStandardMaterial({map:atlasB}));
let duplicateDisposed=0;atlasB.addEventListener('dispose',()=>duplicateDisposed++);
assert.equal(shareStationAtlas([sampleA,sampleB]),1);
assert.equal(sampleA.material.map,sampleB.material.map);
assert.equal(duplicateDisposed,1,'Redundant texture wrappers must be released');
for(const sample of [sampleA,sampleB]){sample.geometry.dispose();sample.material.dispose();}atlasA.dispose();
const templates={};let bytes=0,geometryDisposals=0;
for(const name of architectureNames){
  const file=`public/models/architecture/${name}.glb`;bytes+=fs.statSync(file).size;
  templates[`architecture-${name}`]=await load(file);
  templates[`architecture-${name}`].traverse(node=>{if(node.isMesh)for(const material of [node.material].flat())assert.equal(material.transparent,false,`${name}: architectural surfaces must remain opaque`);});
}
assert.ok(bytes<180*1024,'Architecture download must stay below 180 KiB');
for(const name of ['bench_metro','bin_metro','fare_gate','ticket_machine','lamp_trough_metro','wall_metro','ceiling_metro','floor_platform'])templates[name]=await load(`public/models/subway/glb/${name}.glb`);
templates.route_sign=await load('public/models/desk-props/route-placard.glb');
templates.bench_metro=prepareStationBench(templates.bench_metro);
templates.station_clock=prepareStationClock(await load('public/models/props/analog-clock-google.glb'));
templates.vending_machine=await load('public/models/props/vending-machine-jtoastie.glb');
for(const source of Object.values(templates))source.traverse(node=>{if(node.isMesh)node.geometry.addEventListener('dispose',()=>geometryDisposals++);});

const owned=new Set(),kit=architectureKit(templates,value=>(owned.add(value),value));
const parent=new Group();
const arch=kit(parent,'arch',0,0,0,4.35,5.3,.55);
parent.updateMatrixWorld(true);
const bounds=new Box3().setFromObject(arch),size=bounds.getSize(new Vector3());
assert.ok(size.distanceTo(new Vector3(4.35,5.3,.55))<.001,'Imported modules must fit the requested world dimensions');
assert.ok(Math.abs(bounds.min.y)<.001,'Module pivot must rest on the floor');
assert.equal(new Raycaster(new Vector3(0,1,3),new Vector3(0,0,-1)).intersectObject(arch,true).length,0,'The boarding arch must retain its open passage');
assert.ok(new Raycaster(new Vector3(2,1,3),new Vector3(0,0,-1)).intersectObject(arch,true).length>0,'Arch jambs must exist');
const before=owned.size;kit(parent,'arch',5,0,0,4.35,5.3,.55);
assert.equal(owned.size,before,'Repeated modules must share material variants');
for(const material of owned)material.dispose();

const furniture=Object.fromEntries(await Promise.all(['pottedPlant','benchCushion','desk','computerScreen','computerKeyboard'].map(async name=>[name,await load(`public/models/furniture/${name}.glb`)])));
const consoleTemplate=await load('public/models/desk-props/game-child.glb');
function measure(root){let draws=0,triangles=0;root.traverseVisible(node=>{if(node.isMesh){draws+=Array.isArray(node.material)?node.material.length:1;triangles+=(node.geometry.index?.count||node.geometry.attributes.position.count)/3*(node.isInstancedMesh?node.count:1);}});return {draws,triangles};}
for(const mobile of [false,true]){
  const quality=renderingProfile({mobile});
  for(const theme of Object.values(cities)){
    const env=buildEnvironment(theme,templates,28,{quality});
    const baseline=env.stats;
    assert.ok(baseline.meshes<320,'Imported route object budget');
    for(const stop of [0,theme.stops.length-1]){
      env.update(0,true,.016,stop*28);
      const metrics=measure(env.root);
      assert.ok(metrics.draws<260,`${theme.id}: nearby draw budget`);
      assert.ok(metrics.triangles<150000,`${theme.id}: nearby triangle budget`);
      const bounds=new Box3().setFromObject(env.root);
      assert.ok([...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite));
      console.log(`${mobile?'Mobile':'Desktop'} ${theme.id} stop ${stop}: ${metrics.draws} draws, ${Math.round(metrics.triangles)} triangles`);
    }
    env.dispose();
    const rebuilt=buildEnvironment(theme,templates,28,{quality});assert.deepEqual(rebuilt.stats,baseline);rebuilt.dispose();
  }
  const hall=buildTicketHall(templates,furniture,templates.fare_gate.animations,consoleTemplate,{quality});
  assert.ok(hall.stats.lights<=quality.lightBudget,'Hall must respect phone/desktop light budgets');
  hall.layout(mobile);hall.root.updateMatrixWorld(true);
  const [width,height]=mobile?[390,844]:[1440,900];
  const {fov,position,target}=ticketHallView(width,height);
  const camera=new PerspectiveCamera(fov,width/height,.1,180);
  camera.position.fromArray(position);camera.lookAt(...target);camera.updateMatrixWorld();
  for(const entry of hall.deskObjects.entries.values()){
    const {surface}=entry.sign,bounds=surface.geometry.boundingBox;
    const frame=entry.sign.root.getObjectByName('counter-sign-frame');
    assert.ok(frame?.geometry===templates.route_sign.getObjectByName('departure_board').geometry,'Counter signs must use the departure-board frame');
    for(const [x,y] of [[0,.05],[-.95,-.93],[.95,-.93],[-.95,.93],[.95,.93]]){
      const point=new Vector3(bounds.max.x*x,bounds.max.y*y,0).applyMatrix4(surface.matrixWorld);
      const ray=new Raycaster(camera.position,point.clone().sub(camera.position).normalize());
      const hit=ray.intersectObject(hall.root,true)[0];
      assert.ok(hit?.object===surface,`${mobile?'Mobile':'Desktop'} ${surface.name} is obstructed at ${x}, ${y} by ${hit?.object.name||hit?.object.parent?.name||hit?.object.type}`);
    }
  }
  const metrics=measure(hall.root);
  assert.ok(metrics.draws<240&&metrics.triangles<100000,'Imported hall rendering budget');
  assert.ok(hall.root.getObjectByName('kit-counter')&&hall.root.getObjectByName('kit-arch')&&hall.root.getObjectByName('kit-roof'));
  hall.dispose();console.log(`${mobile?'Mobile':'Desktop'} hall: ${metrics.draws} draws, ${Math.round(metrics.triangles)} triangles`);
}
assert.equal(geometryDisposals,0,'Disposing one environment must never destroy reusable source geometry');
console.log(`Architecture: ${(bytes/1024).toFixed(1)} KiB, source GLBs, passage clearance, material reuse, scene budgets and shared geometry ownership verified`);
