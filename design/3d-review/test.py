from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser=p.chromium.launch(channel='chromium',args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=1000,height=660))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(5000)
    page.goto(Path('design/3d-review/Sunward.html').resolve().as_uri())
    expect(page.locator('#height')).to_have_text('13.8')
    page.mouse.move(440,310)
    page.mouse.down()
    page.mouse.move(510,350,steps=5)
    page.mouse.up()
    page.locator('#view').click()
    page.locator('nav button').first.click()
    expect(page.locator('#height')).to_have_text('0.0')
    page.locator('nav button').last.click()
    expect(page.locator('#height')).to_have_text('4.6')
    page.locator('#view').click()
    page.set_viewport_size(dict(width=390,height=844))
    page.locator('input').press('Home')
    expect(page.locator('#percent')).to_have_text('0%')
    page.locator('#run').click()
    page.wait_for_function("document.querySelector('input').valueAsNumber>20")
    page.locator('#run').click()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    print('Passed three trajectories, camera switch, playback, mobile width and scrub')
    browser.close()
