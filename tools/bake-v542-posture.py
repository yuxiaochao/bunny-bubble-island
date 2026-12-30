"""Re-author V54.1 companion anatomy on shared registered joints.

Input: the exact V54.1 game atlases and new transparent hand-painted parts
in art-source/v542. Produces all 3 species, all poses and all equipment
banks plus the 3 high-resolution portrait poses. The art is refitted
around actual shoulder, hip, grip and foot registrations, not screenshot
overlays. Run once on V54.1 source. No model or save state is changed.
"""
from pathlib import Path
import math, json, re, hashlib
from PIL import Image
import numpy as np
ROOT=Path(__file__).resolve().parents[1]; A=ROOT/'web/bubble-assets'
def read(name):return json.loads((ROOT/'web'/name).read_text().split('=',1)[1].strip().rstrip(';'))
def write(name,export,data):(ROOT/'web'/name).write_text('export const '+export+'='+json.dumps(data,separators=(',',':'))+';\n')
ATLAS=Image.open(ROOT/'art-source/v542/neutral-parts.webp').convert('RGBA')
xs=[0,400,680,950,1200,1536];ys=[0,340,675,1024]
PARTS={}
for i,hero in enumerate(['bear','hero','cat']):
 for j,k in enumerate(['body','arm-l','arm-r','leg-l','leg-r']):
  im=ATLAS.crop((xs[j],ys[i],xs[j+1],ys[i+1]));ar=np.array(im);ar[ar[:,:,3]<6,3]=0;im=Image.fromarray(ar);im=im.crop(im.getbbox())
  if k.startswith('leg-'):im=im.crop((0,round(im.height*.32),im.width,im.height))
  PARTS[hero,k]=im
def trans_point(p,pivot,angle):
 x,y=p;cx,cy=pivot;c=math.cos(math.radians(angle));s=math.sin(math.radians(angle))
 return cx+(x-cx)*c-(y-cy)*s,cy+(x-cx)*s+(y-cy)*c
def bbox_img(im,box,fac=1):
 return im.crop(tuple(round(x*fac) for x in box))
# Destination coordinate transform: source image pixels => registered tile.
# Work in the original baked 176x220 space. For high-res portraits factor=2.
def affine(im,mat,offset,factor=1):
 a,b,c,d=mat;x,y=offset
 corners=[(a*u+b*v+x,c*u+d*v+y) for u in (0,im.width) for v in (0,im.height)]
 l=math.floor(min(p[0] for p in corners));t=math.floor(min(p[1] for p in corners))
 r=math.ceil(max(p[0] for p in corners));bt=math.ceil(max(p[1] for p in corners))
 if r<=l or bt<=t:raise ValueError('invalid transform')
 det=a*d-b*c;aa,bb,cc,dd=d/det,-b/det,-c/det,a/det
 out=im.transform((r-l,bt-t),Image.Transform.AFFINE,(aa,bb,aa*(l-x)+bb*(t-y),cc,dd,cc*(l-x)+dd*(t-y)),Image.Resampling.BICUBIC)
 box=out.getbbox()
 if not box:return Image.new('RGBA',(1,1)),l,t
 return out.crop(box),l+box[0],t+box[1]
def placed(im,x,y,w,h,f=1):
 return affine(im,(w*f/im.width,0,0,h*f/im.height),(x*f,y*f))
def moved(im,x,y,dx,dy,f=1):
 return affine(im,(1,0,0,1),((x+dx)*f,(y+dy)*f))
def rotated(im,x,y,piv,ang,dx=0,dy=0,f=1):
 c=math.cos(math.radians(ang));s=math.sin(math.radians(ang));px,py=piv
 X=(px+c*(x-px)-s*(y-py)+dx)*f;Y=(py+s*(x-px)+c*(y-py)+dy)*f
 return affine(im,(c,-s,s,c),(X,Y))
def joint_arm(im,side,shoulder,wrist,f=1):
 # Map a painted shoulder and soft paw to the new rig's two joint anchors.
 w,h=im.size
 ax,ay=(.76 if side=='l' else .24)*w,.10*h
 bx,by=(.36 if side=='l' else .65)*w,.84*h
 ux,uy=bx-ax,by-ay;vx,vy=(wrist[0]-shoulder[0])*f,(wrist[1]-shoulder[1])*f
 n=ux*ux+uy*uy;c=(ux*vx+uy*vy)/n;s=(ux*vy-uy*vx)/n
 return affine(im,(c,-s,s,c),(shoulder[0]*f-c*ax+s*ay,shoulder[1]*f-s*ax-c*ay))
