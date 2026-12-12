import * as T from 'three';

export const TRAIN_MODELS=Object.freeze([
  {id:'bullet',name:'Bullet train',description:'Streamlined silver body with blue accents.',image:'/models/train-previews/bullet.png',cars:['train-electric-bullet-a','train-electric-bullet-a']},
  {id:'square',name:'Square electric',description:'Green-and-white electric with a roof collector.',image:'/models/train-previews/square.png',cars:['train-electric-square-a','train-electric-square-a']},
  {id:'steam',name:'Steam locomotive',description:'A classic green engine with a passenger coach.',image:'/models/train-previews/steam.png',cars:['train-locomotive-a','train-locomotive-passenger-a']},
  {id:'double',name:'Double-decker',description:'A taller passenger train in yellow and grey.',image:'/models/train-previews/double.png',cars:['train-electric-double-a','train-electric-double-a']},
]);
export const DEFAULT_TRAIN='bullet';
export const TRAIN_STORAGE_KEY='abish-central-train';
export const trainDefinition=id=>TRAIN_MODELS.find(model=>model.id===id)||TRAIN_MODELS[0];
export function readTrainChoice(storage){try{return trainDefinition(storage?.getItem(TRAIN_STORAGE_KEY)).id;}catch{return DEFAULT_TRAIN;}}
export function saveTrainChoice(storage,id){try{storage?.setItem(TRAIN_STORAGE_KEY,trainDefinition(id).id);}catch{/* Browsing without storage still works. */}}

function sourceResources(sources,sharedTexture){
  const resources=new Set();
  for(const source of sources)source.traverse(node=>{
    if(!node.isMesh)return;
    resources.add(node.geometry);
    for(const material of [node.material].flat()){
      resources.add(material);
      for(const value of Object.values(material))if(value?.isTexture&&value!==sharedTexture)resources.add(value);
    }
  });
  return resources;
}
export function disposeTrainSources(sources,sharedTexture){for(const resource of sourceResources(sources,sharedTexture))resource.dispose();}

export function buildTrainModel(definition,sources,sharedTexture){
  const root=new T.Group();root.name=`train-model-${definition.id}`;
  const owned=sourceResources(Object.values(sources),sharedTexture),materials=new Map(),cars=[];
  definition.cars.forEach((name,index)=>{
    if(!sources[name])throw new Error(`Missing train model: ${name}`);
    const model=sources[name].clone(true);
    let bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());
    if(size.x>size.z*1.1)model.rotation.y=Math.PI/2;
    bounds=new T.Box3().setFromObject(model);size=bounds.getSize(new T.Vector3());
    const scale=Math.min((index?5:5.2)/size.z,2.7/size.x,4.45/size.y);
    if(!Number.isFinite(scale)||scale<=0)throw new Error('Invalid train dimensions');
    model.scale.multiplyScalar(scale);
    bounds=new T.Box3().setFromObject(model);const center=bounds.getCenter(new T.Vector3());
    model.position.set(-center.x,-bounds.min.y,-center.z);
    model.traverse(node=>{
      if(!node.isMesh)return;
      const convert=original=>{
        if(!materials.has(original)){
          const material=original.clone();material.roughness=.55;material.metalness=.18;
          if(sharedTexture)material.map=sharedTexture;
          material.emissive.set('#ffffff');material.emissiveMap=material.map;material.emissiveIntensity=.18;
          materials.set(original,material);owned.add(material);
        }
        return materials.get(original);
      };
      node.material=Array.isArray(node.material)?node.material.map(convert):convert(node.material);
      node.userData.train = true;
      node.castShadow=true;node.receiveShadow=true;
    });
    // Kenney's front points along +Z; travel down the track is -Z.
    const car=new T.Group();car.add(model);car.rotation.y=index&&definition.id!=='steam'?0:Math.PI;
    car.name=index?'rear-car':'leading-car';
    const length=bounds.getSize(new T.Vector3()).z;
    if(index)car.position.z=cars[0].length/2+length/2+.18;
    root.add(car);cars.push({root:car,length});
  });
  root.updateMatrixWorld(true);
  const bogies=[],wheelBounds=new T.Box3();
  for(const car of cars){
    const axles=[];
    car.root.traverse(node=>{
      if(!/^wheels?(-|$)/i.test(node.name))return;
      axles.push(node.getWorldPosition(new T.Vector3()).z);
      wheelBounds.union(new T.Box3().setFromObject(node));
    });
    bogies.push(axles.length?Math.min(...axles):car.root.position.z-car.length*.3,axles.length?Math.max(...axles):car.root.position.z+car.length*.3);
  }
  bogies.sort((a,b)=>a-b);
  const halfGauge=wheelBounds.isEmpty()?.86:T.MathUtils.clamp((wheelBounds.max.x-wheelBounds.min.x)*.42,.65,1.08);
  const railContacts={bogies,halfGauge};
  let disposed=false;
  return {id:definition.id,root,railContacts,
    setHighlighted(highlighted) {
      for (const material of materials.values()) material.emissiveIntensity = highlighted ? .75 : .18;
    },
    dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const resource of owned)resource.dispose();},
    get stats(){let meshes=0,triangles=0;root.traverse(node=>{if(node.isMesh){meshes++;triangles+=(node.geometry.index?.count||node.geometry.attributes.position.count)/3;}});return {meshes,triangles};},
  };
}

