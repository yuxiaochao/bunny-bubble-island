"""Pack generated transparent sprite masters into stable, face-anchored 2x2 WebP atlases.
Usage: python tools/pack-v62-enemy-motion.py /path/to/master-directory
Requires Pillow, NumPy, SciPy; masters crabs.png and owls-jelly.png.
"""
from pathlib import Path
from PIL import Image,ImageDraw
from scipy.ndimage import label,find_objects,binary_dilation
import numpy as np,sys,json,hashlib
root=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1]);dest=root/'web'/'bubble-assets'
# Per master sheet, independent row metadata. Anchors were measured at each
# character's eye center in the painted sheet; keep that facial anchor fixed.
specs={
 'crabs.png':[
   ('crab',256,256,.50,.58,[(191,191),(544,191),(894,207),(1262,190)]),
   ('king',256,256,.50,.57,[(179,503),(546,505),(900,501),(1260,506)]),
   ('king-phase2',256,256,.50,.56,[(177,866),(542,867),(896,878),(1256,872)])],
 'owls-jelly.png':[
   ('owl',256,195,.50,.38,[(190,113),(550,112),(881,113),(1232,112)]),
   ('owl-phase2',256,216,.50,.42,[(180,440),(546,440),(875,441),(1226,440)]),
   ('jelly',256,256,.50,.47,[(173,833),(526,843),(862,842),(1238,844)])]}
results=[]
preview=Image.new('RGBA',(4*230,6*224),(238,237,231,255));draw=ImageDraw.Draw(preview)
for filename,rows in specs.items():
 arr=np.array(Image.open(source/filename).convert('RGBA'))
 alpha=arr[:,:,3];l,n=label(alpha>110);counts=np.bincount(l.ravel());ids=np.argsort(counts)[-13:-1];boxes=find_objects(l)
 assert min(counts[ids])>30000
 # Each of the 12 main connected regions belongs to exactly one cell.
 components=[]
 for i in ids:
  yy,xx=boxes[i-1];components.append((i,(xx.start,yy.start,xx.stop,yy.stop)))
 components.sort(key=lambda t:(t[1][1]+t[1][3])/2)
 for row,(key,w,h,ax,ay,anchors) in enumerate(rows):
  comps=sorted(components[row*4:(row+1)*4],key=lambda t:t[1][0])
  # Conservative margins preserve watercolor antialiasing and all extremities.
  pad=7; targetx=w*ax;targety=h*ay
  ext=np.array([(x-b[0]+pad,y-b[1]+pad,b[2]-x+pad,b[3]-y+pad) for (_,b),(x,y) in zip(comps,anchors)]).max(0)
  scale=min((targetx-7)/ext[0],(targety-7)/ext[1],(w-targetx-7)/ext[2],(h-targety-7)/ext[3])
  atlas=Image.new('RGBA',(w*2,h*2))
  for frame,((i,(x0,y0,x1,y1)),(fx,fy)) in enumerate(zip(comps,anchors)):
   x0=max(0,x0-pad);y0=max(0,y0-pad);x1=min(arr.shape[1],x1+pad);y1=min(arr.shape[0],y1+pad)
   crop=arr[y0:y1,x0:x1].copy()
   mask=binary_dilation(l[y0:y1,x0:x1]==i,iterations=5)
   # Only remove detached near-transparent generation speckles. Keep original
   # connected image pixels and their antialiased boundary.
   crop[:,:,3]=np.where(mask & (crop[:,:,3]>=6),crop[:,:,3],0)
   crop[crop[:,:,3]==0,:3]=0
   img=Image.fromarray(crop,'RGBA').resize((round(crop.shape[1]*scale),round(crop.shape[0]*scale)),Image.Resampling.LANCZOS)
   cell=Image.new('RGBA',(w,h));px=round(targetx-(fx-x0)*scale);py=round(targety-(fy-y0)*scale)
   assert px>=0 and py>=0 and px+img.width<=w and py+img.height<=h,(key,frame,px,py,img.size)
   cell.alpha_composite(img,(px,py));b=cell.getchannel('A').getbbox();assert b[0]>=3 and b[1]>=3 and b[2]<=w-3 and b[3]<=h-3,(key,b)
   atlas.alpha_composite(cell,((frame%2)*w,(frame//2)*h))
   thumb=cell.copy();thumb.thumbnail((200,198));ri=len(results);preview.alpha_composite(thumb,(frame*230+(230-thumb.width)//2,ri*224+(204-thumb.height)//2))
   draw.text((frame*230+8,ri*224+207),f'{key} {frame}',fill=(40,42,53,255))
  name='enemy-v62-'+key+'.webp';atlas.save(dest/name,'WEBP',quality=87,method=6,exact=True)
  results.append({'id':name[:-5],'w':w,'h':h,'bytes':(dest/name).stat().st_size,'sha256':hashlib.sha256((dest/name).read_bytes()).hexdigest(),'source':filename,'scale':scale})
preview.convert('RGB').save(source/'atlas-review.jpg',quality=93)
print(json.dumps(results,indent=2))
