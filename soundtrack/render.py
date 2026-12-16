"""Deterministic stereo instrument, arrangement and print. No sample library."""
from pathlib import Path
import json, sys, subprocess
import numpy as np
from scipy import signal
from functools import lru_cache

ROOT = Path(__file__).resolve().parent
RATE = 32000
songs = json.loads((ROOT/'album.json').read_text(encoding='utf8'))
sin = np.sin
tau = 2*np.pi

def filt(x, hz, mode='lowpass'):
    return signal.sosfilt(signal.butter(2,hz,mode,fs=RATE,output='sos'),x,axis=0)

@lru_cache(120)
def voice(kind, midi, duration):
    t=np.arange(round(duration*RATE))/RATE
    f=440*2**((midi-69)/12)
    p=tau*f*t
    rng=np.random.default_rng(midi+731)
    n=rng.normal(0,1,len(t))
    attack=.006
    decay=2.6
    if kind=='kick':
        x=sin(tau*(48*t+2.42*(1-np.exp(-62*t))))*np.exp(-10*t)+.17*n*np.exp(-430*t)
        attack=.0005
    elif kind=='rim':
        x=.43*filt(n,[1100,7400],'bandpass')*np.exp(-15*t)+.6*sin(1200*t+1.2*sin(t*459))*np.exp(-32*t)
        attack=.001
    elif kind=='air':
        x=filt(n,[6100,12000],'bandpass')*np.exp(-18*t)
        attack=.001
    elif kind=='drum':
        x=sin(p+6*(1-np.exp(-35*t)))+.28*sin(p*1.49)+.09*n*np.exp(-65*t)
        decay=5
    elif kind=='rise':
        x=filt(n,[600,5500],'bandpass')*(t/duration)**3
        decay=0
    elif kind=='pad':
        # Bowed ensemble with independent vibrato on each partial.
        x=sum(sin(p*a+.11*sin(t*27+a)) / a for a in [1,2.004,3.01,3.991,5.012])
        x+=.61*sin(p*.996)+.44*sin(p*1.006+.24)
        attack=duration*.31
        decay=.65
    elif kind=='bass':
        x=np.tanh(1.48*(sin(p+.23*sin(2*p))+.36*sin(2*p)+.2*sin(3*p)))
        decay=1.5
    elif kind in ['felt','wood','glass']:
        r={'felt':2.006,'wood':3.93,'glass':2.71}[kind]
        x=sin(p)+.42*sin(p*r)*np.exp(-7*t)+.21*sin(3.02*p)*np.exp(-13*t)
        x+=.42*sin(p*1.004)+.1*filt(n,2900)*np.exp(-45*t)
        decay=5 if kind=='wood' else 3.7
    elif kind=='wire':
        x=sin(p+2.4*sin(p*2)*np.exp(-8*t))+.5*sin(p*1.005)+.11*sin(4*p)
        decay=3.6
    elif kind in ['brass','iron']:
        x=np.tanh(1.7*(sin(p+.18*sin(31*t))+.32*sin(p*2)+.23*sin(p*3.01)))
        x+=.42*sin(p*.992)+.29*sin(p/2)
        if kind=='iron': x+=.32*sin(p*2.39)*np.exp(-10*t)
        attack=.035 if kind=='brass' else .005
        decay=1.6
    else:
        vib=.13*sin(32*t)*np.minimum(1,t*4)
        x=sum(sin(p*a+vib)/a for a in [1,2,3,4,5,6])
        x+=.61*sin(p*1.006-vib)+.37*sin(p*.992+vib)
        if kind=='reed': x=.52*x+.82*sin(p*3+vib)*np.exp(-7*t)
        attack=.021
        decay=1.35
    return (x*(1-np.exp(-t/attack))*np.exp(-decay*t/duration)*np.minimum(1,(duration-t)/min(.13,duration*.28))).astype('f')

