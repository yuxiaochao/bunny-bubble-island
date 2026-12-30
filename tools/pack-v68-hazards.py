"""Crop authored transparent four-material atlas into compact ground textures."""
from PIL import Image
import numpy as np
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
im=Image.open(Path(sys.argv[1]) if len(sys.argv)>1 else root/'art-source/v68/hazard-master.png').convert('RGBA')
w,h=im.size
for name,(col,row) in zip(['amber','spore','frost','coral'],[(0,0),(1,0),(0,1),(1,1)]):
 cell=im.crop((col*w//2,row*h//2,(col+1)*w//2,(row+1)*h//2))
 box=cell.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox()
 cell=cell.crop(box).resize((192,192),Image.Resampling.LANCZOS)
 a=np.array(cell);yy,xx=np.mgrid[:192,:192];rr=np.hypot(xx-95.5,yy-95.5)/95.5
 # Feather the art at the real circular footprint (do not expand geometry).
 mask=np.clip((1-rr)/.15,0,1)
 a[:,:,3]=np.rint(a[:,:,3]*mask).astype('uint8')
 dest=root/'web/bubble-assets'/('danger-v68-'+name+'.webp')
 Image.fromarray(a).save(dest,'WEBP',quality=86,method=6)
 print(dest.name,dest.stat().st_size)
