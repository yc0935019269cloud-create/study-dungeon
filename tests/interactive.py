"""本機建立教材，從精靈進入課程，檢查字典、看圖、沙盒和 3D。"""
from pathlib import Path
import json,subprocess,sys,copy
from silent_edge import SilentEdge
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'docs'))
from validate import check
out=root/'local'/'interactive'
out.mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,'-B',str(root/'tests/rich.py'),'--fixture'],check=True)
unit=json.loads((root/'local/a321/colors.json').read_bytes())
lesson=unit['lessons'][0]
lesson['intuition']='深紅色 red RED reddish 赤色'
lesson['glossary']=[dict(zh='紅',parts=[],note='顏色'),dict(zh='深紅色',en='red',match=['赤色','紅色'],parts=[['深','濃'],['紅色','色相']],note='偏暗的紅色',rel='與左邊的色塊比較')]
lesson['pages'][0]['points'][0]['name']='深紅色'
demo="""<button id="rotate">轉動</button><output>0</output>
<script>
const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true})
renderer.setSize(180,160)
document.body.appendChild(renderer.domElement)
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(45,180/160,.1,10)
camera.position.z=3
const box=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshNormalMaterial())
scene.add(box)
function draw(){renderer.render(scene,camera)}
draw()
document.getElementById('rotate').onclick=()=>{
 box.rotation.y+=.5
 document.querySelector('output').textContent=box.rotation.y
 draw()
}
</script>"""
lesson['pages']=[lesson['pages'][0],dict(type='interactive',title='立方體',task='旋轉並觀察',body='深紅色和藍色',height=330,html=demo),lesson['pages'][2]]
unit['lessons'].append(dict(lesson,goal='下一課',intuition='深紅色'))
del unit['lessons'][1]['glossary']
raw=json.dumps(unit,ensure_ascii=False)
assert not check(raw.encode()),check(raw.encode())
cases=[unit]
for patch in [dict(height=199),dict(height=901),dict(html=' '),dict(html='x'*600001),dict(states=lesson['pages'][2]['states']),dict(task='<script>')]:
 x=copy.deepcopy(unit)
 x['lessons'][0]['pages'][1].update(patch)
 cases.append(x)
for patch in [dict(zh=''),dict(parts=[['a']]),dict(rel='<img>'),dict(match=[' ']),dict(en='x'*81)]:
 x=copy.deepcopy(unit)
 x['lessons'][0]['glossary'][0].update(patch)
 cases.append(x)
