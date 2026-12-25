"""Encode the recorded score and effects for the site.

Music: soundtrack/suno/<key>/loop.wav (master.wav for rhythm) -> docs/music/<key>.mp3, 160 kbit/s.
Effects: soundtrack/sfx/<prefix>-<event>.wav -> docs/sfx/, leading silence removed, plus manifest.json.
The win and loss stings replace the shared win and loss effects.
Run from the repository root: python soundtrack/publish.py [effects]
"""
import json,subprocess,wave,struct,array
from pathlib import Path
ROOT=Path(__file__).resolve().parent
DOCS=ROOT.parent/'docs'
album=json.loads((ROOT/'album.json').read_text(encoding='utf8'))
loops=json.loads((ROOT/'loops.json').read_text(encoding='utf8'))
cues=json.loads((ROOT/'cues.json').read_text(encoding='utf8'))
extras={'boss':('boss-the-keeper-awakens.loop.wav','守門者甦醒'),'menu':('menu-gallery-at-dusk.loop.wav','薄暮畫廊')}
def encode(source,target,title):
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(source),'-ar','44100','-ac','2','-codec:a','libmp3lame','-b:a','160k',
                    '-map_metadata','-1','-metadata','title='+title,str(target)],check=True)
import sys
# `python soundtrack/publish.py effects` leaves the music as it is.
for key,(bpm,bars) in ([] if 'effects' in sys.argv[1:] else loops.items()):
    if key in extras:source,title=ROOT/'suno/extras'/extras[key][0],extras[key][1]
    else:source,title=ROOT/'suno'/key/('master.wav' if key=='rhythm' else 'loop.wav'),album[key][0]
    with wave.open(str(source)) as w:seconds=w.getnframes()/w.getframerate()
    want=bars*240/bpm
    assert abs(seconds-want)<.02,(key,seconds,want)
    encode(source,DOCS/'music'/(key+'.mp3'),title)
    print('music',key,round(seconds,3),flush=True)
import re
def pcm16(path):
    """Samples at 44.1 kHz with the source's own channel count: a stereo recording stays stereo."""
    probe=subprocess.run(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=channels','-of','csv=p=0',str(path)],check=True,capture_output=True,text=True)
    channels=min(2,int(probe.stdout.strip().split(',')[0]))
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(path),'-f','s16le','-ac',str(channels),'-ar','44100','-'],check=True,capture_output=True).stdout
    return array.array('h',raw),channels
out=DOCS/'sfx'
out.mkdir(exist_ok=True)
for old in [*out.glob('*.wav'),*out.glob('*.mp3')]:old.unlink()
# <prefix>-<event>.wav is the main take, .2.wav and up are alternates, +<layer> plays together with it.
manifest={'shared':{},'games':{},'extra':{}}
pattern=re.compile(r'^([a-z]+)-([a-z]+)(?:\+([a-z]+))?(?:\.(\d))?$')
sources={p.stem:p for p in sorted((ROOT/'sfx').glob('*.wav'))}
sources['shared-win']=ROOT/'suno/extras/sting-win.wav'
sources['shared-loss']=ROOT/'suno/extras/sting-loss.wav'
stereo=size=0
for stem,path in sorted(sources.items()):
    match=pattern.match(stem)
    assert match,stem
    prefix,event,layer,take=match.groups()
    assert event in cues,stem
    pcm,channels=pcm16(path)
    frames=len(pcm)//channels
    level=lambda i:max(abs(pcm[i*channels+c]) for c in range(channels))
    peak=max(1,max(abs(v) for v in pcm))
    # Dead air before the sound would arrive late in play: start 3 ms before the first sample above -40 dB.
    first=next(i for i in range(frames) if level(i)>peak*.01)
    # Nothing is gained by shipping a tail that has sunk below -60 dB.
    last=next(i for i in range(frames-1,-1,-1) if level(i)>peak*.001)
    pcm=pcm[max(0,first-132)*channels:min(frames,last+2205)*channels]
    frames=len(pcm)//channels
    for i in range(min(132,frames)):
        for c in range(channels):pcm[i*channels+c]=int(pcm[i*channels+c]*i/132)
    tail=min(2205,frames)
    for i in range(tail):
        for c in range(channels):pcm[(frames-1-i)*channels+c]=int(pcm[(frames-1-i)*channels+c]*i/tail)
    # MP3 keeps a game's whole set near a megabyte. The player skips the encoder's leading silence.
    name=stem+'.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar','44100','-ac',str(channels),'-i','-','-codec:a','libmp3lame',
                    '-b:a','160k' if channels==2 else '96k','-map_metadata','-1',str(out/name)],input=pcm.tobytes(),check=True)
    stereo+=channels==2;size+=(out/name).stat().st_size
    group=manifest['shared'] if prefix=='shared' else manifest['games'].setdefault(prefix,{})
    if not layer and not take:group[event]=name
    else:
        more=manifest['extra'].setdefault(prefix,{}).setdefault(event,{'alternates':[],'layers':{}})
        if layer:more['layers'].setdefault(layer,[]).append(name)
        else:more['alternates'].append(name)
for prefix,events in manifest['extra'].items():
    for event in events:
        assert event in (manifest['shared'] if prefix=='shared' else manifest['games'].get(prefix,{})),('no main take for',prefix,event)
# Sources and licences, shown in the listening room. Attribution licences come first.
rows=[]
link=re.compile(r'\[([^\]]*)\]\(([^)]*)\)')
for line in (ROOT/'CREDITS-AUDIO.md').read_text(encoding='utf8').splitlines():
    cells=[c.strip() for c in line.strip().strip('|').split('|')]
    if len(cells)<3 or not cells[0].endswith('.wav'):continue
    sound=link.search(cells[1]);licence=link.search(cells[3]) if len(cells)>3 else None
    rows.append({'file':cells[0][:-4],'title':sound.group(1) if sound else cells[1],'url':sound.group(2) if sound else '',
                 'author':cells[2],'licence':licence.group(1) if licence else 'CC0 1.0',
                 'terms':licence.group(2) if licence else 'https://creativecommons.org/publicdomain/zero/1.0/'})
rows.sort(key=lambda r:(r['licence'].startswith('CC0'),r['file']))
(out/'credits.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf8')
print('credits',len(rows),'attribution',sum(not r['licence'].startswith('CC0') for r in rows),flush=True)
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=1),encoding='utf8')
print('effects',len(sources),'stereo',stereo,'MB',round(size/1e6,1),'games',sorted(manifest['games']),flush=True)
