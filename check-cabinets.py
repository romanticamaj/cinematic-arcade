import sys
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/'
cases=[
 ('1980','Night Shift','night-shift','Space','脈衝'),
 ('1991','Redline Orbit','redline-orbit','KeyL','閃身'),
 ('2002','Cloudline','cloudline','KeyD','左 · D')
]

with sync_playwright() as playwright:
 browser=playwright.chromium.launch(channel='chromium', args=['--enable-unsafe-swiftshader'])
 for mobile in [False,True]:
  page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768},has_touch=mobile,is_mobile=mobile)
  errors=[]
  page.on('pageerror',lambda error: errors.append(str(error)))
  page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' or 'Procedural model active' in msg.text else None)
  for era,title,slug,control,touch in cases:
   page.goto(base+'archive.html' if base.endswith('/') else base)
   page.locator('#era-'+era).click()
   expect(page.get_by_role('heading',name=title)).to_be_visible()
   page.locator('#era-play').click()
   expect(page.locator('#title')).to_have_text(title)
   page.locator('#showCast').click()
   page.wait_for_function("document.body.dataset.meshes === 'ready'")
   names=['MICA','VEX','TIDE','KILN','LYRA']
   start={'1980':0,'1991':2,'2002':4}[era]
   for i in range(5 if era=='1980' else 1):
    name=names[(start+i)%5]
    expect(page.locator('#callsign')).to_have_text(name)
    expect(page.locator('#identity')).to_contain_text(['鈴狐','紅眼蜂','藍隼','赤角','星羽'][names.index(name)])
    if mobile and era=='1980':
     page.screenshot(path='cast-'+name+'.png')
    page.locator('#nextCast').click()
   page.locator('#closeCast').click()
   expect(page.locator('#menu')).to_be_visible()
   page.locator('#start').click()
   expect(page.locator('#menu')).to_be_hidden()
   expect(page.locator('#stats')).not_to_be_empty()
   if mobile:
    button=page.locator('#controls').get_by_role('button',name=touch)
    button.tap()
   else:
    page.keyboard.press(control)
   if slug=='night-shift':
    expect(page.locator('#stats')).to_contain_text('7s')
   page.wait_for_function("document.body.dataset.meshes === 'ready'")
   page.screenshot(path=f'{slug}-{"touch" if mobile else "desktop"}.png')
   if mobile and slug!='cloudline':
    stick=page.locator('.stick, .cross')
    box=stick.bounding_box()
    stick.tap(position={'x':box['width']-8,'y':box['height']/2})
   page.mouse.move(170,310)
   page.mouse.down()
   page.mouse.move(240,330,steps=3)
   page.mouse.up()
   page.mouse.wheel(0,-100)
   page.mouse.dblclick(230,310)
   page.locator('#pause').click()
   expect(page.locator('#title')).to_have_text('遊戲暫停')
   page.locator('#start').click()
   expect(page.locator('#menu')).to_be_hidden()
   assert not errors,errors
   print(f'{title} {"touch" if mobile else "desktop"} passed',flush=True)
  page.close()

