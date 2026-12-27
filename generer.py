# -*- coding: utf-8 -*-
"""Images de recherche du jeu, Qwen Image 2.1 en local (ComfyUI, port 8188).
python generer.py nom[:graine] ...   ;  les prompts sont dans prompts.json"""
import json, os, sys, time, urllib.request, shutil
R=os.path.dirname(os.path.abspath(__file__)); CUI=os.path.join(os.path.dirname(R),"Minimax_Local","ComfyUI")
S="http://127.0.0.1:8188"
def api(c,d=None):
    q=urllib.request.Request(S+c,data=json.dumps(d).encode() if d is not None else None,headers={"Content-Type":"application/json"})
    return json.loads(urllib.request.urlopen(q,timeout=60).read() or b"null")
P=json.load(open(os.path.join(R,"prompts.json"),encoding="utf8"))
ETAPES=int(os.environ.get("ETAPES","24"))
def graphe(a,seed,pre):
    p=a["prompt"]+" "+P["_style"]
    enc={"clip":["2",0],"vae":["3",0],"prompt":p,"negative_prompt":P["_neg"]+a.get("neg",""),"resolution":1024}
    g={"1":{"class_type":"UNETLoader","inputs":{"unet_name":"qwen_image_2.1_bf16.safetensors","weight_dtype":"default"}},
       "2":{"class_type":"CLIPLoader","inputs":{"clip_name":"qwen3vl_8b_int8_convrot.safetensors","type":"qwen_image","device":"default"}},
       "3":{"class_type":"VAELoader","inputs":{"vae_name":"qwen_image_2.1_vae_bf16.safetensors"}}}
    for i,ref in enumerate(a.get("refs",[]),1):
        nom="jeu_"+ref+".png"; shutil.copy(os.path.join(R,"images",ref+".png"),os.path.join(CUI,"input",nom))
        g["1%d"%i]={"class_type":"LoadImage","inputs":{"image":nom}}; enc["images.image_%d"%i]=["1%d"%i,0]
    g["4"]={"class_type":"TextEncodeQwenImage21","inputs":enc}
    g["8"]={"class_type":"EmptySD3LatentImage","inputs":{"width":a["w"],"height":a["h"],"batch_size":1}}
    g["5"]={"class_type":"KSampler","inputs":{"model":["1",0],"positive":["4",0],"negative":["4",1],"latent_image":["8",0],"seed":seed,"steps":ETAPES,"cfg":float(os.environ.get("CFG","4")),"sampler_name":"euler","scheduler":"simple","denoise":1}}
    g["6"]={"class_type":"VAEDecode","inputs":{"samples":["5",0],"vae":["3",0]}}
    g["7"]={"class_type":"SaveImage","inputs":{"images":["6",0],"filename_prefix":pre}}
    return g
ids=[]
for x in sys.argv[1:]:
    n,_,s=x.partition(":"); s=int(s or 7)
    r=api("/prompt",{"prompt":graphe(P[n],s,"jeu/%s_%d"%(n,s))})
    ids.append((r["prompt_id"],n,s))
t=time.time()
while ids:
    for it in list(ids):
        h=api("/history/"+it[0])
        if it[0] in h:
            ids.remove(it); h=h[it[0]]
            if h["status"]["status_str"]=="error": print(it[1],"ERREUR",[m[1].get("exception_message") for m in h["status"]["messages"] if m[0]=="execution_error"],flush=True); continue
            f=h["outputs"]["7"]["images"][0]; d=os.path.join(R,"images","%s_%d.png"%(it[1],it[2]))
            shutil.copy(os.path.join(CUI,"output",f["subfolder"],f["filename"]),d); print("%4ds %s"%(time.time()-t,d),flush=True)
    time.sleep(1)
