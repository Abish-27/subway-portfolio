import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Box3,Vector3,Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createRailParticles} from '../src/stations/rail-particles.js';
import {prepareStationClock,prepareStationBench} from '../src/stations/station-props.js';
import {buildEnvironment} from '../src/stations/build-environment.js';
import {cities} from '../src/stations/cities.js';

const atlasBytes=fs.readFileSync('public/textures/rail-brake-sparks-sheet.png');
assert.equal(atlasBytes.readUInt32BE(16),2304);
assert.equal(atlasBytes.readUInt32BE(20),880);
assert.ok(atlasBytes.length<1200000,'Sprite atlas transfer budget');
for(const mobile of [false,true]){
  let seed=19;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  const atlas=new Texture(),effect=createRailParticles({mobile,random,atlas});
  const cubes=effect.root.getObjectByName('generated-rail-sparks');
  const smoke=effect.root.getObjectByName('sprite-sheet-smoke');
  assert.ok(cubes.isInstancedMesh,'Sparks must be real GPU-instanced cubes');
  assert.equal(cubes.geometry.index.count,36,'Each particle must have twelve cube triangles');
  assert.equal(cubes.castShadow,false,'Particle cubes must not add a shadow pass');
  assert.equal(atlas.generateMipmaps,false);
  assert.equal(smoke.material.uniforms.sheet.value,atlas);
  const matrices=cubes.instanceMatrix.array,attributes={...cubes.geometry.attributes},smokeAttributes={...smoke.geometry.attributes};
  effect.update(1/60,0);
  for(let i=1;i<=600;i++)effect.update(1/60,-i*.35);
  assert.ok(effect.stats.parents>0&&effect.stats.fragments>0,'Large cubes and smaller fragments must coexist');
  assert.ok(effect.stats.splitEvents>0&&effect.stats.smokeEmissions>0);
  assert.ok(effect.stats.smoke>0,'Dissolving fragments must emit supplied smoke');
  assert.ok(effect.stats.active<=effect.stats.capacity);
  assert.equal(effect.stats.sparkCapacity,mobile?72:180);
  assert.equal(effect.stats.smokeCapacity,mobile?8:16);
  assert.equal(cubes.count,effect.stats.parents+effect.stats.fragments);
  assert.equal(effect.stats.drawCalls,3,'Cubes, bounded halos and smoke must stay at three shared draws');
  const halos=effect.root.getObjectByName('rail-cube-glow');
  assert.equal(halos.geometry.drawRange.count,cubes.count);
  assert.equal(halos.geometry.attributes.color.array,cubes.geometry.attributes.cubeColor.array,'Halo colors must share the cube buffer');
  assert.equal(halos.material.depthWrite,false);
  assert.equal(halos.material.uniforms.maxSize.value,mobile?32:48);
  assert.equal(cubes.instanceMatrix.array,matrices);
  for(const [key,value] of Object.entries(attributes))assert.equal(cubes.geometry.attributes[key],value,'Cube buffers must be reused');
  for(const [key,value] of Object.entries(smokeAttributes))assert.equal(smoke.geometry.attributes[key],value,'Smoke buffers must be reused');
  for(const value of [...matrices,...smokeAttributes.position.array])assert.ok(Number.isFinite(value));
  for(let i=0;i<300;i++)effect.update(1/60,-210);
  assert.equal(effect.stats.active,0,'All stages must expire after stopping');
  for(let i=1;i<=120;i++)effect.update(1/60,-210+i*.35);
  assert.ok(effect.stats.parents>0&&effect.stats.fragments>0,'Reverse travel must preserve the full lifecycle');
  effect.update(1/60,-168,{enabled:false});
  assert.equal(effect.stats.active,0,'Reduced motion must clear cubes, fragments and smoke');
  assert.ok(effect.root.children.every(child=>!child.visible));
  effect.update(1/60,0);assert.equal(effect.stats.active,0,'Teleports must clear every stage');
  let disposed=0;
  for(const layer of [cubes,smoke,effect.root.getObjectByName('rail-cube-glow')]){
    layer.geometry.addEventListener('dispose',()=>disposed++);
    layer.material.addEventListener('dispose',()=>disposed++);
  }
  cubes.addEventListener('dispose',()=>disposed++);
  atlas.addEventListener('dispose',()=>disposed++);
  effect.dispose();assert.equal(disposed,8,'Release instances, all three geometries/materials and the atlas');
}
// One isolated cube must fracture exactly once, travel farther, then overlap smoke.
for(const mobile of [false,true]){
  const effect=createRailParticles({mobile,random:()=>0,atlas:new Texture()});
  const cubes=effect.root.getObjectByName('generated-rail-sparks');
  effect.update(.05,0);
  // Enough credit for exactly one parent, without further movement afterward.
  const steps=mobile?4:2;
  for(let i=1;i<=steps;i++)effect.update(.05,-i*.5);
  assert.equal(effect.stats.parents,1);
  const parentEdge=Math.hypot(cubes.instanceMatrix.array[0],cubes.instanceMatrix.array[1],cubes.instanceMatrix.array[2]);
  const stop=-steps*.5;
  for(let i=0;i<8;i++)effect.update(.05,stop);
  assert.equal(effect.stats.splitEvents,1,'Fragmentation must be bounded to one generation');
  assert.equal(effect.stats.parents,0);
  assert.equal(effect.stats.fragments,mobile?3:5);
  const fragmentEdge=Math.hypot(cubes.instanceMatrix.array[0],cubes.instanceMatrix.array[1],cubes.instanceMatrix.array[2]);
  assert.ok(fragmentEdge<parentEdge*.5,'Earlier splits must produce even smaller cubes');
  assert.ok(cubes.instanceMatrix.array[14]> -.15,'Fragments must already travel over 1.5 meters during the earlier breakup');
  for(let i=0;i<16;i++)effect.update(.05,stop);
  assert.ok(effect.stats.fragments>0&&effect.stats.smoke>0,'Smoke must overlap dissolving fragments after a longer flight');
  assert.ok(cubes.instanceMatrix.array[14]>2,'The dissolving wake must reach at least 3.65 meters behind its wheel');
  for(let i=0;i<100;i++)effect.update(.05,stop);
  assert.equal(effect.stats.splitEvents,1,'Fragments must not split recursively');
  assert.equal(effect.stats.active,0);
  effect.dispose();
}
for(const direction of [-1,1]){
  const effect=createRailParticles({random:()=>0});
  effect.update(.05,0);effect.update(.05,direction*.5);effect.update(.05,direction);
  const cubes=effect.root.getObjectByName('generated-rail-sparks');
  const firstZ=cubes.instanceMatrix.array[14];
  assert.ok(direction<0?firstZ>-1.65:firstZ< -1.65,'Cube flight must oppose train travel');
  effect.dispose();
}
console.log('Cube lifecycle: real instanced geometry, one bounded split, smaller children, longer flight, overlapping asset smoke, three-draw glow budget, reversal, reset and disposal verified');
// Load the actual production GLB geometry in Node, omitting only image decoding.
async function geometryOnly(path){
  const bytes=fs.readFileSync(path),jsonLength=bytes.readUInt32LE(12);
  const data=JSON.parse(bytes.subarray(20,20+jsonLength).toString());
  const binStart=20+jsonLength+8;
  data.buffers[0].uri=`data:application/octet-stream;base64,${bytes.subarray(binStart).toString('base64')}`;
  for(const mesh of data.meshes)for(const primitive of mesh.primitives)delete primitive.material;
  delete data.materials;delete data.images;delete data.textures;
  return (await new GLTFLoader().parseAsync(JSON.stringify(data),'' )).scene;
}
globalThis.ProgressEvent=class{};
const clock=prepareStationClock(await geometryOnly('public/models/props/analog-clock-google.glb'));
const bounds=new Box3().setFromObject(clock),size=bounds.getSize(new Vector3());
assert.ok(Math.abs(size.y-1)<.001&&Math.abs(size.x-1)<.001,'Clock should be upright with a round dial');
assert.ok(size.z<.15,'Clock depth must face the railway camera');
assert.ok(bounds.getCenter(new Vector3()).length()<.001,'Clock pivot must be centered');
const vending=await geometryOnly('public/models/props/vending-machine-jtoastie.glb');
const vendingBounds=new Box3().setFromObject(vending);
assert.ok(Math.abs(vendingBounds.min.y)<.001);
assert.ok(Math.abs(vendingBounds.max.y-2.2)<.001);
assert.ok(fs.statSync('public/models/props/vending-machine-jtoastie.glb').size<220000);
const templates={station_clock:clock,vending_machine:vending,bench_metro:prepareStationBench(await geometryOnly('public/models/subway/glb/bench_metro.glb'))};
const context=new Proxy({}, {get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
for(const theme of Object.values(cities)){
  const env=buildEnvironment(theme,templates);
  assert.ok(env.stats.meshes<400,`${theme.city}: imported prop budget`);
  console.log(`${theme.city}: ${env.stats.meshes} draw objects with imported clocks, seating and vending machines`);
  env.dispose();
}
console.log('Rail effects: bounded buffers, bidirectional movement, stop/fade, reduced motion, teleport reset and disposal verified; production prop bounds/budgets pass');
