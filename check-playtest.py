"""Check the real playtest form, including isolated results and JSON export."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import json, os

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

base = os.getenv('ARCADE_URL')
if not base:
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory='docs'))
    Thread(target=server.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%s/' % server.server_port

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium')
    p = browser.new_page(accept_downloads=True)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    p.goto(urljoin(base, 'playtest.html#sunward'))
    p.wait_for_selector('#list article')
    assert p.input_value('#game') == 'sunward'
    games = p.locator('#game option').evaluate_all('options=>options.map(o=>o.value)')
    assert len(set(games)) == 10
    for game in games:
        p.select_option('#game', game)
        href = 'starfall.html' if game == 'starfall' else 'cabinet.html?game=' + game
        p.wait_for_function("slug=>document.querySelector('#launch').getAttribute('href')===slug", arg=href)
        assert p.locator('#list article').count() == 19
        assert p.locator('#list [data-mark=todo][aria-pressed=true]').count() == 19
        for width, height in [(320,568),(390,844),(844,390),(960,540),(1440,900)]:
            p.set_viewport_size(dict(width=width,height=height))
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), (game,width)
            assert p.evaluate("[...document.querySelectorAll('button,select,#launch')].every(b=>b.offsetHeight>=44)"), (game,width)
            if game == 'sunward' and os.getenv('SHOTS'):
                Path('playproof').mkdir(exist_ok=True)
                p.screenshot(path=f'playproof/checklist-{width}.png')
    p.click('#next')
    p.wait_for_function("id=>document.querySelector('#game').value===id", arg=games[0])
    p.select_option('#device', 'keys')
    p.select_option('#filter', 'todo')
    first = p.locator('article').first
    first.locator('[data-mark=issue]').click()
    assert p.input_value('#filter') == 'all'
    note = '練習時，轉向晚了一拍。<test>'
    first.locator('textarea').fill(note)
    p.locator('article').nth(1).locator('[data-mark=ok]').click()
    assert p.locator('progress').get_attribute('value') == '2'
    p.select_option('#filter','issue')
    assert p.locator('article:visible').count() == 1
    p.select_option('#device','touch')
    assert p.is_visible('#empty')
    assert p.locator('progress').get_attribute('value') == '0'
    p.reload()
    p.wait_for_selector('article')
    p.select_option('#device','keys')
    assert first.locator('textarea').input_value() == note
    with p.expect_download() as file:
        p.click('#save')
    data = json.loads(file.value.path().read_text(encoding='utf-8'))
    assert data['version'] == 1 and len(data['records']) == 2
    assert [r['mark'] for r in data['records']] == ['issue','ok']
    assert data['records'][0]['note'] == note
    assert all(r['id']==games[0] and r['device']=='keys' for r in data['records'])
    first.locator('textarea').fill('')
    first.locator('[data-mark=todo]').click()
    assert p.locator('progress').get_attribute('value') == '1'
    assert not errors, errors
    browser.close()
    print('10 games, 190 checks per control type, 5 viewports, filters, notes, local save and export OK')
