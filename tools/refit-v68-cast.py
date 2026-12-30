"""Make the licensed Spine cast arm extend toward the target and recover.
Only authored cast/run-cast arm targets, bend and wrist tracks are changed.
No texture, skin, atlas, collision or save schema changes.
"""
import json,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]/'web/bubble-assets'
# absolute pose coordinates in root-space at keyframes: natural tucked windup,
# contact with forward / slightly raised wrist, then return to registered rest.
RIGS=[('spine-bear-v56','bear',[(62,83),(79,122),(102,149),(100,147),(62,83)],[(92,141),(102,150),(100,148),(93,140),(92,141)]),('spine-rabbit-v57','rabbit',[(54,74),(67,102),(83,128),(81,126),(54,74)],[(76,119),(83,129),(82,127),(76,119),(76,119)]),('spine-cat-v58','cat',[(64,99),(77,125),(94,154),(92,152),(64,99)],[(86,145),(94,155),(92,153),(86,145),(86,145)])]
for dir,name,cast,run in RIGS:
 path=ROOT/dir/(name+'.json')
 j=json.loads(path.read_text());target=next(b for b in j['bones'] if b['name']=='R-arm-target')
 for act,points in [('cast',cast),('run-cast',run)]:
  a=j['animations'][act]
  keys=a['bones']['R-arm-target']['translate']
  for k,(x,y) in zip(keys,points):
   k['x']=round(x-target['x'],5);k['y']=round(y-target['y'],5)
  hand=a['bones']['R-hand']['rotate']
  # Translation-only hand uses root/world direction; do not rotate wrist
  # down by -55 degrees on the actual contact frame.
  rotations=[0,7,9,6,0] if act=='cast' else [6,9,8,6,6]
  for k,rot in zip(hand,rotations):k['value']=rot
  # Change bend for cast poses only; the idle rest is almost straight.
  a.setdefault('ik',{})['R-arm-ik']=[{'time':0,'mix':1,'softness':2,'bendPositive':True}]
 path.write_text(json.dumps(j,ensure_ascii=False,separators=(',',':')))
