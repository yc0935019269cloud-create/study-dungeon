"""蘇白 · Offline Edge regressions for PDF pagination and numbered revisions."""
import copy
import json
import re
from pathlib import Path

import fitz
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
out = root/'local'/'pdf-edges'
out.mkdir(parents=True, exist_ok=True)
unit = json.loads(next(x for x in (root/'prompts'/'lesson.txt').read_text('utf8').splitlines()
                       if x.startswith('{"version":')))
long_line = 'Energy and motion. '*330


def fixtures():
    with fitz.open() as doc:
        page = doc.new_page(width=10000, height=600)
        page.insert_text((24, 60), long_line, fontsize=2)
        doc.new_page(width=600, height=600)
        doc.save(out/'long-line.pdf')
    with fitz.open() as doc:
        page = doc.new_page(width=640, height=900)
        for col, x in [('A', 24), ('B', 334)]:
            page.insert_text((x, 32), '## Topic '+col, fontsize=13)
            for i in range(72):
                page.insert_text((x, 50+i*11), f'{col}{i:02d} Energy, motion and time. Compare forces and distance.', fontsize=8)
        doc.save(out/'columns.pdf')
    with fitz.open() as doc:
        page = doc.new_page()
        for i, label in enumerate(['## AA', 'abc', '## BB', 'xyz']):
            page.insert_text((40, 48+i*20), label)
        doc.save(out/'scan.pdf')


def packet(n, total, title, version='old'):
    u = copy.deepcopy(unit)
    u.update(id='my-lesson', title=title, subject='auto', batch={'index': n, 'total': total})
    u['lessons'][0]['goal'] = f'{version}-{n}'
    for q in u['questions']:
        q['stem'] += f' ({n})'
    return json.dumps(u, ensure_ascii=False)


