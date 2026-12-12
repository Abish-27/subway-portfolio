import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {cities} from './cities.js';

// The hall owns these generated resources. Imported template geometry/textures
// remain shared so returning to Central never disposes another scene's assets.
export function buildDeskObjects(furniture,consoleTemplate,placardTemplate=null,quality={}){
  const root=new T.Group();root.userData.dynamic=true;root.name='counter-collection';
  const owned=new Set(),entries=new Map();
  const own=value=>(owned.add(value),value);
  const material=(color,extra={})=>own(new T.MeshStandardMaterial({color,roughness:.65,...extra}));
  const brass=material('#b9995b',{metalness:.65,roughness:.35});
  const leather=material('#704332'),edge=material('#382720'),paper=material('#d4c6a0');
  const black=material('#162222'),wood=material('#c59b60');
  const rounded=own(new RoundedBoxGeometry(1,1,1,3,.09));
  const placardPostGeometry=own(new T.BoxGeometry(1,1,1));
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
  function routePlacard(group,id){
    const placard=new T.Group();placard.name=`route-placard-${id}`;
    placard.position.set(0,.02,1.15);placard.rotation.x=-.18;group.add(placard);
    let faceBox;
    if(placardTemplate){
      const frame=placardTemplate.clone(true);
      let bounds=new T.Box3().setFromObject(frame),size=bounds.getSize(new T.Vector3());
      frame.scale.set(3/size.x,.72/size.y,.1/size.z);
      bounds=new T.Box3().setFromObject(frame);const center=bounds.getCenter(new T.Vector3());
      frame.position.set(-center.x,-bounds.min.y,-center.z);frame.updateMatrixWorld(true);
      faceBox=new T.Box3().setFromObject(frame.getObjectByName('departure_board_screen')||frame);
      frame.traverse(node=>{if(node.isMesh){node.material=own(node.material.clone());node.castShadow=true;node.receiveShadow=true;}});
      placard.add(frame);
    }else{
      box(placard,brass,0,.44,0,3,.56,.08);
      for(const x of [-.95,.95])box(placard,brass,x,.12,0,.035,.24,.035);
      faceBox=new T.Box3(new T.Vector3(-1.43,.2,.04),new T.Vector3(1.43,.68,.04));
    }
    const canvas=document.createElement('canvas'),scale=quality.mobile?.5:1;canvas.width=1024*scale;canvas.height=192*scale;
    const c=canvas.getContext('2d'),city=cities[id];c.scale(scale,scale);
    c.fillStyle='#10271e';c.fillRect(0,0,1024,192);
    c.strokeStyle='#b29b66';c.lineWidth=2;c.strokeRect(10,10,1004,172);
    c.fillStyle=city.color;c.fillRect(31,35,7,122);
    c.fillStyle='#f0e4c7';c.textAlign='center';c.font='600 57px Nippo';c.fillText(city.line,530,85,910);
    c.fillStyle='#c6b992';c.font='500 28px Nippo';c.fillText(`${city.systemName.toUpperCase()}  /  ${city.code}`,530,140,900);
    const map=own(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const face=material('#ffffff',{map,roughness:.85,metalness:0,emissive:'#ffffff',emissiveMap:map,emissiveIntensity:.2});
    const center=faceBox.getCenter(new T.Vector3()),size=faceBox.getSize(new T.Vector3());
    const surface=mesh(placard,own(new T.PlaneGeometry(size.x*.97,size.y*.94)),face,center.x,center.y,faceBox.max.z+.004);
    surface.name=`route-placard-face-${id}`;surface.castShadow=false;surface.geometry.computeBoundingBox();
    const posts=new T.Group();posts.name=`placard-posts-${id}`;group.add(posts);
    for(const x of [-.95,.95])mesh(posts,placardPostGeometry,brass,x,.95,-.95,.035,1.9,.035);
    posts.visible=false;
    return {root:placard,surface,material:face,posts};
  }
  const order=['mumbai','toronto','newyork','singapore'];
  for(const id of order){
    const group=new T.Group();group.name=`desk-object-${id}`;root.add(group);
    const object=new T.Group();group.add(object);
    const accent=material(cities[id].color,{emissive:cities[id].color,emissiveIntensity:.12});
    box(group,black,0,.025,0,2.6,.05,1.8);
    box(group,accent,0,.058,.87,2.5,.025,.025);
    const anchor=new T.Object3D();anchor.position.set(0,.7,0);group.add(anchor);
    const placard=routePlacard(group,id);
    entries.set(id,{group,object,anchor,accent,placard,rotation:0});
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
  let selected=null;
  function layout(compact){order.forEach((id,i)=>{const entry=entries.get(id);entry.group.position.set(compact?(i%2?1.65:-1.65):[-5.9,-2,2,5.9][i],1.82,compact?(i<2?3:6.9):6);entry.group.scale.setScalar(compact?.9:1);const raised=compact&&i<2;entry.placard.root.position.set(0,raised?1.9:.02,raised?-.95:1.15);entry.placard.posts.visible=raised;});}
  layout(false);
  return {root,entries,layout,select(id){selected=id;},update(delta,reduced){for(const [id,entry] of entries){const target=selected===id?.13:0;entry.object.position.y=reduced?target:T.MathUtils.damp(entry.object.position.y,target,9,delta);entry.accent.emissiveIntensity=selected===id?1.5:.12;entry.placard.material.emissiveIntensity=selected===id?.3:.2;}},dispose(){root.removeFromParent();for(const resource of owned)resource.dispose();}};
}
