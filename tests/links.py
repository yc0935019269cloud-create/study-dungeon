from navigation import action,manager,language
from pathlib import Path
import tempfile,json,threading,http.server,functools,subprocess
from playwright.sync_api import sync_playwright
d=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def translate_path(self,url):
  if not url.startswith('/project/'):return str(d/'not-served')
  return super().translate_path(url.removeprefix('/project'))
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(d)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pl,tempfile.TemporaryDirectory()as tmp:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-audio-output'])
 fixture=json.loads(subprocess.check_output(['node',str(d/'tests/fixture.cjs')]))
 p=b.new_page();p.set_default_timeout(20000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 act=lambda k:action(p,k)
 wait=lambda k:p.wait_for_selector('[data-action="'+k+'"]')
 # A real native directory handle with files in this disposable browser's sandbox.
 # Stub only the system selection dialog. The app has no write calls.
 for url in ['http://127.0.0.1:%d/project/'%srv.server_port]:
  p.goto(manager(url));wait('dir')
  p.evaluate("""async p=>{
    const root=await navigator.storage.getDirectory(),folder=await root.getDirectoryHandle('samples',{create:true})
    for(let i=0;i<20;i++){
     const file=await folder.getFileHandle('deck'+i+'.json',{create:true}),w=await file.createWritable()
     p.id='p'+i;p.title='local-only-title-'+i
     p.questions=Array.from({length:95},(_,j)=>({...p.questions[0],id:'q'+j,stem:'UNIQUE_SENTINEL'+j,options:[0,1,2,3].map(k=>k+'選'.repeat(120)),ref:'文'.repeat(350),feedback:Array(4).fill('甲'.repeat(350)),steps:Array(3).fill('乙'.repeat(350))}))
     await w.write(JSON.stringify(p));await w.close()
    }
    window.showDirectoryPicker=async()=>folder
  }""",fixture)
  act('dir');act('bind');wait('reconnect')
  assert p.evaluate('Links.list().length')==20
  total=p.evaluate('Dungeon.size(JSON.stringify(Links.list()))')
  assert total>16*1024*1024
  q=p.locator('[data-action^="run:"]').first;q.click()
  act('answer:B');act('camp')
  p.evaluate('()=>Vault.flush()')
  with p.expect_download()as got:act('backup')
  fp=Path(tmp)/'backup.json';got.value.save_as(fp)
  raw=fp.read_bytes()
  assert len(raw)<50000 and b'UNIQUE_SENTINEL' not in raw and b'local-only-title' not in raw
  assert not json.loads(raw)['units']
  p.reload();wait('reconnect')
  assert 'samples' in p.locator('main').inner_text() and not p.evaluate('Links.list().length')
  act('reconnect');wait('battle')
  assert p.evaluate("state.run.choice==='B'&&Links.list().length===20")
  act('battle');assert p.locator('#feedback').is_visible()
  act('camp');p.evaluate('()=>Vault.flush()')
  p.reload();wait('reconnect')
  p.evaluate("""()=>{FileSystemDirectoryHandle.prototype.queryPermission=async()=> 'prompt';FileSystemDirectoryHandle.prototype.requestPermission=async()=> 'denied'}""")
  act('reconnect');p.get_by_text('沒有讀取權限',exact=False).first.wait_for()
  p.reload();wait('reconnect')
  p.evaluate("""async()=>{const root=await navigator.storage.getDirectory();await root.removeEntry('samples',{recursive:true})}""")
  act('reconnect');p.get_by_text('找不到原檔',exact=False).first.wait_for()
  act('unlink')
  p.evaluate("""async p=>{
    const root=await navigator.storage.getDirectory(),h=await root.getFileHandle('one.json',{create:true})
    const w=await h.createWritable();await w.write(JSON.stringify(p));await w.close()
    window.showOpenFilePicker=async()=>[h]
  }""",fixture)
  act('localFile');act('bind');wait('reconnect')
  p.evaluate('()=>Vault.flush()');p.reload();wait('reconnect')
  act('reconnect');p.get_by_text(fixture['title'],exact=True).first.wait_for()
  assert p.evaluate('Links.list().length')==1
  act('unlink');wait('dir')
  print(url.split(':')[0],total,len(raw),'reopen, denied, removed OK',flush=True)
 folder=Path(tmp)/'files';folder.mkdir();(folder/'example.json').write_text(json.dumps(fixture),'utf8')
 p.evaluate('()=>{window.showDirectoryPicker=undefined;window.showOpenFilePicker=undefined}')
 with p.expect_file_chooser()as fc:act('dir')
 fc.value.set_files(str(folder));act('bind')
 assert p.evaluate('Links.list().length')==1
 assert not errors,errors
 print('fallback OK')
 disk=Path(tmp)/'large';disk.mkdir()
 for j in range(20):
  u=dict(fixture,id='file'+str(j),title='disk-sentinel-'+str(j))
  u['questions']=[dict(fixture['questions'][0],id='q'+str(i),stem=str(i)+'?',steps=['數'*350]*3,feedback=['例'*350]*4,ref='文'*350,options=[str(k)+'選'*128 for k in range(4)]) for i in range(95)]
  (disk/(str(j)+'.json')).write_text(json.dumps(u,ensure_ascii=False),'utf8')
 p.goto(manager((d/'index.html').as_uri()));wait('dir')
 assert p.evaluate('isSecureContext')
 for i in range(2):
  p.evaluate('()=>{window.showDirectoryPicker=undefined;window.showOpenFilePicker=undefined}')
  with p.expect_file_chooser()as fc:act('dir')
  fc.value.set_files(str(disk));act('bind')
  assert p.evaluate('Links.list().length===20&&Dungeon.size(JSON.stringify(Links.list()))>16*1024*1024')
  assert p.evaluate("!JSON.stringify(state).includes('disk-sentinel')")
  if not i:
   act('adventure');f=p.frames[1];f.wait_for_selector('.modal button.gold')
   assert f.evaluate('QB.questions.length')==1900
   f.click('.modal button.gold');f.click('[data-go=free]');f.click('#go')
   f.wait_for_selector('.pad-paper canvas')
   act('camp');p.evaluate('()=>Vault.flush()');p.reload();wait('dir')
   assert 'large' in p.locator('main').inner_text() and p.evaluate('Links.needsFile()')
 assert not p.evaluate('Links.needsFile()')
 act('adventure');p.frames[1].click('[data-go=continue]');p.frames[1].wait_for_selector('.pad-paper canvas')
 assert not errors,errors
 print('file: 20 disk files, 1900 questions, reconnect & resume OK')
 b.close()
srv.shutdown()
