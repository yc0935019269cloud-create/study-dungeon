"""Exercise the whole outline → batches → lesson journey in each UI language."""
import copy
import json
import re
import subprocess
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
out = root/'local'/'material-journey'
out.mkdir(parents=True, exist_ok=True)
unit = json.loads(subprocess.check_output(['node', str(root/'tests/fixture.cjs')]))
unit.update(version=3, id='balance', subject='other', title='Balance')
for q in unit['questions']:
    q['type'] = 'single'

languages = [
    ('zh-Hant', '', '章節大綱與分批表\n第 1/2 批：加法\n第 2/2 批：驗算\n請回「下一批」。',
     '下一批', '收到大綱了', '已收到第 1 批，共 2 批', '先存現有部分', '改科目'),
    ('en', '-en', 'Chapter outline and batch plan\nBatch 1/2: Addition\nBatch 2/2: Check your answer\nReply “Next batch”.',
     'Next batch', 'Outline received', 'Received batch 1 of 2', 'Keep only these batches', 'Change subject'),
    ('ja', '-ja', '章の目次と分割計画\n第1回：足し算\n第2回：検算\n「次のバッチ」と返信してください。',
     '次のバッチ', '目次を受け取りました', '全 2 回のうち第 1 回まで受け取りました', '今ある分だけ保存', '科目を変更')
]


def batch(index, total=2, invalid=False):
    part = copy.deepcopy(unit)
    part['batch'] = {'index': index, 'total': total}
    for q in part['questions']:
        q['stem'] = f'{index}. '+q['stem']
    if invalid:
        part['questions'][0]['answer'] = 'Z'
    return json.dumps(part, ensure_ascii=False)


def trip(browser, width, height, lang):
    locale, suffix, outline, next_batch, plan, progress, partial, change = languages[lang]
    tag = f'{width}-{locale}'
    page = browser.new_page(viewport=dict(width=width, height=height),
                            permissions=['clipboard-read', 'clipboard-write'])
    page.set_default_timeout(6500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    game = page.frame_locator('#adventure')
    raw = game.locator('#raw')
    dialog = game.locator('#materials')

    def action(key):
        return game.locator(f'[data-m="{key}"]')

    def shot(name):
        assert not page.locator('header nav:visible,#classicControls:visible').count()
        assert not re.search(r'\b(?:JSON|id|regex|MiB|v[23])\b|L\d+ · C\d+', dialog.inner_text())
        assert dialog.evaluate('e=>e.clientWidth>=e.scrollWidth-1')
        page.screenshot(path=out/f'{tag}-{name}.png')

    def copy_next(label):
        expect(game.locator('.m-progress')).to_contain_text(label)
        expect(game.locator('#error,[role=alert]:visible')).to_have_count(0)
        expect(action('learn')).to_have_count(0)
        expect(action('fight')).to_have_count(0)
        assert page.evaluate('state.units.length') == 0
        btn = action('nextBatch')
        expect(btn).to_contain_text(next_batch)
        pos = btn.bounding_box()
        assert 0 <= pos['y'] and pos['y']+pos['height'] <= height
        page.evaluate("navigator.clipboard.writeText('---')")
        btn.click()
        expect(btn).to_contain_text('✓')
        assert page.evaluate('navigator.clipboard.readText()') == next_batch
        assert raw.evaluate("e=>e===e.ownerDocument.activeElement")

    def paste(text):
        page.evaluate('s=>navigator.clipboard.writeText(s)', text)
        page.keyboard.press('Control+v')

    try:
        page.goto((root/'index.html').as_uri())
        game.locator('#starterLang').select_option(str(lang))
        game.locator('.starter-dialog .gold').click()
        game.locator('[data-quick=import]').click()
        game.locator('#notes').fill('1+2=3')
        action('next').click()
        page.reload()
        expect(game.locator('.m-copy p').first).to_contain_text(next_batch)
        assert game.locator('.m-copy p').first.locator('br').count() == 1
        shot('instructions')
        action('copy0').click()
        expect(game.locator('#copied')).to_contain_text('✓')
        prompt = (root/'prompts'/f'lesson{suffix}.txt').read_text('utf8')
        assert page.evaluate('navigator.clipboard.readText()').replace('\r\n','\n') == prompt.rstrip('\n')+' 1+2=3'+('\n' if prompt.endswith('\n') else '')
        action('direct').click()
        # A planning reply can also include an example object. Do not import the example.
        example = ['範例', 'Example', '見本'][lang]
        for snippet in [json.dumps(unit), batch(1)]:
            raw.fill(outline+'\n'+example+'\n'+snippet)
            expect(game.locator('.m-progress')).to_contain_text(plan)
            expect(action('learn')).to_have_count(0)
            expect(action('partial')).to_have_count(0)
        raw.fill(outline)
        shot('outline')
        expect(action('partial')).to_have_count(0)
        copy_next(plan)
        paste(batch(1))
        expect(raw).to_have_value(batch(1))
        expect(action('partial')).to_have_text(partial)
        shot('first')
        page.reload()
        expect(raw).to_have_value(batch(1))
        copy_next(progress)
        paste('\n'+batch(2))
        expect(raw).to_have_value(batch(1)+'\n'+batch(2))
        expect(action('nextBatch')).to_have_count(0)
        expect(action('learn')).to_be_visible()
        shot('complete')
        action('learn').click()
        game.locator('#lpNext').wait_for()
        assert game.locator('#lpNext').evaluate("e=>LEARN_UI.curPage().p==='balance' && LEARN_UI.curPage().l==='l1'")
        saved = page.evaluate('state.units')
        assert len(saved) == 1 and len(saved[0]['questions']) == 4
        assert [lesson['check'] for lesson in saved[0]['lessons']] == ['q1','q3']
        game.locator('#btnHome').click()
        game.locator('#toolBtn').click()
        game.locator('#libraryMini').click()
        action('more0').click()
        expect(game.locator('#extra0')).to_contain_text(change)
        shot('library')
        action('add').click()
        action('direct').click()
        for bad in [batch(2), batch(1,3)+batch(3,3), batch(1,invalid=True), batch(1)[:-1], prompt, 'Plain text']:
            raw.fill(bad)
            expect(game.locator('#error')).to_be_visible()
            expect(action('nextBatch')).to_have_count(0)
            expect(action('learn')).to_have_count(0)
        raw.fill(batch(1,5)*2+batch(2,5))
        expect(game.locator('.m-progress b')).to_contain_text(re.compile('2.*5|5.*2'))
        action('partial').click()
        expect(action('copyAs')).to_be_visible()
        assert page.evaluate('state.units') == saved
        assert not errors, errors
        print(tag, 'outline, clipboard, append, reload, merge, lesson, library, errors and partial OK', flush=True)
    except Exception:
        page.screenshot(path=out/f'{tag}-failed.png')
        print(errors, dialog.inner_text() if dialog.count() else 'no dialog', flush=True)
        raise
    finally:
        page.context.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel='msedge', headless=True, args=['--mute-audio'])
    for size in [(1366,768),(390,844)]:
        for language in range(3):
            trip(browser, *size, language)
    browser.close()
