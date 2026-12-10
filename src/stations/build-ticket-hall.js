import * as T from 'three';
import {cities} from './cities.js';
import {buildDeskObjects} from './build-desk-objects.js';
import {lightFlicker} from './light-flicker.js';
import {mapHeight,mapHub,mapRoutes,mapWidth} from '../transit-map-layout.js';

export function buildTicketHall(templates,furniture,gateClips=[],consoleTemplate=null,options={}){
  const root=new T.Group();root.name='abish-central-ticket-hall';
  const owned=new Set(),materials=new Map(),geometries=new Map();
  const own=value=>(owned.add(value),value);
  const geo=(key,create)=>{if(!geometries.has(key))geometries.set(key,own(create()));return geometries.get(key);};
  function mat(color,options={}){const key=JSON.stringify([color,options]);if(!materials.has(key))materials.set(key,own(new T.MeshStandardMaterial({color,roughness:.7,...options})));return materials.get(key);}
  function box(parent,x,y,z,w,h,d,color,options={}){const mesh=new T.Mesh(geo('box',()=>new T.BoxGeometry(1,1,1)),mat(color,options));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  function cylinder(parent,x,y,z,r,h,color){const mesh=new T.Mesh(geo('cylinder',()=>new T.CylinderGeometry(1,1,1,16)),mat(color));mesh.position.set(x,y,z);mesh.scale.set(r,h,r);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  function glow(parent,x,y,z,w,h,d,color,power=1.4){return box(parent,x,y,z,w,h,d,color,{emissive:color,emissiveIntensity:power,roughness:.35});}
  function point(x,y,z,color,intensity,distance=24){const light=new T.PointLight(color,intensity,distance,2);light.position.set(x,y,z);root.add(light);return light;}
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
    model.traverse(child=>{if(child.isMesh){child.material=own(child.material.clone());child.material.roughness=.65;child.castShadow=true;child.receiveShadow=true;}});
    const group=new T.Group();group.position.set(x,y,z);group.add(model);root.add(group);return group;
  }
  const floorMap=texture((c,w,h)=>{
    c.fillStyle='#3e4945';c.fillRect(0,0,w,h);
    for(let row=0;row<8;row++)for(let col=0;col<8;col++){
      c.fillStyle=(row+col)%2?'#65716a':'#5c6862';c.fillRect(col*64+1,row*64+1,62,62);
      c.fillStyle='#bac3ab0a';c.fillRect(col*64+3,row*64+3,57,2);
    }
  },512,512);floorMap.wrapS=floorMap.wrapT=T.RepeatWrapping;floorMap.repeat.set(4,5);
  const floor=new T.Mesh(geo('floor',()=>new T.PlaneGeometry(36,44)),own(new T.MeshStandardMaterial({map:floorMap,roughness:.3,metalness:.18})));floor.rotation.x=-Math.PI/2;floor.position.set(0,.02,-1);floor.receiveShadow=true;root.add(floor);
  box(root,0,-.22,-1,36,.4,44,'#212d2b');
  box(root,0,4.4,-18,36,9,.5,'#1a2c2d');
  for(const x of [-17,17]){
    box(root,x,4.2,-1,.45,8.5,44,'#2b3f3c');
    for(const y of [1.3,4.8])box(root,x+(x<0?.25:-.25),y,-1,.04,.08,42,'#8f845e',{metalness:.5});
  }
  box(root,0,8.65,-1,36,.4,44,'#1a2a29');
  for(const x of [-12,-6,0,6,12])box(root,x,8.25,-1,.35,.5,42,'#354b43');
  for(const z of [-14,-7,0,7,14]){
    box(root,0,8.2,z,34,.4,.3,'#354b43');
    for(const x of [-11.5,11.5]){
      cylinder(root,x,4.1,z,.36,8.2,'#314c44');
      cylinder(root,x,.24,z,.65,.45,'#687365');
      cylinder(root,x,7.85,z,.7,.5,'#687365');
      box(root,x,4.1,z+.37,.12,3.1,.04,'#a68d5e',{metalness:.65});
    }
  }
  // Counter: dark painted timber, fluted front, polished brass and a stone top.
  box(root,0,.84,4.5,17,1.65,7,'#233f36');
  box(root,0,1.73,4.5,17.4,.16,7.3,'#a6a58a',{roughness:.27,metalness:.15});
  box(root,0,.15,8.03,17,.18,.06,'#ad8a4e',{metalness:.6});
  box(root,0,1.5,8.03,17,.045,.045,'#b99a62',{metalness:.6});
  for(let x=-8.2;x<8.3;x+=.28)box(root,x,.83,8.02,.055,1.2,.065,'#42604d');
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
    box(root,x,2.6,-11,3.7,5.2,.6,'#0c191c');
    for(const dx of [-1.78,1.78])box(root,x+dx,2.6,-10.65,.16,5.2,.25,'#667d74',{metalness:.4});
    box(root,x,5.22,-10.65,3.7,.18,.25,'#667d74',{metalness:.4});
    glow(root,x,4.85,-10.46,3.45,.035,.035,city.color,1.4);
    sign(x,4,-10.3,3.15,1.12,label(city.systemName.toUpperCase(),`${city.code}   PLATFORM ${index+1}  →`,city.color));
    const colorLight=point(x,2.6,-8.7,city.color,13,11);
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
    asset(furniture,'benchCushion',x,.03,5.5,.95,x<0?Math.PI/2:-Math.PI/2);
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
    c.fillStyle='#0a1315';c.fillRect(0,0,w,h);c.fillStyle='#e0d5b7';c.font='500 30px Nippo';c.fillText('DEPARTURES  /  ABISH CENTRAL',40,50);
    order.forEach((id,index)=>{const city=cities[id];c.fillStyle=city.color;c.font='600 31px Nippo';c.fillText(city.line.toUpperCase(),40,120+index*80);c.fillStyle='#cbbb96';c.font='500 28px Nippo';c.fillText(`PLATFORM ${index+1}   BOARDING`,620,120+index*80);});
  },1024,450,true);
  box(root,11,5.3,-4,5.5,2.6,.2,'#233731');sign(11,5.3,-3.88,5.25,2.3,departures);
  asset(templates,'station_clock',-10.6,4.8,-3,1.8);
  cylinder(root,-10.6,7.2,-3,.035,2.8,'#a68d5e');
  // Layered lighting: broad warm pools, brass rim light, and restrained route color.
  const overhead=[];
  for(const z of [-9,-1,7]){
    const fixture=glow(root,0,8.16,z,6.4,.06,.16,'#ffe0aa',1.7);
    const lamp=point(0,7.2,z,'#ffce91',65,28);
    if(z===7){fixture.material=own(fixture.material.clone());overhead.push({material:fixture.material,lamp});}
  }
  for(const x of [-9.6,9.6]){
    glow(root,x,7.9,-1,.055,.06,35,'#d7b173',1);
    point(x,5.5,4,'#ffd9a8',48,25);
  }
  for(const x of [-5,5]){
    const spot=new T.SpotLight('#ffe3b7',100,28,Math.PI/3,.85,2);spot.position.set(x,7,10);spot.target.position.set(x*.4,.8,4);spot.castShadow=!options.quality?.mobile;spot.shadow.mapSize.set(options.quality?.shadowSize||1024,options.quality?.shadowSize||1024);spot.shadow.normalBias=.06;root.add(spot,spot.target);
  }
  const deskObjects=buildDeskObjects(furniture,consoleTemplate);root.add(deskObjects.root);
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
      for(const fixture of overhead){const amount=reduced?1:lightFlicker(time,2,.35);fixture.material.emissiveIntensity=1.7*amount;fixture.lamp.intensity=65*amount;}
    },
    dispose(){deskObjects.dispose();for(const gate of gates.values()){gate.mixer?.stopAllAction();if(gate.mixer)gate.mixer.uncacheRoot(gate.mixer.getRoot());}root.removeFromParent();for(const resource of owned)resource.dispose();},
    get stats(){let meshes=0,lights=0,textureBytes=0;root.traverse(node=>{if(node.isMesh)meshes++;if(node.isLight)lights++;});for(const resource of owned)if(resource.isTexture)textureBytes+=(resource.image?.width||0)*(resource.image?.height||0)*4*4/3;return {meshes,lights,textureBytes,gates:gates.size,ownedResources:owned.size};},
  };
}
