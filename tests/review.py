"""蘇白 · Test the second review and batch warnings through the game UI."""
import copy,json,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
dest=root/'local'/'review'
dest.mkdir(parents=True,exist_ok=True)
sample=json.loads(next(row for row in (root/'prompts/lesson.txt').read_text('utf8').splitlines() if row.startswith('{"version"')))


def part(i):
    u=copy.deepcopy(sample)
    u['batch']={'index':i,'total':2}
    for q in u['questions']:
        q['stem']+=' '+str(i)
    u['facts']={'price':str(i+7)+' 元/杯','sale':'每滿3杯折2元（可累計）'}
    u['lessons'][0]['example'][0]='折後付了15元'
    u['questions'][1]['stem']='Answer '+u['questions'][1]['answer']+'? '+str(i)
    return json.dumps(u,ensure_ascii=False)


def journey(b,lang,locale):
    p=b.new_page(viewport={'width':390,'height':844},permissions=['clipboard-read','clipboard-write'])
    p.set_default_timeout(7500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.goto((root/'index.html').as_uri())
    f=p.frame_locator('#adventure')
    loc=f.locator
    m=lambda k:loc('[data-m="'+k+'"]')
    f.locator('#starterLang').select_option(str(lang))
    loc('.starter-dialog .gold').click()
    loc('[data-quick=import]').click()
    m('next').click()
    expect(loc('.m-copy')).to_contain_text(p.evaluate("t('mLimits')"))
    m('direct').click()
    raw=loc('#raw')
    if os.getenv('SD_PLAN_DIR') and lang==0:
        folder=Path(os.environ['SD_PLAN_DIR'])/'免費版複驗2'/'精靈回歸'
        rows=json.loads((folder/'cases.json').read_bytes())
        assert len(rows)==12
        parts=[]
        for row in rows:
            text=(folder/row['file']).read_text('utf8')
            if row['outline']:
                raw.fill(text)
                expect(loc('.m-progress')).to_contain_text('收到大綱')
                expect(m('learn')).to_have_count(0)
                expect(m('partial')).to_have_count(0)
            else:
                parts.append(text)
                raw.fill('\n'.join(parts))
                if len(parts)<4:
                    expect(loc('.m-progress')).to_contain_text(f'已收到第 {len(parts)} 批，共 4 批')
                    expect(m('learn')).to_have_count(0)
        assert len(parts)==4
        for source in [parts,parts[::-1]]:
            raw.fill('\n'.join(source))
            expect(m('learn')).to_be_visible()
            expect(loc('#preview')).to_contain_text('4 課・8 題')
        print('8 plans, 4 actual batches, forward and reverse OK',flush=True)
    text=part(2)+'\n'+part(1)
    long_title='Book'*12
    original=sample['title']
    raw.fill(text.replace(json.dumps(original,ensure_ascii=False),json.dumps(long_title)))
    loc('#shortTitle').fill(original)
    m('rename').click()
    expect(loc('.m-warnings')).to_contain_text('8 元')
    assert long_title in raw.input_value()
    raw.fill(text)
    warnings=loc('.m-warnings')
    for key in ['factConflict','priceConflict','answerOverlap']:
        expect(warnings).to_contain_text(p.evaluate('key=>t(key)',key))
    for phrase in ['8 元','9 元','15 元','#1 / q2']:
        expect(warnings).to_contain_text(phrase)
    assert p.evaluate('state.units.length')==0
    m('review').click()
    expect(loc('#reviewInfo')).to_contain_text('✓')
    assert p.evaluate('navigator.clipboard.readText()').replace('\r\n','\n')==(root/'prompts/review'/(locale+'.txt')).read_text('utf8')
    assert raw.input_value()==text and p.evaluate('state.units.length')==0
    p.screenshot(path=dest/(locale+'.png'))
    m('learn').click()
    expect(p.locator('#notice')).to_contain_text(p.evaluate("t('reviewHint')"))
    loc('#lpNext').wait_for()
    data=p.evaluate('state.units[0]')
    assert 'facts' not in data and 'batch' not in data and len(data['questions'])==4
    assert [q['answer'] for q in data['questions']]==[q['answer'] for q in sample['questions']]*2
    assert not errors,errors
    print(locale,'review copy, warnings, strict save and answers OK',flush=True)
    p.context.close()


with sync_playwright() as pl:
    b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio'])
    for i,locale in enumerate(['zh','en','ja']):
        journey(b,i,locale)
    b.close()
