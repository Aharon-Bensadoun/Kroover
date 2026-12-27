"""Réduit le nombre de triangles de chaque modèle. blender -b -P outils/reduit.py : objets/glb -> objets/petit"""
import bpy,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.makedirs(R+'/objets/petit',exist_ok=True)
N=dict(porte=7000,poutre=3600,muret=1300,temple=7500,cloche=3200,portique=2000,rocher=2000,coffre=3200,amulette=2400,statue=5500,tete=30000)
for n,k in N.items():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=(f'{R}/objets/hd/{n}.glb' if os.path.exists(f'{R}/objets/hd/{n}.glb') else f'{R}/objets/glb/{n}.glb')); o=[x for x in bpy.context.scene.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o
    w=o.modifiers.new('w','WELD'); w.merge_threshold=1e-5; bpy.ops.object.modifier_apply(modifier='w'); t=sum(len(p.vertices)-2 for p in o.data.polygons)
    m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,k/t); m.delimit=set(); bpy.ops.object.modifier_apply(modifier='d'); print('REDUIT',n,t,len(o.data.polygons))
    bpy.ops.export_scene.gltf(filepath=f'{R}/objets/petit/{n}.glb',export_format='GLB',export_yup=True,export_animations=False)
