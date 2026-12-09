import * as T from 'three';
import {yieldToBrowser} from './performance.js';

// These surfaces participate in the same depth buffer as the platform, columns
// and train. Nothing is drawn in a separate HTML layer over the architecture.
export async function buildProjectBillboards(projects,spacing=28,theme={line:'Projects & Builds',city:'Toronto',color:'#d2604d'},options={}){
  const root=new T.Group();root.name='platform-project-billboards';root.visible=false;
  const resources=new Set(),entries=[];let disposed=false;
  const own=value=>(resources.add(value),value);
  const geometry=own(new T.BoxGeometry(1,1,1));
  const steel=own(new T.MeshStandardMaterial({color:'#22332f',metalness:.65,roughness:.45}));
  const brass=own(new T.MeshStandardMaterial({color:'#ac9668',metalness:.6,roughness:.4}));
  function box(parent,x,y,z,w,h,d,material){const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  function lines(context,text,x,y,width,lineHeight,maxLines){
    const words=text.split(/\s+/);let line='',row=0;
    for(const word of words){const next=line?`${line} ${word}`:word;if(context.measureText(next).width>width&&line){context.fillText(line,x,y+row*lineHeight);row++;line=word;if(row===maxLines)return;}else line=next;}
    if(row<maxLines)context.fillText(line,x,y+row*lineHeight);
  }
  for(let index=0;index<projects.length;index++){
    const project=projects[index];
    const group=new T.Group();group.position.set(-3.65,0,8.5-index*spacing);group.rotation.y=.42;root.add(group);
    group.name=`billboard-${project.id}`;
    for(const x of [-1.05,1.05]){
      box(group,x,1.1,0,.13,.5,.16,steel);
      box(group,x,.91,0,.58,.09,.5,steel);
      box(group,x,2.65,-.08,.13,3.5,.16,steel);
    }
    box(group,0,2.95,-.04,3.06,3.25,.22,steel);
    for(const y of [1.33,4.57])box(group,0,y,.09,3.06,.055,.07,brass);
    for(const x of [-1.53,1.53])box(group,x,2.95,.09,.055,3.25,.07,brass);
    // A hood and warm strip make the freestanding sign recognizable at a stop.
    box(group,0,4.63,.12,3.2,.13,.5,steel);
    box(group,0,4.56,.25,2.8,.035,.1,own(new T.MeshStandardMaterial({color:'#ffe2ad',emissive:'#ffe2ad',emissiveIntensity:1.1})));
    // Portrait artwork is laid out at the physical board's aspect ratio.
    const scale=options.quality?.billboardScale||1;
    const canvas=document.createElement('canvas');canvas.width=Math.round(960*scale);canvas.height=Math.round(1040*scale);
    const c=canvas.getContext('2d');
    c.scale(scale,scale);
    const hasLogo=project.id==='tides';
    let logoImage=null,previewImage=null;
    function paint(image){
    previewImage=image;
    c.fillStyle='#112824';c.fillRect(0,0,960,1040);
    c.fillStyle='#d4bf96';c.font='500 28px Nippo';c.fillText(`${theme.line.toUpperCase()}  /  STOP ${String(index+1).padStart(2,'0')}`,48,57);
    c.fillStyle=theme.color;c.fillRect(48,82,864,4);
    if(logoImage)c.drawImage(logoImage,48,104,92,92);
    c.fillStyle='#ecdfc0';c.font='600 96px Sentient';c.fillText(project.name,hasLogo?164:48,180,hasLogo?748:864);
    c.fillStyle='#c8b791';c.font='500 30px Nippo';c.fillText(project.category.toUpperCase(),48,228,864);
    c.fillStyle='#071815';c.fillRect(48,266,864,320);
    if(!image){c.fillStyle='#bdc9b6';c.font='500 37px Nippo';c.fillText(project.pending?'CONTENT TO BE ADDED':project.name,90,410,780);c.font='400 27px Nippo';c.fillText(project.pending?'This stop is reserved in the route.':(project.meta||theme.line),90,465,780);}
    if(image){const scale=Math.min(864/image.width,320/image.height);const w=image.width*scale,h=image.height*scale;c.drawImage(image,48+(864-w)/2,266+(320-h)/2,w,h);}
    c.fillStyle='#f0efdb';c.font='500 42px Nippo';lines(c,project.summary,48,634,864,49,5);
    c.fillStyle='#b7c3b0';c.font='500 27px Nippo';c.fillText(project.stack.slice(0,4).join('  /  '),48,869,864);
    c.fillStyle='#dbc69e';c.fillRect(48,908,400,70);c.fillStyle='#122824';c.font='600 34px Nippo';c.fillText('VIEW DETAILS  ↗',77,954);
    c.fillStyle='#93a798';c.font='400 21px Nippo';c.fillText(`${theme.city.toUpperCase()} / ABISH CENTRAL`,480,951,432);
    }
    paint(null);
    const map=own(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const surface=new T.Mesh(own(new T.PlaneGeometry(2.88,3.12)),own(new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:.6,roughness:.65})));
    surface.position.set(0,2.95,.083);surface.userData.projectIndex=index;surface.name=`project-content-${project.id}`;
    group.add(surface);
    // Repeated steel/brass parts share a draw call within each station.
    for(const material of [steel,brass]){
      const parts=group.children.filter(node=>node.isMesh&&node.material===material);
      const batch=own(new T.InstancedMesh(geometry,material,parts.length));batch.castShadow=true;batch.receiveShadow=true;
      parts.forEach((part,i)=>{part.updateMatrix();batch.setMatrixAt(i,part.matrix);part.removeFromParent();});batch.computeBoundingSphere();group.add(batch);
    }
    entries.push({group,surface,loaded:false,load(){
      if(this.loaded||(!project.previewImage&&!project.images.length)||disposed)return;this.loaded=true;
      if(hasLogo){
        const logo=new Image();logo.decoding='async';
        logo.onload=async()=>{try{await logo.decode?.();}catch{}if(!disposed){logoImage=logo;paint(previewImage);map.needsUpdate=true;}};
        logo.onerror=()=>{};logo.src='/station-content/tides/tides-logo.png';
      }
      const image=new Image();image.decoding='async';
      image.onload=async()=>{try{await image.decode?.();}catch{}if(!disposed){paint(image);map.needsUpdate=true;}};
      image.onerror=()=>{};image.src=project.previewImage||project.images[0].src;
    }});
    await yieldToBrowser();
  }
  function update(journey){
    const current=Math.round(journey/spacing);
    entries.forEach((entry,i)=>{entry.group.visible=i>=current-1&&i<=current+3;if(i>=current-1&&i<=current+2)entry.load();});
  }
  update(0);
  return {root,entries,update,dispose(){disposed=true;root.removeFromParent();for(const resource of resources)resource.dispose();}};
}
