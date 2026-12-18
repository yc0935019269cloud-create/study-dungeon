"""Edge regression tests, muted. External API calls are intercepted."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,http.server,threading,tempfile,functools
d=Path(__file__).resolve().parents[1]
class Subpath(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def translate_path(self,path):
  if not path.startswith('/demo/'):return str(d/'not-served')
  return super().translate_path(path.removeprefix('/demo'))
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pl:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-audio-output'])
 p=b.new_context(viewport={'width':1280,'height':850},accept_downloads=True).new_page()
 p.set_default_timeout(5000)
 errors=[];external=[];requests=[]
 p.on('request',lambda r:requests.append(r.url))
 p.add_init_script("window.NativeAudio=Audio;window.Audio=class extends NativeAudio{constructor(...args){super(...args);window.recent=this}}")
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:external.append(r.url) if r.url.startswith('http') else None)
 click=lambda a:p.locator('[data-action="'+a+'"]').first.click()
 val=lambda s:p.evaluate('()=>'+s)
 def until(expr,pg=p):
  for _ in range(90):
   if pg.evaluate(expr):return
   pg.wait_for_timeout(55)
  print(pg.evaluate("()=>[window.recent?.src,window.recent?.currentTime,window.recent?.networkState,window.recent?.readyState,window.recent?.error?.message,document.querySelector('#musicStatus')?.textContent]"),errors)
  raise AssertionError(expr)
 def load(url=(d/'index.html').as_uri()):
  p.goto(url);p.wait_for_selector('[data-action=camp]')
 def paste(s):p.fill('#raw',s);click('preview')
 def backup():
  with p.expect_download()as got:click('backup')
  got.value.save_as(Path(tmp)/'save.json')
  return json.loads((Path(tmp)/'save.json').read_text('utf8'))
 def file(f):p.locator('#file').set_input_files(f)
 load();assert val('state.units.length')==0
 click('demo');click('camp')
 assert p.locator('[data-action=backup]').is_disabled() and p.locator('[data-action=restore]').is_disabled()
 click('demo');click('check:rain-cup:q1');click('answer:B');click('next');click('leave')
 assert val('state.xp')==0 and val('state.units.length')==0
 click('prompt')
 for m in ['lesson','source','explain','bank']:
  p.select_option('#mode',m);assert '第一個字元' in p.locator('#promptText').input_value()
 fixture=Path(tmp)/'fixture.json'
 fixture.write_text(json.dumps(val('Adventure.random()')),'utf8')
 click('import')
 for invalid in ['{"id":"a","id":"b"}','{"error":"bad"}','~~~json\n{}\n~~~']:
  paste(invalid);assert p.locator('#error').inner_text() and not p.locator('[data-action=commit]').count()
 file(fixture);click('commit')
 assert val('state.units.length')==1
 click('import');file(fixture);until("document.querySelector('#error').textContent.length>0")
 pack=json.loads((fixture).read_text('utf8'));pack['title']='A & B'
 paste(json.dumps(pack));click('commit')
 assert val('state.units[1].id')=='rain-cup-2'
 click('run:rain-cup')
 dot=lambda:p.locator('.sheet').click(position={'x':40,'y':25})
 dot();assert val('state.run.strokes')==1
 p.click('#erase');dot();p.click('#undo');p.click('#clear');p.click('#pen')
 assert val('state.run.strokes')==1
 p.evaluate("""()=>{const c=document.querySelector('.sheet')
 for(let type of ['pointerdown','pointercancel','pointerup'])c.dispatchEvent(new PointerEvent(type,{pointerId:1,isPrimary:true,pointerType:'pen',button:0}))}""")
 assert val('state.run.strokes')==1
 for _ in range(48):dot()
 assert val('state.run.strokes')==49
 click('togglePad');click('togglePad');click('camp')
 assert backup()['run']['strokes']==49
 p.evaluate('()=>Vault.flush()');load();click('battle')
 dot();assert val('[state.run.hp,state.run.debt,state.run.strokes,state.run.enemy]')==[64,6,50,1000]
 click('answer:B');assert val('[state.run.hp,state.run.refund,state.run.enemy]')==[70,6,500]
 click('next');click('answer:A');click('next');click('camp')
 assert val("state.records['rain-cup/q2'].miss")==1
 click('restore');file(Path(tmp)/'save.json');click('commit');click('battle')
 assert val('state.run.strokes')==49 and val('state.run.hp')==70
 p.on('dialog',lambda d:d.accept());click('stop');click('camp')
 click('style');p.select_option('#pet',index=2);p.select_option('#scene',index=2);p.select_option('#item',index=2)
 images=set()
 for job in ['knight','assassin','cleric','ranger','mage','monk','berserker','bard']:
  p.select_option('#hero',job)
  until("()=>loaded.get(document.querySelector('#skin').value)?.naturalWidth>0")
  images.add(p.locator('#actor').screenshot(animations='disabled'))
 assert len(images)==8
 click('camp')
 for w in [390,1280]:
  p.set_viewport_size({'width':w,'height':850})
  for i in range(3):
   p.select_option('#language',str(i))
   for tab in ['style','library','prompt','import','ai','camp']:
    click(tab);assert val('document.documentElement.scrollWidth<=innerWidth'),(w,i,tab)
 click('music');p.select_option('#track','yt');p.fill('#ytUrl','https://notyoutube.example/watch?v=M7lc1UVf-VE')
 p.click('#play');assert val("document.querySelector('#track').value")=='yt' and not p.frames[1:]
 p.fill('#ytUrl','https://youtu.be/M7lc1UVf-VE');p.click('#play')
 assert val("document.querySelector('#track').value")=='synth'
 p.click('#play');p.select_option('#track','0');p.click('#play')
 until("()=>window.recent?.currentTime>0.25 && recent.src.endsWith('/music/00.mp3')")
 assert any('/music/00.mp3' in x for x in requests)
 p.click('#skip');assert val("document.querySelector('#track').value")=='1'
 p.click('#play');p.click('#hideRadio')
 assert not external,external
 # Invalid backup never replaces an existing unit.
 click('restore')
 invalid=json.loads((Path(tmp)/'save.json').read_text('utf8'))
 invalid['run']['queue']=['absent']
 paste(json.dumps(invalid));assert p.locator('#error').inner_text() and not p.locator('[data-action=commit]').count()
 assert val('state.units.length')==2
 click('camp')
 print('file: empty, demo, prompt, import, conflict, 49/50, cancel, restore, review, locales, local audio OK',flush=True)
 proxy=[]
 def mock(route):
  req=route.request
  if req.method=='POST':proxy.append((req.headers,req.post_data))
  route.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'POST, OPTIONS'},json={'choices':[{'message':{'content':'<img> test reply'}}]})
 p.route('https://mock.invalid/**',mock)
 click('ai');p.fill('#endpoint','https://mock.invalid/chat');p.fill('#model','dummy');p.fill('#key','test-stub-token');p.fill('#ask','2+2')
 click('peek');assert not proxy and 'test-stub-token' not in p.locator('#body').inner_text()
 click('send');until("document.querySelector('#reply').textContent.includes('test reply')")
 assert len(proxy)==1 and proxy[0][0]['authorization']=='Bearer test-stub-token' and 'rain-cup' not in proxy[0][1]
 assert not p.locator('#reply img').count()
 click('camp');data=json.dumps(backup());assert 'test-stub-token' not in (data+val('JSON.stringify(localStorage)')) and 'youtu.be' not in data
 click('ai');p.fill('#endpoint','https://different.invalid/chat');assert not p.input_value('#key')
 print('mock tutor opt-in, render safety, backup exclusion OK',flush=True)
 srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Subpath,directory=str(d)))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 bad=[]
 p.on('response',lambda r: bad.append(r.url) if r.url.startswith(('http://127.0.0.1','http://localhost')) and ('/demo/' not in r.url or r.status>=400) else None)
 load('http://127.0.0.1:%d/demo/'%srv.server_port);assert val('state.units.length')==0
 click('style')
 for job in ['knight','assassin','cleric','ranger','mage','monk','berserker','bard']:
  p.select_option('#hero',job)
  until("()=>loaded.get(document.querySelector('#skin').value)?.naturalWidth>0 && document.querySelector('#actor').getContext('2d').getImageData(0,0,850,430).data.some(x=>x>0)")
 click('camp')
 p.route('https://www.youtube.com/iframe_api',lambda r:r.fulfill(content_type='text/javascript',body="""
 window.calls=[]
 window.YT={Player:class {
 constructor(id,opts){window.fakeConfig=opts;window.pl=this;setTimeout(()=>opts.events.onReady(),2)}
 playVideo(){window.fakeConfig.events.onStateChange({data:1})}
 pauseVideo(){window.fakeConfig.events.onStateChange({data:2})}
 nextVideo(){calls.push('next')}
 setLoop(x){calls.push('loop'+x)}
 setShuffle(x){calls.push('shuffle'+x)}
 setVolume(x){calls.push('vol'+x)}
 }}
 window.onYouTubeIframeAPIReady()
 """))
 click('music');p.select_option('#track','yt')
 for url,playlist in [('https://youtu.be/M7lc1UVf-VE',False),('https://www.youtube.com/playlist?list=PL0000000000',True)]:
  p.fill('#ytUrl',url);p.click('#play')
  until("document.querySelector('#musicStatus').textContent==='' && !!document.querySelector('#video iframe')")
  f=p.frames[1];until('window.calls?.length>0',f)
  assert p.locator('#video iframe').bounding_box()['height']>=200
  if playlist:
   p.click('#shuffle');p.click('#loop');p.click('#skip')
   p.locator('#bgm').fill('45');p.locator('#sound').fill('85')
   until("calls.includes('next')&&calls.includes('shuffletrue')&&calls.includes('loopfalse')&&calls.includes('vol45')",f)
   assert val("read('fx')")=='85' and val("read('volume')")=='45'
   p.context.set_offline(True);until("document.querySelector('#track').value==='synth'");p.context.set_offline(False)
  else:
   assert f.evaluate("()=>{try{parent.document.body;return false}catch{return true}}")
   assert f.evaluate('fakeConfig.videoId')=='M7lc1UVf-VE'
   p.click('#hideRadio');assert p.locator('#video iframe').is_visible()
   click('music')
   f.evaluate("fakeConfig.events.onError({data:101})")
   until("document.querySelector('#track').value==='synth'")
   p.select_option('#track','yt')
 # Two-origin tests use only a loopback server and stubbed providers.
 p.click('#play');p.click('#hideRadio')
 click('import');file(fixture);click('commit')
 p.evaluate('()=>Vault.flush()')
 second=p.context.new_page()
 second.goto('http://127.0.0.1:%d/demo/'%srv.server_port)
 second.wait_for_selector('[data-action=camp]')
 assert second.evaluate('state.units.length')==1
 click('style');p.select_option('#item',index=3);p.evaluate('()=>Vault.flush()')
 second.locator('[data-action=style]').first.click()
 second.select_option('#item',index=4)
 second.evaluate('()=>Vault.flush()')
 assert second.locator('#warning').inner_text()
 second.close()
 print('subpath, visible YouTube single/list, controls, fallback OK')
 assert not bad,bad
 assert not errors,errors
 b.close();srv.shutdown()
