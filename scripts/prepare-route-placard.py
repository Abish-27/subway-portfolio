"""Adapt the subway departure-board frame for the ticket counter."""
import bmesh,bpy,math
from pathlib import Path
from mathutils import Matrix,Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(root/'public/models/subway/glb/departure_board.glb'))
objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
rotation=Matrix.Rotation(math.pi,4,'Y')
for o in objects:
 world=o.matrix_world.copy();o.parent=None;o.matrix_world=rotation@world
pts=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
lo=Vector([min(p[i] for p in pts) for i in range(3)]);hi=Vector([max(p[i] for p in pts) for i in range(3)])
center=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))
for o in objects:
 for v in o.data.vertices:
  p=o.matrix_world@v.co-center
  p.z-=.84
  v.co=p
 o.matrix_world=Matrix.Identity(4)
 if 'screen' not in o.name:
  # The board body begins at the lower edge of its bevel, above the supports.
  frame=bmesh.new()
  frame.from_mesh(o.data)
  bmesh.ops.delete(frame,geom=[v for v in frame.verts if v.co.z<.199],context='VERTS')
  frame.to_mesh(o.data)
  frame.free()
 mat=bpy.data.materials.new('enamel' if 'screen' in o.name else 'aged-brass');mat.use_nodes=True
 bs=mat.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(.025,.065,.047,1) if 'screen' in o.name else (.39,.28,.12,1)
 bs.inputs['Metallic'].default_value=0 if 'screen' in o.name else .65
 bs.inputs['Roughness'].default_value=.65 if 'screen' in o.name else .4
 o.data.materials.clear();o.data.materials.append(mat)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(root/'public/models/desk-props/route-placard.glb'),use_selection=True,export_format='GLB',export_extras=False,export_cameras=False,export_lights=False)
