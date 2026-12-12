"""Reuse the authored coach window assembly on its otherwise bare rear wall."""
import bpy,math
from pathlib import Path
from mathutils import Vector,Matrix
root=Path(__file__).resolve().parents[1]
source=next((root/'assets/vendor/kenney-train-kit').rglob('train-locomotive-passenger-a.glb'))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(source))
coach=bpy.data.objects['train-locomotive-passenger-a'];mesh=coach.data
faces=[];uvs=[]
for p in mesh.polygons:
 pts=[coach.matrix_world@mesh.vertices[i].co for i in p.vertices]
 if all(v.x>=.499 and .249<=v.y<=.851 and .708<=v.z<=1.211 for v in pts):
  faces.append(pts);uvs.append([tuple(mesh.uv_layers.active.data[i].uv) for i in p.loop_indices])
assert len(faces)>20,'The authored window could not be isolated'
vertices=[];polygons=[];rotation=Matrix.Rotation(math.pi/2,4,'Z')
for face in faces:
 polygons.append(tuple(range(len(vertices),len(vertices)+len(face))))
 vertices.extend([rotation@v+Vector((.55,.605,.09)) for v in face])
part=bpy.data.meshes.new('authored-coach-rear-window');part.from_pydata(vertices,[],polygons);part.update();uv=part.uv_layers.new()
for p,coords in zip(part.polygons,uvs):
 for i,coord in zip(p.loop_indices,coords):uv.data[i].uv=coord
part.materials.append(mesh.materials[0]);obj=bpy.data.objects.new('coach-rear-window',part);bpy.context.collection.objects.link(obj)
# Keep all source meshes and their node names for wheel contact discovery.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(root/'public/models/train-locomotive-passenger-a.glb'),use_selection=True,export_format='GLB',export_extras=False,export_cameras=False,export_lights=False)
print('Copied source window faces:',len(faces))
