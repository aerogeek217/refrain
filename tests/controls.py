"""Offline browser checks for the packaged app. Uses a disposable profile."""
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


def run(page):
    errors = []
    page.on('pageerror', lambda error: errors.append(error))
    page.set_default_timeout(5000)
    # Advance only selected frames, so this test never starts continuous playback.
    page.add_init_script("""
      window.requestAnimationFrame = callback => { window.frameOnce = callback; return 1 };
      if (!localStorage.getItem('refrain.collection.v1')) {
        localStorage.setItem('refrain.collection.v1', JSON.stringify([
          {id:'sold',name:'Previous',family:4,color:-1,points:[[4,0]],speed:1,gain:1,adventure:.42}
        ]));
        localStorage.setItem('refrain.review.v1', JSON.stringify({flags:{j17:'fav',j0:'out',w8:'fav'}}));
      }
    """)
    page.goto((Path(__file__).resolve().parents[1] / 'index.html').as_uri())
    find = page.locator

    def click(selector):
        box = find(selector).bounding_box()
        assert box, selector
        page.mouse.click(box['x'] + box['width']/2, box['y'] + box['height']/2)

    def saved():
        return json.loads(page.evaluate("localStorage.getItem('refrain.collection.v1')"))

    def open_presets():
        click('#library')
        assert find('#entries .row').count() == 33  # 1 local + 33 starters - 1 set aside
        assert find('[data-list], select, #world small, #listHint').count() == 0
        assert find('nav button').count() == 7 and find('nav #world').count() == 1
        assert find('nav #library + #divider').count() == 1
        assert find('#saveMix, #mixChoices, #mixStyle, input[type=color]').count() == 0
        assert find('[aria-label="Unshortlist Mountains"]').count() == 1
        assert find('[aria-label="Load Velvet orbit"]').count() == 1
        assert find('[aria-label="Load Previous"]').count() == 1
        assert find('[aria-label="Unshortlist Tectonic engine"]').count() == 1

    open_presets()
    click('[data-filter=out]')
    click('[aria-label="Delete Low orbit"]')
    click('#doChange')
    assert len(saved()) == 33
    page.reload()
    open_presets()
    click('[data-filter=out]')
    assert find('[aria-label="Load Low orbit"]').count() == 0
    click('[data-filter=all]')
    click('[aria-label="Details for Mountains"]')
    click('[aria-label="Rename Mountains"]')
    find('.rename input').fill('Snow')
    click('[aria-label="Apply name"]')
    assert find('[aria-label="Unshortlist Snow"]').count() == 1
    click('[aria-label="Load Ocean"]')
    click('#world')
    assert find('#shelf').is_hidden()
    assert find('#aboutWorld button').count() == 12
    assert find('#name').text_content() == 'World'
    assert find('#aboutWorld [aria-pressed=true]').text_content() == 'Ocean'
    click('#aboutWorld [value="8"]')
    assert find('#aboutWorld').is_hidden() and find('#name').text_content() == 'World'
    assert find('#aboutWorld [aria-pressed=true]').text_content() == 'Mountains'
    page.keyboard.press('ArrowLeft')
    assert find('#name').text_content() == 'World'
    click('#world')
    click('#showBackdrops')
    assert find('#skies [aria-pressed=true]').text_content() == 'Coast'
    opacity = find('#skyOpacity')
    assert opacity.is_visible() and opacity.input_value() == '1'
    opacity.press('Home')
    assert find('#skyPercent').text_content() == '0%'
    opacity.press('ArrowRight')
    assert find('#skyPercent').text_content() == '1%'
    opacity.press('Home')
    assert find('#worldPanel #skies button canvas').count() == 10
    assert find('#tone #skies, #skies [value="-1"]').count() == 0
    for i, name in enumerate(('Foundry','Da Vinci','Black hole','Saturn','Aurora'),5):
        click(f'#skies [value="{i}"]')
        assert find('#skies [aria-pressed=true]').text_content() == name
    click('#showWorlds')
    assert opacity.is_hidden()
    click('#aboutWorld [value="8"]')
    click('#world')
    click('#showBackdrops')
    assert find('#skies [aria-pressed=true]').text_content() == 'Aurora'
    click('#showWorlds')
    click('#aboutWorld [value="7"]')
    click('#world')
    click('#showBackdrops')
    assert find('#skies [aria-pressed=true]').text_content() == 'Aurora'
    assert opacity.input_value() == '0'
    click('[data-tab=tone]')
    assert find('[data-tab=tone]').text_content() == 'Palette'
    assert find('#tone input[type=range]:visible').count() == 0
    assert find('#editInk svg').is_visible()
    assert find('#orbit').evaluate('o => o.scrollHeight == o.clientHeight && o.scrollWidth == o.clientWidth')
    assert len(set(page.evaluate("""() => ['nav button','#skies button','#editInk','#customize','#manageInks']
        .map(q=>getComputedStyle(document.querySelector(q)).fontSize)"""))) == 1
    click('#orbit [value="3"]')
    click('[data-tab=flight]')
    assert find('#flying').is_visible() and find('#aboutWorld').is_hidden()
    page.mouse.click(805, 194)
    for tab in ('mood', 'flight', 'tone', 'shape'):
        selector = f'[data-tab={tab}]'
        click(selector)
        assert find(selector).get_attribute('aria-expanded') == 'true'
        page.mouse.click(805, 194)
        assert find('#tone').is_hidden() and find('#padShell').is_hidden()

    assert find('#tools button').count() == find('#tools button canvas').count() == 2
    assert find('#source').text_content() == 'Music' and find('#view').text_content() == 'Display'
    assert find('#listen').is_hidden()
    click('#source')
    assert find('#sources #listen').is_visible() and find('#listen span').text_content() == 'Play demo'
    assert find('#demo').is_hidden()
    assert find('#sources #impact').is_visible()
    assert find('#pace').is_hidden()
    # Start inside the map and drag past its top, through the shape labels.
    click('[data-tab=shape]')
    assert find('#shaping #pace').is_visible() and find('#driftRate').is_hidden()
    box = find('#map').bounding_box()
    x = box['x'] + 80 + (box['width'] - 111)*.46
    page.mouse.move(x, box['y'] + box['height'] - 30)
    page.mouse.down()
    page.mouse.move(x, box['y'] - 14, steps=12)
    page.mouse.up()
    page.evaluate('frameOnce(performance.now()+200)')
    assert find('#saveHere, #saveLoop, #pilot, #mode, #followEdit').count() == 0
    click('#library')
    assert find('#save button').count() == 1
    click('#saveAs')
    point = saved()[0]
    assert 2.25 < point['points'][0][0] < 2.35 and point['points'][0][1] == -1
    assert (point['family'], point['sky'], point['color'], point['skyOpacity']) == (7, 9, 3, 0)

    def move_mood():
        click('[data-tab=mood]')
        area = find('#map').bounding_box()
        page.mouse.move(area['x']+83, area['y']+37)
        page.mouse.down()
        page.mouse.move(area['x']+area['width']-25, area['y']+area['height']-12, steps=4)
        page.mouse.up()
        page.keyboard.press('ArrowLeft')
        page.evaluate('frameOnce(performance.now()+350)')

    # Save always includes the active path, including a multi-world tour.
    route = '[aria-label="Load Tectonic engine"]'
    find(route).scroll_into_view_if_needed()
    click(route)
    assert opacity.input_value() == '1'  # Starter with no stored opacity
    page.evaluate('frameOnce(performance.now()+400)')
    move_mood()
    assert find('#path').get_attribute('aria-pressed') == 'true'
    click('#library')
    assert find('#saveAs').text_content() == 'Save'
    find('#nickname').fill('Saved tour')
    click('#saveAs')
    loop = saved()[0]
    assert len(point['points']) == 1 and not point['tour']
    assert loop['tour'] == [7, 8, 9, 11, 10] and len(loop['points']) > 1
    page.reload()
    click('#library')
    assert find('[aria-label="Unshortlist Snow"]').count() == 1
    click('[aria-label="Load '+point['name']+'"]')
    click('#world')
    assert find('#aboutWorld [aria-pressed=true]').text_content() == 'Ocean'
    click('#showBackdrops')
    assert find('#skies [aria-pressed=true]').text_content() == 'Aurora'
    assert opacity.input_value() == '0'
    page.keyboard.press('Escape')
    assert find('#aboutWorld').is_hidden()
    move_mood()
    click('#library')
    find('#nickname').fill('Copy')
    click('#saveAs')
    after_mood = saved()[0]
    assert after_mood['mood'][0] > .94 and after_mood['mood'][1] == 1
    assert after_mood['mood'] != point['mood']
    for setting in ['points','family','sky','skyOpacity','color','speed','flight','camSpeed']:
        assert after_mood[setting] == point[setting], setting
    click('#view')
    click('#resolution')
    click('#resChoices [data-value="900"]')
    assert page.evaluate("localStorage.getItem('refrain.resolution.v1')") == '900'
    click('#library')
    click('[aria-label="Load Saved tour"]')
    assert find('#path').get_attribute('aria-pressed') == 'true'
    click('#library')
    click('[aria-label="Load Previous"]')
    click('#auto')
    assert find('#sensitivity').input_value() == '0.42'
    assert find('#followToggle').get_attribute('aria-checked') == 'false'
    click('#driveMood')
    click('#followToggle')
    click('#auto')
    assert find('#followPanel').is_hidden()
    assert find('#followToggle').get_attribute('aria-checked') == 'true'
    page.keyboard.press('6')
    assert find('#followPanel').is_visible()
    page.keyboard.press('Escape')
    assert find('#followPanel').is_hidden()
    click('#library')
    find('#nickname').fill('Follow test')
    click('#saveAs')
    song = saved()[0]
    assert song['follow'] and song['tracks'] == ['Shape', 'Flight']
    assert song['sensitivity'] == .42

    def set_slider(selector, value):
        find(selector).evaluate("""(slider,v)=>{
            slider.value=v;slider.dispatchEvent(new Event('input'))
        }""", value)

    click('#closeShelf')
    click('[data-tab=shape]')
    click('#drift')
    assert find('#driftRate').is_visible()
    set_slider('#driftSpeed', 1.75)
    move_mood()
    assert find('#drift').get_attribute('aria-pressed') == 'true'
    assert find('#pace').input_value() == '1'
    click('#library')
    find('#nickname').fill('Drift test')
    click('#saveAs')
    drift = saved()[0]
    assert drift['drift'] and drift['driftSpeed'] == 1.75 and not drift['follow']
    page.reload()
    click('#library')
    click('[aria-label="Load Drift test"]')
    click('[data-tab=shape]')
    assert find('#drift').get_attribute('aria-pressed') == 'true'
    assert find('#driftSpeed').input_value() == '1.75'
    click('#auto')
    assert find('#padShell').is_hidden()
    assert find('#followToggle').get_attribute('aria-checked') == 'false'
    click('#library')
    click('[aria-label="Load Follow test"]')
    click('#auto')
    assert find('#followToggle').get_attribute('aria-checked') == 'true'
    assert not find('#driveMood').is_checked()
    page.mouse.click(805, 194)
    assert find('#followPanel').is_hidden()
    assert find('#followToggle').get_attribute('aria-checked') == 'true'
    # Drag on the drawn sensitivity arc. Release above it, and use the keyboard.
    click('#auto')
    curve = find('#sensitivity').bounding_box()
    center = curve['x'] + curve['width']/2
    page.mouse.move(center, curve['y'] + 28)
    page.mouse.down()
    page.mouse.move(curve['x'] + curve['width'], curve['y'] - 80, steps=4)
    page.mouse.up()
    assert find('#sensitivity').input_value() == '1'
    page.keyboard.press('ArrowLeft')
    assert find('#sensitivity').input_value() == '0.99'
    page.mouse.click(center, curve['y'] + 28)
    assert find('#sensitivity').input_value() == '0.5'
    click('#driveScene')
    click('#followToggle')
    assert find('#followToggle').get_attribute('aria-checked') == 'false'

    click('#world')
    click('#showBackdrops')
    click('#skies [value="2"]')
    click('[data-tab=tone]')
    click('#orbit [value="3"]')
    click('#customize')
    assert find('#stops input').nth(2).input_value() == '#FF2894'
    assert find('#stops input:visible').count() == find('#stops button:visible').count() == 5
    assert find('#skies').is_hidden() and find('#pace').is_hidden()
    for action in ['#cancelInk','#applyInk']:
        assert find(action).bounding_box()['height'] >= 44
    assert find('#stops input').evaluate_all('els=>els.map(e=>e.value)') == [
        '#180559','#761CFF','#FF2894','#188BFF','#32FFE4']
    click('#stops div:nth-child(5) button')
    page.keyboard.press('ArrowRight')
    assert find('#stops button').first.get_attribute('aria-pressed') == 'true'
    set_slider('#hue', 0)
    set_slider('#sat', 100)
    set_slider('#value', 100)
    assert find('#stops input').first.input_value() == '#FF0000'
    assert find('#stops input').nth(2).input_value() == '#FF2894'
    click('#cancelInk')
    assert find('#inkName').text_content() == 'Ultraviolet'
    click('#customize')
    assert find('#stops input').first.input_value() == '#180559'
    stops = ['100421','211376','8541ef','fcd490','fffbbc']
    for i, c in enumerate(stops):
        find('#stops input').nth(i).fill('#' + c)
        assert find('#stops button').nth(i).get_attribute('aria-pressed') == 'true'
    find('#paletteName').fill('Evening glass')
    click('#applyInk')
    assert find('#inkName').text_content() == 'Evening glass'
    assert find('#orbit button').count() == 18  # world mode, 16 seeds and the new palette
    assert find('#orbit').evaluate('o => o.scrollHeight == o.clientHeight && o.scrollWidth == o.clientWidth')
    click('#world')
    click('#aboutWorld [value="8"]')
    click('#library')
    find('#nickname').fill('Glass')
    click('#saveAs')
    first = saved()[0]
    assert first['customPalette'] == stops and first['sky'] == 2 and first['family'] == 8
    click('[data-tab=tone]')
    click('#customize')
    find('#stops input').nth(2).fill('#ABC')
    click('#stops div:nth-child(1) button')
    click('#applyInk')
    assert find('#stops input').nth(2).get_attribute('aria-invalid') == 'true'
    assert find('#editor').is_visible()
    page.keyboard.press('Escape')
    assert find('#editor').is_hidden()
    click('#customize')
    assert find('#stops input').nth(2).input_value() == '#8541EF'
    set_slider('#hue', 120)
    set_slider('#sat', 100)
    set_slider('#value', 100)
    assert find('#stops input').nth(2).input_value() == '#00FF00'
    # A preset can capture a preview without creating a palette library item.
    click('#library')
    find('#nickname').fill('Leaves')
    click('#saveAs')
    assert saved()[0]['customPalette'][2] == '00ff00' and saved()[1]['customPalette'] == stops
    page.reload()
    click('[data-tab=tone]')
    assert find('#orbit button').count() == 18
    click('#orbit [aria-label="Evening glass"]')
    click('#customize')
    assert find('#stops input').nth(2).input_value() == '#8541EF'
    find('#stops input').nth(2).fill('#00FF00')
    find('#paletteName').fill('Spring')
    click('#applyInk')
    click('#manageInks')
    assert find('#inkList .inkRow').count() == 18
    click('[aria-label="Edit palette Evening glass"]')
    find('#paletteName').fill('Nightfall')
    page.keyboard.press('Enter')
    click('[aria-label="Shortlist palette Nightfall"]')
    click('[aria-label="Edit palette Deep space"]')
    find('#paletteName').fill('Night sky')
    click('#applyInk')
    click('[aria-label="Set aside palette Rosewater"]')
    click('[aria-label="Set aside palette Spring"]')
    click('[data-inks=out]')
    click('[aria-label="Restore palette Spring"]')
    click('[aria-label="Delete palette Rosewater"]')
    page.keyboard.press('Escape')
    assert find('#paletteShelf').is_visible()
    click('[aria-label="Delete palette Rosewater"]')
    click('[aria-label="Confirm palette deletion"]')
    click('[data-inks=fav]')
    assert find('#inkList .inkRow').count() == 1
    click('[aria-label="Use palette Nightfall"]')
    assert find('#inkName').text_content() == 'Nightfall'
    page.reload()
    click('[data-tab=tone]')
    assert find('#orbit [aria-label="Night sky"]').count() == 1
    assert find('#orbit [aria-label="Rosewater"]').count() == 0
    click('#orbit [aria-label="Spring"]')
    click('#customize')
    assert find('#stops input').nth(2).input_value() == '#00FF00'
    click('#library')
    click('[aria-label="Load Glass"]')
    click('[data-tab=tone]')
    assert find('#skies [aria-pressed=true]').text_content() == 'Alpine'
    assert find('#inkName').text_content() == 'Nightfall'
    click('#customize')
    assert find('#stops input').nth(2).input_value() == '#8541EF'
    click('#library')
    with page.expect_download() as download:
        click('#export')
    data = json.loads(download.value.path().read_text(encoding='utf-8'))
    assert data['saved'][1]['customPalette'] == stops
    assert len(data['palettes']) == 17 and data['palettes'][0]['name'] == 'Spring'
    page.evaluate("localStorage.clear()")
    page.reload()
    click('#library')

    def upload(data):
        find('#importFile').set_input_files({'name':'colors.json', 'mimeType':'application/json',
                                             'buffer':json.dumps(data).encode()})
    upload(data)
    find('#doChange').wait_for(state='visible')
    click('#doChange')
    assert saved()[1]['customPalette'] == stops
    click('[data-tab=tone]')
    assert find('#orbit [aria-label="Night sky"]').count() == 1
    assert find('#orbit [aria-label="Rosewater"]').count() == 0
    click('#manageInks')
    click('[aria-label="Set aside palette Nightfall"]')
    click('[data-inks=out]')
    click('[aria-label="Delete palette Nightfall"]')
    click('[aria-label="Confirm palette deletion"]')
    click('#library')
    click('[aria-label="Load Glass"]')
    click('[data-tab=tone]')
    assert find('#orbit [aria-label="Nightfall"]').count() == 0
    click('#customize')
    assert find('#stops input').nth(2).input_value() == '#8541EF'
    click('#library')
    # Earlier exports without palette data leave local palette choices alone.
    upload({k: v for k, v in data.items() if k != 'palettes'})
    find('#doChange').wait_for(state='visible')
    click('#doChange')
    assert find('#orbit [aria-label="Night sky"]').count() == 1
    bad_colors = [dict(row) for row in data['palettes']]
    bad_colors[0]['colors'] = ['000000']
    upload({**data, 'palettes':bad_colors})
    page.wait_for_function("document.getElementById('msg').textContent.includes('valid Refrain')", polling=50)
    assert find('#decision').is_hidden()
    page.evaluate("document.getElementById('msg').textContent=''")
    data['saved'][1]['customPalette'][1] = 'invalid'
    upload(data)
    page.wait_for_function("document.getElementById('msg').textContent.includes('valid Refrain')", polling=50)
    assert find('#decision').is_hidden()
    assert not errors, errors

    # Upgrade an older profile's single reusable custom swatch once.
    page.evaluate("""stops=>{
        localStorage.removeItem('refrain.palettes.v1')
        localStorage.setItem('refrain.palette.v1',JSON.stringify(stops))
    }""", stops)
    page.reload()
    click('[data-tab=tone]')
    click('#orbit [aria-label="Custom"]')
    click('#customize')
    assert find('#stops input').nth(2).input_value() == '#8541EF'

    # Changes to named palettes persist in place. Saved presets keep their exact colors.
    def palette_rows():
        return page.evaluate("JSON.parse(localStorage.getItem('refrain.palettes.v1'))")

    click('#cancelInk')
    count = len(palette_rows())
    custom_id = palette_rows()[0]['id']
    click('#editInk')
    assert find('#paletteName').input_value() == 'Custom'
    assert find('#applyInk').text_content() == 'Save changes'
    find('#stops input').first.fill('#A1B2C3')
    click('#cancelInk')
    assert palette_rows()[0]['colors'] == stops
    click('#editInk')
    find('#stops input').first.fill('#A1B2C3')
    click('#applyInk')
    assert palette_rows()[0]['colors'][0] == 'a1b2c3'
    assert palette_rows()[0]['id'] == custom_id and len(palette_rows()) == count
    click('#manageInks')
    click('[aria-label="Shortlist palette Deep space"]')
    click('[aria-label="Edit palette Deep space"]')
    find('#stops input').nth(3).fill('#11CCFF')
    click('#cancelInk')
    assert find('#paletteShelf').is_visible()
    assert find('[aria-label="Use palette Custom"]').get_attribute('aria-pressed') == 'true'
    click('[aria-label="Edit palette Deep space"]')
    assert find('#stops input').nth(3).input_value() == '#72E6FF'
    find('#stops input').nth(3).fill('#11CCFF')
    click('#applyInk')
    seed = next(row for row in palette_rows() if row['id'] == 'p0')
    assert seed['colors'][3] == '11ccff' and seed['flag'] == 'fav'
    assert len(palette_rows()) == count
    assert find('#orbit [aria-pressed=true]').get_attribute('data-id') == 'p0'
    click('#library')
    find('#nickname').fill('Edited seed')
    click('#saveAs')
    assert saved()[0]['customPalette'] == seed['colors']
    assert saved()[0]['paletteId'] == 'p0'
    with page.expect_download() as backup:
        click('#export')
    backup_data = json.loads(backup.value.path().read_text(encoding='utf-8'))
    page.evaluate("localStorage.removeItem('refrain.palettes.v1');localStorage.removeItem('refrain.palette.v1')")
    page.reload()
    click('#library')
    upload(backup_data)
    find('#doChange').wait_for(state='visible')
    click('#doChange')
    page.reload()
    click('[data-tab=tone]')
    click('#orbit [data-id=p0]')
    click('#editInk')
    assert find('#stops input').nth(3).input_value() == '#11CCFF'
    find('#stops input').nth(3).fill('#DDEEFF')
    click('#applyInk')
    click('#library')
    click('[aria-label="Load Edited seed"]')
    click('[data-tab=tone]')
    assert find('#inkName').text_content() == 'Current colors'
    click('#editInk')
    assert find('#stops input').nth(3).input_value() == '#11CCFF'
    click('#cancelInk')
    click('#orbit [aria-label="Custom"]')
    click('#editInk')
    assert find('#stops input').first.input_value() == '#A1B2C3'
    click('#cancelInk')
    click('#orbit [value="-1"]')
    click('#editInk')
    assert find('#applyInk').text_content() == 'Use colors'
    find('#stops input').nth(2).fill('#E38C22')
    click('#applyInk')
    assert find('#inkName').text_content() == 'Current colors'
    assert len(palette_rows()) == count
    assert not errors, errors

    # Hold only the inactivity timer so hover, focus, shelf and drag checks
    # are independent of the speed of the machine running this test.
    page.add_init_script("""
      const realTimeout=window.setTimeout,realClear=window.clearTimeout;
      window.setTimeout=(fn,ms,...args)=>{
        if(ms!==2300)return realTimeout(fn,ms,...args);
        window.idleCallback=fn;return -100;
      };
      window.clearTimeout=id=>{if(id===-100)window.idleCallback=null;else realClear(id)};
      window.goIdle=()=>{const fn=window.idleCallback;window.idleCallback=null;if(fn)fn()};
    """)
    page.reload()
    def asleep():
        return page.evaluate("document.body.classList.contains('sleep')")
    def only_visualization():
        page.wait_for_function("""() => {
          const layer=getComputedStyle(document.getElementById('controls'));
          return layer.display==='none' && layer.opacity==='0';
        }""", polling=50)
        assert find('#sky').evaluate("n=>getComputedStyle(n).cursor") == 'none'
        assert find('#controls :visible').count() == 0
        assert find('#ribbon').evaluate("""n=> !n.getContext('2d').getImageData(
            0,0,n.width,n.height).data.some(x=>x)""")
        assert find('#sky, #detailLayer').evaluate_all("ns=>ns.some(n=>n.getClientRects().length>0)")

    page.mouse.move(30, 280)
    assert float(find('nav').evaluate("n=>getComputedStyle(n).opacity")) < .8
    click('[data-tab=mood]')
    # Include even a status message that outlasts the fade.
    page.evaluate("() => { const m=document.getElementById('msg'); m.textContent='Saved'; m.hidden=false }")
    x, y = find('[data-tab=mood]').evaluate("n=>{const r=n.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}")
    page.evaluate('goIdle()')
    only_visualization()
    assert asleep() and find('#padShell').is_hidden()
    page.mouse.move(x+1, y)
    page.mouse.move(x, y+1)
    assert asleep()
    page.evaluate("document.getElementById('msg').hidden=true")
    assert find('#map').evaluate("n=>getComputedStyle(n).pointerEvents") == 'none'
    page.mouse.move(135, 260)
    assert not asleep() and find('[data-tab=mood]').get_attribute('aria-expanded') == 'true'
    area = find('#map').bounding_box()
    page.mouse.move(area['x']+120,area['y']+90)
    page.mouse.down()
    page.evaluate('goIdle()')
    assert not asleep()
    page.mouse.up()
    page.evaluate('goIdle()')
    assert asleep()
    page.mouse.wheel(0, 20)
    page.wait_for_function("!document.body.classList.contains('sleep')", polling=50)
    click('#library')
    find('#nickname').fill('Keep my draft')
    page.evaluate('goIdle()')
    only_visualization()
    assert asleep() and find('#shelf').is_hidden()
    assert find('#saveAs').evaluate("n=>getComputedStyle(n).pointerEvents") == 'none'
    page.keyboard.press('End')
    assert not asleep() and find('#nickname').input_value() == 'Keep my draft'
    assert find('#nickname').evaluate("n=>n===document.activeElement")
    page.keyboard.press('Escape')
    assert find('#library').evaluate("n=>n===document.activeElement")
    page.evaluate('goIdle()')
    assert asleep()
    page.keyboard.press('h')
    page.evaluate('goIdle()')
    page.mouse.move(100, 200)
    assert page.evaluate("document.body.classList.contains('zen')")
    click('#unhide')
    assert not page.evaluate("document.body.classList.contains('zen')")

    # Exercise Refrain's session loop and controller rays without a GPU or headset.
    page.reload()
    outcome = page.evaluate("""async () => {
        const calls=[], listeners={}, controller={targetRaySpace:{}};
        let callback, clock=performance.now();
        const session={
          inputSources:[controller],
          addEventListener:(type,fn)=>listeners[type]=fn,
          requestReferenceSpace:async()=>({}),updateRenderState(){},
          requestAnimationFrame:fn=>callback=fn,end:async()=>listeners.end()
        };
        Object.defineProperty(navigator,'xr',{value:{requestSession:async()=>session}});
        window.XRWebGLLayer=class {getViewport(){return {width:640,height:480}}};
        window.buildScene=()=>Object.assign((state,view)=>calls.push(view.menu),
          {gl:{isContextLost:()=>false,makeXRCompatible:async()=>{}}});
        const identity=()=>new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
        const head=identity(),ray=identity();
        const frame={getViewerPose:()=>({transform:{matrix:head},views:[{},{}]}),
          getPose:()=>({transform:{matrix:ray}})};
        const send=type=>listeners[type]({frame,inputSource:controller});
        const aim=(x,y)=>{
          ray[12]=(x-350)*1.66/700;ray[13]=-.15+(165-y)*1.66/700;
        };
        function tick(ms=60){
          calls.length=0;callback(clock+=ms,frame);
          if(calls.length!==2||calls[0]!==calls[1])throw Error('Inconsistent stereo panel');
          return calls[0];
        }
        await document.getElementById('vr').onclick();
        if(tick())throw Error('Panel must start closed');
        send('squeezestart');aim(350,82);
        const menu=tick(),start=menu.model.slice();
        send('selectstart');send('selectend');
        head[12]=.25;
        tick();
        if(start.some((v,i)=>v!==menu.model[i]))throw Error('Panel moved with head');
        aim(480,100);send('selectstart');send('selectend');
        aim(350,245);send('selectstart');tick();
        const mid=document.getElementById('sensitivity').value;
        if(tick(6000)?.opacity!==1)throw Error('A held slider must stay visible');
        aim(605,235);tick();send('selectend');
        aim(120,235);tick();
        const end=document.getElementById('sensitivity').value;
        aim(121,235);
        if(Math.abs(tick(2550)?.opacity-.5)>.01)throw Error('Expected halfway fade');
        if(tick(500))throw Error('Idle menu did not disappear');
        head[12]=.4;
        if(tick())throw Error('Head movement woke the controls');
        aim(320,230);
        if(tick()?.opacity!==1)throw Error('Controller movement should wake the panel');
        aim(1,230);tick();aim(-1,230);tick(3400);aim(2,230);
        if(tick(1600))throw Error('Edge jitter kept the panel visible');
        send('squeezestart');
        if(tick()?.opacity!==1||menu.model[12]===start[12])throw Error('Grip should recenter a sleeping panel');
        send('squeezestart');
        if(tick())throw Error('Grip should close panel');
        await session.end();
        return [mid,end,menu.canvas.width,menu.canvas.height];
    }""")
    assert outcome == ['0.5', '1', 1050, 495]
    assert find('#followToggle').get_attribute('aria-checked') == 'true'
    assert not find('#driveMood').is_checked()
    assert find('#vr').get_attribute('aria-pressed') == 'false'
    # Render the actual art, including the first frame after cache eviction.
    # A stationary camera should see stable texture as the moving parts turn.
    page.evaluate("""() => {
        const canvas=document.createElement('canvas'), paint=createBackdrop();
        canvas.width=320;canvas.height=180;
        const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
        const samples=new Set();
        function render(i,time){
          paint(g,{sky:skies.map((_,k)=>Number(i===k)),rig:{matrix:[1,0,0,0,1,0,0,0,1]},
            motion:[time,time],audio:[.25,.2,.3,.2]},canvas.width,canvas.height);
          const p=g.getImageData(0,0,canvas.width,canvas.height).data;
          let hash=0;
          for(let j=0;j<p.length;j+=4)hash=Math.imul(hash,31)+p[j]+3*p[j+1]+5*p[j+2]|0;
          return hash;
        }
        for(let i=1;i<skies.length;i++){
          const initial=render(i,0);
          if(initial!==render(i,0))throw Error(skies[i]+' has unstable texture');
          if(initial===render(i,4))throw Error(skies[i]+' is stationary');
          samples.add(initial);
        }
        if(samples.size!==skies.length-1)throw Error('Duplicate backgrounds');

        // Isolate scenery from foreground geometry and check actual RGB
        // values after compositing, including the separate Stars path.
        const scene=document.createElement('canvas'),draw=makeDesktopScene(scene);
        const sceneCtx=scene.getContext('2d');
        const rig={...flightRig(document.createElement('canvas'),false),copies:[]};
        function brightness(i,skyOpacity){
          draw({skyOpacity,sky:skies.map((_,k)=>Number(i===k)),rig,motion:[1,1],audio:[0,0,0,0],
            lift:0,x:0,y:0,realm:[0,0,0],voice:new Float32Array(12),colors:new Float32Array(15).fill(.5)},
            240,135,false,0);
          const p=sceneCtx.getImageData(0,0,240,135).data;
          let sum=0;
          for(let j=0;j<p.length;j+=4)sum+=p[j]+p[j+1]+p[j+2];
          return sum;
        }
        for(const i of skies.keys()){
          const full=brightness(i,1),half=brightness(i,.5);
          if(half<=0||half>=full||brightness(i,0)!==0)throw Error('Opacity failed for '+skies[i]);
        }
    }""")
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=['--disable-webgl', '--disable-gpu'])
        try:
            run(browser.new_page(viewport={'width': 1152, 'height': 730},
                                 device_scale_factor=.6, offline=True))
            print('Palette and preset management, migration, independent mood, paths, music, JSON, idle controls, simulated WebXR input and animated backgrounds passed.')
        finally:
            browser.close()
