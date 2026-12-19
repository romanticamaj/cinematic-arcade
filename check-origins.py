import os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

base = os.getenv('ARCADE_URL')
if not base:
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory='docs'))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/'

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base, wait_until='domcontentloaded', timeout=60000)
    plates = page.locator('.origin')
    expect(plates).to_have_count(10,timeout=30000)
    ids = plates.evaluate_all("links => links.map(a=>a.closest('section').id)")
    for width, height in [(1440,900),(844,390),(320,568),(390,844)]:
        page.set_viewport_size(dict(width=width,height=height))
        for i, key in enumerate(ids):
            link = plates.nth(i)
            assert link.get_attribute('href') == f'archive.html#{key}-history'
            link.evaluate("a=>a.closest('section').scrollIntoView({behavior:'instant'})")
            link.locator('img').evaluate('img=>img.decode()')
            assert link.evaluate("""a=>{
                const b=a.getBoundingClientRect(),p=a.previousElementSibling.getBoundingClientRect()
                return b.right<=innerWidth && b.bottom<=innerHeight && b.left>=p.right &&
                    a.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
            }"""), (width,key,link.bounding_box())
        print(width,'OK',flush=True)
    plates.last.click()
    for key in reversed(ids):
        page.goto(base+'archive.html#'+key+'-history',wait_until='domcontentloaded',timeout=60000)
        chapter = page.locator('#'+key+'-history')
        expect(chapter.locator('.comparison')).to_be_visible(timeout=30000)
        expect(chapter.locator('.comparison img')).to_have_count(2)
        for img in chapter.locator('.comparison img').all():
            img.evaluate('img=>img.decode()')
        assert chapter.evaluate("el=>el.scrollWidth<=el.clientWidth"),key
    assert not errors, errors
    print('10 comparisons OK',base,flush=True)
    browser.close()