// Keep only the selected train and (on desktop) one recently used model.
// Late loads cannot replace a newer choice or dispose the active scene.
export class TrainFleet {
  constructor({loadModel,sharedTexture=null,cacheLimit=2,prepare=async()=>{}}){
    Object.assign(this,{loadModel,sharedTexture,cacheLimit,prepare});
    this.cache=new Map();this.pending=new Map();this.current=null;this.desired=null;this.version=0;this.disposed=false;
  }
  async load(definition){
    if(this.cache.has(definition.id))return this.cache.get(definition.id);
    if(this.pending.has(definition.id))return this.pending.get(definition.id);
    const task=(async()=>{
      const names=[...new Set(definition.cars)];
      const results=await Promise.allSettled(names.map(name=>this.loadModel(name)));
      const loaded=results.filter(result=>result.status==='fulfilled').map(result=>result.value);
      const failure=results.find(result=>result.status==='rejected');
      if(failure){disposeTrainSources(loaded,this.sharedTexture);throw failure.reason;}
      let bundle;
      try{
        bundle=buildTrainModel(definition,Object.fromEntries(names.map((name,index)=>[name,results[index].value])),this.sharedTexture);
        if(this.disposed)throw new Error('Train fleet disposed');
        await this.prepare(bundle);
        if(this.disposed)throw new Error('Train fleet disposed');
        this.cache.set(definition.id,bundle);return bundle;
      }catch(error){if(bundle)bundle.dispose();else disposeTrainSources(loaded,this.sharedTexture);throw error;}
    })().finally(()=>this.pending.delete(definition.id));
    this.pending.set(definition.id,task);return task;
  }
  async select(id){
    if(this.disposed)throw new Error('Train fleet disposed');
    const definition=trainDefinition(id),request=++this.version;this.desired=definition.id;
    try{
      const bundle=await this.load(definition);
      if(request!==this.version){this.trim();return null;}
      this.current=bundle;this.cache.delete(bundle.id);this.cache.set(bundle.id,bundle);this.trim();return bundle;
    }catch(error){if(request!==this.version)return null;this.desired=this.current?.id;this.trim();throw error;}
  }
  trim(){
    while(this.cache.size>this.cacheLimit){
      const oldest=[...this.cache.keys()].find(id=>id!==this.current?.id&&id!==this.desired);
      if(!oldest)break;
      this.cache.get(oldest).dispose();this.cache.delete(oldest);
    }
  }
  cancel(){this.version++;this.desired=this.current?.id;this.trim();}
  dispose(){this.disposed=true;this.version++;for(const bundle of this.cache.values())bundle.dispose();this.cache.clear();this.current=null;}
}
