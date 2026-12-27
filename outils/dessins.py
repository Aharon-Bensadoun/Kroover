# -*- coding: utf-8 -*-
"""Dessins des objets (fond uni) puis modèles 3D. python outils/dessins.py [nom ...]"""
import json,os,sys,shutil,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from comfy import post,wait,fetch
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=" Single isolated object, whole object visible, centred, three quarter view from slightly above, plain flat light grey background, no ground shadow, soft even studio lighting, stylized premium 3D game asset, hand-sculpted chunky shapes, painterly clean textures, crisp silhouette."
O={
"tete":("Head and short neck of a colossal wise eastern dragon: pale ivory scales, jade green brow ridges and fins, two long branching brown horns swept back, flowing cream and mauve mane made of thick sculpted locks, amber eyes open, closed mouth, short beard, long whiskers. Three quarter front view.",1536,36000,2048),
"epine":("One single tall curved dorsal spine of a dragon, like a thick translucent jade green shark fin, polished jade with lighter milky edges, wide flat base.",512,1200,512),
"porte":("Tall ancient eastern stone gate with a wide open rounded arch in the middle that one can walk through, small tiled pagoda roof on top, carved grey beige stone, moss, two small red flags. Straight front view.",512,9000,1024),
"poutre":("Low wide ruined stone gate: two short thick carved stone pillars holding one heavy horizontal broken stone beam, empty space under the beam, grey beige stone with moss, red cloth strips hanging from the beam. Straight front view.",512,5000,1024),
"muret":("One single straight low stone barrier made of three big carved grey beige stone blocks side by side in one straight line, simple long rectangular box shape, three times wider than tall, cracked top edge, green moss, no pillar, no corner. Straight front view.",512,3500,1024),
"temple":("Small ruined eastern stone pagoda temple with two tiled roofs, weathered grey beige stone, moss, red flags, warm lit windows.",512,9000,1024),
"cloche":("Large old bronze temple bell with raised carved bands and a ring on top, green patina in the grooves.",512,4000,1024),
"portique":("Tall wide wooden torii-like gate, two thick dark red wooden posts and two crossbeams on top, gold fittings, large empty space in the middle. Straight front view.",512,4500,1024),
"rocher":("Big round carved stone ball boulder, almost perfect sphere, grey beige rock with a worn spiral dragon carving and cracks.",512,2500,1024),
"lanterne":("Thin dark wooden post with one hanging glowing round red paper lantern with gold caps.",512,2500,512),
"coffre":("Closed small chunky red lacquered wooden treasure chest with rounded lid, thick gold bands, big gold lock, solid simple shape, lid shut. Straight front view.",512,5000,1024),
"amulette":("Round jade green amulet disc with a square hole and carved dragon, gold rim, red silk cord and tassel. Straight front view.",512,3500,1024),
"ailes":("Pair of spread white feathered wings joined at the centre by a small gold medallion, soft glowing white and pale gold feathers. Straight front view.",512,5000,1024),
"statue":("Sitting eastern guardian dragon-lion statue on a square stone pedestal, carved weathered dark grey stone, moss.",512,8000,1024),
}
def dessin(n,seed=7):
    d=f"{R}/objets/dessins/{n}.png"
    if os.path.exists(d): return None
    return post({"1":{"class_type":"UNETLoader","inputs":{"unet_name":"qwen_image_2.1_bf16.safetensors","weight_dtype":"default"}},"2":{"class_type":"CLIPLoader","inputs":{"clip_name":"qwen3vl_8b_int8_convrot.safetensors","type":"qwen_image","device":"default"}},"3":{"class_type":"VAELoader","inputs":{"vae_name":"qwen_image_2.1_vae_bf16.safetensors"}},
     "4":{"class_type":"TextEncodeQwenImage21","inputs":{"clip":["2",0],"vae":["3",0],"prompt":O[n][0]+S,"negative_prompt":"text, watermark, people, multiple objects, cropped","resolution":1024}},"8":{"class_type":"EmptySD3LatentImage","inputs":{"width":1024,"height":1024,"batch_size":1}},
     "5":{"class_type":"KSampler","inputs":{"model":["1",0],"positive":["4",0],"negative":["4",1],"latent_image":["8",0],"seed":seed,"steps":22,"cfg":1,"sampler_name":"euler","scheduler":"simple","denoise":1}},"6":{"class_type":"VAEDecode","inputs":{"samples":["5",0],"vae":["3",0]}},"7":{"class_type":"PreviewImage","inputs":{"images":["6",0]}}}),d
if __name__=="__main__":
    L=sys.argv[1:] or list(O); js=[(n,dessin(n)) for n in L]
    for n,j in js:
        if j: fetch(wait(j[0],900)["7"]["images"][0],j[1]); print(n,flush=True)
