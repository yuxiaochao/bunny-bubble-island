"""Tailor bare-paw artwork to a continuous, rounded silhouette.

Run against the V54 input atlases, before V54.1 transforms. Keep all packing
rectangles and all other artwork intact. Input is the repo's existing art.
"""
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
import json, subprocess, re
root=Path(__file__).resolve().parents[1]
assets=root/'web/bubble-assets'
def js_data(file, key):
    txt=(root/'web'/file).read_text()
    return json.loads(txt.split('=',1)[1].strip().rstrip(';'))
def smooth_leg(im):
    # Use the source painting and its original toe/sole. Warp only the knee
    # contour, continuously sampling existing painted pixels, no clip seams.
    a=im.convert('RGBA')
    bbox=a.getbbox()
    if not bbox:return a
    crop=a.crop(bbox); w0,h0=crop.size
    factor=3 if h0<80 else 1
    scaled=crop.resize((w0*factor,h0*factor),Image.Resampling.BICUBIC)
    w,h=scaled.size
    arr=np.array(scaled); alpha=arr[:,:,3]
    spans=[]
    for y in range(h):
        ids=np.where(alpha[y]>10)[0]
        spans.append((int(ids[0]),int(ids[-1])+1) if len(ids) else (0,w))
    center=np.array([(l+r-1)/2 for l,r in spans]); width=np.array([r-l for l,r in spans])
    maxw=float(np.percentile(width,85)); out=np.zeros_like(arr); xx=np.arange(w)
    for y,(l,r) in enumerate(spans):
        t=y/max(1,h-1)
        q=np.clip((.81-t)/.24,0,1)*np.clip(t/.11,0,1)
        goal=maxw*(.85+.10*np.sin(t*np.pi))
        wd=max(1,width[y]*(1-q)+goal*q)
        ct=center[y]*(1-q*.78)+(w-1)/2*q*.78
        sample=(xx-ct)/wd*max(1,r-l)+(l+r-1)/2
        for k in range(4):
            out[y,:,k]=np.interp(sample,xx,arr[y,:,k],left=0,right=0)
    result=Image.fromarray(out).resize((w0,h0),Image.Resampling.LANCZOS)
    # A subpixel alpha pass for outlines; preserve interior painting.
    final=Image.new('RGBA',a.size); final.alpha_composite(result,bbox[:2]); return final
def process(path,rects):
    src=Image.open(path).convert('RGBA')
    dst=src.copy()
    for x,y,w,h in sorted(set(rects)):
        part=src.crop((x,y,x+w,y+h)); dst.paste(smooth_leg(part),(x,y))
    # High-quality WebP keeps the shared bank small; alpha remains lossless.
    dst.save(path,quality=90,alpha_quality=100,method=6)
    print(path.name,len(set(rects)),path.stat().st_size)
for hero,motion,portraits in [('bear','fitted-motion.mjs','fitted-portraits.mjs'),('hero','fitted-motion-rabbit.mjs','fitted-portraits-rabbit.mjs'),('cat','fitted-motion-cat.mjs','fitted-portraits-cat.mjs')]:
    data=js_data(motion,'BAKED'); prefix={'bear':'fitted-motion-','hero':'fitted-rabbit-motion-','cat':'fitted-cat-motion-'}[hero]
    rects={}
    for k,f in data['frames'].items():
        if k.split('/')[1].startswith('leg-'):
            rects.setdefault(f[0],[]).append(tuple(f[1:5]))
    for page,arr in rects.items(): process(assets/(prefix+str(page)+'.webp'),arr)
    data=js_data(portraits,'PORTRAITS')
    rects={}
    for action,p in data.items():
        for k,f in p.items():
            if not k.startswith('leg-'):continue
            name,x,y,c,r=f
            with Image.open(assets/name) as im:w,h=im.width//c,im.height//r
            rects.setdefault(name,[]).append((x*w,y*h,w,h))
    for name,arr in rects.items():process(assets/name,arr)
