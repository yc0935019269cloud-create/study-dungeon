"""Offline wizard journey. Use a fresh Edge context for each language and viewport."""
import json,re,sys,subprocess,copy
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'local'/'wizard'
out.mkdir(exist_ok=True,parents=True)
url=(root/'index.html').as_uri()
unit=json.loads(subprocess.check_output(['node',str(root/'tests/fixture.cjs')]))
unit.update(title='Balance',subject='math')
loads=lambda v:json.dumps(v,ensure_ascii=False)
banned=re.compile(r'\b(?:JSON|v[23]|MiB|id|regex)\b|\^\[a-z\]|L\d+\s*·\s*C\d+')
def trip(b,w,h,lang,material=unit,dump=None):
 tag=str(w)+'-'+str(lang)+'-'
 errors=[]
 def fresh():
  p=b.new_page(viewport=dict(width=w,height=h),permissions=['clipboard-read','clipboard-write'])
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(6000)
  p.add_init_script('''(()=>{const copy=navigator.clipboard.writeText.bind(navigator.clipboard)
    navigator.clipboard.writeText=s=>{window.copiedText=s;return copy(s)}})()''')
  p.goto(url)
  f=p.frame_locator('#adventure')
  f.locator('#starterLang').select_option(str(lang))
  return p,f
 p,f=fresh()
 def m(key):return '[data-m="'+key+'"]'
 def visible(selector):
  node=f.locator(selector).first
  node.wait_for()
  box=node.bounding_box()
  assert box['y']>=0 and box['y']+box['height']<=h and box['x']>=0 and box['x']+box['width']<=w,(selector,box)
  return node
 steps=[]
 def tap(selector):
  steps.append(selector)
  visible(selector).click()
  assert not p.locator('header nav:visible, #classicControls:visible').count()
 def shot(label,area='#materials'):
  node=f.locator(area).first
  node.wait_for()
  if area in ('#materials','.m-guide'):
   assert not banned.search(node.inner_text()),node.inner_text()
   assert not re.search(r"['+]word\(|[?]{2,}",node.inner_text()),node.inner_text()
   assert node.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),label
  p.screenshot(path=out/(tag+label+'.png'))
  if dump:dump(p,tag+label)
 def start():
  tap('.starter-dialog .gold');steps.clear()
  f.locator('#camp').wait_for()
 def home():
  tap('#btnHome')
  f.locator('#camp').wait_for()
 def menu():
  tap('#toolBtn');tap('#libraryMini')
 def battle():
  f.locator('#qpanel').wait_for()
  if f.locator('.modal button.red').count():
   tap('.modal button.red')
  f.locator('#qpanel .qtext').first.wait_for()
  f.locator('#qpanel .opt, #qpanel .fill-in').first.wait_for()
  assert f.locator('#qpanel').evaluate("e=>CUR.s.queue.every(k=>k.startsWith(CUR.s.cfg.subjects[0].slice(2)+'/'))")
  return len(steps)
 try:
  shot('starter','.starter-dialog')
  start();shot('M1','.m-guide')
  tap('[data-quick=import]');shot('M2')
  f.locator('#notes').fill('2 + 2 = 4')
  tap(m('next'));shot('M3')
  tap(m('copy0'));f.locator('#copied').get_by_text('✓',exact=False).wait_for()
  assert len(steps)<=3,steps
  prompt=(root/'prompts'/('lesson'+['','-en','-ja'][lang]+'.txt')).read_text('utf8')
  assert p.evaluate('copiedText')==p.evaluate('navigator.clipboard.readText()').replace('\r\n','\n')==prompt.rstrip('\n')+' 2 + 2 = 4'+('\n' if prompt.endswith('\n') else '')
  tap(m('direct'))
  raw=loads(material)
  f.locator('#raw').fill('OK\n'+raw+'\nDone')
  shot('M4');visible(m('learn'));tap(m('fight'))
  clicks=battle()
  assert clicks<=7
  shot('battle','#qpanel')
  home();menu();shot('M7')
  tap(m('add'));tap(m('direct'))
  second=dict(material,id='second')
  f.locator('#raw').fill(loads(second));before=len(steps);tap(m('learn'))
  assert len(steps)-before==1
  f.locator('#lpNext').wait_for()
  assert f.locator('#lpNext').evaluate("e=>LEARN_UI.curPage().p==='second'&&LEARN_UI.curPage().l==='l1'")
  home();tap('#toolBtn');tap('#setMini');f.locator('#checkpoint').scroll_into_view_if_needed()
  shot('M6','#checkpoint')
  menu();tap(m('add'));tap(m('direct'))
  bad=copy.deepcopy(material);bad['questions'][1]['answer']='Z'
  cases=[prompt,'Plain text',raw[:-2],loads({'error':'More info'}),loads(bad),loads(dict(material,questions=material['questions']*101))]
  for i,v in enumerate(cases):
   f.locator('#raw').fill(v)
   err=f.locator('#error')
   assert not banned.search(err.inner_text()),err.inner_text()
   assert err.locator('button').is_visible() and not f.locator(m('learn')).count()
   if i==4:
    assert 'Z' in err.inner_text(),err.inner_text()
    shot('M5')
  f.locator('#raw').fill('')
  assert not f.locator('#error').count()
  f.locator('#raw').fill('draft')
  p.reload()
  assert f.locator('#raw').input_value()=='draft'
  tap(m('prev'));tap(m('prev'));f.locator('#notes').fill('保留')
  p.reload();assert f.locator('#notes').input_value()=='保留'
  for key in ['Lesson','Source','Bank','Explain','Rich']:
   if key=='Rich':
    tap(m('Lesson'));f.locator('#materials details summary').first.click();f.locator('#rich').check()
   else:tap(m(key))
   f.locator('#notes').fill('')
   tap(m('next'))
   text=(root/'prompts'/(key.lower()+['','-en','-ja'][lang]+'.txt')).read_text('utf8')
   tap(m('copy0'));f.locator('#copied').get_by_text('✓',exact=False).wait_for()
   assert p.evaluate('copiedText')==p.evaluate('navigator.clipboard.readText()').replace('\r\n','\n')==text,key
   tap(m('prev'))
  f.locator('#notes').fill('a'*6000+'b')
  tap(m('next'))
  assert f.locator('.m-copy button').count()==2
  assert 'a'*6000 in f.locator('#prompt0').input_value() and ' = b' in f.locator('#prompt1').input_value()
  tap(m('direct'))
  for i in range(8):
   u=dict(material,id='book-'+str(i))
   x=loads(u);other=copy.deepcopy(u)
   for q in other['questions']:q['stem']+=' extra'
   y=[x,'~~~json\n'+x+'\n~~~','Hello '+x,x+' Done','OK '+x+' Done',x+'\n'+loads(other),x[:-1]+',}',x.replace('"','＂')][i].replace('~~~',chr(96)*3)
   f.locator('#raw').fill(y)
   tap(m('learn'));f.locator('#lpNext').wait_for()
   assert p.evaluate('state.units.at(-1).id')==u['id']
   if i==5:assert p.evaluate('state.units.at(-1).questions.length')==2*len(u['questions'])
   if i<7:home();menu();tap(m('add'));tap(m('direct'))
  assert not errors,errors
  p.context.close();p,f=fresh()
  start();tap('#skipGuide');p.evaluate('()=>Vault.flush()');p.reload();f.locator('#camp').wait_for()
  assert not f.locator('#skipGuide').count()
  for route in ['learn','bank','free']:
   f.locator('[data-go='+route+']').click();tap(m('close'))
  p.context.close();p,f=fresh()
  start();tap('#sample');demo=battle()
  assert demo<=3 and p.evaluate('!!personal && !personal.units.length')
  assert not errors,errors
  print(tag,'copy 3, lesson 1, quiz',clicks,'demo',demo,'wrappers 8, errors 6, drafts, skip, templates OK',flush=True)
 except Exception:
  p.screenshot(path=out/(tag+'fail.png'))
  print(tag,errors,f.locator('body').inner_text()[-460:],flush=True)
  raise
 finally:p.context.close()
if __name__=='__main__':
 with sync_playwright() as pl:
  b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio'])
  for w,h in [(1366,768),(390,844)]:
   for lang in range(3):trip(b,w,h,lang)
  b.close()