def hip_to_paw(im,hip,foot,width,f=1):
 # Retarget top of thigh to a pelvis socket, independently preserving the
 # planted/lifted paw trajectory. Row displacement is eased along the leg;
 # the toe remains level. This removes disconnected outer feet during run.
 hx,hy=hip;fx,fy=foot
 h=max(11,fy-hy);fw=max(12,width)
 iw,ih=max(1,round(fw*f)),max(1,round(h*f))
 art=im.resize((iw,ih),Image.Resampling.LANCZOS)
 left=math.floor(min(hx,fx)*f-iw/2)-2
 right=math.ceil(max(hx,fx)*f+iw/2)+2
 top=round(hy*f)
 canvas=Image.new('RGBA',(right-left,ih))
 for row in range(ih):
  t=row/max(1,ih-1);t=min(1,t/.78);u=t*t*(3-2*t)
  x=(hx+(fx-hx)*u)*f-iw/2-left
  # Fractional sampling keeps the silhouette smooth in the baked atlas.
  strip=art.crop((0,row,iw,row+1))
  ix=math.floor(x);fract=x-ix
  if fract:
   tmp=Image.new('RGBA',(iw+2,1));tmp.alpha_composite(strip,(0,0));strip=tmp.transform(tmp.size,Image.Transform.AFFINE,(1,0,-fract,0,1,0),Image.Resampling.BICUBIC)
  canvas.alpha_composite(strip,(ix,row))
 b=canvas.getbbox()
 return canvas.crop(b),left+b[0],top+b[1]
def get_pose(hero,data,token):
 orig=data['frames'];b=orig[token+'/body'];cx=b[5]+b[3]/2;top=b[6]+2;bw={'bear':51,'hero':48.5,'cat':49.5}[hero];height=b[4]-2
 chest=(cx-1,top+height*.35);left=(cx-bw*.39,top+11);right=(cx+bw*.39,top+11)
 action=token.rsplit('-',1)[0];angles={'idle':(-17,18),'run':(-7,8),'run-cast':(-5,0),'cast':(-7,0),'hurt':(-8,8),'spring':(-8,9),'ice':(-8,9),'happy':(-10,10)}
 al,ar=angles[action]
 ll=orig[token+'/arm-l'];lp=(ll[5]+ll[3]*.34,ll[6]+ll[4]*.83)
 lp=trans_point(lp,left,al)
 if action=='idle':lp=(lp[0]*.35+(left[0]-6)*.65,lp[1]*.35+(left[1]+32)*.65)
 oldgrip=tuple(x*data['scale'] for x in data['sockets'][token]['grip']);rp=trans_point(oldgrip,right,ar)
 # Static neutral hand rests close to the thigh; cast retains the true grip.
 # A wrist shift is also applied to every weapon and equipped right sleeve.
 neutral=(right[0]+7,right[1]+29)
 if action=='idle':rp=(rp[0]*.35+neutral[0]*.65,rp[1]*.35+neutral[1]*.65)
 rg=trans_point(oldgrip,right,ar);rd=(rp[0]-rg[0],rp[1]-rg[1]);wd=(rp[0]-oldgrip[0],rp[1]-oldgrip[1])
 return dict(cx=cx,top=top,bw=bw,height=height,chest=chest,left=left,right=right,al=al,ar=ar,lp=lp,rp=rp,rd=rd,wd=wd,og=oldgrip,fa=14 if action=='idle' else (5 if action in ('run','happy','hurt') else 0),action=action)
def kind(name):
 if name.startswith('head-') or name.endswith('-helmet'):return 'head'
 if name=='body' or name.endswith('-armor-body'):return 'body'
 if name=='arm-l' or name.endswith('-armor-l'):return 'arm-l'
 if name=='arm-r' or name.endswith('-armor-r'):return 'arm-r'
 if name.startswith('leg-') or '-boots-' in name:return 'leg-l' if name.endswith('-l') else 'leg-r'
 return name.split('-')[-1]
def transform(hero,pose,name,im,x,y,w,h,f=1):
 k=kind(name);cx=pose['cx'];top=pose['top'];bw=pose['bw'];bh=pose['height']
 if name=='body':return placed(PARTS[hero,'body'],cx-bw/2,top,bw,bh,f)
 if name in ('arm-l','arm-r'):
  side=name[-1];return joint_arm(PARTS[hero,name],side,pose['left' if side=='l' else 'right'],pose['lp' if side=='l' else 'rp'],f)
 if name.startswith('leg-') or '-boots-' in name:
  side=k[-1];src=PARTS[hero,'leg-'+side] if name.startswith('leg-') else im
  width=min(25,max(20,w)) if name.startswith('leg-') else w
  hip=(cx+(-1 if side=='l' else 1)*bw*.25,top+bh-13)
  foot=(x+w/2+(1 if side=='l' else -1),y-3+h*.78)
  return hip_to_paw(src,hip,foot,width,f)
 if k=='head':return moved(im,x,y,-1,2,f)
 if k=='body':return moved(im,x,y,cx-(x+w/2),.5,f)
 if k=='arm-l':return rotated(im,x,y,pose['left'],pose['al'],dx=2.5 if hero=='cat' and name.startswith('star-') else .8,f=f)
 if k=='arm-r':return rotated(im,x,y,pose['right'],pose['ar'],*pose['rd'],f=f)
 if k=='focus':return rotated(im,x,y,pose['og'],pose['fa'],*pose['wd'],f=f)
 # Tail, cape and wings retain their independent pose frames.
 return moved(im,x,y,0,0,f)
