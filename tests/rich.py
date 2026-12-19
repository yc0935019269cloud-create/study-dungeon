"""Exercise the import boundary and each renderer using only generated materials."""
import base64,io,json,subprocess,wave,struct,zlib,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'local'/'a321';out.mkdir(parents=True,exist_ok=True)
def chunk(t,b):
 return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b))
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',160,96,8,2,0,0,0))+chunk(b'IDAT',zlib.compress((b'\0'+b'\xc0\x26\x32'*80+b'\x25\x65\xa6'*80)*96))+chunk(b'IEND',b'')
buf=io.BytesIO()
with wave.open(buf,'wb') as wav:
 wav.setparams((1,1,8000,0,'NONE','NONE'));wav.writeframes(bytes([90]*10+[160]*10)*200)
def media(id,mime,b):return dict(id=id,mime=mime,base64=base64.b64encode(b).decode())
def question(i,t,stem,options,answer,**kw):
 return dict(id='q'+str(i),type=t,stem=stem,ref='紅藍色塊',options=options,answer=answer,feedback=options,steps=['看圖','比較','確認'],**kw)
questions=[question(1,'single','左側顏色',['紅','藍','灰'],'A',images=['chart'],audio='tone'),
 question(2,'multi','圖中有哪些顏色',['紅','灰','藍'],'AC'),question(3,'tf','右側是藍色',['是','否'],'A'),
 question(4,'fill','幾個色塊',[],'2',accept=['2','二']),question(5,'open','比較兩側',[],'左紅右藍'),
 question(6,'fill','填入顏色',[],'藍色')]
def page(t,**v):return dict(type=t,title=t,body='觀察顏色',**v)
pages=[page('diagram',img='chart',points=[dict(name='紅',desc='左側',x=25,y=50),dict(name='藍',desc='右側',x=75,y=50)]),
 page('termlist',groups=[dict(name='顏色',items=[dict(zh='紅',en='red',views=[dict(img='chart',x=25,y=50,title='左側')])])]),
 page('interactive',task='換一邊',states=[dict(label='左',result='紅'),dict(label='右',result='藍')]),
 page('letters',lang='en',groups=[dict(name='顏色',items=[dict(ch='R',name='Red',roman='R',desc='紅色')])]),
 page('flashcards',lang='en',cards=[dict(ch='blue',tag='顏色',zy='藍',how='右側')]),
 page('sheet',points=['左紅右藍'],qids=['q1']),page('trial',qids=['q3'])]
unit=dict(version=3,id='colors',title='紅與藍',media=[media('chart','image/png',png),media('tone','audio/wav',buf.getvalue())],
 lessons=[dict(goal='兩個顏色',intuition='左右',principle='分辨',example=['觀察','比較','結論'],trap='勿顛倒',check='q1',pages=pages)],questions=questions)
