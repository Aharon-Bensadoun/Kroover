"""Agrandit une image deux fois avec SeedVR2 en local. python outils/agrandit.py nom ... : objets/dessins/nom.png -> objets/hd/nom_hd.png"""
import sys,os,uuid; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from comfy import *
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); js=[]
for k in sys.argv[1:]:
    src=f"{R}/objets/dessins/{k}.png"; b,name=uuid.uuid4().hex,f"kroover-{k}.png"
    body=b"".join([f'--{b}\r\nContent-Disposition: form-data; name="type"\r\n\r\ntemp\r\n--{b}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--{b}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\nContent-Type: image/png\r\n\r\n'.encode(),open(src,"rb").read(),f"\r\n--{b}--\r\n".encode()])
    urllib.request.urlopen(urllib.request.Request(API+"/upload/image",body,{"Content-Type":f"multipart/form-data; boundary={b}"})).read(); g={}
    def n(i,t,**v): g[i]={"class_type":t,"inputs":v}
    n("i","LoadImage",image=f"{name} [temp]"); n("g","ImageScale",image=["i",0],upscale_method="lanczos",width=2048,height=2048,crop="disabled"); n("p","SeedVR2Preprocess",resized_images=["g",0]); n("v","VAELoader",vae_name="seedvr2_ema_vae_fp16.safetensors"); n("u","UNETLoader",unet_name="seedvr2_7b_int8_convrot.safetensors",weight_dtype="default")
    T=dict(tile_size=1024,overlap=128,temporal_size=64,temporal_overlap=8); n("e","VAEEncodeTiled",pixels=["p",0],vae=["v",0],**T); n("c","SeedVR2Conditioning",model=["u",0],vae_conditioning=["e",0]); n("k","KSampler",model=["u",0],positive=["c",0],negative=["c",1],latent_image=["e",0],seed=5,steps=1,cfg=1,sampler_name="euler",scheduler="simple",denoise=1)
    n("d","VAEDecodeTiled",samples=["k",0],vae=["v",0],**T); n("f","SeedVR2PostProcessing",images=["d",0],original_resized_images=["g",0],color_correction_method="lab"); n("o","PreviewImage",images=["f",0]); js.append((k,post(g)))
for k,j in js: fetch(wait(j,900)["o"]["images"][0],f"{R}/objets/hd/{k}_hd.png"); print(k,flush=True)
