"""Capture the live WebGL frame of each game for the museum CRT."""
from playwright.sync_api import sync_playwright
import sys,os
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1080,'height':820})
 page.on('pageerror',lambda e:print('ERROR',e))
 page.on('console',lambda m:print(m.text[:220]) if m.type=='error' and '404' not in m.text else None)
 for slug in (sys.argv[1:] or ['echo','prism','starfall','drift','night-shift','tideway','sunward','bloom','redline-orbit','cloudline']):
  page.goto(os.getenv('ARCADE_URL','http://127.0.0.1:8056/')+('starfall.html' if slug=='starfall' else 'cabinet.html?game='+slug))
  page.locator('#start').click(timeout=10000)
  if slug!='starfall':
   key='meshes' if slug in ['night-shift','redline-orbit','cloudline'] else 'terminal'
   page.wait_for_function("document.body.dataset."+key+"==='ready'",timeout=9000)
  if slug in ['cloudline','tideway','night-shift']:
   page.wait_for_function("document.body.dataset.silks==='ready'",timeout=16000)
  if slug in ['echo','prism']:page.keyboard.press('Space')
  if slug=='bloom':
   for k in ['ArrowLeft','Space','ArrowRight','Space','Space','ArrowRight','ArrowRight','Space','ArrowLeft','Space']:page.keyboard.press(k)
  if slug=='tideway':page.keyboard.press('ArrowUp')
  if slug=='cloudline':page.wait_for_timeout(1800)
  page.wait_for_timeout(520)
  page.add_style_tag(content='header,#cue,#stats,#keys,#radar,.lesson,footer{display:none!important}')
  page.screenshot(type='jpeg',quality=92,path='arcade/'+slug+'.jpg')
  print(slug)
 b.close()
