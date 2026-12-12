import assert from 'node:assert/strict';
import {Box3,PerspectiveCamera,Vector3,Raycaster,Mesh,BoxGeometry,MeshBasicMaterial} from 'three';
import fs from 'node:fs';
import {buildProjectBillboards} from '../src/stations/project-billboards.js';
import {cities} from '../src/stations/cities.js';
import {mapRoutes} from '../src/transit-map-layout.js';
import {buildEnvironment,buildEnvironmentAsync} from '../src/stations/build-environment.js';
import {buildTicketHall,ticketHallView} from '../src/stations/build-ticket-hall.js';
import {lightFlicker} from '../src/stations/light-flicker.js';
import {renderingProfile,prefersLightRendering,RouteCache,FrameQuality} from '../src/stations/performance.js';

assert.equal(cities.toronto.line,'Projects & Builds');
assert.deepEqual(cities.toronto.stops,['NeuroNorth','SHADE','Banger Generator','Watchtower','Timetable Builder']);
assert.equal(cities.newyork.line,'Games');
assert.equal(cities.newyork.stops[0],'Flock');

// Geometry/resource checks need a canvas-shaped object, not a browser renderer.
// Visual appearance and imported props are checked separately in the browser.
const context=new Proxy({}, {get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
globalThis.Path2D = class Path2D {};
for(const theme of Object.values(cities)){
  const layout=mapRoutes[theme.id];
  assert.equal(layout.points.length,theme.stops.length);
  assert.equal(layout.labels.length,theme.stops.length);
  const environment=buildEnvironment(theme,{},28);
  assert.equal(environment.stations.length,theme.stops.length);
  assert.ok(environment.stats.meshes<400,`${theme.city}: excessive route objects`);
  assert.ok(environment.stats.textureBytes<100*1048576,`${theme.city}: environment texture budget`);
  assert.ok(environment.stats.lights<=theme.stops.length*4,`${theme.city}: excessive live lights`);
  environment.root.updateMatrixWorld(true);
  const bounds=new Box3().setFromObject(environment.root);
  assert.ok([...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite));
  assert.ok(bounds.max.y<20,`${theme.city}: unexpected vertical scale`);
  assert.ok(bounds.min.z<-50 && bounds.max.z>15,`${theme.city}: route coverage`);
  for(const station of environment.stations){assert.equal(station.mount.visible,false);assert.equal(station.mount.userData.dynamic,true);}
  let instances=0;environment.root.traverse(node=>{if(node.isInstancedMesh)instances+=node.count;});
  assert.ok(instances>100,`${theme.city}: repeated structures were not instanced`);
  environment.root.traverse(node=>{
    if(node.name==='platform-facing-bench'){
      const front=new Vector3(0,0,1).transformDirection(node.matrixWorld);
      assert.ok(front.x>.99 && Math.abs(front.z)<.01,`${theme.city}: seating should face the platform edge`);
    }
  });
  for(const step of [0,Math.floor(theme.stops.length/2),theme.stops.length-1]){
    environment.update(0,true,.016,step*28);
    let live=0,visibleMeshes=0;environment.root.traverseVisible(node=>{if(node.isPointLight)live++;if(node.isMesh)visibleMeshes++;});
    assert.ok(live<=12,`${theme.city}: only nearby station lights may be active`);
    assert.equal(live,environment.stats.lights,`${theme.city}: shader light count must stay fixed`);
    assert.ok(visibleMeshes<250,`${theme.city}: nearby geometry budget`);
  }
  assert.ok(bounds.min.z<-(theme.stops.length-1)*28,`${theme.city}: last stop has no scenery`);
  const stats=environment.stats;
  assert.equal(stats.flickeringFixtures,theme.stops.length,`${theme.city}: exactly one fixture per station should flicker`);
  environment.update(0,true);
  const lights=[];environment.root.traverse(node=>{if(node.isPointLight)lights.push([node,node.intensity]);});
  environment.update(1.15);
  const dimmed=lights.filter(([lamp,baseline])=>lamp.intensity<baseline);
  assert.ok(dimmed.length>0&&dimmed.length<lights.length,`${theme.city}: flicker should affect only selected lights`);
  environment.update(1.15,true);
  for(const [lamp,baseline] of lights)assert.equal(lamp.intensity,baseline,`${theme.city}: reduced motion must restore steady lighting`);
  environment.dispose();assert.equal(environment.root.parent,null);
  const rebuilt=buildEnvironment(theme,{},28);
  assert.deepEqual(rebuilt.stats,stats,`${theme.city}: rebuilding changes resource counts`);
  rebuilt.dispose();
  const mobile=buildEnvironment(theme,{},28,{quality:renderingProfile({mobile:true})});
  assert.ok(mobile.stats.textureBytes<25*1048576,`${theme.city}: mobile environment texture budget`);
  assert.ok(mobile.stats.lights<=6,`${theme.city}: mobile light budget`);
  mobile.dispose();
  console.log(`${theme.city}: ${stats.meshes} draw objects, ${stats.lights} lights, ${instances} instanced pieces; rebuild stable`);
}
for(let seed=0;seed<3;seed++){
  let darkest=1;let dips=0;let wasDim=false;
  for(let time=0;time<20;time+=.02){
    const amount=lightFlicker(time,seed,.92);darkest=Math.min(darkest,amount);
    const dim=amount<.5;if(dim&&!wasDim)dips++;wasDim=dim;
  }
  assert.ok(darkest<.15,'A selected fixture should have clearly visible near-off dips');
  assert.ok(dips>=5,'Flicker should recur several times within twenty seconds');
}

const hall=buildTicketHall({},{});
assert.ok(hall.root.getObjectByName('ticket-hall-subway-map'));
assert.equal(hall.stats.gates,4);
assert.ok(hall.stats.meshes<200,'Ticket hall and counter objects draw budget');
assert.ok(hall.stats.lights<=12,'Ticket hall light budget');
const hallBounds=new Box3().setFromObject(hall.root);
assert.ok([...hallBounds.min.toArray(),...hallBounds.max.toArray()].every(Number.isFinite));
assert.equal(hall.deskObjects.entries.size,4);
assert.deepEqual([...hall.deskObjects.entries.keys()],['mumbai','toronto','newyork','singapore']);
assert.ok(hall.gateX('toronto')<hall.gateX('newyork'),'Projects must remain before Games');
// The physical props and their projected selection labels must fit the camera
// on both layouts. This catches props falling offscreen when counter framing changes.
for(const [width,height] of [[1440,900],[1100,800],[390,844],[320,900],[760,700]]){
  const {compact,fov,position,target}=ticketHallView(width,height);
  hall.layout(compact);
  const camera=new PerspectiveCamera(fov,width/height,.1,180);
  camera.position.fromArray(position);camera.lookAt(...target);camera.updateMatrixWorld();
  for(const entry of hall.deskObjects.entries.values()){
    const projected=entry.group.localToWorld(new Vector3(0,.7,0)).project(camera);
    assert.ok(Math.abs(projected.x)<.95 && Math.abs(projected.y)<.85,`Counter prop outside ${width}x${height} camera`);
    const {surface}=entry.sign;surface.updateWorldMatrix(true,false);
    assert.ok(surface.isMesh,'Route labels must be actual scene surfaces');
    const signBounds=new Box3().setFromObject(entry.sign.root);
    assert.ok(signBounds.min.z<8&&signBounds.max.z>8,'Route sign must mount against the front of the counter');
    assert.ok(signBounds.max.y<1.65,'Route sign must be mounted below the countertop');
    const bounds=surface.geometry.boundingBox;
    for(let corner=0;corner<4;corner++){
      const labelPoint=new Vector3(corner&1?bounds.max.x:bounds.min.x,corner&2?bounds.max.y:bounds.min.y,0).applyMatrix4(surface.matrixWorld).project(camera);
      assert.ok(Math.abs(labelPoint.x)<.98&&Math.abs(labelPoint.y)<.98,`Counter sign outside ${width}x${height} camera`);
    }
  }
}
hall.hover('mumbai');hall.board('mumbai');hall.update(2,true,.05);
const hallStats=hall.stats;hall.dispose();
const rebuiltHall=buildTicketHall({},{});assert.deepEqual(rebuiltHall.stats,hallStats);rebuiltHall.dispose();
console.log(`Ticket hall: ${hallStats.meshes} draw objects, ${hallStats.lights} lights, four gates; rebuild stable`);

// Exercise the physical content surface and an obstruction in the same raycast.
context.measureText=text=>({width:text.length*20});
globalThis.Image=class{width=800;height=500;set src(value){queueMicrotask(()=>this.onload());}};
const demo={id:'sample',name:'Sample project',category:'Build',summary:'An integrated platform project exhibit.',stack:['Three.js'],images:[{src:'/sample.png'}]};
const exhibits=await buildProjectBillboards([demo]);
exhibits.root.visible=true;exhibits.root.updateMatrixWorld(true);
const face=exhibits.entries[0].surface;
const exhibitBounds=new Box3().setFromObject(exhibits.root);
assert.ok(exhibitBounds.max.x<-1.8,'Billboard must stay left of the pillar row');
assert.ok(exhibitBounds.getSize(new Vector3()).x<3.3,'Billboard must remain a compact portrait sign');
assert.equal(face.material.depthTest,true);assert.equal(face.material.depthWrite,true);
const eye=new Vector3(-1.5,2.35,17),aim=face.getWorldPosition(new Vector3());
const ray=new Raycaster(eye,aim.clone().sub(eye).normalize());
assert.equal(ray.intersectObject(exhibits.root,true)[0].object,face,'Visible board must be selectable');
const obstruction=new Mesh(new BoxGeometry(.8,6,.8),new MeshBasicMaterial());
obstruction.position.lerpVectors(eye,aim,.5);obstruction.updateMatrixWorld(true);
assert.equal(ray.intersectObjects([exhibits.root,obstruction],true)[0].object,obstruction,'A foreground pillar must block board picking');
obstruction.geometry.dispose();obstruction.material.dispose();exhibits.dispose();
console.log('Physical project board: depth-tested surface, selectable face, foreground obstruction respected');

const content=JSON.parse(fs.readFileSync('src/projects.json','utf8'));
const visibleProjects=content.filter(project=>cities.toronto.stops.includes(project.name));
assert.deepEqual(visibleProjects.map(project=>project.name),cities.toronto.stops);
assert.deepEqual(content.filter(project=>!visibleProjects.includes(project)).map(project=>project.id),['glacier','stock-trader','ghostnote','scrat']);
assert.deepEqual(content.filter(project=>project.pending).map(project=>project.id),['glacier']);
for(const project of content){
  if(!project.pending){assert.ok(project.body?.length>20);assert.ok(project.images.length>0);}
  for(const image of project.images)assert.ok(fs.existsSync(`public${image.src}`),`${project.name}: missing image ${image.src}`);
}
const fullRoute=await buildProjectBillboards(visibleProjects);
assert.equal(fullRoute.entries.length,5);fullRoute.dispose();
console.log('Projects route: five visible stops, four retained hidden records; images and billboard generation verified');

const routes=JSON.parse(fs.readFileSync('src/route-content.json','utf8'));
assert.deepEqual(cities.newyork.stops,['Flock','Graviton','Lunch Brake','Hunter’s Hollow','Trial in Error','Midnight Assassin']);
assert.deepEqual(cities.mumbai.stops,['Tides','BACSA','Mindgate Internship','UofT','Volunteering','UWC High School']);
assert.deepEqual(cities.singapore.stops,['Silver Linings','Drumming History','Art','Video Editing']);
assert.ok(routes.newyork.some(stop=>stop.id==='missiles'));
assert.ok(routes.singapore.some(stop=>stop.id==='performances'));
assert.deepEqual(routes.singapore.filter(stop=>stop.pending&&cities.singapore.stops.includes(stop.name)).map(stop=>stop.id),['drumming-history','art','video-editing']);
for(const [city,entries] of Object.entries(routes)){
  const visibleEntries=entries.filter(entry=>cities[city].stops.includes(entry.name));
  assert.deepEqual(visibleEntries.map(entry=>entry.name),cities[city].stops);
  for(const entry of entries){
    assert.ok(Array.isArray(entry.images)&&Array.isArray(entry.stack)&&Array.isArray(entry.links));
    if(entry.pending)assert.equal(entry.body,'');
    else assert.ok(entry.body.length>20,`${entry.name}: expected sourced content`);
    for(const image of entry.images)assert.ok(fs.existsSync(`public${image.src}`),`${entry.name}: image missing`);
    if(entry.previewImage)assert.ok(fs.existsSync(`public${entry.previewImage}`));
    for(const section of entry.featureSections||[])for(const item of section.items)assert.ok(!/<[^>]+>/.test(item.detail),'Source HTML must become plain text');
  }
  const boards=await buildProjectBillboards(visibleEntries,28,cities[city]);
  assert.equal(boards.entries.length,visibleEntries.length);boards.dispose();
}
console.log('Games, Experience and Music: source-backed content, exact route order, local images and pending stops verified');

// Async preparation must preserve the scene and give input a turn to run.
let yielded=false;setTimeout(()=>{yielded=true;},0);
const prepared=await buildEnvironmentAsync(cities.toronto,{},28,{quality:renderingProfile({mobile:true})});
assert.ok(yielded,'Route preparation must yield to the browser');
const immediate=buildEnvironment(cities.toronto,{},28,{quality:renderingProfile({mobile:true})});
assert.deepEqual(prepared.stats,immediate.stats,'Async preparation must preserve scene resources');
prepared.dispose();immediate.dispose();

const evictions=[];const cache=new RouteCache(2);
cache.put('a',{dispose:()=>evictions.push('a')});cache.put('b',{dispose:()=>evictions.push('b')});
cache.get('a');cache.put('c',{dispose:()=>evictions.push('c')});
assert.deepEqual(evictions,['b'],'Evict the least recently used route');cache.dispose();
assert.equal(evictions.length,3,'All cached routes must be disposed exactly once');

const adaptive=new FrameQuality(renderingProfile({mobile:true}),3);
for(let i=0;i<120;i++)adaptive.sample(35,10000+i);
assert.ok(adaptive.ratio<1.25,'Sustained slow frames should reduce resolution');
for(let i=0;i<1200;i++)adaptive.sample(40,20000+i*100);
assert.ok(adaptive.ratio>=.85,'Adaptive resolution must respect its lower quality bound');
console.log('Performance: async construction yields, phone texture/light budgets, fixed light counts, bounded route cache and adaptive quality verified');

assert.equal(prefersLightRendering({}),false);
assert.equal(prefersLightRendering({deviceMemory:4,hardwareConcurrency:8}),true);
assert.equal(prefersLightRendering({deviceMemory:16,hardwareConcurrency:4}),true);
assert.equal(prefersLightRendering({deviceMemory:16,hardwareConcurrency:12}),false);
assert.equal(prefersLightRendering({mode:'low',deviceMemory:16,hardwareConcurrency:12}),true);
assert.equal(prefersLightRendering({mode:'high',deviceMemory:2,hardwareConcurrency:2}),false);
const olderDesktop=renderingProfile({lowPower:true});
assert.equal(olderDesktop.lightBudget,6);assert.equal(olderDesktop.cacheSize,1);assert.equal(olderDesktop.maxPixelRatio,1.25);
console.log('Older desktops: constrained hardware and explicit quality overrides select bounded rendering settings');