def render(name):
    title,bpm,key,color,roots,motif,kick,snare,steps=songs[name]
    beat=60/bpm
    size=round(64*beat*RATE)
    dry,space,drums=[np.zeros((size,2),dtype='f') for _ in range(3)]
    def put(bus,k,at,pitch,dur,amp,pan=0):
        x=voice(k,pitch,round(dur,4))
        off=round(at*beat*RATE)%size
        take=min(len(x),size-off)
        for ch,v in enumerate((1-pan,1+pan)):
            gain=amp*np.sqrt(v*.5)
            bus[off:off+take,ch]+=x[:take]*gain
            if take<len(x):bus[:len(x)-take,ch]+=x[take:]*gain
    gentle=color in ['felt','wood','glass']
    hard=color in ['brass','iron']
    major=name in ['tideway','bloom','coast']
    rng=np.random.default_rng(sum(map(ord,name)))
    for bar in range(16):
        at=4*bar
        root=roots[bar%8]
        low=key+root
        third=3 if (root in (2,4,9) if major else root in (0,5)) else 4
        chord=[0,7,12+third,19 if bar%2 else 14]
        drop=bar in (8,9,15) and name!='rhythm'
        for i,v in enumerate(chord):
            put(space,'pad',at+i*.017,low+12+v,beat*4.86,.093 if gentle else .077,[-.32,.46,-.7,.68][i])
        if bar%4==3:
            put(space,'rise',at+2,44,beat*2,.145 if not gentle else .07)
        for s in range(16):
            t=at+s/4
            if s%2 and name in ['tideway','bloom','courier']:t+=.039
            if not drop or s==0:
                if kick[s]=='1':put(drums,'kick',t,42,.54,.36 if gentle else .69)
                if snare[s]=='1':
                    put(drums,'rim',t,47+bar%3,.32,.28 if gentle else .49,.12)
                    if not gentle:put(space,'rim',t+.026,57,.42,.19,-.36)
                if (s%4==2 or (bar>=4 and s%2 and not gentle)):
                    put(drums,'air',t,60+s,.23 if s%4==2 else .11,.115 if not gentle else .063,(-1)**(s//2)*.39)
            if s in ([0,10] if gentle or drop else [0,3,6,8,11,14]):
                put(dry,'bass',t,low+(12 if s==14 or s==3 else 0),beat*(1.94 if gentle or drop else .48),.256 if s%4==0 else .17)
            if hard and (s in (0,6,10) or bar%4==3 and s in (12,14,15)):
                put(drums,'drum',t,low+12+(7 if s==6 else 0),.54,.36,.48 if s%3 else -.43)
            if bar in [2,3,5,6,7,10,11,12,13,14] and s%2==0:
                j=(s//2+bar)%6
                put(space,'wire' if not hard else 'iron',t+.009,low+24+[0,7,12,12+third,12,7][j],beat*.63,.061+(.026 if bar>=12 else 0),.55 if s%4 else -.56)
        for i,s in enumerate(map(int,steps.split())):
            if drop and i>1: continue
            if bar%4==3 and s>9:continue
            m=motif[(bar*4+i)%len(motif)]
            if bar in (6,14):m=motif[-i-1]
            pitch=key+(12 if hard else 24)+m
            dur=beat*(1.68 if gentle else 1.16 if i==0 or s>10 else .65)
            put(space,color,at+s/4,pitch,dur,(.183 if not gentle else .215)*rng.uniform(.81,1.05),.2*sin(bar+i))
            if 11<=bar<=14 and i%2==0:
                put(space,'glass',at+s/4+.02,pitch+12,beat,.052,-.44)
    # Fold the tails over the seam. Each ear has its own diffuse room.
    wet=np.zeros_like(space)
    for c in range(2):
        ir=filt(rng.normal(size=RATE*2),[240,5400],'bandpass')
        ir[:670]=0
        ir*=np.exp(-np.arange(len(ir))/(RATE*.36))
        ir/=np.linalg.norm(ir)
        wet[:,c]=np.fft.irfft(np.fft.rfft(space[:,c])*np.fft.rfft(ir,size),size)
        for k in (1,2,3):
            wet[:,c]+=.55**k*np.roll(space[:,(c+k)%2],round(beat*RATE*(.75+c*.25)*k))
    mix=dry+space+.29*wet
    if not gentle:
        mix*=(1-.18*np.exp(-(np.arange(size)[:,None]%(beat*RATE))/(RATE*.064)))
    mix+=drums
    mix=filt(np.vstack([mix[-RATE:],mix]),32,'highpass')[RATE:]
    mix=.84*np.tanh(mix*.209/np.std(mix))
    path=ROOT.parent/'docs/music'/(name+'.mp3')
    path.parent.mkdir(exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','2','-i','-','-codec:a','libmp3lame','-b:a','160k','-metadata','title='+title,str(path)],input=mix.astype('<f').tobytes(),check=True)
    print(name,round(size/RATE,2),round(np.std(mix),3),round(np.max(abs(mix)),3),flush=True)

if __name__=='__main__':
    for name in sys.argv[1:] or songs:render(name)