for x in cases[1:]:assert check(json.dumps(x).encode())
results=subprocess.check_output(['node','-e',"""
const D=require('./core/engine.js')
const data=JSON.parse(require('fs').readFileSync(0,'utf8'))
console.log(JSON.stringify(data.map(u=>{try{D.validate(u);return true}catch{return false}})))
"""],input=json.dumps(cases).encode(),cwd=root)
assert json.loads(results)==[True]+[False]*(len(cases)-1)
print('兩套驗證器均已核對',len(cases),'例',flush=True)
with sync_playwright() as pl:
 packaged='--packages' in sys.argv
 if packaged:
  import zipfile,mimetypes,tempfile
  unpacked=tempfile.TemporaryDirectory()
  with zipfile.ZipFile(root/'dist/study-dungeon.zip') as offline:
   assert offline.testzip() is None
   offline.extractall(unpacked.name)
  online=zipfile.ZipFile(root/'dist/pages-app.zip')
  base='https://school.example.invalid/learn/'
  def site(route):
   path=route.request.url[len(base):].split('?')[0] or 'index.html'
   if path not in online.namelist():
    network.append(path)
    return route.abort()
   route.fulfill(content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream',body=online.read(path))

 b=SilentEdge(pl, '--enable-unsafe-swiftshader')
 for width in (390,1100):
  p=b.new_page(viewport=dict(width=width,height=844))
  p.set_default_timeout(9000)
  errors=[];network=[]
  p.on('pageerror',lambda e:(errors.append(str(e)),print(str(e)[:180],flush=True)))
  p.route('https://**',lambda r:(network.append(r.request.url),r.abort()))
  p.route('http://**',lambda r:(network.append(r.request.url),r.abort()))
  if packaged and width==1100:
   p.route(base+'**',site)
   p.goto(base)
  else:
   p.goto(((Path(unpacked.name) if packaged else root)/'index.html').as_uri())
  def game():
   f=p.locator('#adventure').element_handle().content_frame()
   f.wait_for_selector('#toolBtn')
   return f
  def rendered(selector):
   outer=f.locator(selector).element_handle().content_frame()
   child=outer.locator('iframe').element_handle().content_frame()
   child.wait_for_selector('canvas')
   assert outer.evaluate('origin')=='null' and child.evaluate('origin')=='null'
   assert child.evaluate('THREE.REVISION')=='159'
   assert child.evaluate('renderer.info.render.triangles')==12
   assert child.evaluate('document.referrer')==''
   assert child.evaluate("document.querySelector('output').textContent")=='0'
   return child
  try:
   f=game()
   f.click('.modal .gold')
   f.wait_for_selector('#camp')
   for selector in ['#toolBtn','#libraryMini','[data-m=add]','[data-m=direct]']:f.click(selector)
   f.fill('#raw',raw)
   f.click('[data-m=learn]')
   p.frame_locator('#adventure').locator('#lpNext').wait_for()
   f=game()
   terms=f.locator('.lp-body .gl')
   terms.first.wait_for()
   assert terms.all_text_contents()==['深紅色','red','RED','赤色'],terms.all_text_contents()
   terms.first.press('Enter')
   f.wait_for_selector('.gl-pop .gl-rel')
   assert '偏暗' in f.inner_text('.gl-note') and f.locator('.gl-part').count()==2
   assert f.evaluate("document.querySelector('.gl-pop').getBoundingClientRect().right<=innerWidth")
   f.wait_for_function("()=>getComputedStyle(document.querySelector('.gl-pop')).opacity==='1' && !document.querySelector('#toastRoot .toast')")
   p.screenshot(path=out/f'glossary-{width}.png')
   p.keyboard.press('Escape')
   assert not f.locator('.gl-pop').count()
   terms.last.click()
   f.click('.gl-picture')
   f.wait_for_selector('.modal .dg-wrap img')
   assert f.locator('.modal .dg-pin').count()==1
   f.click('.modal .close')
   f.click('#lpNext')
   f.click('#lpNext')
   f.click('.dg-pin[data-i="0"]')
   f.wait_for_selector('#dgInfo .gl')
   f.click('#lpNext')
   f.wait_for_selector('[data-run-page]')
   assert f.locator('.lp-iwrap iframe').count()==0
   f.click('[data-run-page]')
   child=rendered('.lp-iwrap iframe')
   assert child.evaluate("typeof RTCPeerConnection")== 'undefined'
   assert child.evaluate("""()=>['top.document','parent.document','localStorage','sessionStorage'].every(k=>{
     try{if(k==='top.document')return !top.document
         if(k==='parent.document')return !parent.document
         return !window[k]}catch(e){return e.name==='SecurityError'}
   })""")
   assert child.evaluate("""async()=>{try{await fetch('https://offline.invalid/sample');return false}catch{return true}}""")
   child.click('button')
   assert child.inner_text('output')=='0.5'
   p.screenshot(path=out/f'three-{width}.png')
   f.click('[data-reset]')
   rendered('.lp-iwrap iframe')
   f.click('[data-enlarge]')
   rendered('.modal iframe')
   f.click('.modal .close')
   f.click('#lpNext')
   f.click('[data-state]')
   assert '紅' in f.inner_text('output')
   assert f.locator('output .gl').count()==1
   assert f.evaluate("""()=>{const node=document.createElement('div')
     node.dataset.glossary=JSON.stringify(['colors','l2']);node.textContent='深紅色'
     GLOSS.scan(node);return !node.querySelector('.gl')}""")
   f.click('#toolBtn')
   f.click('#setMini')
   with p.expect_download() as got:f.click('#ex')
   bak=out/f'backup-{width}.json'
   got.value.save_as(bak)
   assert json.loads(bak.read_bytes())['units'][0]['lessons']==unit['lessons']
   f.locator('#im').set_input_files(bak)
   f.click('[data-m=restore]')
   p.frame_locator('#adventure').locator('#materials').wait_for(state='detached')
   p.evaluate('()=>Vault.flush()')
   p.reload()
   f=game()
   assert f.evaluate('LEARN_UI.packs[0].lessons[0].glossary')==lesson['glossary']
   assert f.evaluate('LEARN_UI.packs[0].lessons[0].steps.find(s=>s.html).html')==demo
   assert not errors and not network,(errors,network)
   print(width,'名詞、圖解、動態更新、3D、重設、放大與隔離通過',flush=True)
  except Exception:
   p.screenshot(path=out/f'failure-{width}.png')
   raise
  p.close()
 b.close()
 if packaged:
  online.close()
  unpacked.cleanup()
