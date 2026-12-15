from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium')
 for mobile in [False,True]:
  page=b.new_page(viewport=dict(width=390,height=844) if mobile else dict(width=1366,height=768),has_touch=mobile)
  errors=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.on("console",lambda m:errors.append(m.text[:500]) if m.type=="error" else None)
  page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
  page.goto(Path("Starfall.html").resolve().as_uri() if mobile else "http://127.0.0.1:4173")
  page.wait_for_timeout(1100)
  page.screenshot(path='mobile-flight.png' if mobile else 'meridian.png')
  if mobile:
   page.locator("#start").tap()
   assert page.locator("#joystick").is_visible()
   page.locator("#pause").tap()
   assert page.locator("h1").inner_text()=="PAUSED"
   page.locator("#start").tap()
   page.locator("#view").tap()
   assert page.locator("#seat").is_hidden()
  else:
   page.keyboard.down('Space')
   page.wait_for_function("document.querySelector('#points').textContent!=='000000'",timeout=10000)
   page.keyboard.up('Space')
   page.screenshot(path='run.png')
   page.keyboard.press('h')
   assert page.locator('dialog').is_visible()
   page.keyboard.press('Escape')
   page.wait_for_selector("main",state="hidden")
   page.keyboard.press('v')
   page.keyboard.down('t')
   page.keyboard.down('Space')
   page.wait_for_function("Number(document.querySelector('#points').textContent)>=350",timeout=10000)
   page.keyboard.up('Space')
   page.keyboard.up('t')
   page.keyboard.down('Shift')
   page.wait_for_timeout(720)
   page.screenshot(path='boost.png')
   page.wait_for_function("Number(document.querySelector('#points').textContent)>=350",timeout=10000)
   page.keyboard.up('Shift')
   page.keyboard.press('b')
   page.keyboard.press('p')
   assert page.locator("h1").inner_text()=="PAUSED"
   page.keyboard.press('p')
   page.keyboard.press('m')
   assert page.locator("#sound").get_attribute("aria-label")=="Unmute sound"
   page.reload()
   assert int(page.locator('#best').inner_text())>=350
  assert not errors,errors
  print('passed',page.url)
  page.close()


