#!/usr/bin/env python3
"""Register the newly painted clothes-as-worn atlas to the V51 mannequin.
The source illustrations are independent of the inventory artwork; both atlas
inputs are original transparent artwork. All outputs are 400x480 RGBA layers.
"""
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
from scipy.ndimage import label,binary_dilation
import sys
ART=Path(__file__).resolve().parents[1]/'web/bubble-assets'
W,H=400,480
SETS=['frost','thunder','star','guardian']
HEROES=['hero','bear','cat']
def blank():return Image.new('RGBA',(W,H))
def clean(a):
 al=np.asarray(a.getchannel('A')); labs,n=label(al>80);counts=np.bincount(labs.ravel());counts[0]=0
 keep=binary_dilation(labs==counts.argmax(),iterations=3)
 a.putalpha(Image.fromarray(np.where(keep,al,0).astype('uint8')))
 return a.crop(a.getchannel('A').point(lambda x:255 if x>18 else 0).getbbox())
def tile(sheet,cols,rows,col,row):
 w,h=sheet.size;return sheet.crop((col*w//cols,row*h//rows,(col+1)*w//cols,(row+1)*h//rows))
def put(out,a,rect):
 x,y,w,h=rect;out.alpha_composite(a.resize((w,h),Image.Resampling.LANCZOS),(x,y))
def save(im,name): im.save(ART/(name+'.webp'),'WEBP',quality=92,method=4,alpha_quality=100)
armors=Image.open(sys.argv[1]).convert('RGBA')
other=Image.open(sys.argv[2]).convert('RGBA')
# Registration differs for each animal: their face, shoulder line, and stance
# were preserved from the original front-view illustrations.
arm_rect={'hero':(91,287,218,130),'bear':(91,286,218,130),'cat':(89,287,222,130)}
boot_rect={'hero':[(111,397,83,76),(205,397,83,76)],'bear':[(104,395,92,78),(204,395,92,78)],'cat':[(108,396,87,77),(206,396,87,77)]}
for i,s in enumerate(SETS):
 a=clean(tile(armors,2,2,i%2,i//2))
 boots=tile(other,4,2,i,0); bw,bh=boots.size
 left=clean(boots.crop((0,0,bw//2,bh)));right=clean(boots.crop((bw//2,0,bw,bh)))
 cape=clean(tile(other,4,2,i,1))
 for hero in HEROES:
  b=Image.open(ART/f'wear-base-{hero}.webp').convert('RGBA')
  # Keep chin in front of the shoulder/neckline. Fade only the last two rows of
  # the mask so the contour is natural. No skin or fur is baked into the armor.
  armor=blank();put(armor,a,arm_rect[hero])
  alpha=np.asarray(armor.getchannel('A'),dtype=np.float32)
  face=np.asarray(b.getchannel('A'),dtype=np.float32)/255
  chin=np.clip((301-np.arange(H,dtype=np.float32))/5,0,1)[:,None]
  armor.putalpha(Image.fromarray(np.clip(alpha*(1-face*chin),0,255).astype('uint8')))
  save(armor,f'wear-v52-{s}-armor-{hero}')
  shoes=blank();put(shoes,left,boot_rect[hero][0]);put(shoes,right,boot_rect[hero][1])
  save(shoes,f'wear-v52-{s}-boots-{hero}')
 back=blank();put(back,cape,(83,276,234,180));save(back,f'wear-v52-{s}-cape')
