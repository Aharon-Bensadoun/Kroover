"""Version légère du coureur, pour les cinq compagnons de la carte Galaxie. blender -b -P outils/loin.py"""
import bpy,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=R+'/jeu/public/coureur.glb'); o=max([x for x in bpy.context.scene.objects if x.type=='MESH'],key=lambda x:len(x.data.polygons))
for x in [x for x in bpy.context.scene.objects if x.type=='MESH' and x is not o]: bpy.data.objects.remove(x)
bpy.context.view_layer.objects.active=o; w=o.modifiers.new('w','WELD'); w.merge_threshold=1e-5; bpy.ops.object.modifier_move_to_index(modifier='w',index=0); bpy.ops.object.modifier_apply(modifier='w')
m=o.modifiers.new('d','DECIMATE'); m.ratio=6000/sum(len(p.vertices)-2 for p in o.data.polygons); bpy.ops.object.modifier_move_to_index(modifier='d',index=0); bpy.ops.object.modifier_apply(modifier='d'); print('LOIN',len(o.data.polygons),[b.name for b in bpy.data.armatures[0].bones][:4])
bpy.ops.export_scene.gltf(filepath=R+'/jeu/public/coureur_loin.glb',export_format='GLB',export_yup=True,export_animations=False,export_materials='NONE')