def journey(b, lang, width, pdf=None):
    tag = f'{width}-{lang}-{pdf or "paste"}'
    c = b.new_context(viewport=dict(width=width, height=844), has_touch=width < 600,
                      permissions=['clipboard-read', 'clipboard-write'])
    p = c.new_page()
    p.set_default_timeout(7500)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    p.goto((root/'index.html').as_uri())
    f = p.frame_locator('#adventure')
    loc = f.locator
    m = lambda k: loc('[data-m="'+k+'"]')
    clip = lambda: p.evaluate('navigator.clipboard.readText()').replace('\r\n', '\n')
    shot = lambda name: p.screenshot(path=out/(tag+'-'+name+'.png'))
    try:
        loc('#starterLang').select_option(str(lang))
        loc('.starter-dialog .gold').click()
        loc('[data-quick=import]').click()
        if pdf:
            loc('#pdf').set_input_files(out/(pdf+'.pdf'))
            expect(m('next')).to_be_enabled(timeout=30000)
        else:
            loc('#notes').fill('\n'.join(f'[[PDF 1 · {i} ?]]\n## Topic {i}\nBody {i}' for i in range(1, 7)))
        notes = loc('#notes').input_value()
        job = p.evaluate('([notes,k])=>Planner.create({notes},k)', [notes, lang])
        title = job['title']
        batches = job['batches']
        total = len(batches)
        assert total >= 2
        for part in batches:
            body = re.sub(r'^\[\[PDF .*?\]\]\n?', '', part['source'], flags=re.M)
            assert body.strip() and len(part['source']) <= 6000
            assert '[[PDF 1 · ' in part['source']
        if pdf == 'long-line':
            assert len(notes) == 6299 and total == 2
            assert sum(x['source'].count('Energy and motion.') for x in batches) == 330
            assert batches[-1]['scan'] and '2' in batches[-1]['scan']
        if pdf == 'columns':
            content = '\n'.join(x['source'] for x in batches)
            assert re.findall(r'[AB]\d{2}', content) == [f'{col}{i:02d}' for col in 'AB' for i in range(72)]
            assert all(x['label'].startswith('PDF 1 · 1') for x in batches)
        if pdf == 'scan':
            assert total == 2 and all('1' in x['scan'] and '未核對' in x['prompt'] for x in batches)
        m('next').click()
        shot('plan')
        if pdf != 'columns':
            hint = loc('.m-batch .m-scan').first
            expect(hint).to_contain_text(['沒有也可以', 'page ', '添付できなくても'][lang])
            assert hint.evaluate('e=>getComputedStyle(e).fontWeight') == '400'
            if lang == 1:
                assert 'pages ' not in hint.inner_text()
        m('copy0').click()
        expect(loc('.m-batch [role=status]').first).to_contain_text('✓')
        assert clip() == batches[0]['prompt']
        m('direct').click()
        area = loc('#raw')
        replies = [packet(n, total, title) for n in range(1, total+1)]
        area.fill(replies[0])
        if pdf != 'columns':
            expect(loc('.m-progress .m-scan')).to_contain_text(['沒有也可以', 'page ', '添付できなくても'][lang])
        m('nextBatch').click()
        assert clip() == batches[1]['prompt']
        if pdf:
            area.fill('\n'.join(replies))
            expect(m('learn')).to_be_visible()
            m('prev').click()
            m('prev').click()
            loc('#notes').fill('[[PDF 1 · 1]]\nA long enough physics course on motion')
            m('next').click()
            m('direct').click()
            area.fill(packet(1, 6, title))
            expect(loc('#error')).to_contain_text(p.evaluate("t('mMismatchPlan')"))
            assert not m('nextBatch').count() and not m('learn').count()
            shot('mismatch')
        else:
            assert total == 6
            old = '\n'.join(replies)
            new = packet(4, total, title, 'new')
            invalid = json.loads(new)
            invalid['questions'][0]['answer'] = 'Z'
            area.fill(old+'\n'+json.dumps(invalid))
            expect(loc('#error')).to_be_visible()
            assert not m('learn').count() and not m('undoBatch').count()
            area.fill(old+'\n'+new)
            expect(m('undoBatch')).to_be_visible()
            m('undoBatch').click()
            assert area.input_value() == old
            # Multi-file imports must still reject conflicting copies.
            loc('#file').set_input_files([dict(name=f'{i}.txt', mimeType='text/plain', buffer=part.encode())
                                          for i, part in enumerate([*replies, new])])
            expect(loc('#error')).to_contain_text(p.evaluate("t('batchConflict')"))
            assert not m('learn').count()
            area.fill(old)
            for point in ['end', 'middle', 'selection']:
                m('boost3').click()
                expect(m('boost3')).to_contain_text(p.evaluate("t('mReplace')"))
                assert 'Topic 4' in clip()
                p.evaluate('v=>navigator.clipboard.writeText(v)', new)
                if point == 'end':
                    area.click()
                    p.keyboard.press('Control+End')
                elif point == 'middle':
                    area.evaluate('e=>e.setSelectionRange(5,5)')
                p.keyboard.press('Control+v')
                expect(loc('#batchUpdate')).to_contain_text(p.evaluate("t('mUpdatedBatch').replace('{0}', '4')"))
                assert not loc('#error').count() and m('learn').count()
                assert area.input_value() == old.replace(replies[3], new)
                if point == 'end':
                    shot('updated')
                if point != 'selection':
                    m('undoBatch').click()
                    assert area.input_value() == old
            m('learn').click()
            loc('#lpNext').wait_for()
            assert p.evaluate("state.units[0].lessons.map(l=>l.goal)") == [
                'old-1', 'old-2', 'old-3', 'new-4', 'old-5', 'old-6']
        assert not errors, errors
        print(tag, total, 'OK', flush=True)
    except Exception:
        shot('failed')
        print(tag, errors, loc('body').inner_text()[-450:], flush=True)
        raise
    finally:
        c.close()


if __name__ == '__main__':
    fixtures()
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio'])
        for pdf in ('long-line', 'columns', 'scan'):
            journey(b, 0, 390, pdf)
        for lang in range(3):
            journey(b, lang, 390)
        journey(b, 0, 1366)
        b.close()
