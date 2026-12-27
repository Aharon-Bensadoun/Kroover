# -*- coding: utf-8 -*-
"""Version haute définition : sol et écailles en 2048, accueil avec un seul coureur, puis modèles 3D avec relief. python outils/hd.py images|modeles"""
import os,sys,subprocess,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from comfy import post,wait,fetch; import dessins,matieres
R=dessins.R; P=json.load(open(R+"/prompts.json",encoding="utf8")); H="seamless full-body bright orange matte lycra morphsuit that covers him completely from head to toe, including the whole head and face: smooth faceless bright orange fabric head with no eyes, no mouth, no hair, one single uniform bright orange colour with natural fabric wrinkles"
G={
"sol_hd":(2048,2048,matieres.T["sol"]+" Extremely sharp fine detail.",1,3),
"ecailles_hd":(2048,2048,matieres.T["ecailles"]+" Extremely sharp fine detail.",1,3),
"accueil_hd":(1184,2560,"Vertical key art. The colossal sky dragon with pale ivory scales, jade green spines, brown horns and a flowing cream and mauve mane fills the upper half, its magnificent head turned towards the viewer, wise amber eye open, body coiling through a sea of golden clouds at sunrise. In the lower half, on a broken stone terrace, stands exactly one single man, alone, seen from behind, small and heroic, centred, looking up at the dragon. He wears a "+H+". Nobody else in the image. Calm dark clouds at the very bottom. "+P["_style"],4,12),
"accueil_pc_hd":(2304,1296,"Wide panoramic view. In the lower left, seen from behind, full body, exactly one athletic man, alone, wearing a "+H+", hands and feet covered by the same orange fabric, sprinting at full speed. The road itself is the back of a colossal living sky dragon, as long as a city: wide pale ivory scales and worn paving stones, bordered by tall curved jade green dorsal spines, small ruined stone temples, arches and red prayer flags built on its back. The gigantic body curves across the whole width of the image to the right and loops back to the left in the distance over a sea of golden clouds, its horned head far away against the rising sun, white cranes flying alongside. Nobody else in the image. "+P["_style"],4,9)}
def image(n):
    w,h,t,cfg,s=G[n]; d=f"{R}/objets/hd/{n}.png"
    if os.path.exists(d): return None
    return post({"1":{"class_type":"UNETLoader","inputs":{"unet_name":"qwen_image_2.1_bf16.safetensors","weight_dtype":"default"}},"2":{"class_type":"CLIPLoader","inputs":{"clip_name":"qwen3vl_8b_int8_convrot.safetensors","type":"qwen_image","device":"default"}},"3":{"class_type":"VAELoader","inputs":{"vae_name":"qwen_image_2.1_vae_bf16.safetensors"}},
     "4":{"class_type":"TextEncodeQwenImage21","inputs":{"clip":["2",0],"vae":["3",0],"prompt":t,"negative_prompt":P["_neg"]+", group, second person, crowd","resolution":1024}},"8":{"class_type":"EmptySD3LatentImage","inputs":{"width":w,"height":h,"batch_size":1}},
     "5":{"class_type":"KSampler","inputs":{"model":["1",0],"positive":["4",0],"negative":["4",1],"latent_image":["8",0],"seed":s,"steps":24,"cfg":cfg,"sampler_name":"euler","scheduler":"simple","denoise":1}},"6":{"class_type":"VAEDecode","inputs":{"samples":["5",0],"vae":["3",0]}},"7":{"class_type":"PreviewImage","inputs":{"images":["6",0]}}}),d
M=dict(muret=2200,poutre=6000,porte=8000,temple=9000,cloche=5000,portique=3600,rocher=3600,coffre=6000,amulette=4000,statue=8000)
if sys.argv[1]=="images":
    for n,j in [(n,image(n)) for n in G]:
        if j: fetch(wait(j[0],1500)["7"]["images"][0],j[1])
        print(n,flush=True)
else:
    for n,t in M.items():
        d=f"{R}/objets/hd/{n}.glb"
        if not os.path.exists(d): r=subprocess.run([sys.executable,R+"/outils/modele3d.py",f"{R}/objets/dessins/{n}.png",d,"42",str(t),"2048","1024"],capture_output=True,text=True); print(n,(r.stdout+r.stderr).strip()[-300:].split("\n")[-1],os.path.exists(d),flush=True)
