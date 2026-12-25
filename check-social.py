"""Medals, share card, challenge links, daily exhibit, trophy room and handheld settings in Chromium.
Set ARCADE_URL to test a Pages deploy. SHOTS=1 keeps screenshots under playproof/social."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
import os, sys, re, json

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

base=os.getenv('ARCADE_URL')
if not base:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='docs'))
    Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%s/'%server.server_port
out=Path('playproof')/'social'
out.mkdir(parents=True,exist_ok=True)
ids=sys.argv[1:] or 'echo starfall night-shift cloudline'.split()
issues=[];passed=0
def check(value,*detail):
    global passed
    if value: passed+=1
    else:
        issues.append(detail);print('FAIL',detail,flush=True)
CLOCK="""let frames=new Map(),seq=0,ms=0
window.requestAnimationFrame=fn=>{frames.set(++seq,fn);return seq}
window.cancelAnimationFrame=k=>frames.delete(k)
window.advance=(n=1,step=35)=>{for(let i=0;i<n;i++){ms=Math.max(ms,performance.now())+step;const work=[...frames.values()];frames.clear();for(const fn of work)fn(ms)}}
window.shown=el=>{if(!el||el.hidden)return false;const b=el.getBoundingClientRect();return b.width>1&&b.height>1&&b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1}
// Record what the page asks the device to do.
window.buzzed=[];navigator.vibrate=p=>{buzzed.push(p);return true}
window.sharedPayload=null"""
EMOJI=re.compile('[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u2B50\u2B06\u2705]')
def url_for(slug,extra=''):
    return base+('starfall.html'+('?'+extra if extra else '') if slug=='starfall' else 'cabinet.html?game='+slug+('&'+extra if extra else ''))
def open_page(browser,slug,extra='',mobile=False,w=1280,h=800,storage=None):
    ctx=browser.new_context(has_touch=mobile,is_mobile=mobile,viewport=dict(width=w,height=h),storage_state=storage,accept_downloads=True,permissions=['clipboard-read','clipboard-write'])
    page=ctx.new_page()
    page.set_default_timeout(45000)
    page.errors=[]
    page.on('pageerror',lambda e:page.errors.append(str(e)[:200]))
    page.add_init_script(CLOCK)
    page.goto(url_for(slug,extra),timeout=90000)
    page.wait_for_function("!document.querySelector('#start').disabled",polling=100)
    return ctx,page
def finish(page,limit=2600,serve=False,rhythm=False):
    """Start a run and leave the controls alone until the game ends by itself.
    Echo waits for a serve for as long as the player likes, so it gets the serve and nothing else."""
    page.evaluate("document.querySelector('#start').click()")
    for _ in range(limit//40):
        if serve:page.keyboard.press('Space')
        # Cloudline follows the audio clock, which the frame stub cannot fast-forward.
        if rhythm:page.wait_for_timeout(1500)
        if page.evaluate("advance(40,95);document.querySelector('#menu').dataset.phase")=='over':return True
    return False
def shot(page,name):
    if os.getenv('SHOTS'):page.screenshot(path=out/(name+'.png'))

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
    for slug in ids:
        ctx,page=open_page(browser,slug)
        tag=lambda *d:(slug,)+d
        # Ready screen
        check(page.locator('#laurel .medal').count()==3,*tag('three medal slots'))
        note=page.locator('#laurelNote').inner_text()
        check('下一枚 銅章' in note and re.search(r'\d',note),*tag('next medal goal',note))
        check(page.locator('#share').is_hidden(),*tag('share hidden before a result'))
        check(page.locator('#rival').is_hidden(),*tag('no banner without a challenge'))
        notes={}
        for mode in ['practice','expert','arcade']:
            page.evaluate("m=>document.querySelector('.pace [data-mode=\"'+m+'\"]').click()",mode)
            page.wait_for_timeout(30)
            notes[mode]=page.locator('#laurelNote').inner_text()
        check(len(set(notes.values()))==3,*tag('goal follows the difficulty',notes))
        page.evaluate("document.querySelector('#notes').open=true")
        check(page.locator('#feats li').count()==5,*tag('five feats listed',page.locator('#feats li').count()))
        check(page.locator('#featHead').inner_text().startswith('成就 0 / 5'),*tag('feat count'))
        check(page.locator('#trophies').get_attribute('href')=='trophies.html#'+slug,*tag('trophy link'))
        shot(page,slug+'-ready')
        # Finish one run with no input
        ended=finish(page,serve=slug=='echo',rhythm=slug=='cloudline')
        check(ended,*tag('idle run ends'))
        check(not page.errors,*tag('page errors',page.errors))
        if ended:
            check(page.locator('#share').is_visible(),*tag('share offered on the result'))
            record=page.evaluate("s=>JSON.parse(localStorage.getItem('arcade.merit.'+s))",slug)
            check(record and record['plays']==1,*tag('run recorded',record))
            shot(page,slug+'-over')
            page.locator('#share').click()
            page.wait_for_function("document.querySelector('#shareSheet').dataset.ready",polling=100)
            check(page.locator('#shareSheet').get_attribute('data-ready')=='card',*tag('card rendered'))
            card=page.evaluate("""async()=>{
              const img=document.querySelector('#sharePreview');await img.decode()
              const bytes=new Uint8Array(await (await fetch(img.src)).arrayBuffer())
              const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight
              const g=c.getContext('2d');g.drawImage(img,0,0)
              const tones=n=>{const d=g.getImageData(0,n,c.width,1).data,s=new Set();for(let i=0;i<d.length;i+=16)s.add(d[i]>>3<<10|d[i+1]>>3<<5|d[i+2]>>3);return s.size}
              return {w:img.naturalWidth,h:img.naturalHeight,png:[...bytes.slice(0,4)],size:bytes.length,art:tones(400),text:tones(980)}
            }""")
            check(card['w']==1080 and card['h']==1350,*tag('card size',card))
            check(card['png']==[137,80,78,71],*tag('card is a PNG'))
            check(card['art']>12,*tag('card shows the game frame',card['art']))
            check(card['text']>=2,*tag('card shows the score',card['text']))
            shot(page,slug+'-share')
            # Typing in the name field must never reach the game.
            page.locator('#shareName').click()
            page.keyboard.type('a b')
            page.keyboard.press('Enter');page.keyboard.press('p')
            page.evaluate('advance(2)')
            check(page.locator('#menu').get_attribute('data-phase')=='over' and page.locator('#shareSheet').evaluate('d=>d.open'),*tag('typing a name does not start a run'))
            page.locator('#shareName').fill('  <b>小明</b>  ')
            page.wait_for_timeout(450)
            page.locator('#shareCopy').click()
            page.wait_for_function("document.querySelector('#shareStatus').textContent",polling=50)
            link=page.evaluate('navigator.clipboard.readText()')
            q=parse_qs(urlparse(link).query)
            check('vs' in q and (slug=='starfall' or q.get('game')==[slug]),*tag('challenge link',link))
            check(link.startswith(base),*tag('link stays on this site',link))
            with page.expect_download() as dl:page.locator('#shareSave').click()
            check(re.fullmatch(r'cinematic-arcade-'+slug+r'-\d+\.png',dl.value.suggested_filename),*tag('download name',dl.value.suggested_filename))
            # No native share here: the sheet must fall back to copying text and link.
            page.evaluate("()=>{navigator.share=undefined;navigator.canShare=undefined}")
            page.locator('#shareSend').click()
            page.wait_for_function("document.querySelector('#shareStatus').textContent.includes('複製')",polling=50)
            text=page.evaluate('navigator.clipboard.readText()')
            check('換你來挑戰' in text and 'vs=' in text and '<' not in text,*tag('fallback text',text))
            # With native share, the picture travels as a file.
            page.evaluate("()=>{navigator.canShare=d=>!!d.files;navigator.share=async d=>{sharedPayload={files:d.files.length,type:d.files[0].type,name:d.files[0].name,text:d.text}}}")
            page.locator('#shareSend').click()
            page.wait_for_function("sharedPayload",polling=50)
            payload=page.evaluate('sharedPayload')
            check(payload['files']==1 and payload['type']=='image/png' and 'vs=' in payload['text'],*tag('native share payload',payload))
            everything=page.evaluate("document.body.innerText+document.querySelector('#shareSheet').innerText")
            check(not EMOJI.search(everything),*tag('no emoji in the interface',EMOJI.findall(everything)))
            page.locator('#shareClose').click()
            check(page.evaluate("localStorage.getItem('arcade.name')")=='b小明/b',*tag('name sanitised'))
            # A friend opens the link
            ctx2,friend=open_page(browser,slug,'vs='+q['vs'][0])
            banner=friend.locator('#rival')
            check(banner.is_visible() and '挑戰書' in banner.inner_text() and 'b小明/b' in banner.inner_text(),*tag('challenge banner',banner.inner_text() if banner.is_visible() else None))
            check(friend.locator('#rival b,#rival script').count()==0,*tag('name rendered as text'))
            check(friend.locator('.pace [aria-pressed=true]').get_attribute('data-mode')=='arcade',*tag('challenge sets the difficulty'))
            if finish(friend):
                verdict=friend.locator('#laurelNote').inner_text()
                check('平手' in verdict or '超過' in verdict or '還差' in verdict,*tag('result compares with the challenger',verdict))
            ctx2.close()
            # Broken or transplanted tokens are ignored
            other='prism' if slug!='prism' else 'echo'
            for bad,where in [(q['vs'][0][:-1]+('0' if q['vs'][0][-1]!='0' else '1'),slug),('garbage',slug),(q['vs'][0],other)]:
                ctx3,p3=open_page(browser,where,'vs='+bad)
                check(p3.locator('#rival').is_hidden(),*tag('bad challenge ignored',where,bad))
                ctx3.close()
            # Replay clears the stale result
            page.evaluate("document.querySelector('#start').click();advance(2)")
            check(page.locator('#menu').is_hidden(),*tag('replay starts'))
        ctx.close()

    # Handheld settings on a phone
    for slug in [i for i in ids if i!='starfall'][:2]:
        for w,h in [(390,844),(844,390),(320,568)]:
            ctx,page=open_page(browser,slug,mobile=True,w=w,h=h)
            tag=lambda *d:(slug,w,h)+d
            cdp=ctx.new_cdp_session(page)
            def touch(kind,points=()):
                cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))
                page.evaluate('advance(1)')
            check(page.evaluate('menu.scrollWidth<=menu.clientWidth+1'),*tag('menu fits the width'))
            check(page.evaluate("[...document.querySelectorAll('.pace button,#start')].every(shown)"),*tag('start reachable'))
            check(page.evaluate("shown(document.querySelector('#laurel'))||menu.scrollHeight>menu.clientHeight"),*tag('medal row reachable'))
            shot(page,f'{slug}-{w}-menu')
            page.evaluate("document.querySelector('#notes').open=true")
            page.locator('#gripOpen').scroll_into_view_if_needed()
            page.locator('#gripOpen').tap()
            check(page.locator('#gripSheet').evaluate('d=>d.open'),*tag('settings open'))
            check(page.evaluate("(()=>{const b=document.querySelector('#gripSheet').getBoundingClientRect();return b.left>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1})()"),*tag('settings fit the screen'))
            check(page.evaluate("[...document.querySelectorAll('#gripSheet button:not([hidden])')].every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.width>=44})"),*tag('settings targets at least 44px'))
            shot(page,f'{slug}-{w}-grip')
            page.locator('#gripSheet [data-field=hand][data-value=left]').tap()
            page.locator('#gripSheet [data-field=size][data-value=l]').tap()
            page.locator('#gripSheet [data-field=haptics][data-value=true]').tap()
            check(page.evaluate('buzzed.length')>=1,*tag('haptic confirmation'))
            page.keyboard.press('p');page.keyboard.press('Space')
            page.evaluate('advance(2)')
            check(page.locator('#menu').get_attribute('data-phase')=='ready',*tag('keys do not start a run behind the settings sheet'))
            page.locator('#gripDone').tap()
            saved=page.evaluate("JSON.parse(localStorage.getItem('arcade.grip'))")
            check(saved=={'hand':'left','size':'l','haptics':True,'reach':True},*tag('settings saved',saved))
            page.evaluate("document.querySelector('#notes').open=false;document.querySelector('#start').click();advance(3)")
            page.wait_for_timeout(120);page.evaluate('advance(2)')
            layout=page.evaluate("""()=>{
              const c=document.querySelector('#controls'),mid=el=>{const b=el.getBoundingClientRect();return b.left+b.width/2}
              const primary=c.querySelector('.stick,.cross,.rhythm'),keys=[...c.querySelectorAll('.actions button')]
              return {hand:c.dataset.hand,primary:mid(primary),keys:keys.map(mid),kind:primary.className,
                size:keys[0]?.getBoundingClientRect().width,inside:[primary,...keys].every(shown)}
            }""")
            check(layout['hand']=='left',*tag('deck marked left-handed'))
            if layout['keys']:
                check(all(k<layout['primary'] for k in layout['keys']),*tag('keys moved to the left thumb',layout))
            check(layout['inside'],*tag('large controls stay on screen',layout))
            shot(page,f'{slug}-{w}-left-large')
            if layout['keys']:
                # Near miss: 10px outside the main key still presses it.
                box=page.locator('#controls .actions button').first.bounding_box()
                before=page.evaluate('buzzed.length')
                touch('Start',[(box['x']+box['width']+10,box['y']+box['height']/2)])
                held=page.locator('#controls .actions button').first.evaluate("b=>b.hasAttribute('data-held')")
                touch('End')
                page.evaluate('advance(3)')
                still=page.locator('#controls .actions button').first.evaluate("b=>b.hasAttribute('data-held')")
                check(held and not still,*tag('near miss presses and releases',held,still))
                check(page.evaluate('buzzed.length')>before,*tag('press buzzes'))
                touch('Start',[(w/2,h*.3)])
                far=page.locator('#controls [data-held]').count()
                touch('End')
                check(far==0,*tag('a touch on the playfield presses nothing',far))
            if 'stick' in layout['kind']:
                rest=page.locator('#controls .stick').bounding_box()
                zone=page.locator('#controls .reach').bounding_box()
                check(zone and zone['width']>rest['width'],*tag('reach zone is wider than the stick',zone))
                # Land beside the ring, inside the zone.
                x=zone['x']+zone['width']-12 if rest['x']+rest['width']/2<zone['x']+zone['width']/2 else zone['x']+12
                y=zone['y']+24
                touch('Start',[(x,y)])
                moved=page.locator('#controls .stick').bounding_box()
                floating=page.locator('#controls .stick').evaluate("s=>s.hasAttribute('data-floating')")
                check(floating and (abs(moved['x']-rest['x'])>6 or abs(moved['y']-rest['y'])>6),*tag('stick floats to the thumb',rest,moved))
                check(moved['x']>=-1 and moved['x']+moved['width']<=w+1 and moved['y']+moved['height']<=h+1,*tag('floating stick stays on screen',moved))
                touch('Move',[(x-moved['width']*.45,y)])
                page.evaluate('advance(2)')
                knob=page.locator('#controls .stick span').evaluate('k=>k.style.transform')
                check('translate' in knob,*tag('drag from the new centre steers',knob))
                touch('End')
                back=page.locator('#controls .stick').bounding_box()
                check(abs(back['x']-rest['x'])<1 and abs(back['y']-rest['y'])<1,*tag('stick returns on release',rest,back))
            check(not page.errors,*tag('page errors',page.errors))
            state=ctx.storage_state()
            ctx.close()
            ctx,page=open_page(browser,slug,mobile=True,w=w,h=h,storage=state)
            check(page.locator('#controls').get_attribute('data-hand')=='left' and page.locator('#controls').get_attribute('data-size')=='l',*tag('settings survive a reload'))
            ctx.close()

    # Chords need two or three fingers down at once; near-miss rescue must not swallow any of them.
    for w,h in [(390,844),(844,390)]:
        ctx,page=open_page(browser,'cloudline',mobile=True,w=w,h=h)
        cdp=ctx.new_cdp_session(page)
        page.evaluate("document.querySelector('#start').click()");page.evaluate('advance(3)')
        def point(key,i,dx=0,dy=0):
            b=page.locator('[data-key="'+key+'"]').bounding_box()
            return {'x':b['x']+b['width']/2+dx,'y':b['y']+b['height']/2+dy,'id':i}
        held=lambda:page.evaluate("[...document.querySelectorAll('[data-key][data-held]')].map(e=>e.dataset.key).sort().join()")
        a,c=point('lane0',0),point('lane2',1)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[a,c]})
        check(held()=='lane0,lane2','chord',w,'two keys held together',held())
        m=point('lane1',2)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[a,c,m]})
        check(held()=='lane0,lane1,lane2','chord',w,'third finger joins',held())
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[c,m]})
        # CDP lists the points that end, so the left finger is the one still down.
        check(held()=='lane0','chord',w,'lifting two fingers keeps the third',held())
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        check(held()=='','chord',w,'all released',held())
        # One finger on a key and a second just outside another key: the stray one snaps, the first stays.
        b=page.locator('[data-key="lane2"]').bounding_box()
        stray={'x':b['x']+b['width']/2,'y':b['y']-9,'id':1}
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[a]})
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[a,stray]})
        check(held()=='lane0,lane2','chord',w,'near miss joins a held key',held())
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        check(held()=='' and not page.errors,'chord',w,'clean release',held(),page.errors)
        ctx.close()
    # Trophy room and daily exhibit
    for w,h,mobile in [(1280,800,False),(320,568,True)]:
        ctx=browser.new_context(has_touch=mobile,is_mobile=mobile,viewport=dict(width=w,height=h))
        page=ctx.new_page();page.errors=[]
        page.on('pageerror',lambda e:page.errors.append(str(e)[:200]))
        page.goto(base+'trophies.html');page.wait_for_selector('#shelf article')
        check(page.locator('#shelf article').count()==10,'trophies',w,'ten games')
        check(page.locator('#shelf li').count()==50,'trophies',w,'fifty feats',page.locator('#shelf li').count())
        check(page.locator('#shelf .medal').count()==90,'trophies',w,'ninety medal slots',page.locator('#shelf .medal').count())
        check(page.locator('#rank').inner_text()=='初次入館','trophies',w,'starting rank')
        check(page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'trophies',w,'no sideways scroll')
        check('daily=1' in page.locator('#today').get_attribute('href'),'trophies',w,'daily link')
        check(not EMOJI.search(page.evaluate('document.body.innerText')),'trophies',w,'no emoji')
        page.evaluate("""()=>{localStorage.setItem('arcade.merit.echo',JSON.stringify({medals:{arcade:2,expert:0},feats:[document.querySelector('#echo li b')?'x':'x'],plays:3,wins:2}))}""")
        first=page.evaluate("fetch('merit.json').then(r=>r.json()).then(c=>c.find(g=>g.id==='echo').feats[0].id)")
        page.evaluate("id=>localStorage.setItem('arcade.merit.echo',JSON.stringify({medals:{arcade:2,expert:0},feats:[id,'ghost'],plays:3,wins:2}))",first)
        page.reload();page.wait_for_selector('#shelf article')
        check(page.locator('#echo [data-earned] > .medal').count()==4,'trophies',w,'earned medals shown',page.locator('#echo [data-earned] > .medal').count())
        check(page.locator('#echo li[data-earned]').count()==1,'trophies',w,'earned feat shown, unknown ignored')
        check('金章 1' in page.locator('#summary').inner_text() and '成就 1 / 50' in page.locator('#summary').inner_text(),'trophies',w,'summary',page.locator('#summary').inner_text())
        if os.getenv('SHOTS'):page.screenshot(path=out/f'trophies-{w}.png',full_page=True)
        check(not page.errors,'trophies',w,'page errors',page.errors)
        # Home page entry
        page.goto(base);page.wait_for_selector('#open')
        page.locator('#open').click()
        row=page.locator('#dailyRow')
        check(row.is_visible() and 'daily=1' in row.get_attribute('href'),'home',w,'daily exhibit row')
        check(page.locator('dialog footer a[href="trophies.html"]').is_visible(),'home',w,'trophy room link')
        if os.getenv('SHOTS'):page.screenshot(path=out/f'home-{w}.png')
        target=row.get_attribute('href')
        ctx.close()
        slug='starfall' if target.startswith('starfall') else parse_qs(urlparse(target).query)['game'][0]
        ctx,page=open_page(browser,slug,'daily=1',mobile=mobile,w=w,h=h)
        check(page.locator('#rival').is_visible() and '今日展品' in page.locator('#rival').inner_text(),'daily',w,slug,'banner')
        mode=page.locator('.pace [aria-pressed=true]').get_attribute('data-mode')
        check(mode in ['arcade','expert'],'daily',w,slug,'difficulty preselected',mode)
        if finish(page,serve=slug=='echo',rhythm=slug=='cloudline'):
            log=page.evaluate("JSON.parse(localStorage.getItem('arcade.daily'))")
            check(log and len(log['days'])==1,'daily',w,slug,'day logged',log)
            check('連續 1 天' in page.locator('#laurelNote').inner_text(),'daily',w,slug,'streak shown',page.locator('#laurelNote').inner_text())
        ctx.close()
    browser.close()
print(passed,'checks passed,',len(issues),'failed')
sys.exit(1 if issues else 0)
