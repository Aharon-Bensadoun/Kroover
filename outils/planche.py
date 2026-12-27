import sys,glob
from PIL import Image
n=int(sys.argv[1]); L=[Image.open(f"planche/apercu/j_{i}.png").convert("RGB") for i in range(n)]; w,h=L[0].size; c=int(sys.argv[2]) if len(sys.argv)>2 else n; r=(n+c-1)//c; o=Image.new("RGB",(c*(w+4),r*(h+4)))
for i,m in enumerate(L): o.paste(m,(i%c*(w+4),i//c*(h+4)))
o.save("planche/apercu/_j.png")
