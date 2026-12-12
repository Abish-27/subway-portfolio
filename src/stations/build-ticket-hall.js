import {architectureKit} from './architecture.js';
import * as T from 'three';
import {cities} from './cities.js';
import {buildDeskObjects} from './build-desk-objects.js';
import {lightFlicker} from './light-flicker.js';
import {mapHeight,mapHub,mapRoutes,mapWidth} from '../transit-map-layout.js';

export function ticketHallView(width,height){
  const aspect=width/height;
  const compact=width<761||aspect<1.2;
  return {
    compact,
    fov:compact?66:56,
    position:compact?[0,8,17+Math.max(0,.48-aspect)*26]:[0,4.6,18+Math.max(0,1.58-aspect)*12],
    target:compact?[0,2.1,2]:[0,2.8,-7],
  };
}

export function buildTicketHall(templates,furniture,gateClips=[],consoleTemplate=null,options={}){
  const root=new T.Group();root.name='abish-central-ticket-hall';
  const owned=new Set(),materials=new Map(),geometries=new Map();
  const own=value=>(owned.add(value),value);
  const kit=architectureKit(templates,own,options.quality);
  const assetMaterials=new Map();
  const geo=(key,create)=>{if(!geometries.has(key))geometries.set(key,own(create()));return geometries.get(key);};
  function mat(color,options={}){const key=JSON.stringify([color,options]);if(!materials.has(key))materials.set(key,own(new T.MeshStandardMaterial({color,roughness:.7,...options})));return materials.get(key);}
  function box(parent,x,y,z,w,h,d,color,options={}){const mesh=new T.Mesh(geo('box',()=>new T.BoxGeometry(1,1,1)),mat(color,options));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  function cylinder(parent,x,y,z,r,h,color){const mesh=new T.Mesh(geo('cylinder',()=>new T.CylinderGeometry(1,1,1,16)),mat(color));mesh.position.set(x,y,z);mesh.scale.set(r,h,r);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  function glow(parent,x,y,z,w,h,d,color,power=1.4){return box(parent,x,y,z,w,h,d,color,{emissive:color,emissiveIntensity:power,roughness:.35});}
  function point(x,y,z,color,intensity,distance=24,active=true){const light=new T.PointLight(color,intensity,distance,2);light.position.set(x,y,z);if(active)root.add(light);return light;}
  function texture(draw,w=1024,h=512,sharp=false){const canvas=document.createElement('canvas');const scale=options.quality?.textureScale||1;canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);const context=canvas.getContext('2d');context.scale(scale,scale);draw(context,w,h);const map=own(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;}
  function sign(x,y,z,w,h,map,rotation=0){const mesh=new T.Mesh(geo('plane',()=>new T.PlaneGeometry(1,1)),own(new T.MeshBasicMaterial({map,side:T.DoubleSide})));mesh.position.set(x,y,z);mesh.scale.set(w,h,1);mesh.rotation.y=rotation;root.add(mesh);return mesh;}
  function label(title,sub,color='#d8be89',background='#142326'){
    return texture((c,w,h)=>{c.fillStyle=background;c.fillRect(0,0,w,h);c.fillStyle=color;c.fillRect(0,0,w,8);c.font=`600 ${title.length>19?53:76}px Nippo`;c.fillText(title,45,135,w-90);c.font='500 36px Nippo';c.fillStyle='#e4e5d1';c.fillText(sub,48,208,w-96);},1024,270,true);
  }
  function asset(source,name,x,y,z,height,rotation=0){
    if(!source[name])return null;
    const model=source[name].clone(true);model.rotation.y=rotation;
    const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());
    const scale=height/Math.max(size.y,.01);model.scale.multiplyScalar(scale);
    const scaled=new T.Box3().setFromObject(model),center=scaled.getCenter(new T.Vector3());
    model.position.set(-center.x,-scaled.min.y,-center.z);
    model.traverse(child=>{if(child.isMesh){if(!assetMaterials.has(child.material)){const material=own(child.material.clone());material.roughness=.65;assetMaterials.set(child.material,material);}child.material=assetMaterials.get(child.material);child.castShadow=!options.quality?.mobile;child.receiveShadow=true;}});
    const group=new T.Group();group.position.set(x,y,z);group.add(model);root.add(group);return group;
  }
  // Imported subway floor tiles share one geometry/material and one instanced
  // draw. No new high-resolution floor texture is required.
  if(templates.floor_platform){
    for(let x=-17;x<18;x+=2)for(let z=-22;z<21;z+=2){
      const tile=templates.floor_platform.clone(true);tile.position.set(x,.02,z);
      tile.traverse(node=>{if(node.isMesh){node.castShadow=false;node.receiveShadow=true;}});root.add(tile);
    }
  }else{
    const floor=new T.Mesh(geo('floor',()=>new T.PlaneGeometry(36,44)),mat('#5c6862'));
    floor.rotation.x=-Math.PI/2;floor.position.set(0,.02,-1);floor.receiveShadow=true;root.add(floor);
  }
  box(root,0,-.22,-1,36,.4,44,'#212d2b');
  box(root,0,4.4,-18,36,9,.5,'#1a2c2d');
  for(const x of [-17,17]){
    box(root,x,4.2,-1,.45,8.5,44,'#2b3f3c');
    for(const y of [1.3,4.8])box(root,x+(x<0?.25:-.25),y,-1,.04,.08,42,'#8f845e',{metalness:.5});
  }
  for(const x of [-16.7,16.7])for(const z of [-13,-5,3,11,19]){
    kit(root,'wall-panel',x,.35,z,7.8,6.8,.28,x<0?Math.PI/2:-Math.PI/2,'#a1ac98');
    kit(root,'wall-lamp',x<0?-16.3:16.3,5.6,z, .55,.55,.4,x<0?Math.PI/2:-Math.PI/2,'#f4d2a2');
  }
  // Recessed modular coffers replace the exposed placeholder beam lattice.
  for(const x of [-12,-6,0,6,12])for(const z of [-13,-7,-1,5,11,17]){
    const coffer=kit(root,'roof',x,8.05,z,5.96,.48,5.96,0,'#91a18e');
    // Turn the source roof tray over: its recessed face belongs inside the hall.
    if(coffer){coffer.rotation.x=Math.PI;coffer.position.y=8.53;}
    if(templates.ceiling_metro){const infill=templates.ceiling_metro.clone(true);infill.position.set(x,4.55,z);infill.scale.set(2.98,1,2.98);root.add(infill);}
  }
  for(const z of [-12,-4,4,12])for(const x of [-11.5,11.5]){
    kit(root,'column',x,.03,z,.9,8.02,.9,0,'#9dae98');
  }
  // Actual cabinet modules replace the thin vertical counter bars. Preserve the
  // existing countertop height and selection space for the four physical tickets.
  for(let i=0;i<8;i++)kit(root,'counter',-7.35+i*2.1,.03,4.5,2.1,1.69,7,Math.PI,'#7b9d86');
  kit(root,'counter-end',-8.5,.03,4.5,.2,1.69,7,0,'#7b9d86');
  kit(root,'counter-end',8.5,.03,4.5,.2,1.69,7,Math.PI,'#7b9d86');
  box(root,0,1.73,4.5,17.4,.16,7.3,'#9da18d',{roughness:.27,metalness:.15});
  for(const x of [-7.4,7.4]){
    box(root,x,1.9,4.6,.65,.18,.55,'#3c5148');
    sign(x,2.18,4.9,.75,.42,label(x<0?'TICKETS':'INFORMATION',x<0?'TAKE A JOURNEY':'ABISH CENTRAL'));
  }
  // Suspended central sign and four route entrances.
  box(root,0,6.8,-4,13.2,2.65,.34,'#101d1e');
  for(const y of [5.48,8.12])box(root,0,y,-3.8,13.3,.045,.08,'#a6864d',{metalness:.6});
  const neonMap=texture((c,w,h)=>{
    c.clearRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';
    const title = 'ABISH KULKARNI';
    c.font='600 164px Nippo';
    for(const blur of [60,28,12]){c.shadowColor='#ffb751';c.shadowBlur=blur;c.fillStyle='#ffca7c';c.fillText(title,w/2,155,w-130);}
    c.shadowBlur=0;c.fillStyle='#fff0ce';c.fillText(title,w/2,155,w-130);
    c.font='500 72px Nippo';c.fillStyle='#e1d0a7';c.fillText('STATION',w/2,308,w-180);
  },2048,420);
  const neon=new T.Mesh(geo('plane',()=>new T.PlaneGeometry(1,1)),own(new T.MeshBasicMaterial({map:neonMap,transparent:true,toneMapped:false,depthWrite:false})));
  neon.name='abish-central-neon';neon.position.set(0,6.8,-3.79);neon.scale.set(13,2.6,1);root.add(neon);
  point(0,6.2,-2.7,'#ffc57a',28,12);
  for(const x of [-5.3,5.3])cylinder(root,x,8.3,-4,.025,.8,'#667a70');
  const gateLocations=[-6.6,-2.2,2.2,6.6];const gates=new Map();
  const order=['mumbai','toronto','newyork','singapore'];
  order.forEach((id,index)=>{
    const city=cities[id],x=gateLocations[index];
    kit(root,'arch',x,.03,-10.8,4.35,5.3,.55,0,'#9dae98');
    glow(root,x,4.85,-10.46,3.45,.035,.035,city.color,1.4);
    sign(x,3.15,-10.3,3.15,.85,label(city.systemName.toUpperCase(),`${city.code}   PLATFORM ${index+1}  →`,city.color));
    const colorLight=point(x,2.6,-8.7,city.color,13,11,!options.quality?.mobile);
    const gate=asset(templates,'fare_gate',x,.03,-8.8,1.35);
    let mixer,action;
    if(gate&&gateClips.length){gate.userData.dynamic=true;mixer=new T.AnimationMixer(gate);action=mixer.clipAction(gateClips[0]);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;}
    gates.set(id,{x,mixer,action,light:colorLight});
    // Route-color inlays in the floor connect the ticket counter to each gate.
    box(root,x,.034,-7, .08,.012,5.5,city.color,{roughness:.5,metalness:.2});
    for(let dz=-6;dz<=0;dz+=1.2)box(root,x,.04,dz,.18,.014,.045,'#b1ac83');
  });
  // Real station clutter stays outside the large, clear ticket-selection area.
  asset(templates,'ticket_machine',-10,.03,1.5,2.2,.35);
  asset(templates,'ticket_machine',10,.03,1.5,2.2,-.35);
  for(const x of [-13.2,13.2]){
    asset(furniture,'benchCushion',x,.03,5.5,1.25,x<0?Math.PI/2:-Math.PI/2);
    asset(furniture,'pottedPlant',x,.03,-3,2);
    asset(furniture,'pottedPlant',x,.03,10,1.65);
    asset(templates,'bin_metro',x<0?-11.5:11.5,.03,8,1.05);
  }
  // Staff window on the left, with a desk and monitor behind its glazing.
  box(root,-15,1.2,-6,3.7,2.4,4.5,'#28443a');
  box(root,-15,4.8,-6,4,.2,4.8,'#51685a');
  asset(furniture,'desk',-15,.03,-6,.95,Math.PI/2);
  asset(furniture,'computerScreen',-14.8,1,-6,.5,Math.PI/2);
  const glass=own(new T.MeshPhysicalMaterial({color:'#76a599',transparent:true,opacity:.14,roughness:.18,metalness:.1,side:T.DoubleSide,depthWrite:false}));
  glass.forceSinglePass=true;
  const window=new T.Mesh(geo('plane',()=>new T.PlaneGeometry(1,1)),glass);window.position.set(-13.05,3.45,-6);window.rotation.y=Math.PI/2;window.scale.set(4.2,2.4,1);root.add(window);
  sign(-13,4.4,-6,3.3,.55,label('STATION OFFICE','INFORMATION  /  LOST & FOUND'),Math.PI/2);
  // Print the same network as the interactive map, with heavier lines for the wall.
  const map = texture((c, w, h) => {
    const paper = '#152126';
    c.scale(w / mapWidth, h / mapHeight);
    c.fillStyle = paper;
    c.fillRect(0, 0, mapWidth, mapHeight);
    c.strokeStyle = '#c8ae79';
    c.lineWidth = 16;
    c.strokeRect(8, 8, mapWidth - 16, mapHeight - 16);
    c.strokeStyle = '#b7a68518';
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 40; x < mapWidth; x += 40) { c.moveTo(x, 16); c.lineTo(x, mapHeight - 16); }
    for (let y = 40; y < mapHeight; y += 40) { c.moveTo(16, y); c.lineTo(mapWidth - 16, y); }
    c.stroke();

    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const [id, layout] of Object.entries(mapRoutes)) {
      const track = new Path2D(layout.path);
      c.strokeStyle = cities[id].color;
      c.lineWidth = 15;
      c.stroke(track);
      if (layout.doubleRail) {
        c.strokeStyle = paper;
        c.lineWidth = 5;
        c.stroke(track);
      }
    }

    for (const [id, layout] of Object.entries(mapRoutes)) {
      const city = cities[id];
      const [titleX, titleY] = layout.heading;
      c.textAlign = layout.headingAlign || 'left';
      c.fillStyle = city.color;
      c.font = '600 30px Nippo';
      c.fillText(`${city.code} / ${city.line.toUpperCase()}`, titleX, titleY);
      c.fillStyle = '#ddd2b6';
      c.font = '500 18px Nippo';
      c.fillText(city.systemName.toUpperCase(), titleX, titleY + 24);
      layout.points.forEach(([x, y], index) => {
        c.beginPath();
        c.arc(x, y, 11, 0, Math.PI * 2);
        c.fillStyle = paper;
        c.fill();
        c.strokeStyle = city.color;
        c.lineWidth = 5;
        c.stroke();
        const [dx, dy] = layout.labels[index];
        c.textAlign = dx < 0 ? 'right' : dx > 0 ? 'left' : 'center';
        c.fillStyle = '#d7ddce';
        c.fillText(city.stops[index], x + dx, y + dy);
      });
    }

    c.beginPath();
    c.arc(mapHub.x, mapHub.y, 25, 0, Math.PI * 2);
    c.fillStyle = '#ead6a5';
    c.fill();
    c.strokeStyle = paper;
    c.lineWidth = 5;
    c.stroke();
    c.textAlign = 'left';
    c.font = '600 25px Nippo';
    c.fillText(mapHub.label, mapHub.x + 36, mapHub.y - 18);
    c.textAlign = 'right';
    c.font = '600 50px Nippo';
    c.fillText('SUBWAY MAP', mapWidth - 56, 84);
  }, 1152, 800);
  const wallMap = sign(15.8, 3.7, -2.4, 6.3, 6.3 * mapHeight / mapWidth, map, -Math.PI / 2);
  wallMap.name = 'ticket-hall-subway-map';
  const departures=texture((c,w,h)=>{
    c.fillStyle='#091713';c.fillRect(0,0,w,h);
    c.fillStyle='#f4ead4';c.font='600 48px Nippo';c.fillText('DEPARTURES',44,66);
    c.fillStyle='#c0ccb9';c.font='500 27px Nippo';c.fillText('BOARDING NOW',46,112);
    c.textAlign='right';c.fillText('PLATFORM',w-44,112);c.textAlign='left';
    order.forEach((id,index)=>{
      const city=cities[id],top=140+index*116;
      c.fillStyle=index%2?'#122820':'#0c2019';c.fillRect(26,top,w-52,108);
      c.fillStyle=city.color;c.fillRect(27,top+18,6,72);
      c.fillStyle='#f0ecdd';c.font='600 46px Nippo';c.fillText(city.line.toUpperCase(),52,top+69,w-310);
      c.fillStyle='#efd29a';c.font='600 51px Nippo';c.textAlign='right';c.fillText(`0${index+1}  →`,w-48,top+70);c.textAlign='left';
    });
  },1280,640,true);
  // Keep the smaller board in the rear bay, between the title sign and pillar sightlines.
  box(root,9.9,5,-7,4.6,2.35,.2,'#233731');
  const departureSign=sign(9.9,5,-6.88,4.4,2.2,departures);departureSign.name='hall-departures';
  asset(templates,'station_clock',-10.6,4.8,-3,1.8);
  cylinder(root,-10.6,7.2,-3,.035,2.8,'#a68d5e');
  // Layered lighting: broad warm pools, brass rim light, and restrained route color.
  const overhead=[];
  // Temporarily hide the center ceiling fixtures and their light pools.
  const showCenterCeilingLights=false;
  if(showCenterCeilingLights)for(const z of [-9,-1,7]){
    kit(root,'trough-lamp',0,8.04,z,6.55,.18,.32,0,'#efdec3');
    const fixture=glow(root,0,8.16,z,6.4,.06,.16,'#ffe0aa',1.7);
    const lamp=point(0,7.2,z,'#ffce91',61,28);
    if(z===7){fixture.material=own(fixture.material.clone());overhead.push({material:fixture.material,lamp});}
  }
  for(const x of [-9.6,9.6]){
    glow(root,x,7.9,-1,.055,.06,35,'#d7b173',1);
    point(x,5.5,4,'#ffd9a8',45,25,!options.quality?.mobile);
  }
  for(const x of [-5,5]){
    const spot=new T.SpotLight('#ffe3b7',100,28,Math.PI/3,.85,2);spot.position.set(x,7,10);spot.target.position.set(x*.4,.8,4);spot.castShadow=!options.quality?.mobile;spot.shadow.mapSize.set(options.quality?.shadowSize||1024,options.quality?.shadowSize||1024);spot.shadow.normalBias=.06;root.add(spot,spot.target);
  }
  const deskObjects=buildDeskObjects(furniture,consoleTemplate,templates.route_sign,options.quality);root.add(deskObjects.root);
  let hovered=null,boarding=null;
  // Batch static repeating frames, ceiling beams and counter fluting.
  root.updateMatrixWorld(true);const batches=new Map();
  root.traverse(node=>{if(!node.isMesh||node.material.transparent||Array.isArray(node.material))return;for(let p=node.parent;p;p=p.parent)if(p.userData.dynamic)return;const key=`${node.geometry.uuid}:${node.material.uuid}:${node.castShadow}`;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(node);});
  for(const nodes of batches.values())if(nodes.length>=3){const first=nodes[0],batch=own(new T.InstancedMesh(first.geometry,first.material,nodes.length));batch.castShadow=first.castShadow;batch.receiveShadow=true;nodes.forEach((node,i)=>{batch.setMatrixAt(i,node.matrixWorld);node.removeFromParent();});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();root.add(batch);}
  return {
    root,stations:[],deskObjects,wallMap,
    layout(compact){deskObjects.layout(compact);},
    hover(id){hovered=id;deskObjects.select(id);},
    board(id){boarding=id;gates.get(id)?.action?.reset().play();},
    reset(){hovered=null;boarding=null;deskObjects.select(null);for(const gate of gates.values()){gate.action?.stop();gate.light.intensity=13;}},
    gateX(id){return gates.get(id)?.x||0;},
    update(time,reduced=false,delta=0){
      deskObjects.update(delta,reduced);
      for(const [id,gate] of gates){gate.mixer?.update(delta);gate.light.intensity=T.MathUtils.lerp(gate.light.intensity,boarding===id?26:hovered===id?20:13,reduced?1:.12);}
      for(const fixture of overhead){const amount=reduced?1:lightFlicker(time,2,.35);fixture.material.emissiveIntensity=1.7*amount;fixture.lamp.intensity=61*amount;}
    },
    dispose(){deskObjects.dispose();for(const gate of gates.values()){gate.mixer?.stopAllAction();if(gate.mixer)gate.mixer.uncacheRoot(gate.mixer.getRoot());}root.removeFromParent();for(const resource of owned)resource.dispose();},
    get stats(){let meshes=0,lights=0,textureBytes=0;root.traverse(node=>{if(node.isMesh)meshes++;if(node.isLight)lights++;});for(const resource of owned)if(resource.isTexture)textureBytes+=(resource.image?.width||0)*(resource.image?.height||0)*4*4/3;return {meshes,lights,textureBytes,gates:gates.size,ownedResources:owned.size};},
  };
}
