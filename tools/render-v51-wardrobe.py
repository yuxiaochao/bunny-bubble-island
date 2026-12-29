#!/usr/bin/env python3
"""Prepare registered paper-doll sprite layers from original game illustrations.
Usage: python tools/render-v51-wardrobe.py [original 3-character sheet.png]
Base sprites are durable in web/bubble-assets; optional sheet is for reimport.
Item art stays unchanged for the inventory. The wearable artwork is cropped and
registered to a common 400x480 front-facing mannequin, with separate forepaw.
"""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from scipy.ndimage import label, binary_dilation
ART=Path(__file__).resolve().parents[1]/'web/bubble-assets'
W,H=400,480
SETS=['frost','thunder','star','guardian']
HEROES=['hero','bear','cat']
def canvas(): return Image.new('RGBA',(W,H))
def save(im,name): im.save(ART/(name+'.webp'),'WEBP',quality=91,method=4,alpha_quality=100)
def clean(im):
    a=np.asarray(im.getchannel('A')); l,n=label(a>24); counts=np.bincount(l.ravel());counts[0]=0
    keep=binary_dilation(l==counts.argmax(),iterations=2)
    im.putalpha(Image.fromarray(np.where(keep,a,0).astype('uint8')))
    return im
if len(sys.argv)>1:
    sheet=Image.open(sys.argv[1]).convert('RGBA').resize((900,600),Image.Resampling.LANCZOS)
    # Match the center of each torso; the horizontal baseline is common.
    for h,cx in zip(HEROES,[154,449,746]):
        source=clean(sheet.crop((cx-142,25,cx+142,505)))
        out=canvas();out.alpha_composite(source,(58,0));save(out,'wear-base-'+h)
for h in HEROES:
    b=Image.open(ART/f'wear-base-{h}.webp').convert('RGBA')
    # Hand at viewer's right sits over the shaft of a wand. Keep only this paw
    # above the item, not the entire arm or body which would hide the armour.
    mask=Image.new('L',(W,H),0);d=ImageDraw.Draw(mask)
    d.ellipse((269,331,313,371),fill=255);mask=mask.filter(ImageFilter.GaussianBlur(2))
    a=np.asarray(b.getchannel('A'),dtype=np.uint16)*np.asarray(mask,dtype=np.uint16)//255
    b.putalpha(Image.fromarray(a.astype('uint8')));save(b,'wear-paw-'+h)

def source(set,slot):
    a=Image.open(ART/f'gear-{set}-{slot}.webp').convert('RGBA')
    return a.crop(a.getchannel('A').point(lambda x:255 if x>22 else 0).getbbox())
def place(base,part,xywh):
    x,y,w,h=xywh
    part=part.resize((w,h),Image.Resampling.LANCZOS)
    base.alpha_composite(part,(x,y))
def layer(set,slot,hero=None):
    out=canvas();a=source(set,'tiara' if slot=='helmet' else slot)
    if slot=='helmet':
        # Forehead instead of the ears; the three characters have distinct heads.
        y={'hero':108,'bear':91,'cat':97}[hero];place(out,a,(139,y,122,71))
    elif slot=='armor':
        # Torso silhouette: shoulders, chest and hem, with limbs extending.
        place(out,a,(120,298,160,116))
    elif slot=='boots':
        # These are two independent boot cutouts, positioned over the respective feet.
        half=a.width//2
        left=a.crop((0,0,half,a.height));right=a.crop((half,0,a.width,a.height))
        for img,rect in [(left,(106,396,91,78)),(right,(203,396,91,78))]:
            box=img.getchannel('A').point(lambda x:255 if x>22 else 0).getbbox()
            if box: place(out,img.crop(box),rect)
    elif slot=='cape':
        place(out,a,(84,280,236,177))
    elif slot=='wings':
        place(out,a,(23,205,354,211))
    elif slot=='focus':
        # The wand remains the proper drawn item, not a badge floating on a shield.
        place(out,a,(273,214,105,163))
    save(out,'wear-'+set+'-'+slot+('-'+hero if hero else ''))
for set in SETS:
    for slot in ['helmet','armor','boots','cape','wings','focus']:
        if slot=='helmet':
            for h in HEROES: layer(set,slot,h)
        else: layer(set,slot)
