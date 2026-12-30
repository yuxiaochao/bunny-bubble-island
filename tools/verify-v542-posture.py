"""Visual asset regression: check actual opaque pixels, not bbox overlap.

All three anatomies, all 64 baked poses, every armor/boots mix. Assert
head, shoulders and both hips remain physically connected in the painted
asset. Also validate the 3 portrait expressions and every equipment pair.
"""
from PIL import Image
from pathlib import Path
from itertools import product
import numpy as np, json, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]; A=ROOT/'web/bubble-assets'
js="""
import {FITTED_DATA,fittedPlan} from './web/fitted-bear.mjs';
import {PORTRAITS as b} from './web/fitted-portraits.mjs';
import {PORTRAITS as r} from './web/fitted-portraits-rabbit.mjs';
import {PORTRAITS as c} from './web/fitted-portraits-cat.mjs';
let o={};for(let [hero,d] of Object.entries(FITTED_DATA)){o[hero]={data:d,portraits:({bear:b,hero:r,cat:c})[hero],poses:{}};for(let a of d.actions)for(let i=0;i<d.count;i++)for(let set of ['bare','frost','thunder','star','guardian']){let slots=['armor','boots','helmet','cape','wings','focus'],k=set==='bare'?{}:Object.fromEntries(slots.map(x=>[x,set+'-'+x]));o[hero].poses[a+'-'+i+'-'+set]=fittedPlan(k,a,i,hero);}}console.log(JSON.stringify(o))
"""
D=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=ROOT))
sets=['bare','frost','thunder','star','guardian'];bad=[];stats={};total=portraits=0
def assert_overlap(mode,hero,token,armor,boots,body,get,planA,planB,threshold):
 for slot,plan in [('head',planA),('arm-l',planA),('arm-r',planA),('leg-l',planB),('leg-r',planB)]:
  overlap=int((body&get(plan[slot])).sum())
  stats[(mode,slot)]=min(stats.get((mode,slot),1000000),overlap)
  if overlap<threshold:bad.append((mode,hero,token,armor,boots,slot,overlap))
for hero,obj in D.items():
 d=obj['data'];prefix={'bear':'fitted-motion-','hero':'fitted-rabbit-motion-','cat':'fitted-cat-motion-'}[hero]
 imgs=[Image.open(A/(prefix+str(i)+'-v542.webp')).convert('RGBA') for i in range(5)]
 for action in d['actions']:
  for i in range(d['count']):
   token=f'{action}-{i}';cache={}
   def get(name):
    if name not in cache:
     p,x,y,w,h,px,py=d['frames'][token+'/'+name];a=np.zeros((280,256),bool);part=np.array(imgs[p].crop((x,y,x+w,y+h)))[:,:,3]>80;xx=px+35;yy=py+25
     assert xx>=0 and yy>=0 and xx+w<=256 and yy+h<=280
     a[yy:yy+h,xx:xx+w]=part;cache[name]=a
    return cache[name]
   for armor,boots in product(sets,sets):
    pa=obj['poses'][token+'-'+armor];pb=obj['poses'][token+'-'+boots]
    assert_overlap('battle',hero,token,armor,boots,get(pa['body']),get,pa,pb,10);total+=1
 for action,p in obj['portraits'].items():
  token=action+('-0' if action=='idle' else '-4');cache={};source={}
  def get(name):
   if name not in cache:
    file,x,y,cols,rows=p[name]
    if file not in source:source[file]=Image.open(A/file).convert('RGBA')
    im=source[file];w,h=im.width//cols,im.height//rows
    cache[name]=np.array(im.crop((x*w,y*h,(x+1)*w,(y+1)*h)))[:,:,3]>80
   return cache[name]
  for armor,boots in product(sets,sets):
   pa=obj['poses'][token+'-'+armor];pb=obj['poses'][token+'-'+boots]
   assert_overlap('portrait',hero,token,armor,boots,get(pa['body']),get,pa,pb,30 if action=='idle' else 10);portraits+=1
print(json.dumps({'motion_combinations':total,'portrait_combinations':portraits,'minimum_pixels':{'/'.join(k):v for k,v in stats.items()},'failures':bad[:30],'failure_count':len(bad)},ensure_ascii=False))
sys.exit(bool(bad))
