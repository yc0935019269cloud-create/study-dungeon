"""實測正常匯入、執行、記住與撤銷。可加 --live 、HTTPS 網址及預期的 Pages 提交碼。"""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from silent_edge import SilentEdge

ROOT = Path(__file__).resolve().parents[1]
LIVE = '--live' in sys.argv
BASE = sys.argv[sys.argv.index('--live')+1] if LIVE else ''
if LIVE:assert BASE.startswith('https://') and BASE.endswith('/')
URL = BASE+'?v='+sys.argv[-1] if LIVE else (ROOT/'index.html').as_uri()
OUT = ROOT/'local'/'360'/('live' if LIVE else 'preview')
OUT.mkdir(exist_ok=True,parents=True)


def material(lang):
    title=['正方體','Cube','立方体'][lang]
    definition=['六個面都是正方形。','All six faces are squares.','六つの面はすべて正方形です。'][lang]
    task=['旋轉方塊，看看不同的面。','Rotate the cube to see its faces.','回転させて面を見てみよう。'][lang]
    turn=['旋轉','Rotate','回転'][lang]
    html="""<style>body{margin:0;display:grid;justify-items:center;gap:8px;padding:12px}
    button{border:0;background:#45325d;color:white;padding:9px 24px;font:16px system-ui}</style>
    <div></div><button>TURN</button>
    <script>
    const renderer=new THREE.WebGLRenderer({antialias:true})
    renderer.setSize(220,175)
    renderer.setClearColor(0xfbf7ec)
    document.querySelector('div').append(renderer.domElement)
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(43,220/175,.1,20)
    camera.position.z=3
    const model=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshNormalMaterial())
    scene.add(model)
    model.rotation.set(.4,.5,0)
    const draw=()=>renderer.render(scene,camera)
    draw()
    document.querySelector('button').onclick=()=>{model.rotation.y+=.4;draw()}
    </script>""".replace('TURN',turn)
    pages=[dict(type='interactive',title=title,body=definition,task=task,html=html,height=255),
           dict(type='interactive',title=title,body=definition,task=task,
                html='<button onclick="this.textContent=6">3 + 3</button>')]
    lesson=dict(goal=title,intuition=title,principle=definition,trap=definition,example=[title,definition,task],
                glossary=[dict(zh=title,note=definition,parts=[])],check='q1',pages=pages)
    return dict(version=3,id='shapes',title=title,lessons=[lesson],
                questions=[dict(id='q1',type='fill',stem='3 + 3',ref=definition,answer='6',
                                feedback=[],steps=['3','+3','6'],options=[])])


