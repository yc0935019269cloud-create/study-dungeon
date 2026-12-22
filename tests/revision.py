from navigation import action,manager,language
"""Reproduce linked-deck revisions, title, bad saves, checkpoint and ink + Smite."""
from silent_edge import SilentEdge
from playwright.sync_api import sync_playwright
import json,tempfile,subprocess,threading,http.server,functools
from pathlib import Path
root=Path(__file__).resolve().parents[1]
unit=json.loads(subprocess.check_output(['node',str(root/'tests/fixture.cjs')]))
unit.update(title='Conservation = 1',subject='other')
unit['questions'][0]['stem']=r'P(A<B) $x^2=1$'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pl,tempfile.TemporaryDirectory() as td:
 b=SilentEdge(pl)
 errors=[]
 def page(url):
  p=b.new_page();p.set_default_timeout(6000);p.on('dialog',lambda d:(errors.append(d.message),d.dismiss()));p.on('pageerror',lambda e:errors.append(str(e)));p.goto(manager(url))
  p.wait_for_selector('[data-action=restore]');return p
 def act(a):action(p,a)
 def wait(a):p.wait_for_selector('[data-action="'+a+'"]')
 def flush():p.evaluate('()=>Vault.flush()');assert not p.evaluate('!!Vault.rescue()')
 def refresh():flush();p.reload();wait('restore')
 def disk(data):
  path=Path(td)/'unit.json';path.write_text(json.dumps(data),'utf8')
  p.evaluate('()=>{window.showOpenFilePicker=undefined}')
  with p.expect_file_chooser()as fc:act('localFile')
  fc.value.set_files(path);act('bind');wait('unlink')
 def native(data,reopen=False):
  p.evaluate("""async u=>{
   const h=await (await navigator.storage.getDirectory()).getFileHandle('unit.json',{create:true})
   const w=await h.createWritable();await w.write(JSON.stringify(u));await w.close()
   window.showOpenFilePicker=async()=>[h]
  }""",data)
  act('reconnect' if reopen else 'localFile');act('bind');wait('reconnect')
 def dungeon():
  act('adventure');f=p.frames[1];f.wait_for_selector('#screen');return f
 def backup(k='backup'):
  with p.expect_download()as got:act(k)
  path=Path(td)/'out.json';got.value.save_as(path)
  return json.loads(path.read_bytes())
 # Reproduce the audit with a real 24-question save and an independent
 # nonempty destination. Snapshot both the active run and the prior checkpoint.
 url=(root/'index.html').as_uri()
 def start(deck):
  act('import');p.fill('#raw',json.dumps(deck));act('preview');act('commit')
  f=dungeon();f.click('.modal button.gold');f.click('[data-go=free]');f.click('#go')
  f.wait_for_selector('#qpanel');f.click('#btnHome');act('camp');flush()
 p=page(url)
 deck=dict(unit,id='unit',questions=[dict(unit['questions'][i%2],id='q'+str(i+1),stem=str(i+1)+'. '+unit['questions'][i%2]['stem']) for i in range(24)])
 start(deck)
 good=backup()
 p.close()
 p=page(url)
 start(dict(deck,id='prior'))
 first=backup()
 act('restore');p.fill('#raw',json.dumps(first));act('preview');act('commit');wait('restore')
 act('run:prior');act('answer:B');act('camp');refresh()
 prior=backup()
 assert prior['xp']==1 and prior['run'] and prior['realm']['qg_realm_run']
 assert backup('checkpoint')==first and first!=prior
 act('restore')
 def change(field,value):
  obj=dict(good,realm=good['realm'].copy())
  r=json.loads(obj['realm']['qg_realm_run'])
  if value=='missing':del r['p'][field]
  else:r['p'][field]=value
  obj['realm']['qg_realm_run']=json.dumps(r).replace('"overflow"', '1e999')
  return obj
 for field in ('xpMul','comboCap','goldMul'):
  for invalid in ('missing',None,'1',False,'overflow',-1):
   obj=change(field,invalid)
   p.fill('#raw',json.dumps(obj));act('preview')
   assert not p.locator('[data-action=commit]').count(),(field,invalid)
   assert '遠征數值' in p.locator('#error').inner_text()
   assert p.evaluate('state')==prior and p.evaluate('()=>Vault.checkpoint()')==first
   assert not p.evaluate('!!Vault.rescue()')
 refresh()
 assert backup()==prior and backup('checkpoint')==first
 # Validate every numeric field initialized in Run.create, including zero values.
 fields=list(json.loads(good['realm']['qg_realm_run'])['p'])
 assert set(fields)==set('hp maxHp atk def crit critDmg gold xp lv atkMul hurtMul goldMul xpMul regen comboCap killHeal dodge revive'.split())
 for field in fields:
  for invalid in ('missing',None,'overflow'):
   assert p.evaluate("""obj=>{try{Vault.inspect(obj);return false}catch(e){return e.code==='runNumbers'}}""",change(field,invalid)),(field,invalid)
 # A runtime write fault must leave a readable pre-restore snapshot on this page.
 act('library')
 p.evaluate("""()=>{const r=JSON.parse(state.realm.qg_realm_run);r.p.xp=NaN;
    state.realm.qg_realm_run=JSON.stringify(r);return save()}""")
 assert p.evaluate("!!Vault.rescue() && document.documentElement.dataset.storage==='memory'")
 for language,label in [('1','Download pre-restore save'),('2','復元前のデータを保存'),('0','下載還原前備份')]:
  p.select_option('#language',language)
  button=p.locator('#warning [data-action=checkpoint]')
  assert button.is_visible() and button.inner_text()==label
 assert backup('checkpoint')==first
 act('camp');assert p.locator('[data-action=backup]').is_disabled()
 assert p.locator('[data-action=checkpoint]').count()==1
 assert backup('checkpoint')==first
 p.reload();wait('restore')
 assert backup()==prior and backup('checkpoint')==first
 # Even an old broken row left on disk by a previous release is recoverable.
 p.evaluate("""bad=>new Promise((resolve,reject)=>{
   const req=indexedDB.open('study-dungeon-local-v2')
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('state','readwrite'),os=tx.objectStore('state')
    const get=os.get('local')
    get.onsuccess=()=>{const row=get.result;os.put(row,'previous');os.put({...row,state:bad},'local')}
    tx.oncomplete=()=>{db.close();resolve()};tx.onabort=reject
   }
 })""",change('xpMul','missing'))
 p.reload();wait('rescue')
 assert p.evaluate('state')==prior and backup('checkpoint')==first
 act('restore');p.fill('#raw',json.dumps(good));act('preview');act('commit');wait('restore')
 refresh()
 assert backup()==good and backup('checkpoint')==prior
 f=dungeon();f.click('[data-go=continue]');f.wait_for_selector('#qpanel')
 for _ in range(10):
  f.click('.opt[data-l=B]');f.wait_for_selector('.next-btn')
  assert f.evaluate('[CUR.p.xp,CUR.p.gold,CUR.s.mon.hp].every(Number.isFinite)')
  if f.evaluate('CUR.s.stats.kills>0'):break
  f.click('.next-btn')
 assert f.evaluate('CUR.s.stats.kills>0 && CUR.s.stats.xp>0 && CUR.s.stats.gold>0')
 act('camp');refresh()
 assert backup('checkpoint')==prior
 p.close()
 print('required player values, rejected imports, rescue checkpoint and valid kill OK',len(fields))
 for url,load in [((root/'index.html').as_uri(),disk),('http://127.0.0.1:%d/'%srv.server_port,native)]:
  p=page(url);load(unit)
  p.locator('[data-action^="run:"]').first.click();act('answer:B');act('camp')
  f=dungeon();f.click('.modal button.gold');f.click('[data-go=abyss]');f.click('#go')
  # Keep this fixture mid-battle even when a critical hit would clear floor one.
  # Long expeditions in long.py use unmodified game randomness.
  f.evaluate('window.originalRandom=Math.random; Math.random=()=>0.5')
  f.click('.mnode.avail');f.click('.opt[data-l=B]');f.wait_for_selector('.next-btn')
  f.evaluate('Math.random=window.originalRandom')
  assert f.evaluate("CUR.s.phase==='battle' && CUR.s.stats.correct===1")
  f.click('#btnHome');act('camp');refresh()
  wait('discard:quick');wait('discard:realm')
  assert unit['title'] in p.locator('main').inner_text()
  old=backup()
  assert 'Conservation = 1' in old['realm']['qg_realm_run']
  act('ai');assert p.locator('#ask').is_visible() and not p.locator('#attach').count()
  act('camp');changed={**unit,'title':'Changed'}
  if load is native:native(changed,True)
  else:load(changed)
  wait('discard:quick');wait('discard:realm')
  if load is native:
   p.evaluate("async()=> (await navigator.storage.getDirectory()).removeEntry('unit.json')")
   act('reconnect');p.get_by_text('找不到原檔',exact=False).first.wait_for()
   wait('discard:quick');wait('discard:realm')
  act('unlink');wait('discard:realm')
  load(unit);wait('battle')
  assert not p.locator('[data-action^="discard:"]').count()
  f=dungeon();f.click('[data-go=continue]');f.wait_for_selector('#qpanel');act('camp')
  refresh();load(changed)
  p.locator('[data-action=bind]').wait_for(state='detached')
  wait('discard:quick');wait('discard:realm')
  saved=p.evaluate('[state.records,state.realm.qg_realm_profile,state.realm.qg_realm_qstats]')
  # 舊快速練習入口會把缺檔局導回舊版清單。保留當下的連結，改從遊戲教材清單驗證。
  p.evaluate("Materials.enter('library')")
  game=p.frame_locator('#adventure')
  for kind in ('quick','realm'):
   choice=game.locator('[data-action="discard:'+kind+'"]')
   choice.click()
   game.locator('#materials .modal > .row .gold').click()
   choice.wait_for(state='detached')
   game.locator('#materials[open]').wait_for()
  flush()
  game.locator('[data-m=close]').click()
  act('camp')
  assert not p.evaluate('state.run||state.realm.qg_realm_run')
  assert saved==p.evaluate('[state.records,state.realm.qg_realm_profile,state.realm.qg_realm_qstats]')
  p.locator('[data-action^="run:"]').first.click();act('camp');f=dungeon();f.wait_for_selector('[data-go=abyss]');act('camp')
  p.close()
  print(url.split(':')[0],'changed, missing, reconnect, independent abandon OK')
 p=page((root/'index.html').as_uri())
 disk(unit);act('camp');before=backup()
 act('restore')
 for field,bad in [('queue',None),('queue',{}),('mon',None),('cd',None),('ink',{'id':'missing','n':2,'debt':0}),('shield',-1),('qi',999),('queue',['missing/q1']),('phase','invalid'),('p',None),('stats',None),('cfg',None),('map',{}),('curQ','missing/q2')]:
  obj=json.loads(json.dumps(old));r=json.loads(obj['realm']['qg_realm_run'])
  if bad is None:del r[field]
  else:r[field]=bad
  obj['realm']['qg_realm_run']=json.dumps(r)
  p.fill('#raw',json.dumps(obj));act('preview')
  assert p.locator('#error').inner_text() and not p.locator('[data-action=commit]').count(),field
  assert p.evaluate('state')==before and p.evaluate('()=>Vault.checkpoint()') is None
 p.fill('#raw',json.dumps(old));act('preview');act('commit');wait('restore')
 refresh();assert backup('checkpoint')==before
 disk(unit);f=dungeon();f.click('[data-go=continue]');f.wait_for_selector('#qpanel')
 assert f.evaluate('Store.profile.stats.answered')>=1
 rows=f.evaluate("""()=>{
  return [false,true].map(charge=>{
   const q=QB.questions[0],r=Run.create({mode:'free',cls:'knight',subjects:Object.keys(C.SUBJECTS),types:['single']},[q.id,q.id])
   r.spawn();r.p.lv=4;r.p.crit=0;r.p.atk=10
   Object.assign(r.s.mon,{hp:500,maxHp:500,traits:[],mechs:[]})
   r.s.ink={n:1,debt:0,id:q.id}
   if(charge&&!r.useSkill('k_smite'))throw Error('smite')
   const ev=r.resolve(q,{ok:true})
   return [ev.find(x=>x.t==='hit').dmg,ev.filter(x=>x.t==='extra').reduce((s,x)=>s+x.dmg,0),r.s.cd.k_smite||0]
  })
 }""")
 assert rows==[[10,0,0],[10,15,3]],rows
 assert not errors,errors
 print('title, damaged saves, pre-restore checkpoint, cross-context recovery, Smite OK',rows)
 b.close()
srv.shutdown()
