"""Wave 1 本機回歸"""
import json, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from silent_edge import SilentEdge

root = Path(__file__).resolve().parents[1]
out = root/'local/w1'
out.mkdir(parents=True, exist_ok=True)
before = len(sys.argv)>1
url = ((Path(sys.argv[1]).resolve() if before else root)/'index.html').as_uri()
unit = json.loads(subprocess.check_output(['node',str(root/'tests/fixture.cjs')]))
for i,q in enumerate(unit['questions']):
    q.update(stem=['12 + 12 = ?','14 + 10 = ?'][i],options=['23','24','25','26'],answer='B',
             ref='12 + 12',steps=['12 + 12','24','24 − 12 = 12'],feedback=['−1','✓','+1','+2'])
unit['lessons'][0]['example']=['12 + 1','13','13 − 1 = 12']
unit.update(subject='math')
errors = []
def check(ok,*info):
    if not ok:
        print('FAIL',*info,flush=True)
        errors.append(info)

def frame():
    f = p.wait_for_selector('#adventure').content_frame()
    f.wait_for_load_state()
    return f

def shot(name):
    p.wait_for_timeout(350)
    p.screenshot(path=out/f"{w}-{name}-{'before' if before else 'after'}.png")
    if name!='載入':
        audit(name)

def audit(name):
    bad = f.evaluate("""() => {
      const d=document.documentElement, a=[]
      if(d.scrollWidth>innerWidth)a.push(['overflow',d.scrollWidth])
      for(let e of document.querySelectorAll('button,select,summary,input,a[href],.chip,label.px-btn,textarea')) {
        if(!e.checkVisibility()||e.disabled||e.closest('#padPanel')||!e.offsetWidth)continue
        if(e.type==='checkbox')e=e.closest('label')||e
        if(e.matches('.px-btn') && (e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1))
          a.push(['clipped',e.id||e.innerText.slice(0,16),e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight])
        if(innerWidth<=400&&(e.offsetWidth<44||e.offsetHeight<44))a.push([e.id||e.className||e.tagName,e.offsetWidth,e.offsetHeight])
      }
      return a
    }""")
    check(not bad,w,name,bad[:12])

hit="""e=>{const r=e.getBoundingClientRect();return [Math.round(r.y),Math.round(r.bottom),e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))]}"""
def exercise_questions():
    # 保留舞台和原本的版面，隔離上題綁定在舊容器的 Enter 監聽。
    f.evaluate("qpanel.replaceWith(qpanel.cloneNode(false))")
    for kind in ('single','multi','fill','open'):
        for ok in (False,True):
            f.evaluate("""([type,ok])=>{
              window.advanced=0; window.grade=null
              const panel=document.querySelector('#qpanel')
              window.current=QV.render(panel,{...QB.questions[0],type,key:type==='multi'?'AB':'A',accept:type==='fill'?['4']:null},
                {onNext:()=>advanced++,onAnswer:r=>grade=r.ok})
              scrollTo(0,0)
              const a=panel.querySelector('.answers'), click=s=>a.querySelector(s).click()
              if(type==='fill'){a.querySelector('input').value=ok?'4':'3';click('button')}
              else if(type==='open'){click('button');click(ok?'.green':'.red')}
              else {click(ok?'[data-l=A]':'[data-l=C]');if(type==='multi'){click('[data-l=B]');click('.confirm')}}
              document.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))
            }""",[kind,ok])
            check(f.evaluate('advanced===0') and f.evaluate('grade')==ok,'防連按',kind,ok)
            p.wait_for_timeout(380)
            for sel in ['.next-btn','.verdict']:
                r=f.locator('#qpanel '+sel).first.evaluate(hit)
                check(r[2] and r[0]>=0 and r[1]<=h,w,kind,ok,sel,r)
            p.keyboard.press('Enter')
            check(f.evaluate('advanced===1'),'Enter',kind,ok)
            f.evaluate('current.destroy()')
    print(w,'四種題型 × 正誤完成')

