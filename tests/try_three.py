"""蘇白 · First-session physics trial, actual clicks, language and save isolation."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
out = root/'local'/'three'
out.mkdir(parents=True, exist_ok=True)
url = (root/'index.html').as_uri()
labels = [
    ('先玩三題','用自己的題','再試一次','新增教材','先做第一份教材','試玩範例'),
    ('Try 3 questions','Use my questions','Try again','Add materials','Make your first lesson','Try a sample'),
    ('まずは3問','自分の問題で','もう一度','教材を追加','最初の教材を作ろう','お試し'),
]

def trip(browser,width,height,lang):
    page = browser.new_page(viewport=dict(width=width,height=height), has_touch=width==390)
    page.set_default_timeout(9000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    game=page.frame_locator('#adventure')
    loc=game.locator
    tag=f'{width}-{lang}'
    clicks=[]
    def shot(label):
        assert not page.locator('#classicControls:visible,header nav:visible').count()
        assert loc('html').evaluate('e=>e.scrollWidth<=innerWidth')
        page.screenshot(path=out/f'{tag}-{label}.png')
    def tap(selector):
        item=loc(selector)
        item.wait_for()
        pos=item.bounding_box()
        assert pos['y']>=0 and pos['y']+pos['height']<=height and pos['x']>=0 and pos['x']+pos['width']<=width,(selector,pos)
        clicks.append(selector)
        if width==390:item.tap()
        else:item.click()
    def saved():
        return page.evaluate("""async()=>{
          await Vault.flush()
          return new Promise((yes,no)=>{
            const req=indexedDB.open('study-dungeon-local-v2')
            req.onsuccess=()=>{
              const db=req.result, row=db.transaction('state').objectStore('state').get('local')
              row.onsuccess=()=>{yes(row.result.state);db.close()}
              row.onerror=no
            }
            req.onerror=no
          })
        }""")
    def switch(i):
        loc('#toolBtn').click()
        loc('#language').select_option(str(i))
    try:
        page.goto(url)
        loc('#starterLang').select_option(str(lang))
        loc('.starter-dialog .gold').click()
        loc('#camp').wait_for()
        initial=saved()
        assert initial['units']==[] and initial['records']=={}
        sample,own,retry,add,old,legacy=labels[lang]
        custom='[data-quick=import]'
        expect(loc('#sample')).to_have_text(sample)
        expect(loc(custom)).to_have_text(own)
        assert abs(loc('#sample').bounding_box()['y']-loc(custom).bounding_box()['y'])<2
        shot('camp')
        tap('#sample')
        loc('#qpanel .opt').first.wait_for()
        assert not loc('.modal:visible,#padPanel:visible').count()
        assert page.evaluate('Adventure.trial && Adventure.demo && state.units.length===1')
        assert loc('#qpanel').evaluate('e=>CUR.s.queue.length===3 && CUR.s.queue.every((id,i)=>id===QB.questions[i].id)')
        for i,key in enumerate('BCD'):
            question=page.evaluate('i=>state.units[0].questions[i]',i)
            expect(loc('.qtext')).to_have_text(question['stem'])
            expect(loc('#qpanel .opt')).to_have_count(4)
            shot('q'+str(i+1))
            tap('.opt[data-l=A]')
            if not i:assert len(clicks)==2,clicks
            expect(loc('.next-btn')).to_have_text(retry)
            expect(loc('.opt.wrong')).to_have_attribute('data-l','A')
            expect(loc('.opt.correct')).to_have_attribute('data-l',key)
            text=loc('.explain').inner_text()
            for part in question['steps']+question['feedback']:
                assert part in text,(part,text)
            if i==1:
                shot('misconception')
                other=(lang+1)%3
                switch(other)
                expect(loc('.next-btn')).to_have_text(labels[other][2])
                assert question['stem']!=loc('.qtext').inner_text()
                expect(loc('.opt.wrong')).to_have_attribute('data-l','A')
                switch(lang)
                expect(loc('.qtext')).to_have_text(question['stem'])
            tap('.next-btn')
            expect(loc('.qtext')).to_have_text(question['stem'])
            assert not loc('.opt:disabled').count()
            tap('.opt[data-l='+key+']')
            expect(loc('.opt.correct')).to_have_attribute('data-l',key)
            assert loc('#qpanel').evaluate('e=>CUR.s.mon.hp')==20-i*10
            if i<2:tap('.next-btn')
        expect(loc('#trialCreate')).to_contain_text(add)
        shot('finish')
        assert saved()==initial and page.evaluate('personal')==initial
        tap('#trialCreate')
        loc('#notes').wait_for()
        expect(loc('#materialTitle')).to_have_text(add)
        assert page.evaluate('!personal && !Adventure.trial && !state.units.length')
        assert saved()==initial
        shot('wizard')
        loc('[data-m=close]').click()
        loc('#materials').wait_for(state='detached')
        tap(custom)
        loc('#notes').wait_for()
        loc('[data-m=close]').click()
        loc('#materials').wait_for(state='detached')
        tap('#sample')
        loc('#qpanel .opt').first.wait_for()
        tap('#btnHome')
        loc('#camp').wait_for()
        assert page.evaluate('!personal && !Adventure.trial') and saved()==initial
        page.reload()
        loc('#camp').wait_for()
        expect(loc('.try-row')).to_have_count(0)
        expect(loc(custom)).to_contain_text(old)
        expect(loc('#sample')).to_have_text(legacy)
        shot('old-empty')
        tap('#sample')
        loc('#qpanel').wait_for()
        assert page.evaluate('!Adventure.trial && Adventure.demo && state.units[0].id==="rain-cup"')
        page.reload()
        loc('#camp').wait_for()
        assert saved()==initial
        page.evaluate("""async()=>{state.units=[Adventure.random()];state.xp=27;state.gems=13;
                         state.records['rain-cup/q1']={streak:2,miss:1,due:1234};await save()}""")
        prior=saved()
        page.reload()
        loc('#camp').wait_for()
        expect(loc('.try-row,#sample')).to_have_count(0)
        expect(loc('[data-quick=learn]')).to_be_visible()
        assert saved()==prior and prior['xp']==27 and prior['records']['rain-cup/q1']['streak']==2
        shot('old-units')
        assert not errors,errors
        print(tag,'2 clicks including answer; 3 retries; 1-click wizard; original saves identical',flush=True)
    except Exception:
        page.screenshot(path=out/f'{tag}-failed.png')
        print(tag,errors,loc('body').inner_text()[-650:],flush=True)
        raise
    finally:
        page.context.close()

with sync_playwright() as playwright:
    b=playwright.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-audio-output'])
    for size in [(1366,768),(390,844)]:
        for lang in range(3):
            trip(b,*size,lang)
    b.close()
