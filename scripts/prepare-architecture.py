import bpy,math,json
from pathlib import Path
from mathutils import Vector
# Run with Blender 4.5 in background mode. Source packs are excluded from Git.
root=Path(__file__).resolve().parents[1]; dest=root/'public/models/architecture';dest.mkdir(exist_ok=True)
build=root/'assets/vendor/kenney-building-kit/Models/GLB format';furn=root/'assets/vendor/kenney-furniture-kit/Models/GLTF format'
items=[('column',build,'column',False),('arch',build,'wall-doorway-wide-round',True),('wall-panel',build,'wall-window-wide-round-detailed',True),('roof',build,'roof-flat-square',False),('counter',furn,'kitchenBar',False),('counter-end',furn,'kitchenBarEnd',False),('ceiling-fan',furn,'ceilingFan',False),('wall-lamp',furn,'lampWall',False),('railing',build,'plating-detailed',True),('cornice',build,'border',True)]
report=[]
for out,folder,name,turn in items:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.import_scene.gltf(filepath=str(folder/(name+'.glb')))
 objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
 for o in objs:
  m=o.matrix_world.copy();o.parent=None;o.matrix_world=m
 if turn:
  from mathutils import Matrix
  rot=Matrix.Rotation(math.pi/2,4,'Z')
  for o in objs:o.matrix_world=rot@o.matrix_world
 pts=[o.matrix_world@Vector(c) for o in objs for c in o.bound_box]
 lo=Vector([min(p[a] for p in pts) for a in range(3)]);hi=Vector([max(p[a] for p in pts) for a in range(3)])
 offset=Vector(((hi.x+lo.x)/2,(hi.y+lo.y)/2,lo.z))
 for o in objs:
  o.location-=offset
  # Use opaque glass on architectural windows: no layered transparency cost.
  for m in o.data.materials:
   if 'glass' in m.name:
    m.surface_render_method='DITHERED';m.diffuse_color=(.16,.24,.22,1)
    if m.use_nodes:
     bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.16,.24,.22,1);bs.inputs['Alpha'].default_value=1;bs.inputs['Roughness'].default_value=.5
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 bpy.ops.export_scene.gltf(filepath=str(dest/(out+'.glb')),use_selection=True,export_format='GLB',export_extras=False,export_cameras=False,export_lights=False)
 for o in objs:o.data.calc_loop_triangles()
 report.append({'name':out,'size':list(hi-lo),'bytes':(dest/(out+'.glb')).stat().st_size,'triangles':sum(len(o.data.loop_triangles) for o in objs)})
print('EXPORT_REPORT',json.dumps(report))