def matrix():
    for lang in range(3):
        p.evaluate("v=>localStorage.setItem('dng2.lang',v)",str(lang))
        p.reload()
        global f
        f=frame()
        p.wait_for_timeout(200)
        check(f.evaluate('parent.Adventure.language')==lang,'語言',lang)
        for width in ([360,390] if w==390 else [1280]):
            p.set_viewport_size(dict(width=width,height=h))
            for zoom in (1,1.25,1.5):
                f.evaluate('v=>document.documentElement.style.zoom=v',str(zoom))
                for screen in ('hub','bank','wrong','settings'):
                    f.evaluate('s=>App.go(s)',screen)
                    p.wait_for_timeout(65)
                    audit((lang,width,zoom,screen))
                    if zoom==1 and width<=390:
                        check(f.evaluate("""()=>topTitle.offsetWidth>=56&&topbar.offsetHeight<75"""),'頂列',lang,width,screen)
                    if zoom==1 and screen=='settings' and width<=390:
                        gaps=f.evaluate("""()=>[...document.querySelectorAll('label.row>input[type=checkbox]')].map(e=>{
                          const a=e.getBoundingClientRect(),range=document.createRange()
                          range.selectNodeContents(e.parentNode.lastChild)
                          const b=range.getClientRects()[0]
                          return b?Math.abs(a.y+a.height/2-b.y-b.height/2):99
                        })""")
                        check(len(gaps)>=4 and max(gaps)<=6,'勾選框',lang,width,gaps)
            f.evaluate("document.documentElement.style.zoom=''")
        f.evaluate("App.go('hub')")
        f.click('#toolBtn')
        audit('工具')
        f.click('#toolBtn')
        f.evaluate("Realm.exit('library')")
        audit(('教材',lang))
        f.click('[data-m=add]')
        for _ in range(2):
            if f.locator('#notes').count(): break
            f.click('[data-m=prev]')
        audit(('精靈第一步',lang))
        f.fill('#notes','2+2')
        f.click('[data-m=next]')
        audit('精靈第二步')
        f.click('[data-m=direct]')
        audit(('精靈第三步',lang))
        f.click('[data-m=close]')
        f.wait_for_selector('#materials[open] [data-m=add]')
        f.click('#materials[open] [data-m=close]')
        f.wait_for_selector('#materials',state='detached')
        f.evaluate("App.go('wrong');Object.keys(Store.wrong).forEach(id=>delete Store.wrong[id]);App.go('wrong')")
        f.click('#ql button')
        check(f.evaluate("!!document.querySelector('[data-bank-tab=bank][aria-current]')"),'去刷題')
        f.evaluate("Store.wrong[QB.questions[0].id]={done:true,n:1,t:1};App.go('wrong')")
        f.click('#ql button')
        check(f.locator('#ql .qrow').count()>0,'清除篩選')
        p.evaluate("id=>Materials.enter('learn',id)",unit['id'])
        f=frame()
        f.wait_for_selector('#lpNext')
        audit('學習')
        p.evaluate("id=>Materials.enter('fight',id)",unit['id'])
        f=frame()
        if f.locator('.modal.narrow > .row .gold').count():
            f.click('.modal.narrow > .row .gold')
        f.wait_for_selector('.opt')
        f.evaluate('U.clearModals()')
        p.wait_for_timeout(250)
        audit(('戰鬥',lang))
        f.evaluate("void U.confirm('確認','?')")
        audit(('確認',lang))
        p.keyboard.press('Escape')
        print(w,'語言',lang,'完成',flush=True)

