"""End-to-end audio routing probe on built Pages. Never changes device volume."""
from soundtrack.probe import sync_playwright,probe,base,album,aliases,server
import sys
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 for key,track in album.items():
  if key=='coast' or sys.argv[1:] and key not in sys.argv[1:]:continue
  print(key,flush=True)
  slug=aliases.get(key,key)
  page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
  page.add_init_script(probe)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(18000)
  url='starfall.html' if key=='starfall' else 'cabinet.html?game='+slug
  page.goto(base+url,timeout=75000)
  page.locator('#start').tap()
  page.wait_for_function('songs.length===1')
  song=page.evaluate('songs[0]')
  assert abs(song['duration']-3840/track[1])<.055,song
  assert song['loop']==(key!='rhythm'),song
  if key=='rhythm':
   assert abs(song['t']-song['offset']-page.evaluate('shots[0].t')-3)<.06,song
  page.wait_for_timeout(3800 if key=='rhythm' else 2060)
  page.wait_for_function('rms()>.012')
  loud=page.evaluate('rms()')
  if key=='sunward':
   page.keyboard.press('x')
   page.wait_for_function('songs.length===2')
   assert abs(page.evaluate('songs[1].duration')-3840/132)<.055
   page.keyboard.press('x')
   page.wait_for_function('songs.length===3')
  mute='#sound' if key=='starfall' else '#mute'
  page.locator(mute).evaluate('e=>e.click()')
  page.wait_for_timeout(580)
  assert page.evaluate('rms()')<.0001,(slug,'mute')
  page.locator(mute).evaluate('e=>e.click()')
  page.wait_for_function('rms()>.01')
  page.keyboard.press('p')
  page.wait_for_timeout(700)
  assert page.evaluate('rms()')<.0001,(slug,'pause')
  length=page.evaluate('songs.length')
  page.keyboard.press('p')
  page.wait_for_function('songs.length>'+str(length))
  assert page.evaluate('songs.at(-1).offset')>0
  page.wait_for_function('rms()>.01')
  assert not errors,errors
  print('RMS',round(loud,4),'duration',round(song['duration'],3),'mute pause resume OK',flush=True)
  page.close()
 browser.close()
server.shutdown()
print('PASS')
