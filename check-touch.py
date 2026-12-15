from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else Path("Starfall.html").resolve().as_uri()
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chromium")
    for width, height in [(390, 844), (844, 390)]:
        page = browser.new_page(viewport={"width": width, "height": height}, is_mobile=True, has_touch=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script("""(() => {
            const fill = CanvasRenderingContext2D.prototype.fillText;
            CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
                if (String(text).endsWith(" M/S")) window.shipSpeed = parseInt(text, 10);
                return fill.call(this, text, ...args);
            };
        })()""")
        page.goto(url)
        page.locator("#start").tap()
        page.locator("#joystick").wait_for()
        assert not page.locator("#touch-boost").evaluate("b => getComputedStyle(b).backdropFilter === 'none'")
        cdp = page.context.new_cdp_session(page)

        def contact(selector, pointer_id):
            bounds = page.locator(selector).bounding_box()
            assert bounds and bounds["x"] >= 0 and bounds["y"] >= 0
            assert bounds["x"] + bounds["width"] <= width and bounds["y"] + bounds["height"] <= height
            return {"x": bounds["x"] + bounds["width"]/2, "y": bounds["y"] + bounds["height"]/2, "id": pointer_id}

        def dispatch(kind, *points):
            cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": list(points)})

        stick, fire, boost = [contact(selector, index) for index, selector in enumerate(
            ["#joystick", "#touch-fire", "#touch-boost"])]
        page.screenshot(path=f"mobile-controls-{width}.png")
        dispatch("touchStart", stick, fire, boost)
        dispatch("touchMove", {**stick, "x": stick["x"]+31}, fire, boost)
        page.wait_for_function("window.shipSpeed > 75",timeout=4000)
        assert page.locator("#joystick").get_attribute("data-active") == ""
        assert page.locator("#touch-fire").get_attribute("data-held") == ""
        assert page.locator("#touch-boost").get_attribute("data-held") == ""
        assert page.locator("#joystick").evaluate("el => parseFloat(el.style.getPropertyValue('--stick-x'))") > 15
        dispatch("touchCancel")
        page.wait_for_function("window.shipSpeed < 10")
        assert page.locator("#joystick").get_attribute("data-active") is None
        assert page.locator("#touch-fire").get_attribute("data-held") is None
        assert page.locator("#touch-boost").get_attribute("data-held") is None
        page.locator("#touch-lock").tap()
        assert page.locator("#touch-lock").get_attribute("aria-pressed") == "true"
        page.locator("#touch-roll").tap()
        page.locator("#pause").tap()
        assert page.locator("#touch-controls").is_hidden()
        assert page.locator("#touch-lock").get_attribute("aria-pressed") == "false"
        page.locator("#start").tap()
        assert page.locator("#joystick").is_visible()
        assert not errors, errors
        print(f"Touch passed at {width}x{height}: {url}")
        page.close()


