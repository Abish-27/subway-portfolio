import * as T from 'three';

export const architectureNames=['column','arch','wall-panel','roof','counter','counter-end','ceiling-fan','wall-lamp','railing','cornice'];

// Each environment owns its material variants; source geometry and maps stay
// shared. Repeated modules share materials so the station batcher can instance them.
export function architectureKit(templates,own,{mobile=false}={}){
  const styled=new Map();
  return function place(parent,name,x,y,z,width,height,depth,rotation=0,tint='#ffffff'){
    const source=templates[name==='trough-lamp'?'lamp_trough_metro':`architecture-${name}`];if(!source)return null;
    const horizontal=name==='trough-lamp'&&width>depth;
    const key=`${name}:${tint}:${horizontal}`;
    if(!styled.has(key)){
      const model=source.clone(true);
      if(horizontal)model.rotation.y=Math.PI/2;
      const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());
      const center=bounds.getCenter(new T.Vector3());
      const normalized=new T.Group();normalized.add(model);
      model.position.sub(new T.Vector3(center.x,bounds.min.y,center.z));
      const variants=new Map();
      model.traverse(node=>{if(node.isMesh){
        const convert=material=>{
          if(!variants.has(material)){
            const copy=own(material.clone());copy.color.multiply(new T.Color(tint));
            copy.roughness=.72;copy.metalness=.12;variants.set(material,copy);
          }return variants.get(material);
        };
        node.material=Array.isArray(node.material)?node.material.map(convert):convert(node.material);
        node.castShadow=!mobile&&name!=='roof';node.receiveShadow=true;
      }});
      normalized.scale.set(1/Math.max(size.x,.001),1/Math.max(size.y,.001),1/Math.max(size.z,.001));
      styled.set(key,normalized);
    }
    const instance=new T.Group();instance.name=`kit-${name}`;
    instance.position.set(x,y,z);instance.rotation.y=rotation;instance.scale.set(width,height,depth);
    instance.add(styled.get(key).clone(true));parent.add(instance);return instance;
  };
}
