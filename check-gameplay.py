"""Play the published UI in Chromium. Set ARCADE_URL to test a Pages deploy."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import os, sys, json

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

base=os.getenv('ARCADE_URL')
if not base:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='docs'))
    Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%s/'%server.server_port
out=Path('playproof')/os.getenv('ROUND','feel')
out.mkdir(parents=True,exist_ok=True)
ids=sys.argv[1:] or 'sunward starfall redline-orbit night-shift tideway echo prism drift bloom cloudline'.split()
sizes=[(1440,900),(844,390),(568,320),(320,568),(360,640),(390,844)]
issues=[]
def check(value,*detail):
    if not value:
        issues.append((slug,w,h,*detail))
        print('FAIL',issues[-1],flush=True)
def capture(label):
    if os.getenv('SHOTS'):
        page.screenshot(path=out/f'{slug}-{w}-{label}.png')

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
    for slug in ids:
        page=browser.new_page(has_touch=True,is_mobile=True,viewport=dict(width=390,height=844))
        page.set_default_timeout(45000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)[:190]))
        page.add_init_script("""let frames=new Map(),seq=0,ms=0
            window.requestAnimationFrame=fn=>{frames.set(++seq,fn);return seq}
            window.cancelAnimationFrame=k=>frames.delete(k)
            window.advance=(n=1)=>{
                for(let i=0;i<n;i++){
                    ms=Math.max(ms,performance.now())+35
                    const work=Array.from(frames.values());frames.clear()
                    for(let fn of work)fn(ms)
                }
            }
            window.shown=el=>{
                if(!el||el.hidden)return false
                const b=el.getBoundingClientRect()
                return b.width>1&&b.height>1&&b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
            }
            window.overlap=(a,b)=>{
                if(!a||!b)return false
                const x=a.getBoundingClientRect(),y=b.getBoundingClientRect()
                return x.width>0&&y.width>0&&x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top
            }""")
        flight=slug=='starfall'
        page.goto(base+('starfall.html' if flight else 'cabinet.html?game='+slug),timeout=90000)
        page.wait_for_function("!document.querySelector('#start').disabled",polling=100)
        page.evaluate('document.fonts.ready')
        def tap(sel):
            status=page.locator(sel).evaluate('el=>shown(el)')
            check(status,'not reachable',sel)
            if status:
                b=page.locator(sel).bounding_box()
                page.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
            else: page.locator(sel).evaluate('el=>el.click()')
        def check_ink():
            # Inspect the drawing buffer before the browser composites the new frame.
            data=page.evaluate("""async()=>{
              const c=document.querySelector('canvas.inkpad')
              if(!c)return ['ink layer missing']
              const r=c.getBoundingClientRect(),gl=c.getContext('webgl2'),pixel=new Uint8Array(4)
              const failures=[]
              if(Math.abs(c.width/r.width-c.height/r.height)>.025)failures.push('aspect')
              c.parentNode.style.setProperty('--qa',String(innerWidth))
              await Promise.resolve()
              advance()
              for(const el of c.parentNode.querySelectorAll('button,#joystick,.stick span:not(.stick-label)')){
                const b=el.getBoundingClientRect()
                if(!b.width)continue
                const x=Math.floor((b.x+b.width/2-r.x)*c.width/r.width)
                const y=Math.floor((r.bottom-b.y-b.height/2)*c.height/r.height)
                gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
                if(pixel[3]<135)failures.push([el.id||el.dataset.key||el.className,x,y,pixel[3]])
              }
              return failures
            }""")
            check(not data,'ink',data)
        def size(w,h):
            page.set_viewport_size(dict(width=w,height=h))
            page.wait_for_timeout(110)
            page.evaluate('advance()')
        check(page.locator('#playtest').get_attribute('href')=='playtest.html#'+slug,'manual URL')
        for w,h in sizes:
            size(w,h)
            capture('menu')
            check(page.evaluate('menu.scrollWidth<=menu.clientWidth+1'),'menu overflow')
            check(page.evaluate("[...document.querySelectorAll('.pace button,#start,#portrait')].every(shown)"),'start or options blocked')
        for mode in ['expert','arcade','practice']:
            tap('[data-mode="'+mode+'"]')
            check(page.locator('.pace [aria-pressed=true]').get_attribute('data-mode')==mode,'wrong mode',mode)
        tap('#start')
        page.evaluate('advance(2)')
        if slug in ['echo','prism','sunward','starfall']:
            key='#touch-lock' if flight else '[data-key=action]'
            check(page.locator(key).evaluate("el=>el.hasAttribute('data-guide')"),'practice prompt missing')
        if flight:tap('#touch-lock')
        tap('#pause')
        check(page.locator('#menu').get_attribute('data-phase')=='pause','pause')
        check(not page.locator('.pace').is_visible(),'mode change while paused')
        check(page.locator('[data-guide]').count()==0,'coach stayed after pause')
        check('練習' in page.locator('#description').text_content(),'wrong active mode')
        tap('#endRun')
        check(page.locator('#endRun').text_content()=='確認結束','single tap exit')
        tap('#start')
        page.evaluate('advance()')
        if flight:check(page.locator('#touch-lock').get_attribute('aria-pressed')=='true','lost lock')
        for w,h in sizes:
            size(w,h)
            check(page.locator('#menu').is_hidden(),'unexpected pause')
            check(page.evaluate("Math.abs(visualViewport.scale-1)<.01&&Math.abs(visualViewport.width-innerWidth)<2"),'unintended zoom')
            check(page.evaluate("""()=>{
              const c=document.querySelector('#field,#game'),r=c.getBoundingClientRect()
              return Math.abs(c.width/c.height-r.width/r.height)<.012
            }"""),'distorted canvas')
            for name in (['#view','#pause','#sound'] if flight else ['#wide','#pause','#mute']):
                check(page.locator(name).evaluate('el=>shown(el)'),name)
            issuesUI=page.evaluate("""()=>{
              const stats=document.querySelector('#stats,.flight-stats')
              const panels=[...document.querySelectorAll('header a,header button,#cue,#radar')]
              return panels.filter(p=>overlap(p,stats)).map(p=>p.id||p.tagName)
            }""")
            check(not issuesUI,'overlap',issuesUI)
            check_ink()
            capture('play')
        switch='#view' if flight else '#wide'
        tap(switch)
        page.evaluate('advance(4)')
        check(page.locator(switch).text_content()==('座艙' if flight else '標準'),'camera switch')
        capture('alternate')
        page.keyboard.press('v' if flight else 'c')
        page.evaluate('advance(2)')
        check(page.locator(switch).text_content()==('追尾' if flight else '廣角'),'keyboard camera reset')
        tap('#pause')
        check(page.locator('#endRun').text_content()=='結束本局','confirmation not cancelled')
        for w,h in sizes:
            size(w,h)
            capture('pause')
            check(page.evaluate("['#start','#endRun'].every(s=>shown(document.querySelector(s)))"),'pause actions unreachable')
        tap('#endRun')
        page.wait_for_timeout(340)
        tap('#endRun')
        check(page.locator('#menu').get_attribute('data-phase')=='ready','return to difficulty')
        check(page.locator('.pace').is_visible(),'difficulty not restored')
        tap('[data-mode="expert"]')
        tap('#start')
        page.evaluate('advance(3)')
        check(page.locator('[data-guide]').count()==0,'expert hint')
        tap('#pause')
        check('挑戰' in page.locator('#description').text_content(),'failed to change mode')
        tap('#start')
        # Verify consequences through the public HUD, after switching mode and resuming.
        # Do not access or modify private game state.
        def pad(key):
            tap('[data-key="'+key+'"]')
        def stats():
            return page.locator('#stats').get_attribute('data-value') or ''
        def cue():
            return page.locator('#cue').text_content()
        def play(frames=1):
            page.evaluate('n=>advance(n)',frames)
        # Check immediately after resume, before advancing the first simulated frame.
        check(page.evaluate('''()=>{
            const c=document.querySelector('#field,#game')
            return Math.abs(c.width/c.height-c.clientWidth/c.clientHeight)<.012
        }'''),'first frame dimensions after resume')
        play()
        if slug=='sunward':
            pad('action')
            play()
            page.keyboard.press('Space')
            play()
            check('電量 40' in stats() and cue()=='加速中','boost cost or cooldown',stats(),cue())
        elif slug=='echo':
            pad('action')
            play(2)
            check(page.locator('[data-key="action"]').text_content()=='慢放','serve did not launch')
            page.keyboard.press('Space')
            play()
            check('回程' in cue() and '慢放 1' in stats(),'wasted charge',stats(),cue())
        elif slug=='prism':
            pad('action')
            play(8)
            page.keyboard.press('Space')
            play()
            check('外環 1/8' in stats(),'shell and core',stats())
        elif slug=='bloom':
            pad('up')
            pad('action')
            play(3)
            check('萌芽 3/24' in stats(),'vertical clear',stats())
            page.keyboard.press('ArrowDown')
            page.keyboard.press('ArrowRight')
            page.keyboard.press('Space')
            play(2)
            check('萌芽 6/24' in stats() and '雙環' in cue(),'cross-ring bonus',stats(),cue())
        elif slug=='night-shift':
            # Expert floors keep their cores far from the lift, so the wall-then-turn case uses the arcade floor.
            tap('#pause')
            tap('#endRun')
            page.wait_for_timeout(340)
            tap('#endRun')
            tap('[data-mode="arcade"]')
            tap('#start')
            page.evaluate('advance(3)')
            pad('left')
            play()
            pad('right')
            play(24)
            page.keyboard.press('ArrowRight')
            play(24)
            # The first core on 1F sits two cells to the right of the start.
            check('核心 1/7' in stats(),'missed turn after wall',stats())
        elif slug=='tideway':
            pad('down')
            play()
            check('邊界' in cue(),'boundary hint',cue())
            pad('action')
            play()
            check('凝時 7s' in stats(),'freeze did not start',stats())
        elif slug=='redline-orbit':
            for i in range(42):
                if cue()=='現在閃身':break
                play()
            check(cue()=='現在閃身','heavy attack timing',cue())
            pad('dodge')
            play(8)
            check('能量 1/2' in stats() and '你 100%' in stats(),'dodge result',stats())
            page.keyboard.down('j')
            play(8)
            page.keyboard.up('j')
            check('對手 100%' not in stats(),'no counter damage',stats())
        elif slug=='drift':
            check('右上' in cue(),'first ore bearing',cue())
            page.keyboard.down('ArrowUp')
            play(16)
            page.keyboard.up('ArrowUp')
            check('右上' not in cue() and '船體 5' in stats(),'climb or collision',stats(),cue())
        elif slug=='cloudline':
            check('命中 0/210' in stats(),'expert chart threshold',stats())
            pad('lane0')
            play(2)
            check('命中' in stats() and page.locator('#menu').is_hidden(),'first tap interrupted rhythm')
        elif flight:
            tap('#touch-lock')
            check(page.locator('#touch-lock').get_attribute('aria-pressed')=='true','tracking on fresh flight')
            page.keyboard.down('Space')
            play(24)
            page.keyboard.up('Space')
            check(int(page.locator('#points').text_content())>0,'tracking and fire failed')
        # Sample a real rendered frame before the browser discards its drawing buffer.
        pixels=page.evaluate('''()=>{
            advance()
            const c=document.querySelector('#field,#game')
            const gl=c.getContext('webgl2')
            if(!gl||gl.isContextLost())return 0
            const data=new Uint8Array(96*96*4)
            gl.readPixels((c.width-96)>>1,(c.height-96)>>1,96,96,gl.RGBA,gl.UNSIGNED_BYTE,data)
            return new Set(new Uint32Array(data.buffer)).size
        }''')
        check(pixels>16,'empty scene after restart',pixels)
        capture('outcome')
        check(not errors,errors)
        page.close()
        print(slug,'checked',flush=True)
    browser.close()
(out/'layout.json').write_text(json.dumps(issues,ensure_ascii=False,indent=2),encoding='utf8')
if issues:raise SystemExit(f'{len(issues)} issues')
print(len(ids)*len(sizes),'layouts OK')