def race():
    for lang in range(3):
        for repeat in range(5):
            p=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
            p.set_default_timeout(6000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.add_init_script("if(window===top)localStorage.setItem('dng2.lang','%s')"%lang)
            p.goto(url)
            game=p.wait_for_selector('#adventure').content_frame()
            game.click('.starter-dialog .gold')
            game.wait_for_selector('[data-quick=import]')
            p.evaluate('()=>Vault.flush()')
            held=[]
            def delay_image(route):
                if not held and route.request.frame != p.main_frame:
                    held.append(route)
                else:
                    route.continue_()
            p.route('**/*.png',delay_image)
            p.reload(wait_until='domcontentloaded')
            f=p.wait_for_selector('#adventure').content_frame()
            f.wait_for_selector('[data-quick=import]')
            phase=f.evaluate('''()=>{
              const phase=document.readyState
              document.querySelector('[data-quick=import]').click()
              const notes=document.querySelector('#notes')
              notes.value='2 + 2';notes.dispatchEvent(new Event('input',{bubbles:true}))
              return phase
            }''')
            check(phase=='interactive' and held and f.evaluate('parent.Adventure.language')==lang,'載入時機',phase)
            for request in held: request.continue_()
            p.unroute('**/*.png')
            f.wait_for_load_state()
            check(f.locator('#materials').count()==1 and f.locator('#notes').first.input_value()=='2 + 2','草稿',lang,repeat)
            f.evaluate("Realm.exit('import');Realm.exit('import')")
            check(f.locator('#materials').count()==1 and f.locator('#notes').first.input_value()=='2 + 2','連續入口',lang,repeat)
            if repeat==0:
                p.goto(url)
                f=p.wait_for_selector('#adventure').content_frame()
                f.wait_for_load_state()
                check(f.locator('#materials').count()==1 and f.locator('#notes').first.input_value()=='2 + 2','重載')
            p.close()
    print('三語各五次載入完成',flush=True)

def network():
    import threading, http.server, functools, time
    class Handler(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*args): pass
        def handle(self):
            try: super().handle()
            except ConnectionError: pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    start=f'http://127.0.0.1:{srv.server_port}/'
    p=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
    p.on('response',lambda r:check(r.status!=404,r.url))
    p.on('request',lambda r:check(not r.url.startswith('http') or r.url.startswith(start),r.url))
    p.on('pageerror',lambda e:errors.append(str(e)))
    c=p.context.new_cdp_session(p)
    c.send('Network.enable')
    c.send('Network.emulateNetworkConditions',dict(offline=False,latency=150,downloadThroughput=200000,uploadThroughput=93750))
    t=time.monotonic()
    p.goto(start,wait_until='commit')
    p.wait_for_selector('#boot strong',timeout=2500)
    first=time.monotonic()-t
    check(first<=2.5,'首屏',first)
    samples=0
    while time.monotonic()-t<80:
        boot,ready=p.evaluate("""()=>[!!document.querySelector('#boot strong')?.offsetWidth,
          !!document.querySelector('#adventure')?.contentDocument?.querySelector('.starter-dialog .gold')?.offsetWidth]""")
        check(boot or ready,'空白')
        samples+=1
        if ready:break
        p.wait_for_timeout(500)
    check(ready,'慢網')
    p.wait_for_selector('#boot',state='detached',timeout=500)
    print('慢網',round(first,2),samples,round(time.monotonic()-t,2),flush=True)
    p.frame_locator('#adventure').locator('.starter-dialog .gold').click()
    p.close()
    srv.shutdown()
    p=b.new_page()
    p.route('**/core/game/main.js',lambda r:r.abort())
    p.goto(url)
    p.wait_for_selector('#boot button',timeout=16000)
    print('重試按鈕',p.evaluate('Math.round(performance.now())'),'ms')
    p.unroute('**/core/game/main.js')
    p.click('#boot button')
    p.wait_for_selector('#boot',state='detached')
    for suffix in ['#quick','?demo=1']:
        p.goto(url+suffix)
        p.wait_for_selector('#boot',state='detached',timeout=5000)
    p.close()

def colors():
    ratios=f.evaluate("""()=>{
      function light(c){
        const [r,g,b]=c.match(/[0-9.]+/g).slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
        return .2126*r+.7152*g+.0722*b
      }
      return ['gold','green','red','blue','purple',''].map(c=>{
        const e=document.createElement('button');e.className='px-btn '+c;document.body.append(e)
        const s=getComputedStyle(e),a=light(s.color),d=light(s.backgroundColor)
        e.remove();return (Math.max(a,d)+.05)/(Math.min(a,d)+.05)
      })
    }""")
    print('對比',[round(r,2) for r in ratios])
    check(min(ratios)>=4.5,'對比',ratios)
    f.evaluate("""()=>U.modal({title:'Tab',body:'<button>1</button><input><select><option>2</option></select><details><summary>3</summary></details>'}).el.focus()""")
    for i in range(5):
        p.keyboard.press('Tab')
        check(f.evaluate("parseFloat(getComputedStyle(document.activeElement).outlineWidth)>=3"),'焦點',i)
    f.evaluate("void U.confirm('2','?').then(x=>window.cancelled=x)")
    p.keyboard.press('Escape')
    check(f.locator('.modal-bg').count()==1,'雙層')
    f.evaluate("void U.confirm('3','?').then(x=>window.cleared=x);U.clearModals()")
    check(f.evaluate('window.cleared===false'),'清除視窗')

def review_regressions(browser):
    """終審四項，使用有學習進度的獨立手機存檔。"""
    page=browser.new_page(viewport=dict(width=390,height=667),has_touch=True,is_mobile=True)
    page.set_default_timeout(6000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    game=page.frame_locator('#adventure')
    game.locator('.starter-dialog .gold').click()
    game.locator('#camp').wait_for()
    page.evaluate("""async u=>{
      Adventure.mark('skip');state.units=[u];await save();Materials.enter('learn',u.id)
    }""",unit)
    game.locator('#lpNext').click()
    g=page.locator('#adventure').element_handle().content_frame()
    def capture(name):
        page.wait_for_timeout(250)
        page.screenshot(path=out/'review'/f'{name}.png')

    g.evaluate("App.go('hub')")
    resume=g.locator('.gold[data-quick=resume]')
    resume.locator('small').wait_for()
    capture('營地')
    ratios=resume.evaluate("""button=>{
      const rgb=color=>color.match(/[0-9.]+/g).slice(0,3).map(Number)
      const light=c=>c.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
        .reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0)
      const bg=rgb(getComputedStyle(button).backgroundColor)
      return [...button.querySelectorAll('*')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())).map(e=>{
        const s=getComputedStyle(e),opacity=Number(s.opacity)
        const fg=rgb(s.color).map((x,i)=>x*opacity+bg[i]*(1-opacity))
        const a=light(bg),b=light(fg)
        return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
      })
    }""")
    check(len(ratios)>=3 and min(ratios)>=4.5,'營地文字對比',ratios)

    g.click('#toolBtn')
    g.click('#btnSound')
    capture('音量')
    gaps=g.locator('#volPop').evaluate("""pop=>{
      const style=getComputedStyle(pop)
      const right=pop.getBoundingClientRect().left+pop.clientLeft+pop.clientWidth-parseFloat(style.paddingRight)
      return [...pop.querySelectorAll('.volrow b')].map(e=>right-e.getBoundingClientRect().right)
    }""")
    check(len(gaps)>=3 and max(map(abs,gaps))<=1,'音量數字對齊',gaps)
    g.click('#btnHome')
    g.evaluate("App.go('free')")
    chip=g.locator('.chip:has(small)',has_text='Test').last
    chip.scroll_into_view_if_needed()
    capture('題本')
    gap=chip.evaluate("""e=>{
      const range=document.createRange()
      range.selectNodeContents(e.firstChild)
      return e.querySelector('small').getBoundingClientRect().left-range.getBoundingClientRect().right
    }""")
    check(gap>=4,'題本標籤間距',gap)

    g.evaluate("Store.wrong[QB.questions[0].id]={done:true,n:1,t:1};App.go('wrong')")
    g.locator('#clean').scroll_into_view_if_needed()
    capture('已掌握')
    check(g.locator('#rerun:disabled,#drill:disabled').count()==2,'空清單重刷停用')
    enabled=g.is_enabled('#clean')
    check(enabled,'已掌握時可清除')
    if enabled:
        g.tap('#clean')
        check(g.evaluate('Object.keys(Store.wrong).length===0'),'清除已掌握')
        check(g.locator('#rerun:disabled,#drill:disabled,#clean:disabled').count()==3,'清空後三鍵停用')
        capture('清空後')
    print('終審回歸',ratios,gaps,gap,enabled,flush=True)
    page.close()

with sync_playwright() as pl:
    b=SilentEdge(pl)
    for w,h in [(390,844),(1280,800)]:
        p=b.new_page(viewport=dict(width=w,height=h),has_touch=w==390,is_mobile=w==390)
        p.set_default_timeout(6000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:check(not r.url.startswith('http'),r.url))
        p.on('response',lambda r:check(r.status!=404,r.url))
        p.route('**/web/frame.js',lambda r:r.fulfill(body='const adventureDocument=""',content_type='application/javascript'))
        p.goto(url)
        shot('載入')
        check(p.locator('#boot').is_visible(),'載入')
        p.unroute('**/web/frame.js')
        p.goto(url)
        f=frame()
        f.wait_for_selector('.starter-dialog .gold')
        p.keyboard.press('Escape')
        f.click('.starter-dialog .gold')
        f.wait_for_selector('#camp')
        shot('營地')
        colors()
        f.evaluate("scrollTo(0,160)")
        original_y=f.evaluate('scrollY')
        f.evaluate("Realm.exit('import')")
        shot('精靈')
        y=f.evaluate('scrollY')
        p.mouse.move(2,700)
        p.mouse.wheel(0,400)
        p.wait_for_timeout(200)
        check(f.evaluate('scrollY')==y,'教材鎖捲')
        f.click('[data-m=direct]')
        f.fill('#raw','{錯誤')
        p.wait_for_timeout(500)
        shot('錯誤')
        f.evaluate("Realm.exit('import')")
        check(f.locator('#materials[open]').count()==1,'重複精靈')
        while f.locator('#materials[open]').count():
            f.locator('#materials[open] [data-m=close]').last.click()
        f.wait_for_selector('#materials',state='detached')
        check(f.evaluate('scrollY')==original_y,'教材捲動還原',f.evaluate('scrollY'))
        p.evaluate("async u=>{state.units=[u];await save();Materials.enter('library')}",unit)
        f=frame()
        f.wait_for_selector('#materials')
        shot('教材')
        p.keyboard.press('Escape')
        f.wait_for_selector('#materials',state='detached')
        f.wait_for_selector('#camp')
        f.evaluate("scrollTo(0,0);btnHome.focus();window.result=null;void U.confirm('撤退結算','確定要離開嗎？').then(x=>result=x)")
        shot('確認')
        check(f.evaluate("document.activeElement===document.querySelector('.modal > .row button')"),'預設取消')
        for i in range(20):
            p.keyboard.press('Tab')
            if not f.evaluate("!!document.activeElement.closest('[role=dialog]')"):
                check(False,'Tab')
                break
        p.mouse.move(10,700)
        p.mouse.wheel(0,400)
        p.wait_for_timeout(250)
        check(f.evaluate('scrollY===0'),'鎖捲')
        p.keyboard.press('Escape')
        check(f.evaluate("result===false&&!document.querySelector('.modal-bg')&&document.activeElement===btnHome"),'Esc')
        f.evaluate("U.clearModals();App.go('wrong')")
        shot('錯題本')
        check(f.locator('#ql button').count()==1 and f.locator('#rerun:disabled,#clean:disabled,#drill:disabled').count()==3,'空狀態')
        f.evaluate("App.go('settings')")
        shot('設定')
        check(f.evaluate("switchCore.compareDocumentPosition(s1)&2"),'版本')
        p.evaluate("id=>Materials.enter('fight',id)",unit['id'])
        f=frame()
        f.wait_for_selector('.opt')
        p.wait_for_timeout(650)
        if f.locator('.modal-bg .close').count(): f.click('.modal-bg .close')
        shot('作答')
        opts=f.locator('.opt').evaluate_all('es=>es.map('+hit+')')
        print(w,opts,f.locator('.pad-paper canvas').first.bounding_box())
        check(len(opts)==4 and all(v[2] for v in opts),'選項',opts)
        if w==390:
            check(f.locator('.pad-paper canvas').first.bounding_box()['height']>=110,'畫布高度')
            p.set_viewport_size(dict(width=w,height=667))
            f.evaluate("document.querySelector('#qpanel .qtext').textContent='2 + 2 = ? '.repeat(100)")
            for opt in f.locator('.opt').all():
                opt.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})')
                p.wait_for_timeout(100)
                check(opt.evaluate(hit)[2],'長題',opt.evaluate(hit))
            p.set_viewport_size(dict(width=w,height=h))
            f.evaluate("document.querySelector('#qpanel .qtext').textContent=Store.Q[CUR.s.curQ].stem;scrollTo(0,0)")
            p.wait_for_timeout(300)
        f.locator('.opt').first.evaluate('e=>e.click()')
        shot('答後')
        for sel in ['.next-btn','.verdict']:
            r=f.locator(sel).first.evaluate(hit)
            check(r[2] and r[0]>=0 and r[1]<=h,sel,r)
        f.evaluate("FAV_UI.open(QB.questions[0].id)")
        p.wait_for_timeout(100)
        p.keyboard.press('Escape')
        paused=f.evaluate("FAV_UI.pausedTime()")
        p.wait_for_timeout(100)
        check(paused>=90 and f.evaluate('FAV_UI.pausedTime()')==paused,'收藏暫停')
        f.evaluate('U.clearModals()')
        p.evaluate('()=>Vault.flush()')
        saved=out/f'{w}-save.json'
        if before:
            saved.write_text(p.evaluate('JSON.stringify(state)'),encoding='utf8')
            exercise_questions()
        else:
            exercise_questions()
            if not saved.exists():
                print('未提供 cc6fb49 基準資料，略過跨版本比對')
            else:
                old=json.loads(saved.read_text('utf8'))
                check(bool(old['units'] and old['records'] and old['realm']),'非空存檔')
                p.evaluate('async s=>{await Vault.restore(s,warning,state);await Vault.flush()}',old)
                p.goto(url+'#quick')
                p.reload()
                p.wait_for_selector('[data-action=adventure]')
                check(p.evaluate('state')==old,'3.6.0 存檔')
                print('非空存檔比對',w,len(old['records']))
                p.goto(url)
                p.reload()
            matrix()
        p.close()
    if not before:
        review_regressions(b)
        race()
        network()
    b.close()
assert not errors,errors[:4]
print('Wave 1 OK')