raw=json.dumps(unit,ensure_ascii=False)
(out/'colors.json').write_text(raw,'utf8')
if '--fixture' in sys.argv:sys.exit()
with sync_playwright()as pl:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio'])
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':844})
  p.set_default_timeout(6500)
  err=[];p.on('pageerror',lambda e:(err.append(str(e)),print(e,flush=True)))
  p.goto((root/'index.html').as_uri())
  def frame():
   global f
   f=p.locator('#adventure').element_handle().content_frame();f.wait_for_selector('#toolBtn')
  def menu(k):f.click('#toolBtn');f.click('#'+k)
  def act(a):p.locator('main [data-action="'+a+'"]').first.click()
  def wait(expr):
   for _ in range(100):
    if f.evaluate(expr):return
    p.wait_for_timeout(50)
   raise AssertionError(expr)
  def shot(n):p.screenshot(path=out/f'{width}-{n}.png')
  try:
   frame();f.click('.modal .gold');f.wait_for_selector('#camp')
   menu('libraryMini');f.click('[data-m=add]');f.click('[data-m=direct]')
   if width==390:
    f.fill('#raw',raw)
   else:
    f.fill('#raw',json.dumps(dict(unit,media=[])))
    f.set_input_files('#extras',[dict(name='chart.png',mimeType='image/png',buffer=png),dict(name='tone.wav',mimeType='audio/wav',buffer=buf.getvalue())])
    f.wait_for_selector('[data-m=learn]')
   f.click('[data-m=learn]');p.frame_locator('#adventure').locator('#lpNext').wait_for();frame()
   def step():f.click('#lpNext')
   step();step()
   f.click('.dg-pin[data-i="0"]');assert '左側' in f.inner_text('#dgInfo')
   wait('document.querySelector("#dgWrap img").naturalWidth===160');shot('diagram');step()
   f.click('.term-toggle');f.wait_for_selector('.term-views img');f.fill('.term-search','red');step()
   f.click('[data-state]:nth-child(2)');assert '藍' in f.inner_text('output');step()
   f.click('.kl-t');f.wait_for_selector('.kl-big');f.evaluate('U.clearModals()');step()
   f.click('.kfc-card');f.wait_for_selector('.kfc-flipped');f.click('[data-kfc-grade=yes]')
   wait('document.querySelector("[data-kfc-yes]").textContent==="1"');shot('flash');step()
   f.click('[data-example]');f.wait_for_selector('.qwrap .opt');f.evaluate('U.clearModals()');step()
   f.click('.trial-question .opt[data-l=A]');f.click('.trial-question .next-btn');assert '全部答對' in f.inner_text('.trial-question')
   step();f.click('#exAll');step();f.click('.opt[data-l=A]');step();f.wait_for_selector('.lp-recap');step()
   wait('LEARN_UI.exportData().stat.lessons===1')
   print(width,'lesson OK')
   f.click('#btnHome');menu('setMini');f.click('details:has(#quickStyle) summary');f.click('#quickStyle');act('run:colors');frame()
   for i,q in enumerate(questions):
    f.wait_for_selector('.qwrap')
    assert q['stem'] in f.inner_text('.qwrap')
    if i==0:
     wait('document.querySelector(".qimg").naturalWidth===160')
     assert f.evaluate('''async()=>{const el=document.querySelector(".qwrap audio");await el.play();return el.duration===.5}''')
     shot('media')
    if i<3:
     for a in q['answer']:f.click('.qwrap .opt[data-l='+a+']')
     if i==1:f.click('.qwrap .confirm')
    elif i==3:f.fill('.qwrap .fill-in','二');f.press('.qwrap .fill-in','Enter')
    else:f.click('.qwrap button.gold');f.click('.qwrap button.green.big')
    f.click('.qwrap .next-btn')
   assert f.evaluate('QB.questions.every(q=>Store.status(q.id)!=="new")')
   assert f.evaluate('QB.questions.every(q=>Store.status(q.id)==="right")')
   menu('setMini')
   with p.expect_download()as got:f.click('#ex')
   bak=out/f'backup-{width}.json';got.value.save_as(bak)
   obj=json.loads(bak.read_bytes());assert obj['units']==[unit]or obj['units']==[dict(unit,subject='auto')]
   assert json.loads(obj['realm']['qg_realm_learn'])['known']
   f.locator('#im').set_input_files(bak);f.click('[data-m=restore]');p.frame_locator('#adventure').locator('#materials').wait_for(state='detached');p.evaluate('()=>Vault.flush()');p.reload();frame()
   assert f.evaluate('QB.questions.length===6 && LEARN_UI.exportData().stat.lessons===1 && Object.values(LEARN_UI.exportData().known)[0][0]===0')
   assert not err,err
   print(width,'6 question modes, images, sound, 7 page types and restore OK',flush=True)
  except Exception:
   shot('failure');print(f.locator('body').inner_text()[-200:] if not f.is_detached() else 'outer');raise
  p.close()
 b.close()
