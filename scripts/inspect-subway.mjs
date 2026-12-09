import fs from 'node:fs';
import path from 'node:path';
import {Box3,Vector3,Matrix4,Quaternion} from 'three';
const directory='assets/vendor/subway-kit/low-poly-subway-free/glb';
for(const file of fs.readdirSync(directory).filter(file=>file.endsWith('.glb'))){
  const bytes=fs.readFileSync(path.join(directory,file));
  const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  const bounds=new Box3();
  function visit(index,parent){
    const node=gltf.nodes[index];
    const local=node.matrix?new Matrix4().fromArray(node.matrix):new Matrix4().compose(new Vector3().fromArray(node.translation||[0,0,0]),new Quaternion().fromArray(node.rotation||[0,0,0,1]),new Vector3().fromArray(node.scale||[1,1,1]));
    const world=parent.clone().multiply(local);
    if(node.mesh!==undefined)for(const primitive of gltf.meshes[node.mesh].primitives){const accessor=gltf.accessors[primitive.attributes.POSITION];bounds.union(new Box3(new Vector3().fromArray(accessor.min),new Vector3().fromArray(accessor.max)).applyMatrix4(world));}
    node.children?.forEach(child=>visit(child,world));
  }
  gltf.scenes[gltf.scene||0].nodes.forEach(index=>visit(index,new Matrix4()));
  const round=vector=>vector.toArray().map(value=>+value.toFixed(3));
  console.log(JSON.stringify({file,min:round(bounds.min),max:round(bounds.max),images:gltf.images,materials:gltf.materials}));
}
