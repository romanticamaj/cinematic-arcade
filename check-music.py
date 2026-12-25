"""End-to-end audio routing probe on built Pages. Never changes device volume."""
import json as _json
manifest=_json.load(open("docs/sfx/manifest.json",encoding="utf8"))
from soundtrack.probe import sync_playwright,probe,base,album,server,seconds
from pathlib import Path
import os
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport=dict(width=1210,height=855))
 page.add_init_script(probe)
 page.set_default_timeout(15000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'music.html',timeout=60000)
 page.locator('.track').first.wait_for()
 assert page.locator('.track').count()==13
 page.wait_for_function('cover.naturalWidth>0')
 for width,height in [(1210,855),(375,812),(844,390)]:
  page.set_viewport_size(dict(width=width,height=height))
  page.screenshot(path=f'playproof/audio/album-{width}.jpg',quality=80)
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
 for i,(key,track) in enumerate(album.items()):
  page.locator('.track').nth(i).click()
  page.wait_for_function('document.querySelector("audio").currentTime>0.06 && !document.querySelector("audio").paused')
  duration=page.locator('audio').evaluate('a=>a.duration')
  assert abs(duration-seconds(key))<.1,(key,duration)
  assert page.locator('#group').input_value()!=''
  print(key,round(duration,2),flush=True)
 page.locator('audio').evaluate('a=>a.pause()')
 for name in page.locator('option').all_text_contents():
  page.select_option('#group',label=name)
  for button in page.locator('.cue').all():
   button.evaluate('e=>e.click()')
   page.wait_for_timeout(40)
 own=sum(len([e for e in events if e in manifest['shared']]) for events in manifest['games'].values())
 assert page.evaluate('__cueLog.length')==98+own,(page.evaluate('__cueLog.length'),98+own,errors)
 assert not errors,errors
 print(98+own,'cues',flush=True)
 page.goto(base+'archive.html')
 page.wait_for_function("document.body.dataset.terminal==='ready'")
 page.evaluate("""()=>{for(const e of document.querySelectorAll('[role=tab]')){e.click();document.getElementById('listen').click()}}""")
 page.wait_for_function('songs.length>0')
 page.wait_for_timeout(450)
 assert page.evaluate('songs.length')==1
 page.locator('#listen').click()
 page.wait_for_timeout(700)
 assert page.evaluate('rms()')<.0001
 print('preview race OK',flush=True)
 if not os.getenv('ARCADE_URL'):
  page.goto(Path('Starfall.html').resolve().as_uri(),timeout=60000)
  page.locator('#start').click()
  page.wait_for_function('songs.length===1 && rms()>.01')
  print('Starfall offline OK',flush=True)
 assert not errors,errors
 browser.close()
server.shutdown()
print('PASS')
