"""Original Bunny Bubble Island score. Render with local FluidSynth and TimGM6mb.
No external music or recordings. Regenerate: python tools/render-music.py
Requires numpy, ffmpeg, libfluidsynth and TimGM6mb (Debian timgm6mb-soundfont).
"""
import ctypes as C, os, pathlib, subprocess, tempfile, wave
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parents[1]
RATE=32000
sf=os.environ.get('BUBBLE_SOUNDFONT','/usr/share/sounds/sf2/TimGM6mb.sf2')
lib=C.CDLL('libfluidsynth.so.3')
def bind(name,args,ret=C.c_int):
    f=getattr(lib,name); f.argtypes=args; f.restype=ret; return f
P=C.c_void_p; I=C.c_int; S=C.c_char_p
settings=bind('new_fluid_settings',[],P)
setnum=bind('fluid_settings_setnum',[P,S,C.c_double])
setint=bind('fluid_settings_setint',[P,S,I])
new=bind('new_fluid_synth',[P],P)
load=bind('fluid_synth_sfload',[P,S,I])
program=bind('fluid_synth_program_change',[P,I,I])
cc=bind('fluid_synth_cc',[P,I,I,I])
on=bind('fluid_synth_noteon',[P,I,I,I])
off=bind('fluid_synth_noteoff',[P,I,I])
render=bind('fluid_synth_write_s16',[P,I,P,I,I,P,I,I])
delete=bind('delete_fluid_synth',[P],None)
free=bind('delete_fluid_settings',[P],None)
# Scale-aware, hand-written melodic phrases (MIDI pitches, beat, duration).
HOME=[
 [(0,72,.66),(.75,76,.55),(1.5,79,1),(3,77,.55)],
 [(0,76,1.45),(2,74,.65),(3,72,.75)],
 [(0,69,.72),(1,72,.65),(2,76,1.4)],
 [(0,74,.7),(1,72,.7),(2,71,1.2)],
 [(0,72,.7),(1,76,.7),(2,81,1.4)],
 [(0,79,.75),(1,77,.75),(2,76,1.5)],
 [(0,74,.7),(1,77,.65),(2,76,.7),(3,74,.7)],
 [(0,72,2.6)],
 [(0,76,.75),(1,79,.7),(2,84,1.5)],
 [(0,81,1.4),(2,79,.7),(3,77,.65)],
 [(0,76,.7),(1,74,.7),(2,72,1.3)],
 [(0,71,.75),(1,74,.75),(2,76,1.3)],
 [(0,77,.65),(.75,81,.65),(1.5,84,.9),(3,81,.6)],
 [(0,79,1),(1.5,76,.6),(2.5,74,1)],
 [(0,72,.7),(1,74,.7),(2,71,.7),(3,67,.7)],
 [(0,72,2.1),(3,67,.6)]
]
BATTLE=[
 [(0,76,.42),(.5,79,.42),(1,81,.8),(2.5,79,.4),(3,76,.8)],
 [(0,74,.4),(.5,76,.4),(1,79,.7),(2,74,.45),(3,72,.6)],
 [(0,72,.4),(.5,76,.4),(1,79,.8),(2,81,.45),(3,84,.7)],
 [(0,83,.45),(.5,81,.45),(1,79,.7),(2,74,.65),(3,76,.6)],
 [(0,77,.4),(.5,79,.4),(1,84,.85),(2.5,81,.45),(3,79,.75)],
 [(0,76,.45),(.5,72,.45),(1,76,.85),(2,79,.5),(3,81,.6)],
 [(0,77,.75),(1,76,.45),(1.5,74,.45),(2,72,.75),(3,74,.75)],
 [(0,76,1.3),(2,67,.45),(2.5,72,.45),(3,74,.75)],
 [(0,79,.4),(.5,81,.4),(1,84,.85),(2,86,.4),(2.5,84,.4),(3,81,.6)],
 [(0,79,.75),(1,76,.4),(1.5,74,.4),(2,72,.85),(3,76,.8)],
 [(0,77,.4),(.5,81,.4),(1,84,.8),(2,81,.45),(3,77,.7)],
 [(0,79,.75),(1,74,.75),(2,71,.5),(3,74,.75)],
 [(0,76,.4),(.5,79,.4),(1,81,.8),(2,79,.4),(2.5,76,.4),(3,74,.7)],
 [(0,72,.4),(.5,76,.4),(1,79,.85),(2,76,.65),(3,72,.7)],
 [(0,74,.45),(.5,77,.45),(1,79,.75),(2,81,.45),(2.5,79,.45),(3,74,.65)],
 [(0,72,1.7),(2.5,67,.45),(3,72,.7)]
]
BOSS=[
 [(0,69,.45),(.5,72,.45),(1,76,.9),(2.5,77,.45),(3,76,.7)],
 [(0,74,.45),(.5,72,.45),(1,69,.8),(2,72,.45),(3,74,.75)],
 [(0,77,.45),(.5,81,.45),(1,84,.9),(2.5,81,.45),(3,77,.75)],
 [(0,76,.7),(1,74,.45),(1.5,71,.45),(2,68,.8),(3,71,.7)],
 [(0,72,.45),(.5,76,.45),(1,81,.9),(2.5,79,.45),(3,76,.75)],
 [(0,74,.45),(.5,77,.45),(1,81,.8),(2,77,.45),(3,74,.75)],
 [(0,77,.45),(.5,79,.45),(1,84,.9),(2.5,81,.45),(3,79,.7)],
 [(0,76,.45),(.5,74,.45),(1,71,.8),(2,68,.45),(3,64,.8)],
 [(0,81,.45),(.5,84,.45),(1,88,.9),(2,86,.45),(3,84,.7)],
 [(0,81,.75),(1,79,.45),(1.5,77,.45),(2,74,.9),(3,77,.7)],
 [(0,79,.45),(.5,84,.45),(1,88,.8),(2.5,86,.45),(3,84,.7)],
 [(0,83,.45),(.5,79,.45),(1,76,.9),(2.5,74,.45),(3,71,.7)],
 [(0,72,.45),(.5,76,.45),(1,81,.8),(2,84,.45),(3,81,.75)],
 [(0,77,.45),(.5,81,.45),(1,84,.8),(2,81,.45),(3,77,.7)],
 [(0,76,.45),(.5,74,.45),(1,71,.8),(2,68,.45),(3,71,.75)],
 [(0,69,1.6),(2.5,64,.45),(3,68,.7)]
]
CH={'C':(48,[60,64,67,71]),'F':(41,[60,65,69,72]),'Am':(45,[57,60,64,69]),'G':(43,[59,62,67,69]),'Dm':(38,[57,62,65,69]),'Em':(40,[59,64,67,71]),'E':(40,[56,59,64,68])}
TRACKS={
 'harbor':(96,HOME,'C F Am G F C Dm C C F Am Em F C G C'.split(),[10,24,48,32,12],False),
 'adventure':(120,BATTLE,'C G Am G F C Dm G C Am F G Am F Dm C'.split(),[11,45,48,33,12],True),
 'boss':(144,BOSS,'Am Dm F E Am Dm F E Am Dm F G Am F E Am'.split(),[71,45,48,34,12],True)
}
def compose(name,info):
    bpm,mel,changes,patches,drums=info
    events=[]; length=64*60/bpm
    def note(ch,p,b,d,v):
        events.extend([(b,ch,p,v),(b+d,ch,p,0)])
    for bar,(phrase,chord) in enumerate(zip(mel,changes)):
        start=bar*4; root,voices=CH[chord]
        for i,(b,p,d) in enumerate(phrase):
            note(0,p,start+b,d,76+(i%3==0)*7)
            if bar>=8 and i%2==0:note(4,p+12,start+b,.32,35)
        if name=='harbor':
            for k in range(4):note(1,voices[k],start+k,.85,52+(k==0)*5)
            for b,p in [(0,root),(2,root+12)]:note(3,p,start+b,1.55,52)
            for p in voices[1:]:note(2,p,start+.1,3.5,30)
        else:
            for k in range(8):note(1,voices[[0,2,1,3,0,2,1,2][k]],start+k*.5,.34,57+(k%4==0)*7)
            for b,p in [(0,root),(1.5,root+12),(2,root),(3,root+7)]:note(3,p,start+b,.65 if b!=1.5 else .38,68)
            for p in voices[1:]:note(2,p,start+.05,3.5,38)
            for b,p,v in [(0,36,63),(1,38,46),(2,36,53),(3,38,50)]:note(9,p,start+b,.12,v)
            for k in range(8):note(9,42,start+k*.5,.08,32+(k%2)*9)
            if name=='boss':
                for k in [0,2,4,6,7]:note(9,45,start+k*.5,.12,48)
    s=settings();setnum(s,b'synth.sample-rate',RATE);setnum(s,b'synth.gain',.8);setint(s,b'synth.reverb.active',1);setint(s,b'synth.chorus.active',1)
    synth=new(s)
    assert load(synth,os.fsencode(sf),1)>=0
    for ch,(patch,pan,vol) in enumerate(zip(patches,[65,37,83,64,88],[100,83,57,93,66])):
        program(synth,ch,patch);cc(synth,ch,10,pan);cc(synth,ch,7,vol);cc(synth,ch,91,42 if ch!=3 else 15)
    cc(synth,9,7,64);cc(synth,9,91,15)
    frames=round(length*RATE);data=np.zeros((frames*3,2),dtype=np.int16)
    ordered=[]
    for cycle in range(3):
        for b,ch,p,v in events:ordered.append((cycle*frames+round(b*60/bpm*RATE),ch,p,v))
    cursor=0
    def write(until):
        nonlocal cursor
        n=until-cursor
        if n>0:
            ptr=data[cursor:].ctypes.data
            assert render(synth,n,ptr,0,2,ptr,1,2)==0
            cursor=until
    for frame,ch,p,v in sorted(ordered):
        if frame>=len(data):break
        write(frame); (on(synth,ch,p,v) if v else off(synth,ch,p))
    write(len(data));delete(synth);free(s)
    # Middle repeat retains the musical decay at the seam. Gentle endpoint
    # blend removes residual PCM discontinuity without silencing the downbeat.
    pcm=data[frames:2*frames].astype(np.float32)/32768
    peak=np.max(np.abs(pcm)); rms=np.sqrt(np.mean(pcm**2))
    pcm*=min(.86/max(peak,1e-6),.105/max(rms,1e-6))
    n=round(RATE*.014);w=np.linspace(0,1,n)[:,None]
    pcm[:n]=pcm[:n]*w+data[2*frames:2*frames+n].astype(np.float32)/32768*(1-w)*min(.86/max(peak,1e-6),.105/max(rms,1e-6))
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        with wave.open(f.name,'wb') as out:
            out.setnchannels(2);out.setsampwidth(2);out.setframerate(RATE);out.writeframes((np.clip(pcm,-1,1)*32767).astype('<i2').tobytes())
        dest=ROOT/'web/bubble-assets/music'/f'{name}.mp3'
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',f.name,'-codec:a','libmp3lame','-b:a','56k','-map_metadata','-1',str(dest)],check=True)
        print(name, round(length,2),'s', dest.stat().st_size,'bytes', 'peak',round(20*np.log10(np.max(np.abs(pcm))),1),'dBFS')
for name,info in TRACKS.items():compose(name,info)