def check(browser,width,height,lang):
    tag=f'{width}-'+['zh','en','ja'][lang]
    context=browser.new_context(viewport=dict(width=width,height=height),has_touch=width==390)
    page=context.new_page()
    page.set_default_timeout(14000 if LIVE else 7000)
    frames,errors=[],[]
    def request(r):
        if r.method not in ('GET','HEAD') or (r.url.startswith('http') and not r.url.startswith(BASE)):
            errors.append(r.method+' '+r.url.split('?')[0])
        if '/core/game/interactive' in r.url:frames.append(r.url)
    page.on('request',request)
    page.on('pageerror',lambda e:errors.append(str(e)))
    view=page.frame_locator('#adventure')
    q=view.locator
    def action(selector):
        item=q(selector)
        if width==390:item.tap()
        else:item.click()
    def loaded():
        q('#toolBtn').wait_for()
        page.wait_for_function("()=>document.querySelector('#adventure').contentDocument.readyState==='complete'",timeout=60000)
    def shot(name,selector):
        q(selector).evaluate("e=>e.scrollIntoView({block:'center'})")
        if LIVE:page.wait_for_function("()=>!document.querySelector('#notice').textContent")
        page.wait_for_timeout(300)
        page.screenshot(path=OUT/f'{tag}-{name}.png')
    def preview(count):
        expect(q('[data-run-page]')).to_have_text(['執行','Run','実行'][lang])
        expect(q('[data-enlarge]')).not_to_be_visible()
        page.wait_for_timeout(180)
        assert len(frames)==count and not q('.lp-iwrap iframe').count(),frames
        assert q('.lp-preview').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    def loaded_cube():
        cube=view.frame_locator('.lp-iwrap iframe').frame_locator('iframe')
        cube.locator('canvas').wait_for()
        child=cube.locator('canvas').element_handle().owner_frame()
        assert child.evaluate('THREE.REVISION')=='159'
        assert child.evaluate('renderer.info.render.triangles')==12
        return child
    def reopen():
        page.evaluate('()=>Vault.flush()')
        page.reload(wait_until='domcontentloaded',timeout=90000)
        q('#camp').wait_for(timeout=60000)
        loaded()
        q('#camp').evaluate("()=>startImported('shapes')")
        action('[data-play="0"]')
        q('#lpNext').wait_for()
    try:
        page.goto(URL,wait_until='domcontentloaded',timeout=90000)
        q('#starterLang').wait_for(timeout=60000)
        loaded()
        q('#starterLang').select_option(str(lang))
        action('.starter-dialog .gold')
        q('#camp').wait_for()
        action('#toolBtn')
        action('#setMini')
        assert '3.7.0' in q('#screen').inner_text()
        assert not q('#autoInteractive').is_checked()
        action('#toolBtn')
        action('#libraryMini')
        action('[data-m=add]')
        action('[data-m=direct]')
        q('#raw').fill(json.dumps(material(lang),ensure_ascii=False))
        action('[data-m=learn]')
        q('#lpNext').wait_for()
        loaded()
        action('.lp-body h3 .gl')
        q('.gl-pop').wait_for()
        shot('01-term','.gl-pop')
        page.keyboard.press('Escape')
        action('#lpNext')
        action('#lpNext')
        preview(0)
        assert not q('[data-remember-page]').is_checked()
        shot('02-preview','.lp-preview')
        action('[data-run-page]')
        child=loaded_cube()
        child.click('button')
        assert child.evaluate('model.rotation.y')==.9
        shot('03-cube','.lp-iwrap')
        action('#lpPrev')
        action('#lpNext')
        preview(1)
        action('[data-remember-page]')
        action('[data-run-page]')
        loaded_cube()
        action('#lpNext')
        preview(2)
        action('[data-run-page]')
        simple=view.frame_locator('.lp-iwrap iframe').frame_locator('iframe').locator('button')
        simple.click()
        expect(simple).to_have_text('6')
        action('#lpPrev')
        loaded_cube()
        assert len(frames)==4
        reopened_key=q('#lpNext').evaluate("""async()=>{const s=LEARN_UI.packs[0].lessons[0].steps[2]
          return [await Realm.pageKey(s),Realm.execution().pages]}""")
        assert reopened_key[0] in reopened_key[1]
        assert q('#lpNext').evaluate("""async()=>{
          const s=LEARN_UI.packs[0].lessons[0].steps[2]
          const html=s.html
          try{
            s.html=html+' '
            const key=await Realm.pageKey(s)
            return !!key && !Realm.execution().pages.includes(key)
          }finally{s.html=html}
        }""")
        reopen()
        loaded_cube()
        assert len(frames)==5
        action('#toolBtn')
        action('#setMini')
        expect(q('#autoInteractive')).to_be_checked()
        action('#autoInteractive')
        expect(q('#autoInteractive')).not_to_be_checked()
        assert q('#autoInteractive').evaluate('()=>Realm.execution().pages.length===0')
        shot('04-off','#autoInteractive')
        reopen()
        preview(5)
        assert not q('[data-remember-page]').is_checked()
        shot('05-restored','.lp-preview')
        assert not errors,errors
        print(tag,'OK',len(frames),flush=True)
    except Exception:
        page.screenshot(path=OUT/f'{tag}-error.png')
        print(tag,errors,frames,flush=True)
        raise
    finally:
        context.close()


if __name__=='__main__':
    with sync_playwright() as pl:
        browser=SilentEdge(pl,'--enable-unsafe-swiftshader')
        try:
            for size in [(390,844),(1366,768)]:
                for k in range(3):check(browser,*size,k)
        finally:
            browser.close()
