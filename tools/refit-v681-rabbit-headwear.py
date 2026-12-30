"""Fit rabbit headwear to the forehead while keeping all original mesh weights.
Regenerate only the affected cells of the three pre-rendered portrait atlases.
Run against the V68 original assets once; existing game skins/stats stay intact.
"""
import json
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]/'web/bubble-assets/spine-rabbit-v57'
p=root/'rabbit.json'; rig=json.loads(p.read_text())
assert rig['bones'][3]['name']=='head'
for i,family in enumerate(['frost','thunder','star','guardian']):
 mesh=next(s for s in rig['skins'] if s['name']==family+'-helmet')['attachments']['helmet']['helmet']
 v=mesh['vertices']; assert len(v)==119*5 and all(v[j]==1 and v[j+1]==3 and v[j+4]==1 for j in range(0,len(v),5))
 top=max(v[3::5]); scale=.86
 # Approximately 3 px forward, 7 px downward on the 264 px portrait capture.
 # Mesh coordinates use local y-up, head transforms follow all animations.
 for j in range(0,len(v),5):
  v[j+2]=round(v[j+2]+3.88,5)
  v[j+3]=round(top-9.06+(v[j+3]-top)*scale,5)
p.write_text(json.dumps(rig,ensure_ascii=False,separators=(',',':')))
for action in ['idle','happy','hurt']:
 p=root/f'portrait-{action}.webp'; im=Image.open(p).convert('RGBA');w,h=im.width//6,im.height//6
 for i in range(8,12):
  x,y=i%6*w,i//6*h
  cell=im.crop((x,y,x+w,y+h)); bbox=cell.getbbox(); part=cell.crop(bbox)
  part=part.resize((part.width,round(part.height*.86)),Image.Resampling.LANCZOS)
  out=Image.new('RGBA',(w,h));out.alpha_composite(part,(bbox[0]+3,bbox[1]+7))
  im.paste(out,(x,y))
 im.save(p,format='WEBP',lossless=True,exact=True,method=6)
