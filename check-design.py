from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 for name in sys.argv[1:]:
  mobile=name.endswith('-m')
  slug=name.removesuffix('-m')
  page=b.new_page(viewport=dict(width=390,height=844) if mobile else dict(width=1152,height=730),is_mobile=mobile,has_touch=mobile)
  page.set_default_timeout(8000)
  page.on('pageerror',lambda e:print('ERROR',str(e)[:300]))
  page.on('console',lambda m: print(m.type,m.text[:450]) if m.type=='error' else None)
  page.goto('http://127.0.0.1:8056/'+('' if slug=='home' else 'starfall.html' if slug=='starfall' else 'cabinet.html?game='+slug))
  page.wait_for_timeout(1200)
  if slug!='home':
   page.screenshot(path='ready-'+name+'.png')
   page.locator('#start').click()
   if slug in ('echo','prism'):page.keyboard.press('Space')
   page.wait_for_timeout(650)
  page.screenshot(path='v3-'+name+'.png')
  print(name,flush=True)
  page.close()
 b.close()
