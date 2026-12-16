"""Check every delivery master after MP3 decoding, including intersample peaks."""
import json,subprocess,re
from pathlib import Path
root=Path(__file__).resolve().parent
for key,(title,bpm,*_) in json.loads((root/'album.json').read_text(encoding='utf8')).items():
 p=root.parent/'docs/music'/(key+'.mp3')
 result=subprocess.run(['ffmpeg','-nostats','-hide_banner','-i',str(p),'-af','loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json','-f','null','-'],capture_output=True,check=True)
 m=json.loads(re.search(rb'\{[^{}]+\}',result.stderr).group())
 assert float(m['input_tp']) < -1.5 and -16 <= float(m['input_i']) <= -13, (key,m)
 print(key, m['input_i'], 'LUFS',m['input_tp'],'dBTP',m['input_lra'],'LU',flush=True)