def pack(items,maxw=1536):
 # Store each unique pixel payload only once, keeping explicit registration
 # for every pose. 2px transparent gutters prevent neighbor sampling.
 unique={};order=[]
 for key,im,x,y in items:
  sig=hashlib.sha1(im.tobytes()+str(im.size).encode()).digest()
  if sig not in unique:unique[sig]=[im,None]
  order.append((key,sig,x,y))
 shelves=[];positions={};height=2
 for sig,(im,_) in sorted(unique.items(),key=lambda kv:(-kv[1][0].height,-kv[1][0].width)):
  w,h=im.size
  for shelf in shelves:
   sx,sy,sh=shelf
   if h+4<=sh and sx+w+2<=maxw:
    positions[sig]=(sx,sy);shelf[0]+=w+4;break
  else:
   positions[sig]=(2,height);shelves.append([w+6,height,h+4]);height+=h+4
 if height>2048:raise ValueError(f'atlas exceeds mobile texture limit: {height}')
 canvas=Image.new('RGBA',(maxw,height))
 for sig,(im,_) in unique.items():canvas.alpha_composite(im,positions[sig])
 records={}
 for key,sig,x,y in order:
  im=unique[sig][0];px,py=positions[sig];records[key]=[px,py,im.width,im.height,x,y]
 return canvas,records
def save(im,path,quality=89):im.save(path,quality=quality,alpha_quality=100,method=5)
def transform_hero(hero,motion,portraits,prefix):
 data=read(motion);pdat=read(portraits);poses={t:get_pose(hero,data,t) for t in data['sockets']}
 old=[Image.open(A/(prefix+str(i)+'.webp')).convert('RGBA') for i in range(data['pages'])]
 buckets=[[] for _ in old]
 for key,a in data['frames'].items():
  tok,name=key.split('/');page,ix,iy,w,h,x,y=a
  oldim=old[page].crop((ix,iy,ix+w,iy+h));im,nx,ny=transform(hero,poses[tok],name,oldim,x,y,w,h)
  buckets[page].append((key,im,nx,ny))
 new={}
 for page,items in enumerate(buckets):
  atlas,rec=pack(items)
  path=A/(prefix+str(page)+'-v542.webp');save(atlas,path)
  new.update({k:[page,*v] for k,v in rec.items()})
  print(hero,page,atlas.size,path.stat().st_size,flush=True)
 # Re-registered animation sockets, including feet, on new anatomical joints.
 scale=data['scale']
 for token,s in data['sockets'].items():
  pose=poses[token]
  s['grip']=[round(a/scale,3) for a in pose['rp']]
  s['tip']=[round((a+b)/scale,3) for a,b in zip(trans_point(tuple(v*scale for v in s['tip']),pose['og'],pose['fa']),pose['wd'])]
  s['chest']=[round(a/scale,3) for a in pose['chest']]
  for side,k in [('l','leftFoot'),('r','rightFoot')]:
   oldfoot=[v*scale for v in s[k]]
   leg=data['frames'][token+('/leg-l' if side=='l' else '/leg-flat-r')]
   s[k]=[round((oldfoot[0]+(1 if side=='l' else -1))/scale,3),round((leg[6]+(oldfoot[1]-leg[6])*.78-3)/scale,3)]
 data['frames']=new;write(motion,'BAKED',data)
 # Refit all portrait skins in their original tile layout; frame 0 idle, 4 reaction.
 imgs={}
 for action,plist in pdat.items():
  tok=action+('-0' if action=='idle' else '-4');pose=poses[tok]
  for name,f in plist.items():
   file,ix,iy,cols,rows=f
   if file not in imgs:
    original=Image.open(A/file).convert('RGBA');imgs[file]=(original,Image.new('RGBA',original.size))
   oldimg,newimg=imgs[file];tw,th=oldimg.width//cols,oldimg.height//rows
   crop=oldimg.crop((ix*tw,iy*th,(ix+1)*tw,(iy+1)*th));box=crop.getbbox()
   if box:
    x,y,r,b=box;part=crop.crop(box);fac=tw/176;im,nx,ny=transform(hero,pose,name,part,x/fac,y/fac,(r-x)/fac,(b-y)/fac,fac)
    cell=Image.new('RGBA',(tw,th));cell.alpha_composite(im,(nx,ny));newimg.alpha_composite(cell,(ix*tw,iy*th))
   plist[name]=[file.replace('.webp','-v542.webp'),ix,iy,cols,rows]
 for file,(old_img,new_img) in imgs.items():save(new_img,A/file.replace('.webp','-v542.webp'),91)
 write(portraits,'PORTRAITS',pdat)
for hero,motion,portraits,prefix in [('bear','fitted-motion.mjs','fitted-portraits.mjs','fitted-motion-'),('hero','fitted-motion-rabbit.mjs','fitted-portraits-rabbit.mjs','fitted-rabbit-motion-'),('cat','fitted-motion-cat.mjs','fitted-portraits-cat.mjs','fitted-cat-motion-')]:
 transform_hero(hero,motion,portraits,prefix)
