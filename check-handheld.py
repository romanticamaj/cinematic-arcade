"""Check mobile rotation in place, including simultaneous thumb input and canvas proportions."""
from playwright.sync_api import sync_playwright
import sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8056/'
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 for slug in ['tideway','starfall','sunward','bloom','night-shift','echo','prism','drift','redline-orbit','cloudline']:
  page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True,device_scale_factor=2)
  page.set_default_timeout(9000)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+('starfall.html' if slug=='starfall' else 'cabinet.html?game='+slug))
  page.locator('#start').tap()
  cdp=page.context.new_cdp_session(page)
  def fingers(kind,points):
   cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))
  for w,h in [(390,844),(844,390),(360,720)]:
   page.set_viewport_size(dict(width=w,height=h))
   page.wait_for_timeout(340)
   page.screenshot(path=f'pad-{slug}-{w}.png')
   assert not errors,errors
   assert page.evaluate("""()=>{
     const canvas=document.querySelector('#field,#game')
     const r=canvas.getBoundingClientRect()
     return Math.abs(canvas.width/canvas.height-r.width/r.height)<.01 &&
       !document.querySelector('[data-held],#joystick[data-active]') &&
       [...document.querySelectorAll('#controls button,#touch-controls button,.cross,.stick,#joystick')].every(e=>{
         const b=e.getBoundingClientRect()
         return b.x>=0&&b.y>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1
       })
    }"""),(slug,w)
   if w==360:continue
   left=page.locator('.cross,.stick:not(:has(#joystick)),#joystick,.rhythm button').first.bounding_box()
   right=page.locator('#controls [data-letter=A],#touch-fire,.rhythm button:last-child').first.bounding_box()
   points=[(left['x']+left['width']*.83,left['y']+left['height']/2),(right['x']+right['width']/2,right['y']+right['height']/2)]
   fingers('Start',points)
   page.wait_for_timeout(70)
   assert page.locator('[data-held]').count()>0,(slug,w)
   if slug=='drift':
    points[0]=(left['x']+.8*left['width'],left['y']+.2*left['height'])
    fingers('Move',points)
    page.wait_for_timeout(70)
    assert page.locator('.stick span').evaluate('e=>e.style.transform.includes("-")')
    assert page.locator('[data-letter=A][data-held]').count()==1
   if page.locator('.cross').count():
    assert page.locator('[data-key=right][data-held]').count()==1
    points[0]=(left['x']+left['width']/2,left['y']+left['height']*.16)
    fingers('Move',points)
    page.wait_for_timeout(70)
    assert page.locator('[data-key=up][data-held]').count()==1
   if w==844:fingers('End',[])
   else:
    page.set_viewport_size(dict(width=844,height=390))
    page.wait_for_function('''()=>{
      const c=document.querySelector('#field,#game')
      return innerWidth>innerHeight && c.width>c.height
    }''',timeout=1800)
    assert not page.locator('[data-held],#joystick[data-active]').count(),slug
    fingers('End',[])
  print(slug,'passed',flush=True)
  page.close()
 browser.close()
