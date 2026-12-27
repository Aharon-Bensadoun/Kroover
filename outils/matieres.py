# -*- coding: utf-8 -*-
"""Matières qui se répètent (sol, écailles, pierre) avec relief, et nuages détourés. python outils/matieres.py"""
import os,sys,io,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from comfy import post,wait,fetch; import dessins; from PIL import Image
R=dessins.R; P=R+"/jeu/public/"; B=R+"/objets/dessins/"
T={"sol":"Seamless tileable game texture, flat top-down orthographic view filling the whole image: large worn pale ivory dragon scales overlapping like paving stones, warm cream limestone colour, thin dark mossy joints, subtle cracks and gold dust, even diffuse light, no shadows, no perspective, uniform density.",
"ecailles":"Seamless tileable game texture, flat orthographic view filling the whole image: regular rows of overlapping rounded pearl ivory dragon scales pointing downwards, faint jade green tint at the edges, clean stylized hand painted, even diffuse light, no perspective, uniform pattern.",
"pierre":"Seamless tileable game texture, flat orthographic view filling the whole image: broken rough grey beige rock cliff layers with cracks, stylized hand painted, even diffuse light, no perspective, uniform.",
"nuage1":"One single big fluffy cumulus cloud, white, isolated on a pure black background, soft wispy edges fading to black, painterly, soft light from the upper left, centred, whole cloud visible with a black margin.",
"nuage2":"One single long flat wispy stratus cloud bank, white, isolated on a pure black background, soft edges fading to black, painterly, centred, whole cloud visible with a black margin.",
"nuage3":"One single tall towering cumulonimbus cloud, white, isolated on a pure black background, soft wispy edges fading to black, painterly, centred, whole cloud visible with a black margin.",
"mer":"Seamless tileable texture, straight top-down aerial view of a dense sea of fluffy white clouds filling the whole image, soft grey shadows between the puffs, painterly, even density, no ground visible."}
def nette(a,m=None):
    # raccord des bords par fondu avec l'image décalée
    n=a.shape[0]; m=m or n*160//1024; b=np.roll(a,(n//2,n//2),(0,1)); x=np.minimum(np.arange(n),n-1-np.arange(n)); w=np.clip(x/m,0,1); w=w*w*(3-2*w); W=np.minimum.outer(w,w)[...,None]; return a*W+b*(1-W)
def relief(a,force):
    from PIL import ImageFilter
    z=len(a)/1024; force*=z
    g=a.mean(2)/255; f=lambda s:np.asarray(Image.fromarray(np.uint8(np.tile(g,(3,3))*255)).filter(ImageFilter.GaussianBlur(s)),float)[len(g):2*len(g),len(g):2*len(g)]/255
    h=.6*f(1.2*z)+.8*f(4*z)-.9*f(40*z)+(.18*f(.7) if z>1 else 0); dx=(np.roll(h,-1,1)-np.roll(h,1,1))*force; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*force; n=np.stack([-dx,dy,np.ones_like(h)],2); n/=np.linalg.norm(n,axis=2,keepdims=True); return Image.fromarray(np.uint8(n*127.5+127.5))
if __name__=="__main__":
    dessins.S=""; js=[]
    for k,t in T.items(): dessins.O[k]=(t,); js.append((k,dessins.dessin(k,11)))
    for k,j in js:
        if j: fetch(wait(j[0],900)["7"]["images"][0],j[1])
        hd=R+"/objets/hd/"+k+"_hd.png"; im=Image.open(hd if os.path.exists(hd) else B+k+".png").convert("RGB")
        if k.startswith("nuage"):
            a=np.asarray(im.resize((1024,1024),Image.LANCZOS),float); l=a.max(2)/255; al=np.clip((l-.05)/.75,0,1); yy,xx=np.mgrid[-1:1:1024j,-1:1:1024j]; al*=np.clip((1-np.maximum(abs(xx),abs(yy)))/.3,0,1)**1.5
            c=np.clip(a/np.maximum(al,.35)[...,None],0,255); Image.fromarray(np.uint8(np.dstack([c,al*255])),"RGBA").save(P+k+".webp",quality=86)
        else:
            a=nette(np.asarray(im,float)); Image.fromarray(np.uint8(a)).save(P+k+".webp",quality=84,method=6)
            if k!="mer": relief(a,9 if k=="sol" else 11).save(P+k+"_n.webp",quality=82,method=6)
        print(k,flush=True)
