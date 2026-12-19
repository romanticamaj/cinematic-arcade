from playwright.sync_api import sync_playwright,expect
import sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8056/'
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chromium')
 page=browser.new_page(reduced_motion='reduce')
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base)
 expect(page.locator('main section')).to_have_count(10)
 page.evaluate('document.fonts.ready')
 for w,h in [(1440,900),(390,844),(844,390),(360,640),(768,1024)]:
  page.set_viewport_size(dict(width=w,height=h))
  for i in range(10):
   el=page.locator('section').nth(i)
   el.evaluate("e=>e.scrollIntoView({behavior:'instant'})")
   el.locator('img.art').evaluate("e=>e.decode()")
   el.locator('.origin img').evaluate("e=>e.decode()")
   assert el.locator('.origin').get_attribute('href')=='archive.html#'+el.get_attribute('id')+'-history'
   if '127.0.0.1' in base and i in [0,2,4,8]:
    page.screenshot(path=f'print-{w}-{i}.png')
   box=el.locator('.play').bounding_box()
   assert box['y']+box['height']<=h,(w,i,box)
   assert el.evaluate("s=>s.scrollWidth<=s.clientWidth && s.querySelector('.name').getBoundingClientRect().right<=innerWidth")
  print(w,'10 plates OK',flush=True)
 page.locator('#open').click()
 page.locator('nav a').nth(3).click()
 expect(page.locator('#night-shift .play')).to_be_in_viewport()
 for link in page.locator('.play').all():
  r=page.request.get(base+link.get_attribute('href'),timeout=50000)
  assert r.ok and 'id="start"' in r.text()
 page.locator('#night-shift .play').click()
 expect(page.locator('#start')).to_be_enabled(timeout=45000)
 assert not errors,errors
 print('All links and directory OK',flush=True)
 browser.close()
