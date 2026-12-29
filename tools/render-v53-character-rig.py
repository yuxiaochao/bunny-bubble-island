#!/usr/bin/env python3
"""Generate V53 wardrobe and skeletal battle atlases from original painted assets.
Usage: python tools/render-v53-character-rig.py clothes.png boots-headgear.png wings-staffs.png faces.png
All source images are transparent original sprite sheets. The inventory, fitting
room and actual battle use one artwork family. The renderer registers each
cropped frame to a bone in the canonical 400x480 mannequin coordinate space.
"""
from pathlib import Path
import sys,json,math
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from scipy.ndimage import label,binary_dilation
ROOT=Path(__file__).resolve().parents[1]; ART=ROOT/'web'/'bubble-assets'
W,H=400,480
SETS=['frost','thunder','star','guardian']; HEROES=['hero','bear','cat']
SLOTS=['helmet','armor','boots','cape','wings','focus']
def blank():return Image.new('RGBA',(W,H))
def clean(a,n=1):
 a=a.convert('RGBA');al=np.asarray(a.getchannel('A'));labs,_=label(al>100);counts=np.bincount(labs.ravel());counts[0]=0
 chosen=np.argsort(counts)[-n:];mask=np.isin(labs,chosen[chosen!=0]);mask=binary_dilation(mask,iterations=3)
 a.putalpha(Image.fromarray(np.where(mask,al,0).astype('uint8')))
 box=a.getchannel('A').point(lambda x:255 if x>18 else 0).getbbox()
 if not box:raise RuntimeError('empty asset')
 return a.crop(box)
