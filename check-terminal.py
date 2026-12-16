"""Exercise the public archive, listen for actual Web Audio samples, and launch each game."""
import sys
from playwright.sync_api import sync_playwright, expect

base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8056/'
cases=[
 ('1972','echo','發球','Space'),('1976','prism','發球','Space'),('1978','starfall','','Space'),
 ('1979','drift','磁索','Space'),('1980','night-shift','脈衝','Space'),('1981','tideway','凝時','Space'),
 ('1986','sunward','換台','KeyX'),('1990','bloom','落下','Space'),
 ('1991','redline-orbit','閃身','KeyL'),('2002','cloudline','左 · D','KeyD')
]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
 for mobile in [False,True]:
  page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1440,'height':900},has_touch=mobile,is_mobile=mobile)
  page.set_default_timeout(15000)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
  page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
  page.add_init_script("""window.meters=[];
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(dest,...args){
    if(dest instanceof AudioDestinationNode){
      const analyser=this.context.createAnalyser();
      analyser.fftSize=16384;
      connect.call(this,analyser);
      meters.push(analyser);
    }
    return connect.call(this,dest,...args);
  };
  window.audible=()=>meters.some(a=>{
    const d=new Float32Array(a.fftSize); a.getFloatTimeDomainData(d);
    return d.some(v=>Math.abs(v)>.001)
  });""")
  for year,slug,label,key in cases:
   page.goto(base.split('?')[0]+'archive.html')
   page.wait_for_function("document.body.dataset.terminal==='ready'")
   expect(page.locator('details')).to_have_count(10)
   page.locator('#era-'+year).click()
   expect(page.locator('#era-play')).to_have_attribute('href','starfall.html' if slug=='starfall' else 'cabinet.html?game='+slug)
   if not mobile:
    page.locator('#listen').click()
    page.wait_for_function('audible()')
    page.locator('#listen').click()
   if year=='1972':
    page.locator('#read').click()
    expect(page.locator('#echo-history .lesson')).to_be_visible()
    page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
   page.locator('#era-play').click()
   expect(page.locator('#start')).to_be_enabled(timeout=45000)
   if mobile:page.locator('#start').tap()
   else:page.locator('#start').click()
   if slug!='starfall':
    expect(page.locator('#stats')).not_to_be_empty()
    if mobile:page.locator('#controls').get_by_role('button',name=label,exact=True).tap()
    else:page.keyboard.press(key)
    if slug in ['echo','prism','drift','tideway','sunward','bloom']:
     page.wait_for_function("document.body.dataset.terminal==='ready'")
   if slug=='cloudline':page.wait_for_timeout(3070)
   page.wait_for_function('audible()')
   if not mobile and year=='1980':
    page.keyboard.down('ArrowRight')
    page.wait_for_function("localStorage.getItem('echo.night-shift')==='1'")
    page.keyboard.up('ArrowRight')
   if mobile:page.screenshot(path='station-'+slug+'.png')
   page.locator('#pause').click()
   expect(page.locator('#start')).to_be_visible()
   page.locator('#start').click()
   expect(page.locator('#start')).to_be_hidden()
   assert not errors,errors
   print(year,slug,'touch' if mobile else 'desktop','passed',flush=True)
  page.goto(base.split('?')[0]+'archive.html')
  page.locator('#passport').click()
  expect(page.locator('#stamps a')).to_have_count(10)
  if not mobile:
   assert page.evaluate("localStorage.getItem('echo.night-shift')")=='1'
   assert page.locator('#stamps a').nth(4).inner_text().startswith('已藏 1980')
   page.evaluate("ids=>ids.forEach(id=>localStorage.setItem('echo.'+id,'1'))",[case[1] for case in cases])
   page.locator('#close').click()
   page.locator('#passport').click()
   page.locator('#encore').click()
   page.wait_for_function('audible()')
   page.locator('#close').click()
   if page.evaluate("document.querySelector('video').canPlayType('video/mp4; codecs=avc1.42E01E')"):
    page.locator('#sunward-history summary').click()
    page.locator('#sunward-history button').last.click()
    page.wait_for_function('film.currentTime>70.05 && !film.paused')
    page.locator('#sunward-history button').first.click()
    assert page.evaluate('film.paused')
    print('Film seeking and sound switching passed')
  page.close()
 browser.close()
