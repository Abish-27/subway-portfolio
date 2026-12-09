import * as T from 'three';
import {lightFlicker} from './light-flicker.js';
import {renderingProfile,yieldToBrowser} from './performance.js';

// City studies share the railway grid and asset templates, but each owns its
// architecture and resources. Only the selected city is mounted in the scene.
export function buildEnvironment(theme,templates,spacing=28,options={}){
  const steps=environmentSteps(theme,templates,spacing,options);let step;
  do{step=steps.next();}while(!step.done);return step.value;
}
export async function buildEnvironmentAsync(theme,templates,spacing=28,options={}){
  const steps=environmentSteps(theme,templates,spacing,options);let step;
  do{step=steps.next();if(!step.done)await yieldToBrowser();}while(!step.done);return step.value;
}
function* environmentSteps(theme, templates, spacing, options) {
  const quality=options.quality||renderingProfile();
  const root=new T.Group();root.name=`environment-${theme.id}`;
  const owned=new Set();const materials=new Map();const geometry=new Map();
  const textureCache=new Map(),panelMaterials=new Map();
  const flickers=[],liveLights=[];
  const routeExtension=Math.max(0,theme.stops.length-3)*spacing;
  const own=resource=>(owned.add(resource),resource);
  const geo=(key,create)=>{if(!geometry.has(key))geometry.set(key,own(create()));return geometry.get(key);};
  function mat(color,options={}){
    const key=JSON.stringify([color,options]);
    if(!materials.has(key))materials.set(key,own(new T.MeshStandardMaterial({color,roughness:.8,...options})));
    return materials.get(key);
  }
  function cube(parent,x,y,z,w,h,d,color,options={}){
    const mesh=new T.Mesh(geo('cube',()=>new T.BoxGeometry(1,1,1)),mat(color,options));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=!quality.mobile||(Math.max(w,h,d)>.8&&Math.min(w,h,d)>.08);mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  function tube(parent,x,y,z,r,h,color){
    const mesh=new T.Mesh(geo('cylinder',()=>new T.CylinderGeometry(1,1,1,12)),mat(color));
    mesh.position.set(x,y,z);mesh.scale.set(r,h,r);mesh.castShadow=!quality.mobile||r>.08;parent.add(mesh);return mesh;
  }
  function glow(parent,x,y,z,w,h,d,color,intensity=1.5){return cube(parent,x,y,z,w,h,d,color,{emissive:color,emissiveIntensity:intensity,roughness:.4});}
  function light(parent,x,y,z,color,intensity=26,range=17){const lamp=new T.PointLight(color,intensity,range,2);lamp.position.set(x,y,z+parent.position.z);lamp.userData.stationIndex=parent.userData.stationIndex??0;lamp.userData.baseIntensity=intensity;liveLights.push(lamp);return lamp;}
  function flickerFixture(mesh,lamp,seed,depth){
    mesh.material=own(mesh.material.clone());
    flickers.push({material:mesh.material,lamp,seed,depth,emission:mesh.material.emissiveIntensity,intensity:lamp.intensity});
  }
  function canvasTexture(draw,w=1024,h=512,sharp=false,key=null,detail=1){
    if(key&&textureCache.has(key))return textureCache.get(key);
    const canvas=document.createElement('canvas');const scale=quality.textureScale*detail;canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);const context=canvas.getContext('2d');context.scale(scale,scale);draw(context,w,h);
    const texture=own(new T.CanvasTexture(canvas));texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;if(key)textureCache.set(key,texture);return texture;
  }
  function panel(parent,x,y,z,w,h,texture,rotation=0,illuminated=true){
    const key=texture.uuid+illuminated;
    if(!panelMaterials.has(key))panelMaterials.set(key,own(illuminated?new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}):new T.MeshStandardMaterial({map:texture,roughness:.75,side:T.DoubleSide})));
    const mesh=new T.Mesh(geo('plane',()=>new T.PlaneGeometry(1,1)),panelMaterials.get(key));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,1);mesh.rotation.y=rotation;parent.add(mesh);return mesh;
  }
  function label(title,subtitle,{bg='#111819',fg='#e9e4d6',accent=theme.color,mosaic=false,small=false}={}){
    const key=JSON.stringify([title,subtitle,bg,fg,accent,mosaic,small]);
    if(textureCache.has(key))return textureCache.get(key);
    const texture=canvasTexture((c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h);
      if(mosaic){for(let x=0;x<w;x+=16)for(let y=0;y<h;y+=16){c.fillStyle=(x/16+y/16)%5===0?'#a39b80':'#cbc4ab';c.fillRect(x+1,y+1,14,14);}c.fillStyle='#17252a';c.fillRect(28,32,w-56,h-64);}
      c.fillStyle=accent;c.fillRect(0,0,w,14);c.fillStyle=fg;
      const length=title.length;c.font=`700 ${length>19?57:length>13?68:88}px Nippo, Arial, sans-serif`;
      c.fillText(title,48,Math.round(h*.48),w-96);c.fillStyle=fg;c.font='500 36px Nippo, Arial, sans-serif';c.fillText(subtitle,51,Math.round(h*.77),w-102);
    },1024,320,true,null,small?.25:1);
    textureCache.set(key,texture);return texture;
  }
  function routeMap(title,index){return canvasTexture((c,w,h)=>{
    c.fillStyle='#e5e0cb';c.fillRect(0,0,w,h);c.fillStyle='#21302e';c.font='600 42px Nippo, Arial';c.fillText(title,35,60);
    c.fillStyle='#3d493e';c.font='500 27px Nippo, Arial';c.fillText('ABISH CENTRAL  /  PORTFOLIO TRANSIT',35,94);
    c.strokeStyle=theme.color;c.lineWidth=12;c.beginPath();c.moveTo(60,205);c.lineTo(w-65,205);c.stroke();
    const start=Math.max(0,Math.min(index-1,theme.stops.length-3));
    theme.stops.slice(start,start+3).forEach((stop,j)=>{const i=start+j,x=80+j*340;c.fillStyle=i===index?'#18221c':theme.color;c.beginPath();c.arc(x,205,i===index?19:13,0,Math.PI*2);c.fill();c.fillStyle='#24302b';c.font='500 29px Nippo, Arial';c.fillText(stop.toUpperCase(),Math.max(24,x-45),260,285);});
    c.font='500 27px Nippo, Arial';c.fillStyle='#3d493e';c.fillText('YOU ARE HERE   ●     → NEXT STOP',35,335);
  },1024,380,true);}
  function departure(index){return canvasTexture((c,w,h)=>{
    c.fillStyle='#090e0e';c.fillRect(0,0,w,h);c.fillStyle='#e0dfce';c.font='500 28px Nippo, Arial';c.fillText('DEPARTURES  /  '+theme.city.toUpperCase(),35,45);
    const start=Math.min(index,Math.max(0,theme.stops.length-3));
    theme.stops.slice(start,start+3).forEach((stop,j)=>{const i=start+j;c.fillStyle=i===index?'#e3b567':'#d6c8a5';c.font='600 39px Nippo, Arial';c.fillText(stop.toUpperCase(),35,105+j*64,735);c.fillText(i===index?'DUE':`${(i+1)*3} MIN`,800,105+j*64);});
    c.fillStyle='#c8d2c6';c.font='500 25px Nippo, Arial';c.fillText('PLEASE STAND BEHIND THE YELLOW LINE',35,h-28);
  },1024,320,true);}
  function tileTexture(base,grout,{brick=false,dirty=false}={}){
    return canvasTexture((c,w,h)=>{
      c.fillStyle=grout;c.fillRect(0,0,w,h);
      for(let row=0;row<8;row++)for(let col=-1;col<9;col++){
        const cellW=64,cellH=64;const shift=brick&&row%2?32:0;
        c.fillStyle=base;c.fillRect(col*cellW+shift+2,row*cellH+2,60,60);
        c.fillStyle='#ffffff0a';c.fillRect(col*cellW+shift+3,row*cellH+3,58,2);
        if(dirty){c.fillStyle='#17191412';c.fillRect(col*cellW+shift+8,row*cellH+38,30+(row*7+col*3)%20,14);}
      }
    },512,512);
  }
  const floorTexture=tileTexture(theme.id==='mumbai'?'#77766c':theme.id==='singapore'?'#69797b':theme.id==='toronto'?'#8b8878':'#706b5a','#343c38',{dirty:theme.id==='newyork'});
  floorTexture.wrapS=floorTexture.wrapT=T.RepeatWrapping;floorTexture.repeat.set(2,4);
  const wallTexture=tileTexture(theme.id==='toronto'?'#c5bc9e':theme.id==='mumbai'?'#9cabb0':'#b9b49f','#62695c',{brick:theme.id==='newyork',dirty:theme.id==='newyork'});
  wallTexture.wrapS=wallTexture.wrapT=T.RepeatWrapping;wallTexture.repeat.set(4,1);
  const floorMat=own(new T.MeshStandardMaterial({map:floorTexture,roughness:theme.id==='singapore'?.28:theme.id==='mumbai'?.35:.7,metalness:theme.id==='singapore'?.2:0}));
  const wallMat=own(new T.MeshStandardMaterial({map:wallTexture,roughness:.5}));
  function floor(parent){const mesh=new T.Mesh(geo('floor',()=>new T.PlaneGeometry(8.5,28)),floorMat);mesh.rotation.x=-Math.PI/2;mesh.position.set(-2.9,.85,4);mesh.receiveShadow=true;parent.add(mesh);}
  function wall(parent,x,y,z,width,height,rotation){const mesh=new T.Mesh(geo('plane',()=>new T.PlaneGeometry(1,1)),wallMat);mesh.position.set(x,y,z);mesh.scale.set(width,height,1);mesh.rotation.y=rotation;mesh.receiveShadow=true;parent.add(mesh);}
  const styledAssets=new Map();
  function asset(parent,name,x,y,z,rotation=0,scale=1){
    if(!templates[name])return null;
    if(!styledAssets.has(name)){
      const model=templates[name].clone(true);
      model.traverse(child=>{if(child.isMesh){child.material=own(child.material.clone());child.material.roughness=.82;child.material.emissiveIntensity=.55;}});
      styledAssets.set(name,model);
    }
    const model=styledAssets.get(name).clone(true);model.position.set(x,y,z);model.rotation.y=rotation;model.scale.setScalar(scale);parent.add(model);return model;
  }
  function bench(parent,x,z){
    // Local +Z is the seat front. Face +X toward the track/platform edge.
    const seating=new T.Group();seating.name='platform-facing-bench';
    seating.position.set(x,0,z);seating.rotation.y=Math.PI/2;parent.add(seating);
    asset(seating,'bench_metro',0,.85,0);
  }
  function railing(parent,x,z,length){
    for(let dz=-length/2;dz<=length/2;dz+=2){tube(parent,x,1.7,z+dz,.045,1.7,'#7c8987');}
    const rail=tube(parent,x,2.5,z,.045,length,'#99aaa6');rail.rotation.x=Math.PI/2;
    for(const y of [1.45,1.95])cube(parent,x,y,z,.035,.035,length,'#7c8987');
  }
  function stationBase(index){
    const station=new T.Group();station.position.z=-index*spacing;station.userData.stationIndex=index;root.add(station);
    cube(station,-2.9,.3,4,8.7,.8,28,'#303735');floor(station);
    cube(station,1.29,.85,4,.22,.035,27.8,'#c6a34d');
    for(let z=-9.8;z<18;z+=.4)cube(station,1.02,.87,z,.23,.035,.18,'#a9904c');
    const frame=new T.Group();station.add(frame);
    frame.userData.dynamic=true;
    cube(frame,0,0,-.1,1.035,1.035,.025,theme.id==='singapore'?'#40535a':'#34423c');
    for(const x of [-.37,.37])cube(frame,x,-.57,-.08,.025,.15,.03,'#455348');
    frame.visible=false;
    return {station,frame};
  }
  function hangingSign(parent,index,y=4.5){
    for(const x of [-4.5,-1.5])tube(parent,x,y+.55,-3,.025,1.2,'#66716d');
    cube(parent,-3,y,-3,4.6,1.12,.15,'#131a1c');
    panel(parent,-3,y,-2.91,4.45,.95,label(theme.stops[index].toUpperCase(),`${theme.code}${String(index+1).padStart(2,'0')}  /  ${theme.line.toUpperCase()}`));
  }
  function mapBoard(parent,index,x=-7.17,z=-3){
    cube(parent,x,2.6,z,.13,2.1,4.7,'#283732');
    panel(parent,x+.08,2.6,z,4.5,1.9,routeMap(theme.line.toUpperCase(),index),Math.PI/2);
  }
  function clock(parent,x,y,z){
    asset(parent,'station_clock',x,y,z,0,.95);
    const top=y+.475,ceiling=theme.id==='mumbai'?6.8:5.75;
    tube(parent,x,(top+ceiling)/2,z,.025,ceiling-top,'#697570');
  }
  // Tunnel and trackside shell are intentionally different from the station halls.
  if(theme.id!=='mumbai'){
    cube(root,8.8,3.4,-28-routeExtension/2,.5,7,156+routeExtension,'#1b2528');
    cube(root,-8,3.4,-28-routeExtension/2,.5,7,156+routeExtension,'#192124');
    cube(root,.3,7,-28-routeExtension/2,17.5,.3,156+routeExtension,'#10191d');
    for(let z=17;z>-103-routeExtension;z-=5){
      cube(root,8.5,3.3,z,.2,6.6,.2,'#283436');
      if(theme.id!=='singapore')for(const y of [1.2,4.9])cube(root,8.53,y,z,.08,.08,5,'#494c41');
    }
  } else {
    // Elevated viaduct and a low-detail night skyline, rather than an enclosed tube.
    cube(root,0,-.6,-28-routeExtension/2,18,.6,156+routeExtension,'#303c48');
    for(let i=0;i<23+Math.ceil(routeExtension/5.6);i++){
      const z=18-i*5.6;const height=5+(i*7%11);const x=i%2?21:-23;
      cube(root,x,height/2-5,z,5,height,4,'#172535');
      for(let y=-2;y<height-5;y+=1.5)for(let dx=-1.5;dx<=1.5;dx+=1.5){if((i+Math.round(y*2)+dx)%3)glow(root,x+dx,y,z+2.02,.45,.65,.02,'#a17b4b',.4);}
    }
  }
  const stations=[];
  for(let index=0;index<theme.stops.length;index++){
    const {station:s,frame}=stationBase(index);stations.push({group:s,mount:frame});
    if(theme.id==='newyork'){
      wall(s,-7.4,3.5,-.5,17,5.3,Math.PI/2);
      wall(s,8.51,2.9,-.5,17,5.4,-Math.PI/2);
      cube(s,-3,6.05,-.5,9,.3,18,'#2c332e');
      for(const z of [-7,0,7]){
        // I-section columns and riveted caps, not cylindrical posts.
        cube(s,-1,3.4,z,.12,5.1,.5,'#29473c');
        for(const dx of [-.22,.22])cube(s,-1+dx,3.4,z,.12,5.1,.6,'#29473c');
        cube(s,-1,.96,z,.8,.22,.8,'#34473d');cube(s,-1,5.85,z,1.1,.3,.9,'#34473d');
        cube(s,-3.2,5.8,z,9,.3,.5,'#31473c');
        for(const y of [1.4,2.5,3.6,4.7])for(const dx of [-.22,.22]){
          const rivet=new T.Mesh(geo('rivet',()=>new T.SphereGeometry(.045,6,4)),mat('#758274'));rivet.position.set(-1+dx,y,z+.32);s.add(rivet);
        }
      }
      for(const x of [-6.7,-6.4,-6.1]){const pipe=tube(s,x,5.45,-.5,.055,18,'#665f4d');pipe.rotation.x=Math.PI/2;}
      for(const z of [-6,0,6]){
        const fixture=glow(s,-3.5,5.68,z,3,.065,.18,'#edc18a',1.3);
        const lamp=light(s,-3.3,5.2,z,'#ffd09a',36);
        if(z===-6)flickerFixture(fixture,lamp,index,.94);
      }
      panel(s,-7.24,3.6,1,4.6,1.6,label(theme.stops[index].toUpperCase(),`${theme.code}   ${theme.line.toUpperCase()}`,{mosaic:true}),Math.PI/2,false);
      hangingSign(s,index,4.65);mapBoard(s,index,-7.17,-4);
      asset(s,'bench_metro',-5,.85,3,Math.PI/2);asset(s,'bin_metro',-.1,.85,4.9);
      asset(s,'ticket_machine',-6.5,.85,-6,Math.PI/2);
      cube(s,-2.4,4.4,5,3.6,1.18,.2,'#121a19');panel(s,-2.4,4.4,5.12,3.4,.98,departure(index));
      clock(s,-.1,4.75,5.2);
      cube(s,-7.15,1.9,5.4,.25,1.3,.75,'#a13e2d');
      panel(s,-6.98,2,5.4,.6,.65,label('HELP','INTERCOM',{accent:'#e9d6b6'}),Math.PI/2);
    }
    if(theme.id==='toronto'){
      wall(s,-7.4,3.3,-.5,17,4.9,Math.PI/2);wall(s,8.51,2.9,-.5,17,5.4,-Math.PI/2);
      for(const y of [1.55,3.9])cube(s,-7.29,y,-.5,.08,.3,17,'#436d50');
      cube(s,-3,5.8,-.5,9,.2,18,'#a3a18b');
      for(const z of [-7,0,7]){
        cube(s,-1.4,3.3,z,.58,4.8,.58,'#b2aa8d');cube(s,-1.4,1.55,z,.62,1.5,.62,'#436d50');
        cube(s,-1.4,3.6,z+.31,.42,.55,.02,'#111b17');
        panel(s,-1.4,3.6,z+.33,.38,.48,label(theme.code,String(index+1),{small:true}),0);
      }
      for(const x of [-5.6,-2.5]){
        for(const z of [-5,4]){
          const fixture=glow(s,x,5.65,z,.13,.055,7.2,'#ffe6b8',1.15);
          const lamp=light(s,x,5.2,z,'#ffe4ba',23);
          if(x===-2.5&&z===-5)flickerFixture(fixture,lamp,index,.92);
        }
      }
      // Station-name typography is integrated with the tile band on both walls.
      for(const z of [-5,3]){
        panel(s,-7.25,3,z,5.4,1.1,label(theme.stops[index].toUpperCase(),`${theme.line.toUpperCase()}  /  NORTHBOUND`,{bg:'#c9c2a7',fg:'#14211c',accent:'#416548'}),Math.PI/2,false);
        panel(s,8.4,2.7,z,5.4,1.1,label(theme.stops[index].toUpperCase(),'ABISH CENTRAL',{bg:'#c9c2a7',fg:'#14211c',accent:'#416548'}),-Math.PI/2,false);
      }
      bench(s,-4.4,4);bench(s,-4.4,-4);
      hangingSign(s,index,4.45);mapBoard(s,index,-7.15,-.5);
      cube(s,-.3,1.9,-6,.38,2.1,.38,'#b33229');
      panel(s,-.3,2.1,-5.79,.3,1.2,label('HELP','ASSISTANCE'),0);
      clock(s,-.5,4.5,5.4);
      panel(s,-7.17,2.9,6.2,2.5,2.5,canvasTexture((c,w,h)=>{
        c.fillStyle='#1d3e30';c.fillRect(0,0,w,h);c.fillStyle='#d7c685';c.font='600 100px Nippo, Arial';c.fillText('BUILD.',60,150);c.fillText('TEST.',60,265);c.fillText('SHIP.',60,380);c.fillStyle='#87ad7b';c.fillRect(60,430,w-120,12);
      },1024,512,false,'build-poster'),Math.PI/2);
    }
    if(theme.id==='mumbai'){
      // Open-sided elevated hall with a corrugated butterfly canopy.
      railing(s,-7.15,-.5,17);railing(s,8.4,-.5,17);
      for(const x of [-6.7,-.6]){
        const columnPositions=x<-3?[-7,-2,3,7]:[-7,0,7];
        for(const z of columnPositions){
          cube(s,x,3.8,z,.45,6,.45,'#a1afb1');cube(s,x,1.4,z,.5,1.15,.5,'#27649c');
          const arm=cube(s,x+(x<-3?1:-1),6.35,z,2.6,.18,.25,'#728fa1');arm.rotation.z=x<-3?.3:-.3;
        }
      }
      for(const z of [-7,-2,3,7])cube(s,-3.5,6.8,z,8.4,.22,.3,'#68859c');
      for(const x of [-5.7,-1.5]){
        const roof=cube(s,x,7.05,-.5,4.4,.16,18,'#284a65',{metalness:.5,roughness:.5});roof.rotation.z=x<-3?-.12:.12;
      }
      for(let z=-8.6;z<8;z+=.55)cube(s,-3.5,6.95,z,8.5,.055,.07,'#55718a');
      for(const z of [-5,1,6]){
        const fixture=glow(s,-3.5,6.72,z,2.2,.07,.24,'#ffd8a0');
        const lamp=light(s,-3,5.7,z,'#ffd09a',39,19);
        if(z===-5)flickerFixture(fixture,lamp,index,.9);
      }
      // Blue station-name enamel and bilingual line signage.
      panel(s,-3.7,4.6,4.4,4.8,1.5,label(theme.stops[index].toUpperCase(),'अनुभव  /  EXPERIENCE',{bg:'#174675',accent:'#a0d7f3'}));
      for(const x of [-5.5,-1.8])tube(s,x,5.8,4.4,.025,2.2,'#657d8a');
      panel(s,-7.03,2.55,-4,4.4,1.8,routeMap('EXPERIENCE LINE',index),Math.PI/2);
      cube(s,-7.2,2.6,-4,.1,2,4.7,'#42637b');
      bench(s,-4.8,3);bench(s,-4.8,-4);
      asset(s,'bin_metro',-.3,.85,5);asset(s,'ticket_machine',-6,.85,-7,Math.PI/2);
      // Trackside concrete parapet with blue enamel inset panels.
      cube(s,8.3,1.1,-.5,.24,2.5,17,'#526572');
      for(const z of [-6,0,6])cube(s,8.14,1.65,z,.035,.6,4.5,'#245c87');
      cube(s,-2.7,4.6,-5,3.5,1.1,.16,'#172b3e');panel(s,-2.7,4.6,-4.9,3.3,.94,departure(index));
      clock(s,-.65,5.1,5.6);
      // Simple industrial fans hung under the canopy; no continuous animation.
      for(const z of [-3,4]){
        tube(s,-4.5,6.1,z,.035,1.3,'#7b8e94');
        const hub=new T.Group();hub.position.set(-4.5,5.5,z);s.add(hub);
        for(let angle=0;angle<3;angle++){const blade=cube(hub,0,0,0,1.5,.04,.13,'#768b92');blade.rotation.y=angle*Math.PI*2/3;}
      }
    }
    if(theme.id==='singapore'){
      // Satin-metal barrel roof, with cross ribs and inset linear lighting.
      const roof=new T.Mesh(geo('sg-roof',()=>new T.CylinderGeometry(8,8,18,28,1,true,Math.PI/2,Math.PI)),mat('#38494e',{metalness:.5,roughness:.48,side:T.DoubleSide}));
      roof.rotation.x=Math.PI/2;roof.position.set(.2,.4,-.5);s.add(roof);
      for(const z of [-8,-4,0,4,8]){
        const rib=new T.Mesh(geo('sg-rib',()=>new T.TorusGeometry(7.85,.065,6,40,Math.PI)),mat('#738687',{metalness:.6}));rib.position.set(.2,.4,z);s.add(rib);
      }
      cube(s,-7.45,2.2,-.5,.25,3.8,17,'#3c5155');
      for(const y of [1.4,3.3])cube(s,-7.28,y,-.5,.04,.035,17,'#89a9a6');
      for(const z of [-5,4]){
        glow(s,-5.3,6.55,z,.12,.07,7.2,'#f0ddbd',1.8);
        const fixture=glow(s,-2.7,6.55,z,.12,.07,7.2,'#f0ddbd',1.8);
        const lamp=light(s,-3.5,5.2,z,'#ffe1b0',36,20);
        if(z===-5)flickerFixture(fixture,lamp,index,.92);
      }
      const glass=own(new T.MeshPhysicalMaterial({color:'#6aacab',transparent:true,opacity:.16,roughness:.12,metalness:.15,side:T.DoubleSide,depthWrite:false}));
      glass.forceSinglePass=true;
      // Continue the screen barrier across the entire platform and station joins.
      for(let bay=0;bay<10;bay++){
        const z=-10+bay*2.8;
        cube(s,1.48,2.3,z,.09,3,.08,'#748b8e',{metalness:.7,roughness:.3});
        cube(s,1.48,1.02,z+1.4,.12,.35,2.8,'#53656b',{metalness:.6});
        const pane=new T.Mesh(geo('plane',()=>new T.PlaneGeometry(1,1)),glass);pane.rotation.y=-Math.PI/2;pane.position.set(1.5,2.4,z+1.4);pane.scale.set(2.8,2.5,1);s.add(pane);
        cube(s,1.48,3.8,z+1.4,.14,.22,2.8,'#53656b');
        glow(s,1.4,3.92,z+1.4,.035,.045,2.8,theme.color,.9);
        for(const dz of [1.05,1.75])cube(s,1.42,2,z+dz,.035,.22,.04,'#d8cbae');
      }
      // Red queue boundaries fan toward the train; outer arrows angle inward to board the
      // train (+X), while the central green arrow exits onto the platform (-X).
      let boardingTexture=textureCache.get('boarding-arrows');
      if(!boardingTexture)boardingTexture=canvasTexture((c,w,h)=>{
        c.fillStyle='#414b49';c.fillRect(0,0,w,h);
        c.lineWidth=14;c.lineCap='round';c.lineJoin='round';
        function arrow(points,color){
          c.strokeStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
          const [x,y]=points.at(-1),[px,py]=points.at(-2),angle=Math.atan2(y-py,x-px);
          c.beginPath();c.moveTo(x-35*Math.cos(angle-.6),y-35*Math.sin(angle-.6));c.lineTo(x,y);c.lineTo(x-35*Math.cos(angle+.6),y-35*Math.sin(angle+.6));c.stroke();
        }
        for(let door=0;door<5;door+=2){
          const y=(door+.5)*h/5;
          for(const side of [-1,1]){
            c.strokeStyle='#ed4844';c.beginPath();
            c.moveTo(975,y+side*155);
            c.bezierCurveTo(825,y+side*155,825,y+side*125,650,y+side*125);
            c.lineTo(65,y+side*125);c.stroke();
            // Keep the straight boarding arrows outside the red boundaries.
            arrow([[520,y+side*185],[790,y+side*170]],'#b83c39');
          }
          arrow([[945,y],[95,y]],'#2b9168');
        }
      },1024,2048);
      textureCache.set('boarding-arrows',boardingTexture);
      const boardingFloor=new T.Mesh(geo('sg-boarding-floor',()=>new T.PlaneGeometry(2.3,28)),own(new T.MeshStandardMaterial({map:boardingTexture,roughness:.85})));
      boardingFloor.name='singapore-door-arrows';boardingFloor.rotation.x=-Math.PI/2;boardingFloor.position.set(.05,.878,4);s.add(boardingFloor);
      // Raised guidance bars and dotted warning pads beside each door.
      for(let row=0;row<4;row++)cube(s,-1.5+row*.085,.895,4,.035,.025,28,'#d2d0bc');
      for(let door=0;door<5;door++){
        const z=-7.2+door*5.6;
        for(let row=0;row<7;row++)for(let col=0;col<7;col++){
          const dot=new T.Mesh(geo('tactile-dot',()=>new T.CylinderGeometry(.022,.022,.035,6)),mat('#d2d0bc'));
          dot.position.set(-1.53+col*.085,.9,z+(row-3)*.085);s.add(dot);
        }
      }
      hangingSign(s,index,4.4);mapBoard(s,index,-7.12,-3.2);
      clock(s,-.5,4.65,5.4);
      panel(s,-7.13,3,4.5,4.3,1.5,label(theme.stops[index].toUpperCase(),`CC0${index+1}  /  创意环线`,{bg:'#d1d5cb',fg:'#173337',accent:'#b57d30'}),Math.PI/2,false);
      // Shared opaque low-poly prop; no expensive transparent vending glass.
      asset(s,'vending_machine',-5.8,.85,-6);
      asset(s,'vending_machine',-4.05,.85,-6);
      light(s,-4.3,2.5,-5.1,'#66c7c4',7,7);
      bench(s,-4.8,3);
      asset(s,'trashcan',-6.8,.85,6,Math.PI/2);
      panel(s,-3.2,4.35,5.4,3.4,.85,label('EXIT A  →','出口   /   ABISH CENTRAL',{accent:'#c3d0b6'}));
    }
    // A clear platform number is readable from the approaching train in every city.
    if(theme.id!=='singapore'){
      cube(s,.7,2.9,-7,.1,1,.1,'#4a5b53');
      panel(s,.7,3.25,-6.93,.68,.68,label(`${theme.code}${index+1}`,'',{bg:'#172328',accent:theme.color,small:true}));
    }
    yield;
  }
  // Consolidate repeated static geometry into GPU instances. Exhibit mounts stay
  // separate because their transforms change with the responsive camera layout.
  root.updateMatrixWorld(true);
  const batches=new Map();
  root.traverse(node=>{
    if(!node.isMesh || node.material.transparent || Array.isArray(node.material))return;
    for(let parent=node.parent;parent;parent=parent.parent)if(parent.userData.dynamic)return;
    let chunk=root;
    for(let parent=node.parent;parent;parent=parent.parent)if(parent.userData.stationIndex!==undefined){chunk=parent;break;}
    const key=`${chunk.uuid}:${node.geometry.uuid}:${node.material.uuid}:${node.castShadow}:${node.receiveShadow}`;
    if(!batches.has(key))batches.set(key,{nodes:[],chunk});batches.get(key).nodes.push(node);
  });
  let batchIndex=0;
  for(const {nodes,chunk} of batches.values()){
    if(nodes.length<3)continue;
    const first=nodes[0];const batch=own(new T.InstancedMesh(first.geometry,first.material,nodes.length));
    batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
    const inverse=new T.Matrix4().copy(chunk.matrixWorld).invert(),matrix=new T.Matrix4();
    nodes.forEach((node,index)=>{batch.setMatrixAt(index,matrix.multiplyMatrices(inverse,node.matrixWorld));node.removeFromParent();});
    batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();chunk.add(batch);
    if(++batchIndex%24===0)yield;
  }
  // A fixed pool keeps the shader light count stable at every stop.
  const pool=Array.from({length:Math.min(quality.lightBudget,theme.id==='toronto'?12:9,liveLights.length)},()=>{const lamp=new T.PointLight();root.add(lamp);return lamp;});
  let selectedLights=[],previousStation=-1;
  function update(time,reducedMotion=false,delta=0,journey=0){
    const current=Math.max(0,Math.min(theme.stops.length-1,Math.round(journey/spacing)));
    if(current!==previousStation){
      previousStation=current;
      selectedLights=[...liveLights].sort((a,b)=>Math.abs(a.userData.stationIndex-current)-Math.abs(b.userData.stationIndex-current)).slice(0,pool.length);
      for(let i=0;i<stations.length;i++)stations[i].group.visible=i>=current-1&&i<=current+quality.stationsAhead;
    }
    for(const fixture of flickers){
      const amount=reducedMotion?1:lightFlicker(time,fixture.seed,fixture.depth);
      fixture.lamp.intensity=fixture.intensity*amount;fixture.material.emissiveIntensity=fixture.emission*amount;
    }
    pool.forEach((lamp,i)=>{const source=selectedLights[i];lamp.position.copy(source.position);lamp.color.copy(source.color);lamp.distance=source.distance;lamp.decay=source.decay;lamp.intensity=source.intensity;});
  }
  update(0,true);
  return {
    root,stations,
    update,
    dispose(){root.removeFromParent();for(const resource of owned)resource.dispose();},
    // Structural metrics help catch accidental scene growth during iteration.
    get stats(){let meshes=0,lights=0,textureBytes=0;root.traverse(node=>{if(node.isMesh)meshes++;if(node.isLight)lights++;});for(const resource of owned)if(resource.isTexture)textureBytes+=(resource.image?.width||0)*(resource.image?.height||0)*4*4/3;return {meshes,lights,textureBytes,flickeringFixtures:flickers.length,ownedResources:owned.size};},
  };
}
