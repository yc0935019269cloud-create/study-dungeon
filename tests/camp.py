"""Default entry, original learning loop, question bank, settings and opt-in proxy."""
from pathlib import Path
import subprocess,json,tempfile
from silent_edge import SilentEdge
from playwright.sync_api import sync_playwright
d=Path(__file__).resolve().parents[1]
unit=json.loads(subprocess.check_output(['node',str(d/'tests/fixture.cjs')]))
unit.update(title='Practice',subject='other')
with sync_playwright() as pl,tempfile.TemporaryDirectory() as td:
 b=SilentEdge(pl)
 for w in (390,1280):
  p=b.new_page(viewport={'width':w,'height':850})
  p.set_default_timeout(6800)
  err=[];net=[];sent=[]
  p.on('pageerror',lambda e:err.append(str(e)))
  p.on('request',lambda r:net.append(r.url) if r.url.startswith('http')else None)
  p.goto((d/'index.html').as_uri())
  def frame():
   global f
   f=p.locator('#adventure').element_handle().content_frame()
   f.wait_for_selector('#toolBtn')
   assert not p.locator('header').is_visible()
   box=p.locator('#adventure').bounding_box()
   assert box['width']==w and box['height']==850 and box['y']==0,box
  def menu(k):
   f.click('#toolBtn');f.click('#'+k)
  def act(k):p.locator('main [data-action="'+k+'"]').first.click()
  try:
   frame()
   assert f.evaluate('!QB.questions.length&&!LEARN.packs.length')
   f.click('.modal .gold');f.wait_for_selector('#camp')
   menu('libraryMini');f.click('[data-m=add]');f.click('[data-m=direct]');f.fill('#raw',json.dumps(unit));f.click('[data-m=learn]')
   p.frame_locator('#adventure').locator('#lpNext').wait_for()
   p.frame_locator('#adventure').locator('#btnHome').click()
   frame();f.click('[data-go=learn]');f.wait_for_selector('#learnBody')
   f.click('[data-pack]');f.click('[data-play="0"]')
   f.click('#lpNext');f.click('#lpNext');f.click('#exAll');f.click('#lpNext')
   f.click('.opt[data-l=B]');f.click('#lpNext')
   f.wait_for_selector('.lp-recap')
   f.click('#lpNext')
   print(w,'learning',f.locator('#screen').inner_text()[:125],err,flush=True)
   f.wait_for_function('()=>LEARN_UI.exportData().stat.lessons===1',timeout=4400)
   f.click('#btnHome')
   assert f.locator('.m-guide').inner_text().count('✓')==2
   f.click('.m-guide [data-quick=free]');f.click('#go')
   f.wait_for_selector('#qpanel')
   if f.locator('.modal button.red').count():f.click('.modal button.red')
   f.click('#btnHome');p.evaluate('()=>Vault.flush()');p.reload();frame()
   f.wait_for_selector('#camp');assert not f.locator('.m-guide').count()
   menu('setMini')
   assert f.locator('#provider').input_value()=='local'
   f.click('#s1')
   setting=f.evaluate('Store.settings.autoExplain')
   with p.expect_download()as saved:f.click('#ex')
   path=Path(td)/'export.json';saved.value.save_as(path)
   assert json.loads(json.loads(path.read_bytes())['realm']['qg_realm_learn'])['stat']['lessons']==1
   f.locator('#im').set_input_files(path);p.wait_for_timeout(350)
   f.click('[data-m=restore]')
   p.frame_locator('#adventure').locator('#materials').wait_for(state='detached')
   p.frame_locator('#adventure').locator('#im').wait_for(state='attached');frame()
   assert f.evaluate('LEARN_UI.exportData().stat.lessons===1 && Store.profile.stats.answered>=1')
   assert f.evaluate('Store.settings.autoExplain')==setting
   menu('btnSound');f.wait_for_selector('#volPop');assert f.evaluate("VOL.get('music')===0.5 && VOL.get('sfx')===0.6")
   f.click('#btnHome');menu('aiMini');f.wait_for_selector('#aiPanel')
   assert not net,net
   f.click('[data-act=close]');menu('setMini')
   f.select_option('#provider','proxy');f.fill('#endpoint','https://mock.invalid/completions')
   f.fill('#model','fake');f.fill('#key','fixture-secret');f.click('#saveAI')
   def handler(route):
    r=route.request
    if r.method=='POST':sent.append(r.headers)
    route.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type'},json={'choices':[{'message':{'content':'<img> OK fixture-secret'}}]})
   p.route('https://mock.invalid/**',handler)
   p.on('dialog',lambda d:(err.append(d.message),d.dismiss()))
   menu('aiMini');f.fill('#aiPanel textarea','2+2')
   f.click('#aiPanel [data-act=send]');assert not sent
   f.click('.modal > .row button:first-child');assert not sent
   f.click('#aiPanel [data-act=send]');assert not sent
   f.click('.modal > .row .gold');f.get_by_text('<img> OK ••••').wait_for()
   assert not f.locator('.ai-bub img').count() and len(sent)==1
   assert 'fixture-secret' not in p.evaluate('JSON.stringify([state,localStorage])')
   assert not p.evaluate('!!Vault.rescue()')
   assert not err,err
  except Exception:
   print('FAIL',w,err,f.locator('body').inner_text()[-425:] if not f.is_detached() else 'frame gone',flush=True)
   raise
  p.close()
 b.close()
