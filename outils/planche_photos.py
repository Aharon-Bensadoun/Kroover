"""Assemble des photos. python outils/planche_photos.py sortie colonnes largeur fichiers..."""
import sys; from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); L=[Image.open(f).convert('RGB') for f in sys.argv[4:]]; h=round(w*L[0].height/L[0].width); r=Image.new('RGB',(c*w,-(-len(L)//c)*h))
for i,m in enumerate(L): r.paste(m.resize((w,h),Image.LANCZOS),(i%c*w,i//c*h))
r.save(o,quality=90)
