from playwright.sync_api import sync_playwright
import sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8056/'
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport=dict(width=1440,height=900))
 page.set_default_timeout(11000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)[:180]))
 page.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
 page.goto(base.split('?')[0]+'archive.html')
 page.wait_for_function("document.body.dataset.terminal==='ready'")
 page.wait_for_timeout(1300)
 assert page.locator('#yearmark').inner_text()=='1986'
 if '127.0.0.1' in base:page.screenshot(path='bay-home.png')
 for y in [1972,1976,1978,1979,1980,1981,1986,1990,1991,2002,1986]:
  page.locator('#era-'+str(y)).click()
  page.wait_for_timeout(780)
  assert not errors,errors
  assert page.locator('#yearmark').inner_text()==str(y)
  assert page.locator('#fallback').is_hidden()
  if '127.0.0.1' in base:page.screenshot(path='bay-'+str(y)+'.png')
 for slug in ['echo','prism','drift','bloom','sunward']:
  page.goto(base+'cabinet.html?game='+slug+'&classic')
  page.locator('#start').click()
  page.wait_for_function("document.querySelector('#stats').textContent.length>0")
  assert not errors,errors
 print('10 hangar selections and 5 original editions passed',flush=True)
 page.goto(base+'cabinet.html?game=sunward')
 page.locator('#start').click()
 page.keyboard.down('ArrowRight')
 page.wait_for_function("document.querySelector('#cue').textContent.includes('磁軌')",timeout=32000)
 page.screenshot(path='high.png')
 page.keyboard.up('ArrowRight')
 page.keyboard.down('ArrowDown')
 page.wait_for_function("!document.querySelector('#cue').textContent.includes('磁軌')",timeout=11000)
 page.screenshot(path='drop.png')
 assert not errors,errors
 print('Wall ride and release passed',flush=True)
 b.close()
