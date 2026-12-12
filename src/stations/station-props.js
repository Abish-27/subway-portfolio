import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The subway GLBs reference the same two atlas images. GLTFLoader creates
// separate Texture wrappers for each document; share them before GPU upload.
export function shareStationAtlas(sources){
  const shared=new Map(),duplicates=new Set();
  for(const source of sources)source.traverse(node=>{
    if(!node.isMesh)return;
    for(const material of [node.material].flat())for(const slot of ['map','emissiveMap']){
      const texture=material[slot];
      if(!texture||!['atlas','atlas_glow'].includes(texture.name))continue;
      const key=[texture.name,texture.colorSpace,texture.flipY,texture.wrapS,texture.wrapT].join(':');
      if(shared.has(key)){
        const canonical=shared.get(key);
        if(texture!==canonical){duplicates.add(texture);material[slot]=canonical;}
      }else shared.set(key,texture);
    }
  });
  for(const texture of duplicates)texture.dispose();
  return shared.size;
}

// The subway bench contains nine pieces with one atlas material. Bake those
// static transforms once so every seat is one draw instead of nine.
export function prepareStationBench(source){
  source.updateMatrixWorld(true);
  const pieces=[];let material;
  source.traverse(node=>{if(node.isMesh){pieces.push(node.geometry.clone().applyMatrix4(node.matrixWorld));material??=node.material;}});
  const geometry=mergeGeometries(pieces);
  for(const piece of pieces)piece.dispose();
  const root=new T.Group();root.name='subway-kit-merged-bench';
  const mesh=new T.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return root;
}

// The original Poly clock lies in the YZ plane, with its dial facing +X.
// Keep imported buffers shared; route builders own only their material clones.
export function prepareStationClock(source){
  const model=source.clone(true);model.rotation.y=-Math.PI/2;
  let bounds=new T.Box3().setFromObject(model);
  model.scale.multiplyScalar(1/bounds.getSize(new T.Vector3()).y);
  bounds=new T.Box3().setFromObject(model);
  model.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-1);
  model.traverse(node=>{if(node.isMesh){node.geometry.computeVertexNormals();node.castShadow=true;node.receiveShadow=true;}});
  const wrapper=new T.Group();wrapper.name='poly-google-analog-clock';wrapper.add(model);return wrapper;
}
