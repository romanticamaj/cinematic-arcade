"""Capture actual play, with HUD, after entering each room. Run the docs server on 8056."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image,ImageDraw
import sys,os
base=os.environ.get('ARCADE_URL','http://127.0.0.1:8056/')
out=Path('playproof')
out.mkdir(exist_ok=True)
ids='sunward drift starfall night-shift tideway echo prism bloom redline-orbit cloudline'.split()
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 views=[('desk',1260,780),('phone',390,844)]
 if os.environ.get('LANDSCAPE'):views=[('wide',844,390)]
 for mode,w,h in views:
  errors=[]
  if os.environ.get('DESKTOP') and mode=='phone':break
  page=b.new_page(viewport=dict(width=w,height=h),is_mobile=mode!='desk',has_touch=mode!='desk')
  page.on('pageerror',lambda e:errors.append(str(e)[:240]))
  page.on('console',lambda msg:errors.append(msg.text[:400]) if msg.type=='error' or 'GL_INVALID' in msg.text else None)
  for i,slug in enumerate(ids):
   if sys.argv[1:] and slug not in sys.argv[1:]:continue
   page.goto(base+('starfall.html' if slug=='starfall' else 'cabinet.html?game='+slug),timeout=60000)
   page.locator('#start').click(timeout=45000)
   if slug!='starfall':
    key='meshes' if slug in ['night-shift','redline-orbit','cloudline'] else 'terminal'
    page.wait_for_function("document.body.dataset."+key+"==='ready'",timeout=16000)
    expect(page.locator('#stats')).not_to_be_empty()
   if slug in ['cloudline','tideway','night-shift']:
    page.wait_for_function("document.body.dataset.silks==='ready'",timeout=16000)
   if slug=='bloom':
    for k in ['ArrowLeft','Space','ArrowRight','Space','Space','ArrowRight','ArrowRight','Space','ArrowLeft','Space']:page.keyboard.press(k)
   if slug in ('echo','prism'):page.keyboard.press('Space')
   page.wait_for_timeout(1900 if slug=='cloudline' else 950)
   if mode!='desk':
    expect(page.locator('canvas.inkpad')).to_be_visible()
    assert page.locator('canvas.inkpad').evaluate("pad=>!!pad.getContext('webgl2')"),slug
   assert page.evaluate(r'''!/[\p{Extended_Pictographic}\uFE0F]/u.test(document.body.innerText)'''),slug
   page.screenshot(path=out/(mode+'-'+slug+'.png'))
   assert not errors,(slug,errors)
   print(mode,slug,flush=True)
  page.close()
  tw,th,c=(408,254,3) if mode=='desk' else (199,432,5)
  if mode=='wide':tw,th,c=424,197,2
  sheet=Image.new('RGB',(tw*c,th*((len(ids)+c-1)//c)))
  for j,name in enumerate(ids):
   f=out/(mode+'-'+name+'.png')
   if f.exists():sheet.paste(Image.open(f).resize((tw-2,th-2),Image.Resampling.LANCZOS),(j%c*tw,j//c*th))
  sheet.save(out/(mode+'.png'))
 b.close()
