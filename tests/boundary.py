from navigation import action,manager,language
"""Restore the old exact boundary, grow the run, back up, and recover a damaged record."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,tempfile,subprocess
root=Path(__file__).resolve().parents[1]
pack=json.loads(subprocess.check_output(['node',str(root/'tests/fixture.cjs')]))
def dumps(v):return json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
with sync_playwright() as pl,tempfile.TemporaryDirectory() as folder:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-audio-output'])
 p=b.new_page();p.set_default_timeout(30000)
 p.goto(manager((root/'index.html').as_uri()))
 act=lambda name:action(p,name)
 p.wait_for_selector('[data-action=restore]')
 fresh=p.evaluate('Vault.fresh()')
 data=[]
 for i in range(18):
  qs=[]
  for j in range(90):
   qs.append(dict(pack['questions'][0],id='q'+str(j),stem=str(j)+'?',steps=['數'*350]*3,feedback=['例'*350]*4,ref='文'*350,options=[str(k)+'選'*128 for k in range(4)]))
  data.append(dict(pack,id='u'+str(i),lessons=[],questions=qs))
 fresh['units']=data
 target=16*1024*1024
 remaining=target-len(dumps(fresh))
 assert remaining>0,remaining
 for i in range(90):
  for u in data:
   q=u['questions'][i];add=min(350,remaining);q['stem']+='a'*add;remaining-=add
 assert not remaining,remaining
 src=Path(folder)/'boundary.json';src.write_bytes(dumps(fresh));assert src.stat().st_size==target
 assert max(map(lambda v:len(dumps(v)),data))<1048576
 def restore(path):
  act('restore');p.locator('#file').set_input_files(path);act('commit');p.wait_for_selector('[data-action=restore]');p.wait_for_selector('[data-action=backup]');assert not p.evaluate('Vault.pending')
 def flush():p.evaluate('()=>Vault.flush()')
 def restart():
  flush();p.reload();p.wait_for_selector('[data-action=restore]')
  assert p.evaluate('state.units.length')==18
 restore(src);act('run:u0');restart();act('battle');act('answer:B');act('camp');restart()
 assert p.evaluate('state.run.choice')=='B'
 with p.expect_download() as got:act('backup')
 saved=Path(folder)/'grown.json';got.value.save_as(saved)
 assert saved.stat().st_size>target
 restore(saved);restart();assert p.evaluate('state.run.choice')=='B'
 # A new import cannot consume the reserve for progress.
 act('import');p.fill('#raw',dumps(dict(data[0],id='extra')).decode());act('preview')
 assert p.locator('#error').inner_text() and not p.locator('[data-action=commit]').count()
 act('camp')
 # Simulate a stale oversized database entry. The prior snapshot must survive.
 p.evaluate("""()=>new Promise((resolve,reject)=>{
 const req=indexedDB.open('study-dungeon-local-v2')
 req.onsuccess=()=>{const db=req.result,tx=db.transaction('state','readwrite'),os=tx.objectStore('state')
 const read=os.get('local')
 read.onsuccess=()=>{const row=read.result;os.put(row,'previous');row.state.units.push(...row.state.units.slice(0,10));os.put(row,'local')}
 tx.oncomplete=()=>{db.close();resolve()};tx.onabort=reject}})""")
 restart();assert p.locator('[data-action=rescue]').is_visible()
 assert p.locator('[data-action=backup]').is_disabled()
 with p.expect_download() as raw:act('rescue')
 copy=Path(folder)/'rescue.json';raw.value.save_as(copy)
 assert len(json.loads(copy.read_bytes())['units'])==28
 restore(saved);restart();assert p.evaluate('state.run.choice')=='B' and not p.locator('[data-action=rescue]').count()
 assert p.evaluate('async()=> (await Vault.checkpoint()).units.length')==18
 print('OK',src.stat().st_size,saved.stat().st_size,copy.stat().st_size)
 b.close()
