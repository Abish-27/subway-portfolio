import bpy
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(root/'assets/vendor/station-props/vending-machine-original.glb'))
objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
# Apply source hierarchy, then normalize to a 2.2 m platform prop.
for o in objects:
 world=o.matrix_world.copy();o.parent=None;o.matrix_world=world
pts=[o.matrix_world@Vector(c) for o in objects for c in o.bound_box]
lo=Vector([min(v[i] for v in pts) for i in range(3)]);hi=Vector([max(v[i] for v in pts) for i in range(3)])
scale=2.2/(hi.z-lo.z);offset=Vector(((hi.x+lo.x)/2,(hi.y+lo.y)/2,lo.z))
for o in objects:
 o.location=(o.location-offset)*scale;o.scale*=scale
for image in bpy.data.images:
 if image.size[0]>512 or image.size[1]>512:
  ratio=512/max(image.size);image.scale(round(image.size[0]*ratio),round(image.size[1]*ratio))
bpy.ops.object.select_all(action='DESELECT')
for o in objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(root/'public/models/props/vending-machine-jtoastie.glb'),use_selection=True,export_format='GLB',export_image_format='AUTO',export_extras=False,export_cameras=False,export_lights=False)
print('Optimized GLB bytes:',(root/'public/models/props/vending-machine-jtoastie.glb').stat().st_size)
