"""Step actual WebGL games on a controlled animation clock for pose review."""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from pathlib import Path
from PIL import Image,ImageDraw
import os,sys
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='docs'))
Thread(target=server.serve_forever,daemon=True).start()
base=os.getenv('ARCADE_URL','http://127.0.0.1:%s/'%server.server_port)
cases={
 'echo':[(.12,'ArrowRight'),(.3,'x'),(.75,'Space'),(1.4,''),(1.65,'Space'),(2.1,'ArrowLeft')],
 'prism':[(.1,''),(.14,'Space'),(.21,'ArrowRight'),(.45,''),(.56,'x'),(.9,'Space')],
 'tideway':[(.1,''),(.17,'ArrowLeft'),(.4,''),(.55,'ArrowUp'),(.71,'Space'),(1.2,'')],
 'bloom':[(.15,'ArrowUp'),(.18,'Space'),(.31,''),(.48,''),(.56,''),(.77,'')],
 'drift':[(3,''),(3.6,''),(3.74,''),(4.02,''),(4.39,''),(5.1,'')],
 'starfall':[(.09,'t'),(.17,'b'),(.31,''),(.44,''),(.6,''),(.9,'')],
 'night-shift':[(.08,'ArrowDown'),(.13,'ShiftLeft'),(.24,''),(.32,''),(.43,''),(.65,'')],
 'sunward':[(.4,''),(.58,'Space'),(.9,'ArrowRight'),(1.43,''),(1.59,'ArrowDown'),(2.8,'')],
 'redline-orbit':[(.2,''),(.32,'j'),(.37,'j'),(.52,''),(.87,'k'),(1.19,'l')],
 'cloudline':[(2.99,''),(3.09,'d'),(3.53,''),(3.65,'f'),(4.06,''),(4.24,'j')]
}
out=Path('playproof')/os.getenv('ROUND','motion')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 for slug,steps in cases.items():
  if sys.argv[1:] and slug not in sys.argv[1:]:continue
  mobile=bool(os.getenv('PHONE'))
  w,h=(390,844) if mobile else (800,520)
  page=b.new_page(viewport=dict(width=w,height=h),has_touch=mobile,is_mobile=mobile)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text[:350]) if m.type=='error' else None)
  page.add_init_script("""let queue=new Map(),serial=0,ms=0
    window.requestAnimationFrame=cb=>{queue.set(++serial,cb);return serial}
    window.cancelAnimationFrame=id=>queue.delete(id)
    window.stepTo=target=>{
      while(ms<target-.001){
        ms=Math.min(target,ms+50)
        const jobs=Array.from(queue.values());queue.clear()
        jobs.forEach(job=>job(window.begin+ms))
      }
    }""")
  page.goto(base+('starfall.html' if slug=='starfall' else 'cabinet.html?game='+slug),timeout=65000)
  key={'night-shift':'silks','tideway':'silks','cloudline':'silks','redline-orbit':'meshes'}.get(slug,'terminal')
  if slug!='starfall':page.wait_for_function("document.body.dataset."+key+"==='ready'",polling=70)
  page.wait_for_timeout(350)
  page.evaluate("document.getElementById('start').click();window.begin=performance.now()")
  tw,th=(195,422) if mobile else (400,260)
  sheet=Image.new('RGB',(tw*3,th*2))
  if slug=='starfall':page.keyboard.down('t')
  last=''
  for i,(time,key) in enumerate(steps):
   if last!=key:
    if last and last!='t':page.keyboard.up(last)
    if key:page.keyboard.down(key)
   last=key
   page.evaluate('t=>stepTo(t)',time*1000)
   path=out/(slug+str(i)+'.png')
   page.screenshot(path=path)
   shot=Image.open(path).resize((tw,th),Image.Resampling.LANCZOS)
   ImageDraw.Draw(shot).text((8,th-18),f'{time:.2f}s {key}',fill='white',stroke_width=2,stroke_fill='black')
   sheet.paste(shot,(tw*(i%3),th*(i//3)))
   assert not errors,errors
  sheet.save(out/(slug+'.jpg'),quality=95)
  print(slug,page.locator('#stats,#points').first.text_content(),flush=True)
  page.close()
 b.close()
server.shutdown()
