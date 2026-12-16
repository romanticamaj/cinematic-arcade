"""Mobile foreground blur, repeated touch, explicit pause and backgrounding."""
from playwright.sync_api import sync_playwright,expect
import sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8056/'
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 for slug in 'sunward starfall tideway echo prism drift bloom night-shift redline-orbit cloudline'.split():
  t=b.new_page(is_mobile=True,has_touch=True,viewport=dict(width=390,height=844))
  errors=[]
  t.on('pageerror',lambda e: errors.append(str(e)))
  t.goto(base+('starfall.html' if slug=='starfall' else 'cabinet.html?game='+slug),timeout=60000)
  t.locator('#start').tap(timeout=45000)
  menu=t.locator('#menu')
  key=t.locator('[data-letter=A],#touch-fire,.rhythm button').first
  cdp=t.context.new_cdp_session(t)
  def touch(kind,points):
   cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=points))
  def center(e,i):
   r=e.bounding_box()
   return dict(x=r['x']+r['width']*.72,y=r['y']+r['height']*.5,id=i)
  for _ in range(4):
   key.tap()
   t.evaluate("window.dispatchEvent(new Event('blur'))")
   expect(menu).to_be_hidden(timeout=1200)
  left=t.locator('.cross,.stick:not(:has(#joystick)),#joystick,.rhythm button:last-child').first
  points=[center(left,1),center(key,2)]
  touch('Start',points)
  t.wait_for_timeout(550)
  assert t.evaluate("document.visibilityState==='visible'")
  t.evaluate("window.dispatchEvent(new Event('blur'))")
  expect(menu).to_be_hidden()
  assert key.get_attribute('data-held') is not None,slug
  assert key.evaluate("e=>!e.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))")
  touch('Cancel',[])
  assert not t.locator('[data-held],#joystick[data-active]').count()
  expect(menu).to_be_hidden()
  t.locator('#pause').tap()
  expect(t.locator('#title')).to_have_text('遊戲暫停')
  t.locator('#start').tap()
  expect(menu).to_be_hidden()
  if slug in ('sunward','starfall'):
   touch('Start',points)
   t.evaluate("""()=>{
     Object.defineProperty(document,'hidden',{configurable:true,value:true})
     document.dispatchEvent(new Event('visibilitychange'))
     delete document.hidden
   }""")
   expect(t.locator('#title')).to_have_text('遊戲暫停')
   touch('Cancel',[])
   t.locator('#start').tap()
   assert not t.locator('[data-held],#joystick[data-active]').count()
   t.evaluate("window.dispatchEvent(new Event('pagehide'))")
   expect(t.locator('#title')).to_have_text('遊戲暫停')
  assert not errors,errors
  print(slug,'touch OK',flush=True)
  t.close()
 for path in ('cabinet.html?game=sunward','starfall.html'):
  t=b.new_page()
  t.goto(base+path,timeout=60000)
  t.locator('#start').click(timeout=45000)
  t.evaluate("window.dispatchEvent(new Event('blur'))")
  expect(t.locator('#title')).to_have_text('遊戲暫停')
  print(path,'desktop blur OK',flush=True)
  t.close()
 b.close()
