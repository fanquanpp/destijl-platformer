"""Exercise the shipped ES modules over a project subpath in a fresh browser."""
import json
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
port = int(os.getenv('TEST_PORT', '18975'))
url = f'http://127.0.0.1:{port}/destijl-platformer/'
errors = []


def page(browser, debug=True, **options):
    p = browser.new_page(**options)
    p.set_default_timeout(7500)
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.on('response', lambda res: errors.append(res.url) if res.status >= 400 else None)
    p.goto(url + ('?debug' if debug else ''))
    p.wait_for_selector('[data-action=play]')
    return p


def check(browser):
    p = page(browser, False)
    assert p.evaluate('!window.__composition')
    p.locator('[data-action=credits]').click()
    version = json.loads((ROOT / 'package.json').read_text('utf8'))['version']
    assert version in p.locator('#screens').inner_text()
    p.keyboard.press('Escape')
    p.wait_for_selector('[data-action=play]')
    p.keyboard.press('Enter')
    p.wait_for_selector('[data-action=start]')
    p.close()

    p = page(browser, locale='zh-CN', has_touch=True, is_mobile=True,
             viewport={'width': 390, 'height': 844})
    p.evaluate('window.g = window.__composition; true')
    def js(code):
        return p.evaluate('() => {' + code + '}')

    def click(action):
        p.locator('#screens [data-action=' + action + ']').first.click()

    def wait(condition):
        p.wait_for_function(condition)

    assert p.locator('html').get_attribute('lang') == 'zh-Hans'
    click('play')
    click('start')
    assert p.locator('.touch-btn:visible').count() == 5
    assert js('return document.querySelector(".hud-bar").scrollWidth <= innerWidth')
    p.locator('.touch-jump').tap()
    wait('g.player.y > g.level.spawnPoint().y + 0.1')
    p.locator('.touch-pause').tap()
    click('settings')
    click('cycleLanguage')
    assert p.locator('html').get_attribute('lang') == 'en'
    click('keys')
    click('bind')
    p.keyboard.press('v')
    wait("g.input.bindings.left[0] === 'KeyV'")
    click('back')
    click('back')
    wait("g.screens.name === 'pause'")
    click('levels')
    click('howto')
    click('back')
    click('back')
    click('resume')
    assert p.locator('.touch-btn:visible').count() == 5
    p.keyboard.down('v')
    wait('g.player.vx < 0')
    p.keyboard.up('v')
    js('g.session.score = 100; g.session.lives = 1')
    p.keyboard.press('r')
    wait("g.state === 'intro'")
    assert js('return g.session.score === 0 && g.session.lives === 3')
    print('OK touch, locale, controls, pause navigation, restart')

    # Keep the real goal collision and save path. Skip traversal to make this deterministic.
    for i in (1, 1, 2, 3):
        if p.locator('[data-action=start]').count():
            click('start')
        wait("g.state === 'playing'")
        assert js(f"return g.level.id === 'level-{i}' && g.audio.themeName === 'level{i}'")
        if i == 3:
            assert p.locator('.touch-grapple').is_visible()
            for width, height in [(320, 568), (667, 375), (390, 844)]:
                p.set_viewport_size({'width': width, 'height': height})
                assert js('return [...document.querySelectorAll(".touch-btn")].every(el => {'
                          'const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth'
                          ' && r.top >= 0 && r.bottom <= innerHeight; })')
            js('g.pause()')
            snapshot = 'return [g.ctx.time,g.session.time,g.audio.beatClock().beat,g.level.enemies[1].body.x]'
            before = js(snapshot)
            p.wait_for_timeout(550)
            assert before == js(snapshot)
            click('resume')
            js('window.fired = false; const h = g.player.grapple; const fire = h._fire.bind(h);'
               'h._fire = (...a) => { window.fired = true; fire(...a); }')
            p.locator('.touch-grapple').tap()
            wait('window.fired')
        js('const [x,y] = g.level.def.goal; g.player.reset(x,y); g.session.time = 42')
        wait("g.state === 'clear'")
        assert js('return g.session.score === g.save.best(g.level.id).score')
        if i == 1 and not js('return !!window.replayed'):
            js('window.replayed = true')
            click('replay')
        elif i < 3:
            click('next')
        else:
            click('finish')
    assert js("return g.state === 'victory' && g.nextUncleared() === 'level-1'")
    click('title')
    click('settings')
    with p.expect_download() as downloaded:
        click('export')
    backup = downloaded.value.path()
    click('clearProgress')
    assert js("return document.activeElement.dataset.action === 'back'")
    p.keyboard.press('Enter')
    wait("g.screens.name === 'settings'")
    assert js('return g.save.totalScore() > 0')
    click('clearProgress')
    click('erase')
    assert js('return !g.save.totalScore() && g.save.settings.keys.left === "KeyV"')
    with p.expect_file_chooser() as chooser:
        click('import')
    chooser.value.set_files(backup)
    wait('g.save.totalScore() > 0')
    assert js('return g.save.settings.keys.left === "KeyV"')
    js('localStorage.setItem("composition.destijl.save.v1", JSON.stringify({version:1,unlocked:null}))')
    p.reload()
    p.wait_for_selector('[data-action=play]')
    p.close()
    print('OK three goal collisions, replay, clocks, grapple, victory, clear and recovery')

    p = page(browser)
    p.evaluate('''window.g = window.__composition;
      window.pad = {connected:true, axes:[0,0,0,0], buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
      navigator.getGamepads = () => [pad]; true''')
    def press(button):
        js(f'pad.buttons[{button}].pressed = true')
        wait(f'g.input.pad?.buttons[{button}].pressed && g.input.gamepadButtons.size > 0')
        js(f'pad.buttons[{button}].pressed = false')
        wait('g.input.gamepadButtons.size === 0')
    press(13)
    press(0)
    wait("g.screens.name === 'levels'")
    press(1)
    wait("g.screens.name === 'title'")
    press(0)
    press(0)
    wait("g.state === 'playing'")
    press(15)
    wait('g.player.x > 2.11')
    press(9)
    wait("g.state === 'paused'")
    p.close()
    print('OK simulated standard gamepad and subpath assets')

    p = page(browser, has_touch=True, is_mobile=True, locale='zh-CN',
             viewport={'width': 390, 'height': 844})
    js('window.g=__composition; Object.defineProperty(screen.orientation, "lock", '
       '{value: async () => {throw Error("denied")}});'
       'Object.defineProperty(document, "fullscreenEnabled", {value: false})')
    assert p.locator('[data-rotate-note]').is_visible()
    p.locator('.rotate-guide button').tap()
    wait('g.viewport.rotated && !g.viewport.pending')
    assert js('return g.camera.aspect > 2 && g.canvas.clientWidth === 844')
    assert js('return g.viewport.point(20, 80).x === 80 && g.viewport.point(20, 80).y === 370')
    click('play')
    click('start')
    p.locator('.touch-jump').tap()
    wait('g.player.y > g.level.spawnPoint().y + 0.1')
    p.locator('.touch-pause').tap()
    wait("g.state === 'paused'")
    p.locator('.rotate-guide button').tap()
    wait('!g.viewport.rotated && g.camera.aspect < 1')
    click('resume')
    p.locator('.touch-rotate').tap()
    wait('g.viewport.rotated')
    js('g.startLevel("level-3"); g.beginPlay()')
    box = p.locator('.touch-grapple').bounding_box()
    x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x + 35, y + 35)
    wait('g.input.aim.x > 0.6 && g.input.aim.y > 0.6')
    p.mouse.up()
    p.set_viewport_size({'width':844, 'height':390})
    wait('!g.viewport.rotated && g.camera.aspect > 2')
    p.locator('.touch-rotate').tap()
    wait('!g.viewport.requested')
    p.close()
    print('OK portrait guidance, manual landscape, rotated input, restore and physical rotation')
    p = browser.new_page()
    p.add_init_script('''HTMLCanvasElement.prototype.getContext = () => null;''')
    p.goto(url)
    p.wait_for_function("document.querySelector('#boot-status').textContent.includes('WebGL 2')")
    p.close()
    p = browser.new_page()
    p.add_init_script('''Object.defineProperty(window,'localStorage',{get(){ throw Error('blocked') }});
      navigator.getGamepads = () => { throw Error('denied') };''')
    p.goto(url)
    p.wait_for_selector('[data-action=play]')
    p.locator('[data-action=credits]').click()
    version = json.loads((ROOT / 'package.json').read_text('utf8'))['version']
    assert version in p.locator('#screens').inner_text()
    p.keyboard.press('Escape')
    p.wait_for_selector('[data-action=play]')
    p.keyboard.press('Enter')
    p.wait_for_selector('[data-action=start]')
    p.close()
    print('OK WebGL fallback, denied storage and gamepad permissions')
    assert not errors, errors


server = subprocess.Popen(['node', 'tools/serve.mjs', '--prefix=destijl-platformer',
                           f'--port={port}'], cwd=ROOT, stdout=subprocess.PIPE)
try:
    while True:
        line = server.stdout.readline()
        if not line:
            raise RuntimeError('Test server failed to start')
        if url.encode() in line:
            break
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        check(browser)
        browser.close()
finally:
    server.terminate()
    server.wait()
