"""Probe the built game pages. Observe input slots without modifying the bundle."""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from pathlib import Path
import os,sys,json,subprocess
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='docs'))
Thread(target=server.serve_forever,daemon=True).start()
base=os.getenv('ARCADE_URL','http://127.0.0.1:%s/'%server.server_port)
subprocess.run(['node','formal/check.mjs','--manifest'],check=True)
matrix=json.loads(Path('playproof/tlc/current/buttons.json').read_text())
count=0
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 for slug,inputs in matrix.items():
  if sys.argv[1:] and slug not in sys.argv[1:]:continue
  flight=slug=='starfall'
  page=b.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(12000)
  page.add_init_script("""let queue=new Map(),serial=0
    window.requestAnimationFrame=cb=>{queue.set(++serial,cb);return serial}
    window.cancelAnimationFrame=id=>queue.delete(id)
    window.tick=()=>{
      const jobs=Array.from(queue.values());queue.clear()
      window.ms+=50;jobs.forEach(job=>job(window.ms))
    }
    window.taps=[]
    const set=Map.prototype.set
    Map.prototype.set=function(k,v){
      if(v?.state==='held'&&typeof v.left==='number')taps.push(v)
      return set.call(this,k,v)
    }""")
  print(slug,flush=True)
  page.goto(base+('starfall.html' if flight else 'cabinet.html?game='+slug),timeout=65000)
  page.wait_for_function("!document.querySelector('#start').disabled",polling=80)
  def tap(selector):
   point=page.locator(selector).evaluate("""e=>{
     const r=e.getBoundingClientRect(), x=r.x+r.width/2,y=r.y+r.height/2
     if(!e.contains(document.elementFromPoint(x,y)))return null
     return [x,y]
   }""")
   assert point,(slug,selector,'obscured')
   page.touchscreen.tap(*point)
  def phase():
   return page.locator('#menu').get_attribute('data-phase')
  assert phase()=='ready'
  if not flight:
   tap('#showCast')
   first=page.locator('#callsign').text_content()
   tap('#nextCast')
   assert first!=page.locator('#callsign').text_content()
   tap('#prevCast')
   assert first==page.locator('#callsign').text_content()
   tap('#closeCast')
  tap('#start')
  assert phase()=='play'
  page.evaluate('window.ms=performance.now();tick()')
  def check(key):
   global count
   events=page.evaluate('taps.map(v=>[v.key,v.state])')
   assert events==[[key,'tap']],(slug,key,events)
   page.evaluate('tick();tick()')
   assert page.evaluate("taps.pop().state")== 'idle',(slug,key)
   assert not errors,errors
   count+=1
  for code,key in inputs['keyboard'].items():
   page.keyboard.press(code)
   check(key)
  for key in inputs['extraStick']:
   rect=page.locator('.stick').bounding_box()
   page.touchscreen.tap(rect['x']+rect['width']*.5,rect['y']+rect['height']*(.2 if key=='up' else .8))
   check(key)
  for key in inputs['touch']:
   if flight and key=='lock':
    for value in ['true','false']:
     tap('#touch-lock')
     assert page.locator('#touch-lock').get_attribute('aria-pressed')==value
    count+=1
   elif page.locator('[data-key="'+key+'"],[data-action="'+key+'"]').count():
    tap('[data-key="'+key+'"],[data-action="'+key+'"]')
    check(key)
   else:
    selector='#joystick' if flight else '.stick'
    rect=page.locator(selector).bounding_box()
    dx,dy={'up':(0,-1),'left':(-1,0),'down':(0,1),'right':(1,0)}[key]
    point=[rect['x']+rect['width']*(.5+.3*dx),rect['y']+rect['height']*(.5+.3*dy)]
    if flight:
     cdp=page.context.new_cdp_session(page)
     cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=point[0],y=point[1])]))
     x,y=page.locator(selector).evaluate("e=>['x','y'].map(k=>parseFloat(e.style.getPropertyValue('--stick-'+k)))")
     assert x*dx+y*dy>0,(key,x,y)
     cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
     count+=1
    else:
     page.touchscreen.tap(*point)
     check(key)
  if slug=='bloom':
   page.keyboard.press('KeyA')
   page.keyboard.press('KeyA')
   assert page.evaluate("taps.length===2"),'consecutive key presses must re-arm'
   page.evaluate('tick();tick();taps.length=0')
  assert phase()=='play'
  tap('#pause')
  assert phase()=='pause'
  page.keyboard.press('ArrowLeft')
  assert page.evaluate('taps.length')==0
  tap('#start')
  assert phase()=='play'
  for selector in (['#sound','#view'] if flight else ['#mute']):
   button=page.locator(selector)
   if button.is_visible():
    before=button.text_content()
    tap(selector)
    assert before!=button.text_content(),selector
  if flight and page.locator('#help').is_visible():
   tap('#help')
   assert phase()=='pause'
   tap('#close')
   page.wait_for_function("document.querySelector('#menu').dataset.phase==='play'",polling=50)
  assert not errors,errors
  page.close()
 b.close()
server.shutdown()
print('OK',count)
