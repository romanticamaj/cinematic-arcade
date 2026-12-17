"""Use the skimage test fixture and Chromium virtual camera. No physical camera."""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from pathlib import Path
from PIL import Image
from skimage import data
import os,sys
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
class Server(ThreadingHTTPServer):
 def handle_error(self,*args):pass
server=Server(('127.0.0.1',0),partial(Quiet,directory='docs'))
Thread(target=server.serve_forever,daemon=True).start()
base=os.getenv('ARCADE_URL','http://127.0.0.1:%s/'%server.server_port)
out=Path('playproof/portrait')
out.mkdir(parents=True,exist_ok=True)
sample=out/'subject.png'
Image.fromarray(data.astronaut()).save(sample)
cases=['redline-orbit','starfall','tideway','night-shift','echo','prism','cloudline','drift','sunward','bloom']
cases+=[s+'&classic' for s in ['echo','prism','drift','sunward','bloom']]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 for slug in sys.argv[1:] or cases:
  print(slug,flush=True)
  page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
  errors=[];requests=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:print(m.type,m.text[:160],flush=True) if m.type=='error' and 'INFO: Created TensorFlow' not in m.text else None)
  page.on('request',lambda r:requests.append((r.method,r.url)))
  page.set_default_timeout(20000)
  page.goto(Path('Starfall.html').resolve().as_uri() if slug=='offline' else base+('starfall.html' if slug=='starfall' else 'cabinet.html?game='+slug),timeout=60000)
  page.locator('#portrait').tap()
  assert not [url for _,url in requests if '/portrait/' in url]
  if slug=='redline-orbit':
   page.locator('#pc-camera').tap()
   page.wait_for_function("document.querySelector('#casting video').readyState>=2")
   page.evaluate("window.testStream=document.querySelector('#casting video').srcObject")
   page.locator('#pc-camera').tap()
   assert page.evaluate("testStream.getTracks().every(t=>t.readyState==='ended')")
   page.locator('#pc-close').tap()
   page.locator('#portrait').tap()
  if slug=='redline-orbit':
   blank=out/'blank.png'
   Image.new('RGB',(300,300),'white').save(blank)
   page.locator('#casting input').set_input_files(blank)
   page.wait_for_function("!document.querySelector('#pc-camera').disabled",timeout=80000)
   assert not page.locator('#pc-use').is_enabled()
  page.locator('#casting input').set_input_files(sample)
  page.wait_for_function("!document.querySelector('#pc-camera').disabled",timeout=80000)
  print(page.locator('#pc-status').text_content(),errors,flush=True)
  page.screenshot(path=out/(slug+'-preview.jpg'))
  assert page.locator('#pc-use').is_enabled(),slug
  assert page.locator('#casting canvas').evaluate("""c=>{
   const p=c.getContext('2d').getImageData(0,0,512,512).data
   let solid=0;for(let i=3;i<p.length;i+=4)if(p[i]>200)solid++
   return solid>10000&&solid<230000
  }""")
  assert page.locator('#pc-framing').is_visible()
  page.locator('#pc-framing button').last.tap()
  page.locator('#pc-framing button').first.tap()
  if slug in ('redline-orbit','starfall','night-shift','echo&classic'):page.locator('#pc-roles button').last.tap()
  page.locator('#pc-use').tap()
  page.locator('#start').tap()
  page.wait_for_timeout(520)
  page.screenshot(path=out/(slug+'.jpg'))
  assert not errors,errors
  page.locator('#photo-eye').tap()
  assert page.locator('#photo-eye').get_attribute('aria-pressed')=='false'
  page.locator('#photo-eye').tap()
  assert page.locator('#photo-eye').get_attribute('aria-pressed')=='true'
  page.locator('#pause').tap()
  page.locator('#portrait').tap()
  page.locator('#pc-roles button').first.evaluate('e=>e.click()')
  page.locator('#pc-use').tap()
  page.locator('#start').tap()
  page.set_viewport_size({'width':844,'height':390})
  page.wait_for_timeout(560)
  page.screenshot(path=out/(slug+'-hero.jpg'))
  page.locator('#pause').tap()
  page.locator('#portrait').tap()
  page.screenshot(path=out/(slug+'-edit.jpg'))
  page.locator('#pc-remove').tap()
  page.locator('#start').tap()
  assert not page.locator('#photo-eye').is_visible()
  assert not errors,errors
  assert all(m=='GET' and (u.startswith(base) or (slug=='offline' and u==Path('Starfall.html').resolve().as_uri()) or u.startswith(('blob:','data:'))) for m,u in requests)
  page.close()
 b.close()
server.shutdown()
print('PASS')
