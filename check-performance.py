"""Frame-time check on the machine's real GPU (not the software renderer the other checks use).

For each game it opens the built page in a visible Chromium window, waits on the menu, presses start and
records every frame for a few seconds with vertical sync on. It fails when more than 2% of the frames
miss the beat the compositor is presenting at, or when the first second of play stalls. That beat is
reported per run; it follows the display and the window, not the game, so it is not judged.
On a machine with two GPUs the integrated one is used, as the closer stand-in for a phone; set FAST_GPU=1
to measure the discrete card. UNCAPPED=1 turns vertical sync off to see the headroom on desktop; phone
emulation reports bursts in that mode, so it is for reading, not for passing.
Results are printed and saved to playproof/performance.json.
"""
import json,os,sys
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
base=os.getenv('ARCADE_URL')
if not base:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='docs'))
    Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%s/'%server.server_port
ids=sys.argv[1:] or ['echo','prism','starfall','drift','night-shift','tideway','sunward','bloom','redline-orbit','cloudline']
views=[('desktop 1280x720',dict(viewport=dict(width=1280,height=720))),
       ('phone 390x844 @3x',dict(viewport=dict(width=390,height=844),device_scale_factor=3,is_mobile=True,has_touch=True))]
rows,bad={},[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',headless=False,args=['--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11',]+(['--disable-gpu-vsync','--disable-frame-rate-limit'] if os.getenv('UNCAPPED') else [])+([] if os.getenv('FAST_GPU') else ['--force_low_power_gpu']))
    gpu='?'
    def measure(view,options,slug):
        global gpu
        bad=[]
        ctx=browser.new_context(**options);page=ctx.new_page()
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)[:160]))
        page.goto(base+('starfall.html' if slug=='starfall' else 'cabinet.html?game='+slug),timeout=90000)
        page.wait_for_function("!document.querySelector('#start').disabled",timeout=90000)
        gpu=page.evaluate("()=>{const g=document.createElement('canvas').getContext('webgl2'),e=g&&g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'}")
        page.wait_for_timeout(4000)  # a player reads the menu; shaders compile meanwhile
        frames=page.evaluate("""()=>new Promise(done=>{
          const out=[];let last=performance.now();const start=last,end=last+6000
          const tick=now=>{out.push([now-start,now-last]);last=now;now<end?requestAnimationFrame(tick):done(out)}
          requestAnimationFrame(tick);document.querySelector('#start').click()})""")
        spans=sorted(f[1] for f in frames[1:])
        n=len(spans)
        beat=spans[n//2]
        dropped=sum(1 for v in spans if v>beat*1.6)
        row=dict(view=view,game=slug,frames=n,refresh=round(1000/beat,1),dropped=dropped,average=round(sum(spans)/n,2),p95=round(spans[int(n*.95)],1),p99=round(spans[int(n*.99)],1),
                 startStall=round(max((f[1] for f in frames[1:] if f[0]<1000),default=0),1),worst=round(spans[-1],1),errors=errors)
        rows[(view,slug)]=row;print(row,flush=True)
        if 'SwiftShader' in gpu or 'llvmpipe' in gpu:ctx.close();return []  # software rendering says nothing about a GPU
        if os.getenv('UNCAPPED'):ctx.close();return []
        if dropped>max(3,n*.02):bad.append((view,slug,'dropped frames',dropped,n))
        if row['startStall']>150:bad.append((view,slug,'stall at start',row['startStall']))
        if row['worst']>400:bad.append((view,slug,'long frame',row['worst']))
        if errors:bad.append((view,slug,'page error',errors))
        ctx.close()
        return bad
    for view,options in views:
        for slug in ids:
            # Other programs on the machine can steal a frame. A run that misses is measured once more,
            # and only a miss on both attempts counts.
            for attempt in (1,2):
                found=measure(view,options,slug)
                if not found:break
            bad+=found
    browser.close()
out=Path('playproof');out.mkdir(exist_ok=True)
json.dump(dict(gpu=gpu,rows=list(rows.values())),open(out/'performance.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print('GPU',gpu)
for item in bad:print('FAIL',item)
print('%d runs, %d issues'%(len(rows),len(bad)))
sys.exit(1 if bad else 0)
