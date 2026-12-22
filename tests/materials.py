"""In-game library, import boundaries, pre-restore save and reauthorization."""
import json,subprocess,tempfile
from pathlib import Path
from silent_edge import SilentEdge
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
url=(root/'index.html').as_uri()
unit=json.loads(subprocess.check_output(['node',str(root/'tests/fixture.cjs')]))
unit.update(title='Original',subject='other',version=3)
for q in unit['questions']:q['type']='single'
def upload(i):
 data=dict(unit,batch={'index':i,'total':2},questions=[dict(q,stem=q['stem']+' '+str(i))for q in unit['questions']])
 return dict(name=str(i)+'.json',mimeType='application/json',buffer=json.dumps(data).encode())
with sync_playwright() as pl,tempfile.TemporaryDirectory() as td:
 b=SilentEdge(pl)
 p=b.new_page(viewport={'width':390,'height':844})
 p.set_default_timeout(6500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('dialog',lambda d:(errors.append(d.message),d.dismiss()))
 f=p.frame_locator('#adventure')
 click=lambda key:f.locator('[data-m="'+key+'"]').click()
 def menu(key):
  f.locator('#toolBtn').click();f.locator('#'+key).click()
 def home():
  f.locator('#btnHome').click();f.locator('#camp').wait_for()
 def save(selector):
  with p.expect_download() as got:f.locator(selector).click()
  return json.loads(got.value.path().read_bytes())
 p.goto(url+'#library')
 click('close');f.locator('.starter-dialog .gold').click()
 menu('libraryMini');click('add');click('direct')
 f.locator('#file').set_input_files([upload(2)])
 expect(f.locator('#error')).to_contain_text('缺少批次 1')
 assert not f.locator('[data-m=learn]').count()
 f.locator('#file').set_input_files([upload(2),upload(1)])
 click('learn');f.locator('#lpNext').wait_for();home()
 assert p.evaluate('state.units[0].questions.length')==4
 assert p.evaluate('state.units[0].questions[0].stem').endswith(' 1')
 menu('libraryMini');click('more0');f.locator('#subject0').select_option('physics')
 expect(f.locator('.m-book')).to_contain_text('物理')
 click('more0')
 assert save('[data-m=export0]')['subject']=='physics'
 for choice,count in [('copyAs',2),('update',2)]:
  click('add');click('direct')
  f.locator('#raw').fill(json.dumps(dict(unit,title=choice)))
  click(choice);click('learn')
  f.locator('#lpNext').wait_for();home()
  assert p.evaluate('state.units.length')==count
  menu('libraryMini')
 assert p.evaluate('state.units.map(u=>u.title)')==['update','copyAs']
 click('more1');click('delete1');f.locator('#materials .modal > .row .gold').click()
 expect(f.locator('.m-book')).to_have_count(1)
 click('close');menu('setMini')
 obj=save('#ex')
 changed=json.loads(json.dumps(obj));changed['units'][0]['title']='Changed'
 f.locator('#im').set_input_files(dict(name='save.json',mimeType='application/json',buffer=json.dumps(changed).encode()))
 click('restore');f.locator('#materials').wait_for(state='detached')
 assert save('#checkpoint')==obj
 assert p.evaluate('state.units[0].title')=='Changed'
 p.goto(url);f.locator('#camp').wait_for()
 menu('libraryMini')
 f.locator('#folders summary').click()
 p.evaluate('()=>{window.showDirectoryPicker=undefined}')
 folder=Path(td)/'lessons';folder.mkdir()
 (folder/'unit.json').write_text(json.dumps(dict(unit,title='Linked')),'utf8')
 with p.expect_file_chooser() as pick:f.locator('[data-action=dir]').click()
 pick.value.set_files(str(folder))
 f.locator('[data-action=bind]').click()
 expect(f.locator('.m-book')).to_have_count(2)
 p.evaluate('()=>Vault.flush()');p.reload()
 f.locator('#relinkNow').click()
 assert f.locator('#folders').evaluate('e=>e.open')
 assert not p.locator('header nav:visible,#classicControls:visible').count()
 click('close');f.locator('#later').click()
 assert not f.locator('#relinkHint').count()
 assert not errors,errors
 print('Hash, multi-file, missing batch, edit, export, copy, replace, delete, backup, checkpoint and reconnect OK')
 b.close()