def tile(a,cols,rows,col,row):
 w,h=a.size;return a.crop((col*w//cols,row*h//rows,(col+1)*w//cols,(row+1)*h//rows))
def put(out,a,rect):
 x,y,w,h=rect;out.alpha_composite(a.resize((w,h),Image.Resampling.LANCZOS),(x,y))
def save(im,name,q=90):im.save(ART/(name+'.webp'),'WEBP',quality=q,method=4,alpha_quality=100)
def icon(a,key):
 out=Image.new('RGBA',(224,224));a=a.copy();a.thumbnail((204,204),Image.Resampling.LANCZOS);out.alpha_composite(a,((224-a.width)//2,(224-a.height)//2));save(out,key,89)
def maskpart(im,polygon):
 mask=Image.new('L',(W,H));ImageDraw.Draw(mask).polygon(polygon,fill=255)
 # Only the cutout seam gets a tiny feather; outside the original silhouette is transparent.
 mask=mask.filter(ImageFilter.GaussianBlur(.5))
 a=np.asarray(im.getchannel('A'),dtype=np.uint16)*np.asarray(mask,dtype=np.uint16)//255
 p=im.copy();p.putalpha(Image.fromarray(a.astype('uint8')));return p
def crop_alpha(im):
 box=im.getchannel('A').point(lambda x:255 if x>10 else 0).getbbox()
 if not box:raise RuntimeError('empty frame')
 return im.crop(box),box
clothes,bootsheads,wingsstaffs,faces=[Image.open(p).convert('RGBA') for p in sys.argv[1:5]]
arm_rect={'frost':(90,288,220,128),'thunder':(95,288,210,126),'star':(91,290,218,130),'guardian':(85,287,230,130)}
boot_rect={'hero':[(110,397,85,76),(204,397,85,76)],'bear':[(104,395,92,78),(204,395,92,78)],'cat':[(108,396,87,77),(206,396,87,77)]}
head_y={'hero':108,'bear':91,'cat':97}
wear={}
for i,s in enumerate(SETS):
 armor=clean(tile(clothes,4,2,i,0));cape=clean(tile(clothes,4,2,i,1))
 boot=tile(bootsheads,4,2,i,0);bw,bh=boot.size
 # The generator included a little mannequin above the ankle. Cut the upper
 # exposed leg before registering the shoes, so no character fur is baked in.
 shoes=[]
 for side in range(2):
  a=clean(boot.crop((side*bw//2,0,(side+1)*bw//2,bh)))
  trim=round(a.height*([.25,.25,.29,.27][i]))
  a=clean(a.crop((0,trim,a.width,a.height)));shoes.append(a)
 booticon=Image.new('RGBA',(shoes[0].width+shoes[1].width+12,max(x.height for x in shoes)))
 for side,a in enumerate(shoes):booticon.alpha_composite(a,(0 if side==0 else shoes[0].width+12,booticon.height-a.height))
 tiara=clean(tile(bootsheads,4,2,i,1));wings=clean(tile(wingsstaffs,4,2,i,0),2);focus=clean(tile(wingsstaffs,4,2,i,1))
 for slot,a in [('armor',armor),('cape',cape),('boots',booticon),('helmet',tiara),('tiara',tiara),('wings',wings),('focus',focus)]:icon(a,f'gear-{s}-{slot}')
 # Back and hand attachments remain interchangeable independently of armor.
 back=blank();put(back,cape,([ (74,273,252,188),(85,274,230,183),(73,274,254,191),(71,277,258,183)][i]));save(back,f'wear-v53-{s}-cape');wear[(s,'cape')]=back
 wing=blank();put(wing,wings,[(14,190,372,225),(18,194,364,218),(23,195,354,218),(16,201,368,211)][i]);save(wing,f'wear-v53-{s}-wings');wear[(s,'wings')]=wing
 staff=blank();put(staff,focus,[(267,196,112,180),(268,195,112,181),(265,198,114,178),(266,196,114,180)][i]);save(staff,f'wear-v53-{s}-focus');wear[(s,'focus')]=staff
 for hero in HEROES:
  b=Image.open(ART/f'wear-base-{hero}.webp').convert('RGBA')
  h=blank();hx,hw,hh=[(138,124,75),(130,140,70),(131,138,72),(125,150,64)][i];put(h,tiara,(hx,head_y[hero]+75-hh,hw,hh));save(h,f'wear-v53-{s}-helmet-{hero}');wear[(s,'helmet',hero)]=h
  a=blank();put(a,armor,arm_rect[s]);alpha=np.asarray(a.getchannel('A'),dtype=np.float32)
  chin=np.clip((301-np.arange(H,dtype=np.float32))/5,0,1)[:,None];face=np.asarray(b.getchannel('A'),dtype=np.float32)/255
  a.putalpha(Image.fromarray(np.clip(alpha*(1-face*chin),0,255).astype('uint8')))
  save(a,f'wear-v53-{s}-armor-{hero}');wear[(s,'armor',hero)]=a
  shoe=blank()
  for piece,rect in zip(shoes,boot_rect[hero]):put(shoe,piece,rect)
  save(shoe,f'wear-v53-{s}-boots-{hero}');wear[(s,'boots',hero)]=shoe
# Career/complete-set profile art uses the exact same attachment family,
# so the home portrait and profession selection cannot show stale V46 gear.
for hero in HEROES:
 base=Image.open(ART/f'wear-base-{hero}.webp').convert('RGBA')
 paw=Image.open(ART/f'wear-paw-{hero}.webp').convert('RGBA')
 for s in SETS:
  portrait=blank()
  for slot in ['cape','wings']:portrait.alpha_composite(wear[(s,slot)])
  portrait.alpha_composite(base)
  for slot in ['armor','boots','helmet']:portrait.alpha_composite(wear[(s,slot,hero)])
  portrait.alpha_composite(wear[(s,'focus')]);portrait.alpha_composite(paw)
  box=portrait.getchannel('A').point(lambda x:255 if x>12 else 0).getbbox()
  portrait=portrait.crop(box);portrait.thumbnail((350,352),Image.Resampling.LANCZOS)
  square=Image.new('RGBA',(384,384));square.alpha_composite(portrait,((384-portrait.width)//2,374-portrait.height))
  save(square,f'job-{s}-{hero}',90)
# Cut the same mannequin into connected physical parts. Generous joint overlap
# means there are no gaps while rotating. Head and helmet use a shared pivot;
# staff uses the right shoulder/hand transform; each boot uses its leg pivot.
head_poly=[(0,0),(400,0),(400,292),(256,300),(224,303),(177,303),(144,300),(0,292)]
body_poly=[(137,291),(263,291),(261,333),(280,414),(120,414),(139,333)]
left_arm=[(60,295),(164,295),(163,336),(145,378),(65,378)]
right_arm=[(236,295),(340,295),(335,378),(255,378),(237,336)]
left_leg=[(100,390),(207,390),(204,480),(100,480)]
right_leg=[(193,390),(300,390),(300,480),(196,480)]
# Shoulder sleeves are cut from the worn garment, not from the item icon. The
# central panel overlaps sleeves by ten pixels and always covers the seams.
l_sleeve=[(45,282),(156,282),(158,330),(143,369),(45,369)]
r_sleeve=[(244,282),(355,282),(355,369),(257,369),(242,330)]
center_armor=[(145,280),(255,280),(255,330),(275,373),(289,435),(111,435),(125,373),(145,330)]
# Some capes/wings are tall. They are whole registered back pieces and share
# the torso transform, with their own authored sway.
manifest={}
for hi,hero in enumerate(HEROES):
 base=Image.open(ART/f'wear-base-{hero}.webp').convert('RGBA')
 frame={}
 def register(key,im):frame[key]=crop_alpha(im)
 head=maskpart(base,head_poly);register('head-idle',head);_,box=crop_alpha(head)
 for row,expression in enumerate(['cast','hurt','happy','spring','ice']):
  exp=clean(tile(faces,3,5,hi,row));out=blank();put(out,exp,(box[0],box[1],box[2]-box[0],box[3]-box[1]));register('head-'+expression,out)
 for k,polygon in [('body',body_poly),('arm-l',left_arm),('arm-r',right_arm),('leg-l',left_leg),('leg-r',right_leg)]:register(k,maskpart(base,polygon))
 for s in SETS:
  for slot in ['helmet','armor','boots','cape','wings','focus']:
   key=(s,slot,hero) if slot in ['helmet','armor','boots'] else (s,slot);a=wear[key]
   if slot=='armor':
    for part,poly in [('body',center_armor),('l',l_sleeve),('r',r_sleeve)]:register(f'{s}-armor-{part}',maskpart(a,poly))
   elif slot=='boots':
    for part,poly in [('l',left_leg),('r',right_leg)]:register(f'{s}-boots-{part}',maskpart(a,poly))
   else:register(f'{s}-{slot}',a)
 # Half-resolution sprites retain 2x+ pixel detail at normal battle scale.
 # Shelf packing in one WebP per role: a single network request for every kit.
 atlas=Image.new('RGBA',(1024,2048)); x=y=rowh=0;meta={}
 for key,(im,b) in sorted(frame.items(),key=lambda pair:-pair[1][0].height):
  ow,oh=im.size;aw,ah=max(1,round(ow*.58)),max(1,round(oh*.58));im=im.resize((aw,ah),Image.Resampling.LANCZOS)
  if x+aw+4>1024:x=0;y+=rowh+4;rowh=0
  if y+ah+4>2048:raise RuntimeError('atlas overflow')
  atlas.alpha_composite(im,(x+2,y+2));meta[key]={'frame':[x+2,y+2,aw,ah],'rect':[b[0],b[1],ow,oh]}
  x+=aw+4;rowh=max(rowh,ah)
 atlas=atlas.crop((0,0,1024,y+rowh+4));save(atlas,'rig-v53-'+hero,88);manifest[hero]=meta
(ROOT/'web'/'bubble-rig-art.mjs').write_text('// Generated from original painted V53 wardrobe.\nexport const RIG_ART=Object.freeze('+json.dumps(manifest,separators=(',',':'))+');\n',encoding='utf8')
print('New wardrobe and rig atlases:',{k:len(v) for k,v in manifest.items()})
