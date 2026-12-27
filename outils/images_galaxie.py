"""Prépare les images de la carte Galaxie (et les vignettes) pour le jeu. python outils/images_galaxie.py"""
from PIL import Image, ImageFilter
import os, numpy as np
D='objets/galaxie/'; S='jeu/public/'
def noir(n,t,bord=.16):
    if not os.path.exists(D+n+'.png'): return
    a=np.asarray(Image.open(D+n+'.png').convert('RGB').resize(t,Image.LANCZOS)).astype(np.float32); a=np.clip((a-6)*255/249,0,255); h,w=a.shape[:2]; y,x=np.mgrid[0:h,0:w]; e=np.minimum(np.minimum(y,h-1-y)/h,np.minimum(x,w-1-x)/w if n!='voielactee' else 1)/bord; a*=np.clip(e,0,1)[...,None]
    if n=='voielactee': # raccord gauche-droite
        k=w//8; f=np.linspace(0,1,k)[None,:,None]; a[:,:k]=a[:,:k]*f+a[:,-k:]*(1-f); a=a[:,:-k]
    Image.fromarray(a.astype(np.uint8)).resize(t,Image.LANCZOS).save(S+n+'.webp',quality=88,method=6)
noir('galaxie',(1280,1280),.06); noir('nebuleuse',(896,896),.08); noir('voielactee',(2048,1024),.12)
if os.path.exists(D+'planete.png'):
    a=np.asarray(Image.open(D+'planete.png').convert('RGB').resize((1152,512),Image.LANCZOS)).astype(np.float32); g=a.mean(2,keepdims=True); a=np.clip((np.clip(a/255,0,1)**3.2)*255,0,255); m=a.mean(2,keepdims=True); a=np.clip(m+(a-m)*1.7,0,255); k=128; f=np.linspace(0,1,k)[None,:,None]; a[:,:k]=a[:,:k]*f+a[:,-k:]*(1-f); Image.fromarray(a[:,:-k].astype(np.uint8)).save(S+'planete.webp',quality=86,method=6)
for n in ['accueil_g','accueil_g_pc']:
    if os.path.exists(D+n+'.png'): Image.open(D+n+'.png').convert('RGB').save(S+n+'.jpg',quality=86,optimize=True,progressive=True)
def vignette(src,dst,cx,cy,w):
    if not os.path.exists(src): return
    i=Image.open(src).convert('RGB'); W,H=i.size; l=W*w; h=l*.48; x=max(0,min(W-l,W*cx-l/2)); y=max(0,min(H-h,H*cy-h/2)); i.crop((int(x),int(y),int(x+l),int(y+h))).resize((400,192),Image.LANCZOS).save(S+dst,quality=84)
vignette(S+'accueil_g_pc.jpg','carte_g.jpg',.5,.5,.8); vignette(S+'accueil.jpg','carte_d.jpg',.5,.2,1.)
