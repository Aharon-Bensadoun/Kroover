"""Remet chaque modèle droit, à l'échelle et léger pour le web : objets/glb -> jeu/public/objets.glb (un seul fichier). python outils/allege.py"""
import io,json,struct,os,sys,math,numpy as np
from PIL import Image,ImageFilter
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# axe mesuré, taille voulue (m), texture (px), quart de tour, enfoncement (part de la hauteur), recentrage vertical
O={"porte":("x",21,1024,0,.02),"poutre":("x",10.2,1024,0,None),"muret":("x",2.45,1024,1,.05),"temple":("y",9,1024,0,.05),"cloche":("y",3.1,1024,0,None),"portique":("x",11.4,1024,0,.02),"rocher":("y",2.2,1024,0,None),"coffre":("x",1.25,768,0,0),"amulette":("y",1.35,768,0,0),"statue":("y",2.9,1024,0,.02),"tete":("y",1,2048,0,None)}
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}
def normales(P,I):
    # lisses, en réunissant les points confondus aux coutures de la texture
    _,u=np.unique(np.round(P,5),axis=0,return_inverse=True); u=u.ravel(); T=I.reshape(-1,3); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); S=np.zeros((u.max()+1,3))
    for k in range(3): np.add.at(S,u[T[:,k]],f)
    N=S[u]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def lit(f):
    b=open(f,"rb").read(); n=struct.unpack("<I",b[12:16])[0]; j=json.loads(b[20:20+n]); d=b[28+n:]
    def acc(i):
        a=j["accessors"][i]; v=j["bufferViews"][a["bufferView"]]; o=v.get("byteOffset",0)+a.get("byteOffset",0); c=NC[a["type"]]; t=CT[a["componentType"]]
        if v.get("byteStride") and v["byteStride"]!=c*np.dtype(t).itemsize: raise SystemExit("pas entrelacé")
        return np.frombuffer(d,t,a["count"]*c,o).reshape(-1,c)
    p=j["meshes"][0]["primitives"][0]; m=j["materials"][p["material"]]; img=lambda t:Image.open(io.BytesIO(d[j["bufferViews"][j["images"][j["textures"][t["index"]]["source"]]["bufferView"]].get("byteOffset",0):][:j["bufferViews"][j["images"][j["textures"][t["index"]]["source"]]["bufferView"]]["byteLength"]]))
    return acc(p["attributes"]["POSITION"]).astype(float),normales(acc(p["attributes"]["POSITION"]).astype(float),acc(p["indices"]).ravel()),acc(p["attributes"]["TEXCOORD_0"]).astype(float),acc(p["indices"]).ravel(),img(m["pbrMetallicRoughness"]["baseColorTexture"]),(img(m["normalTexture"]) if "normalTexture" in m else None),j["nodes"]
if __name__=="__main__":
    J=dict(asset=dict(version="2.0"),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987)],accessors=[],bufferViews=[],buffers=[],extensionsUsed=["EXT_texture_webp"],extensionsRequired=["EXT_texture_webp"]); B=b""
    def vue(x,cible=None):
        global B
        B+=b"\0"*(-len(B)%4); J["bufferViews"].append(dict(buffer=0,byteOffset=len(B),byteLength=len(x),**({"target":cible} if cible else {}))); B+=x; return len(J["bufferViews"])-1
    def tex(im,t,q):
        f=io.BytesIO(); im.convert("RGB").resize((t,t),Image.LANCZOS).save(f,"WEBP",quality=q,method=6); J["images"].append(dict(bufferView=vue(f.getvalue()),mimeType="image/webp")); J["textures"].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(J["images"])-1)))); return len(J["textures"])-1
    for n,(ax,T,px,qt,enf) in O.items():
        f=f"{R}/objets/petit/{n}.glb"
        if not os.path.exists(f): print("manque",n); continue
        P,N,uv,I,im,nm,nd=lit(f); a=qt*math.pi/2; r=np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]]); P=P@r.T; N=N@r.T; lo,hi=P.min(0),P.max(0); d=hi-lo; P-=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2 if enf is None else lo[1]+enf*d[1],(lo[2]+hi[2])/2]; e=T/d["xyz".index(ax)]; P*=e
        ac=lambda x,t,c,**k:(J["accessors"].append(dict(bufferView=vue(x.tobytes(),34963 if t=="SCALAR" else 34962),componentType=c,count=len(x),type=t,**k)),len(J["accessors"])-1)[1]
        P=P.astype(np.float32); mt=dict(name=n,pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex(im,px,86)),metallicFactor=0.,roughnessFactor=.8)); 
        
        if nm: mt["normalTexture"]=dict(index=tex(nm,px//2 if n=="tete" else px,80))
        J["materials"].append(mt); J["meshes"].append(dict(name=n,primitives=[dict(attributes=dict(POSITION=ac(P,"VEC3",5126,min=P.min(0).tolist(),max=P.max(0).tolist()),NORMAL=ac(N.astype(np.float32),"VEC3",5126),TEXCOORD_0=ac(uv.astype(np.float32),"VEC2",5126)),indices=ac(I.astype(np.uint16) if len(P)<65536 else I.astype(np.uint32),"SCALAR",5123 if len(P)<65536 else 5125),material=len(J["materials"])-1)])); J["nodes"].append(dict(name=n,mesh=len(J["meshes"])-1)); J["scenes"][0]["nodes"].append(len(J["nodes"])-1); print(n,"m:",np.round(d*e,2),len(I)//3,"triangles",[x for x in nd if "matrix" in x or "rotation" in x][:1])
    B+=b"\0"*(-len(B)%4); J["buffers"]=[dict(byteLength=len(B))]; h=json.dumps(J,separators=(",",":")).encode(); h+=b" "*(-len(h)%4); open(R+"/jeu/public/objets.glb","wb").write(struct.pack("<III",0x46546C67,2,28+len(h)+len(B))+struct.pack("<II",len(h),0x4E4F534A)+h+struct.pack("<II",len(B),0x004E4942)+B); print((28+len(h)+len(B))//1024,"Ko")
