import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {cities} from './cities.js';

// The hall owns these generated resources. Imported template geometry/textures
// remain shared so returning to Central never disposes another scene's assets.
export function buildDeskObjects(furniture,consoleTemplate,signTemplate,quality={}){
  const root=new T.Group();root.userData.dynamic=true;root.name='counter-collection';
  const owned=new Set(),entries=new Map();
  const own=value=>(owned.add(value),value);
  const material=(color,extra={})=>own(new T.MeshStandardMaterial({color,roughness:.65,...extra}));
  const brass=material('#b9995b',{metalness:.65,roughness:.35});
  const leather=material('#704332'),edge=material('#382720'),paper=material('#d4c6a0');
  const black=material('#162222'),wood=material('#c59b60');
  const rounded=own(new RoundedBoxGeometry(1,1,1,3,.09));
  function mesh(parent,geometry,mat,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  const box=(p,m,x,y,z,w,h,d)=>mesh(p,rounded,m,x,y,z,w,h,d);
  function graphic(parent,text,x,y,z,w,h,color='#c9dcbe',background='#122921'){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
    const c=canvas.getContext('2d');c.fillStyle=background;c.fillRect(0,0,512,256);c.fillStyle=color;
    c.font='bold 43px monospace';text.split('\n').forEach((line,i)=>c.fillText(line,32,65+i*59,450));
    const map=own(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;
    return mesh(parent,own(new T.PlaneGeometry(w,h)),own(new T.MeshBasicMaterial({map})),x,y,z);
  }
  function imported(parent,template,height,x=0,y=0,z=0,rotation=0){
    if(!template)return null;
    const object=template.clone(true);object.rotation.y=rotation;
    let bounds=new T.Box3().setFromObject(object);object.scale.multiplyScalar(height/bounds.getSize(new T.Vector3()).y);
    bounds=new T.Box3().setFromObject(object);const center=bounds.getCenter(new T.Vector3());object.position.set(x-center.x,y-bounds.min.y,z-center.z);
    object.traverse(node=>{if(node.isMesh){node.material=own(node.material.clone());node.castShadow=true;node.receiveShadow=true;}});parent.add(object);return object;
  }
  const signFrame=material('#d3af73',{metalness:.3,roughness:.46,emissive:'#a97a46',emissiveIntensity:.32});
  const frame=signTemplate?.getObjectByName('departure_board');
  const screen=signTemplate?.getObjectByName('departure_board_screen');
  const frameScale=new T.Vector3(3.72,.95,.12);
  const framePosition=new T.Vector3();
  const screenSize=new T.Vector3(3.53,.826,0);
  const screenPosition=new T.Vector3(0,0,.062);
  if(frame&&screen){
    const frameBounds=new T.Box3().setFromObject(frame);
    const screenBounds=new T.Box3().setFromObject(screen);
    frameScale.divide(frameBounds.getSize(new T.Vector3()));
    frameBounds.getCenter(framePosition).multiply(frameScale).negate();
    screenBounds.getSize(screenSize).multiply(frameScale);
    screenBounds.getCenter(screenPosition).multiply(frameScale).add(framePosition);
    screenPosition.z=screenBounds.max.z*frameScale.z+framePosition.z+.004;
  }
  const signFace=own(new T.PlaneGeometry(screenSize.x,screenSize.y));
  signFace.computeBoundingBox();
  function routeSign(id){
    const city=cities[id];
    const sign=new T.Group();sign.name=`counter-sign-${id}`;root.add(sign);
    if(frame&&screen){
      const bezel=mesh(sign,frame.geometry,signFrame,...framePosition.toArray(),...frameScale.toArray());
      bezel.name='counter-sign-frame';
    }else{
      box(sign,signFrame,0,0,0,3.72,.95,.12);
    }

    const canvas=document.createElement('canvas');
    const scale=quality.mobile ? .5 : 1;
    canvas.width=1024*scale;canvas.height=240*scale;
    const c=canvas.getContext('2d');c.scale(scale,scale);
    c.fillStyle='#132b24';c.fillRect(0,0,1024,240);
    c.fillStyle=city.color;c.fillRect(0,0,20,240);
    c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#fff4db';c.font='bold 110px Arial, sans-serif';c.fillText(city.line,522,87,934);
    c.fillStyle='#efe3c6';c.font='bold 70px Arial, sans-serif';c.fillText(`${city.systemName} / ${city.code}`,522,184,934);

    const map=own(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const face=own(new T.MeshBasicMaterial({map,toneMapped:false}));
    const surface=mesh(sign,signFace,face,...screenPosition.toArray());
    surface.name=`counter-sign-face-${id}`;surface.castShadow=false;surface.receiveShadow=false;
    return {root:sign,surface};
  }
  const order=['mumbai','toronto','newyork','singapore'];
  for(const id of order){
    const group=new T.Group();group.name=`desk-object-${id}`;root.add(group);
    const object=new T.Group();group.add(object);
    const accent=material(cities[id].color,{emissive:cities[id].color,emissiveIntensity:.12});
    box(group,black,0,.025,0,2.6,.05,1.8);
    box(group,accent,0,.058,.87,2.5,.025,.025);
    entries.set(id,{group,object,accent,sign:routeSign(id)});
  }
  // A satchel, complete with flap, handle, buckles, stitching and a transit tag.
  const bag=entries.get('mumbai').object;bag.rotation.y=-.12;
  box(bag,edge,0,.65,0,1.95,1.25,.65);box(bag,leather,0,.68,.08,1.84,1.16,.65);
  box(bag,leather,0,1.07,.43,1.9,.5,.1);
  for(const x of [-.57,.57]){
    box(bag,edge,x,.69,.47,.17,.9,.07);box(bag,brass,x,.61,.53,.24,.24,.055);
    box(bag,leather,x,.61,.565,.13,.12,.03);
  }
  const handleCurve=new T.CatmullRomCurve3([new T.Vector3(-.42,1.29,0),new T.Vector3(-.39,1.67,0),new T.Vector3(.39,1.67,0),new T.Vector3(.42,1.29,0)]);
  mesh(bag,own(new T.TubeGeometry(handleCurve,24,.065,8,false)),edge,0,0,0);
  for(let x=-.8;x<=.8;x+=.12)box(bag,paper,x,1.25,.49,.035,.012,.012);
  const tag=graphic(bag,'BOM\nEXPERIENCE',.81,.92,.55,.56,.35,'#b8d5e7','#1d3952');tag.rotation.z=-.15;
  box(bag,paper,-.65,1.3,-.1,.52,.16,.43);
  // Kenney monitor and keyboard, with a little bare circuit board alongside.
  const computer=entries.get('toronto').object;
  imported(computer,furniture.computerScreen,1.55,0,.08,-.13);
  imported(computer,furniture.computerKeyboard,.11,0,.08,.65);
  box(computer,material('#243d2d'),.95,.12,.4,.58,.07,.65);
  for(let x=.8;x<1.2;x+=.13)box(computer,brass,x,.17,.4,.025,.035,.5);
  box(computer,black,.98,.2,.4,.23,.06,.2);
  // Face the local terminal toward the visitor, independently of the source mesh UVs.
  box(computer,black,0,1.06,.12,1.62,.94,.08);
  graphic(computer,'> ABISH / BUILDS\n$ make something\nREADY_',0,1.07,.168,1.48,.79);
  // Downloaded CC0 Game Child, presented upright on a small display stand.
  const game=entries.get('newyork').object;
  box(game,black,0,.13,0,.9,.22,.65);
  imported(game,consoleTemplate,1.85,0,.2,0);
  game.rotation.y=-.13;
  // Sketchbook, binding and two properly tapered wooden drumsticks.
  const creative=entries.get('singapore').object;
  const book=new T.Group();book.rotation.y=-.17;creative.add(book);
  const cover=material('#5a6855');
  box(book,cover,0,.12,0,1.95,.2,1.4);box(book,paper,.04,.15,0,1.78,.13,1.28);box(book,cover,0,.24,0,1.95,.045,1.4);
  for(let z=-.5;z<.6;z+=.2){const ring=mesh(book,own(new T.TorusGeometry(.08,.018,5,12)),brass,-.95,.24,z);ring.rotation.y=Math.PI/2;}
  const bookLabel=graphic(book,'CREATIVE\nFIELD NOTES',0,.27,0,1.25,.8,'#d7c69b','#5a6855');bookLabel.rotation.x=-Math.PI/2;
  const profile=[new T.Vector2(0,0),new T.Vector2(.055,.02),new T.Vector2(.055,1.5),new T.Vector2(.035,1.85),new T.Vector2(.026,1.95),new T.Vector2(.048,2.02),new T.Vector2(.04,2.1),new T.Vector2(0,2.13)];
  const stickGeometry=own(new T.LatheGeometry(profile,12));
  for(const [start,end] of [[[-.85,.31,.55],[.8,1.42,-.3]],[[.8,.31,.5],[-.55,1.39,-.43]]]){
    const a=new T.Vector3(...start),b=new T.Vector3(...end),direction=b.sub(a);
    const stick=mesh(creative,stickGeometry,wood,...a.toArray());stick.scale.y=direction.length()/2.13;stick.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
  }
  for(const entry of entries.values()){
    entry.propBounds=new T.Box3().setFromObject(entry.group);
    entry.propBounds.max.y+=.13;
  }
  let selected=null;
  function layout(compact){
    order.forEach((id,i)=>{
      const entry=entries.get(id);
      const x=compact?(i%2?1.65:-1.65):[-5.9,-2,2,5.9][i];
      entry.group.position.set(x,1.82,compact?(i<2?3:6.9):6);
      entry.group.scale.setScalar(compact?.9:1);
      // The counter front is at z=8, just below the overhanging countertop.
      entry.sign.root.position.set(compact?(i%2?1.51:-1.51):x,compact?(i<2?1.25:.55):1.27,8.025);
      entry.sign.root.scale.set(compact?.68:.72,.72,1);
    });
  }
  layout(false);
  return {root,entries,layout,select(id){selected=id;},update(delta,reduced){for(const [id,entry] of entries){const target=selected===id?.13:0;entry.object.position.y=reduced?target:T.MathUtils.damp(entry.object.position.y,target,9,delta);entry.accent.emissiveIntensity=selected===id?1.5:.12;entry.sign.surface.material.color.setScalar(selected===id?1.18:1);}},dispose(){root.removeFromParent();for(const resource of owned)resource.dispose();}};
}
