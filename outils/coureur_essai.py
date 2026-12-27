import bpy
from bl_ext.user_default.mpfb.services import HumanService
h=HumanService.create_human(macro_detail_dict=dict(gender=1.,age=.5,muscle=.62,weight=.42,proportions=.8,height=.6,cupsize=.5,firmness=.5,race=dict(asian=.33,caucasian=.34,african=.33)),mask_helpers=False)
rig=HumanService.add_builtin_rig(h,'game_engine')
print("N",len(h.data.vertices),h.dimensions[:],[m.type+":"+m.name for m in h.modifiers])
for b in rig.data.bones: print("OS",b.name,b.parent and b.parent.name,[round(x,3) for x in b.head_local],[round(x,3) for x in b.tail_local])
print([g.name for g in h.vertex_groups][:200])
