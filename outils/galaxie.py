# -*- coding: utf-8 -*-
"""Images de la carte Galaxie : ciel (fond noir, ajouté par-dessus l'espace) et deux images d'accueil. python outils/galaxie.py [noms]"""
import os,sys
A=sys.argv[1:]; sys.argv=["hd.py","rien"]; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import json; from comfy import post,wait,fetch; import dessins
R=dessins.R; P=json.load(open(R+"/prompts.json",encoding="utf8")); D=R+"/objets/galaxie"; os.makedirs(D,exist_ok=True)
N=" Isolated on a perfectly pure black background, black at every edge of the image, nothing touches the border. Ultra sharp astrophotography mixed with high-end 3D render, rich detail. No text, no frame."
S="seamless full-body matte lycra morphsuit covering him completely from head to toe including the whole head and face, smooth faceless fabric head, one single uniform colour"
T="A cosmic neon road in deep space, made of six parallel glossy glass ribbons that curve together: from left to right red, violet purple, deep royal blue (by far the widest, in the centre), emerald green, golden yellow, orange. Each ribbon is dark polished glass with brilliant glowing neon lines along both edges and mirror reflections of the stars. "
F=" Six athletic men sprint on it, seen from behind, one on each ribbon, each in a "+S+" in a colour that strongly contrasts with his ribbon: a green man on the red ribbon, a yellow man on the purple ribbon, a vivid bright orange man on the wide blue centre ribbon, a red man on the green ribbon, a purple man on the yellow ribbon, a blue man on the orange ribbon. The bright orange runner on the blue road in the middle leads, is the largest and stands out clearly. In the distance the whole rainbow road sweeps in one long S-shaped loop towards a gigantic luminous spiral galaxy with a white-pink core. Black space filled with sharp stars, a violet starburst nebula on the left, three thin crescent moons on the right. Cinematic high-end 3D animation render, crisp, very high detail, strong neon glow, deep blacks. No text."
G={"galaxie":(1536,1536,"One majestic spiral galaxy seen at a tilted three-quarter angle, brilliant white and warm pink core, finely detailed blue-violet and rose arms full of tiny stars and dust lanes, fading softly into darkness."+N,4,5),
"nebuleuse":(1536,1536,"One violet and magenta starburst nebula: glowing purple gas filaments radiating from a bright magenta centre, wispy fine tendrils, tiny bright stars, fading softly into darkness."+N,4,8),
"voielactee":(2048,1024,"A wide horizontal band of the Milky Way: soft clouds of indigo, violet, deep blue and a little teal gas with dark dust lanes and thousands of fine stars, brightest along the middle, fading completely to black at the top, bottom, left and right."+N,4,11),
"planete":(2048,1024,"Seamless flat equirectangular surface texture map of a gas giant planet, soft horizontal swirling bands in lavender, rose, cream and indigo, fine storms, evenly lit, flat, no shadows, no space, no border, fills the whole image. No text.",3,4),
"accueil_g":(1184,2560,"Tall vertical key art. "+T+F+" The galaxy fills the upper middle of the image; the runners are in the lower half; the very bottom is dark blue glass road, calm and empty.",4,21),
"accueil_g_pc":(2304,1296,"Wide panoramic key art. "+T+F,4,22)}
def image(n):
    w,h,t,cfg,s=G[n]; d=f"{D}/{n}.png"
    if os.path.exists(d): return None
    return post({"1":{"class_type":"UNETLoader","inputs":{"unet_name":"qwen_image_2.1_bf16.safetensors","weight_dtype":"default"}},"2":{"class_type":"CLIPLoader","inputs":{"clip_name":"qwen3vl_8b_int8_convrot.safetensors","type":"qwen_image","device":"default"}},"3":{"class_type":"VAELoader","inputs":{"vae_name":"qwen_image_2.1_vae_bf16.safetensors"}},
     "4":{"class_type":"TextEncodeQwenImage21","inputs":{"clip":["2",0],"vae":["3",0],"prompt":t,"negative_prompt":P["_neg"],"resolution":1024}},"8":{"class_type":"EmptySD3LatentImage","inputs":{"width":w,"height":h,"batch_size":1}},
     "5":{"class_type":"KSampler","inputs":{"model":["1",0],"positive":["4",0],"negative":["4",1],"latent_image":["8",0],"seed":s,"steps":24,"cfg":cfg,"sampler_name":"euler","scheduler":"simple","denoise":1}},"6":{"class_type":"VAEDecode","inputs":{"samples":["5",0],"vae":["3",0]}},"7":{"class_type":"PreviewImage","inputs":{"images":["6",0]}}}),d
for n,j in [(n,image(n)) for n in (A or G)]:
    if j: fetch(wait(j[0],1500)["7"]["images"][0],j[1])
    print(n,flush=True)
