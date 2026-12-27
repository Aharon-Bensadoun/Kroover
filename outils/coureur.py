"""Le coureur Kroov : corps anatomique MPFB (CC0) glissé dans une combinaison lisse, avec son squelette. blender -b -P outils/coureur.py"""
import bpy, os, math, bmesh
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
from bl_ext.user_default.mpfb.services import HumanService
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h=HumanService.create_human(macro_detail_dict=dict(gender=1.,age=.5,muscle=.66,weight=.40,proportions=.85,height=.55,cupsize=.5,firmness=.5,race=dict(asian=.33,caucasian=.34,african=.33)),mask_helpers=False)
rig=HumanService.add_builtin_rig(h,'game_engine'); D=bpy.data
for m in list(h.modifiers): h.modifiers.remove(m)
bpy.context.view_layer.objects.active=h; h.select_set(True)
if h.data.shape_keys: bpy.ops.object.shape_key_remove(all=True,apply_mix=True)
# ne garder que le corps
g=h.vertex_groups['body'].index; bm=bmesh.new(); bm.from_mesh(h.data); dl=bm.verts.layers.deform.verify()
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v[dl].get(g,0)<.5],context='VERTS'); bm.to_mesh(h.data); bm.free()
src=h.copy(); src.data=h.data.copy(); bpy.context.collection.objects.link(src)     # référence pour les poids
hm=rig.data.bones
def mod(o,t,**k):
    m=o.modifiers.new(t,t); [setattr(m,a,b) for a,b in k.items()]; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=m.name)
# la combinaison : épaissie, refermée (orteils réunis), lissée
mod(h,'DISPLACE',strength=.007,mid_level=0.)
h.vertex_groups.clear(); mod(h,'REMESH',mode='VOXEL',voxel_size=.0068,use_smooth_shade=True); mod(h,'SMOOTH',factor=.5,iterations=9)
def groupe(nom,f):
    v=h.vertex_groups.new(name=nom)
    for x in h.data.vertices:
        w=f(x.co)
        if w>.001: v.add([x.index],min(1,w),'REPLACE')
s=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
z0=hm['head'].head_local.z; groupe('tete',lambda c:s(z0-.03,z0+.05,c.z)*(1 if c.y<.02 else .5)); groupe('pieds',lambda c:1-s(.05,.11,c.z)); zb=hm['pelvis'].head_local.z
groupe('bassin',lambda c:s(zb-.17,zb-.08,c.z)*(1-s(zb+.02,zb+.12,c.z))*(1-s(.10,.2,abs(c.x)))); groupe('torse',lambda c:s(zb+.1,zb+.2,c.z)*(1-s(z0-.15,z0-.05,c.z)))
mod(h,'SMOOTH',factor=.5,iterations=70,vertex_group='tete'); mod(h,'SMOOTH',factor=.5,iterations=22,vertex_group='pieds'); mod(h,'SMOOTH',factor=.5,iterations=45,vertex_group='bassin'); mod(h,'SMOOTH',factor=.5,iterations=10,vertex_group='torse')
h.vertex_groups.clear(); n=len(h.data.polygons)*2
mod(h,'DECIMATE',ratio=24000/n); print('TRIS',len(h.data.polygons))
# poids repris du corps
for v in src.vertex_groups:
    if v.name in hm: h.vertex_groups.new(name=v.name)
for v in [v for v in src.vertex_groups if v.name not in hm]: src.vertex_groups.remove(v)
m=h.modifiers.new('poids','DATA_TRANSFER'); m.object=src; m.use_vert_data=True; m.data_types_verts={'VGROUP_WEIGHTS'}; m.vert_mapping='POLYINTERP_NEAREST'; m.layers_vgroup_select_src='ALL'; m.layers_vgroup_select_dst='NAME'
bpy.context.view_layer.objects.active=h; bpy.ops.object.modifier_apply(modifier='poids'); D.objects.remove(src)
bpy.ops.object.mode_set(mode='WEIGHT_PAINT'); bpy.ops.object.vertex_group_smooth(group_select_mode='ALL',factor=.5,repeat=4); bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False); bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.shade_smooth(); h.data.materials.clear(); mt=D.materials.new('combi'); h.data.materials.append(mt); h.name='coureur'; h.parent=rig; a=h.modifiers.new('os','ARMATURE'); a.object=rig
while h.data.uv_layers: h.data.uv_layers.remove(h.data.uv_layers[0])
for o in bpy.context.selected_objects: o.select_set(False)
h.select_set(True); rig.select_set(True)
bpy.ops.export_scene.gltf(filepath=R+'/jeu/public/coureur.glb',export_format='GLB',use_selection=True,export_animations=False,export_skins=True,export_materials='NONE',export_def_bones=False,export_yup=True)
# contrôle : face, dos, profil
sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sc.display.shading.light='STUDIO'; sc.display.shading.color_type='SINGLE'; sc.display.shading.single_color=(1,.3,.03); sc.display.shading.show_cavity=True; sc.render.resolution_x=600; sc.render.resolution_y=900
cam=D.objects.new('c',D.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.ortho_scale=2.05
for i,an in enumerate((0,180,90)):
    r=math.radians(an-90); cam.location=(5*math.cos(r),5*math.sin(r),.93); cam.rotation_euler=(math.pi/2,0,r+math.pi/2); sc.render.filepath=f'{R}/planche/apercu/_c{i}.png'; bpy.ops.render.render(write_still=True)
