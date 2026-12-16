from playwright.sync_api import sync_playwright,expect
import sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8056/'
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 t=b.new_page(has_touch=True)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)[:170]))
 for id in 'sunward starfall night-shift tideway prism redline-orbit echo drift cloudline bloom'.split():
  t.goto(base+('starfall.html' if id=='starfall' else 'cabinet.html?game='+id),timeout=60000)
  expect(t.locator('#start')).to_be_enabled(timeout=45000)
  t.evaluate("document.fonts.ready")
  for w,h in [(1440,900),(390,844),(844,390),(360,640)]:
   t.set_viewport_size(dict(width=w,height=h))
   t.wait_for_timeout(130)
   if '127.0.0.1' in base and id in ['sunward','starfall','night-shift','redline-orbit']:
    t.screenshot(path=f'entry-{id}-{w}.png')
   box=t.locator('#start').bounding_box()
   assert box['y']+box['height']<=h and t.evaluate('menu.scrollWidth<=menu.clientWidth'),(id,w,box)
  t.locator('summary').tap()
  expect(t.locator('#guide')).to_be_visible()
  t.locator('#start').tap()
  expect(t.locator('#menu')).to_be_hidden()
  t.locator('#pause').tap()
  expect(t.locator('#title')).to_have_text('遊戲暫停')
  t.locator('#start').tap()
  expect(t.locator('#menu')).to_be_hidden()
  assert not errors,errors
  print(id,'OK',flush=True)
 for h in ['history','passport','sunward']:
  t.goto(base+'archive.html#'+h)
  t.wait_for_timeout(900)
  if '127.0.0.1' in base:t.screenshot(path='museum-'+h+'.png')
  if h=='passport':expect(t.locator('dialog')).to_be_visible()
  assert not errors,errors
 print('Museum OK',flush=True)
 b.close()
