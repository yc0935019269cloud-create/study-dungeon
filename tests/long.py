from navigation import action,manager,language
from playwright.sync_api import sync_playwright
from pathlib import Path as P
import json,sys,traceback
if len(sys.argv)<2:sys.argv.append('0')
assert sys.argv[1] in ['0','1','2']
d=P.cwd();shots=d/'local'/('run-'+sys.argv[1]);shots.mkdir(parents=True,exist_ok=True)
def shot(k):p.screenshot(path=shots/(k+'.png'))
def click(s):
 f.locator(s).first.click()
def info():
 print(f.locator('body').inner_text()[:370],flush=True)
 print(f.evaluate("""()=>[...document.querySelectorAll('button:not([disabled]),[data-node]')].filter(b=>b.offsetWidth).slice(-22).map(n=>[n.id,n.textContent.trim().slice(0,10),n.className].join('/'))"""))
def snapshot():return f.evaluate("()=>[window.CUR?.s.phase,window.CUR?.s.act,window.CUR?.s.floor,window.CUR?.s.stats.answered]")
with sync_playwright() as pl:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-audio-output'])
 p=b.new_page(viewport={'width':1280,'height':900})
 p.set_default_timeout(2400)
 errors=[];p.on('pageerror',lambda e:(print('ERROR',str(e)[:140],e.stack[:240],flush=True),errors.append(str(e))))
 p.on('console',lambda m:print('console',m.text[:130]) if m.type=='error' else None)
 p.on('requestfailed',lambda r:print('failed',r.url[:98]))
 p.goto(manager((d/'index.html').as_uri()))
 act=lambda a:action(p,a)
 p.select_option('#language',sys.argv[1]);act('import')
 pack=p.evaluate("()=>Adventure.random()")
 pack['subject']='other';pack['id']='test';pack['title']='整合試玩'
 pack['questions']=[dict(pack['questions'][0],stem=str(i)+' + 1 = ?',id='q'+str(i),options=list(map(str,range(i,i+4))),steps=['+1',str(i)+'+1',str(i+1)],feedback=[str(i+j) for j in range(4)],ref='n+1')for i in range(1,101)]
 p.fill('#raw',json.dumps(pack));act('preview');act('commit');act('adventure')
 f=p.frames[1];p.wait_for_timeout(520)
 try:
  if 'first' in sys.argv:info();shot('start')
  click('.modal .gold');p.wait_for_timeout(250)
  p.wait_for_timeout(2600);shot('camp')
  if 'first' in sys.argv: info()
  click('[data-go=pets]');shot('pets')
  click('button:text-is("'+['出戰','Deploy','出撃'][int(sys.argv[1])]+'")')
  click('#btnHome')
  seen=set()
  for mode in ['free','abyss']:
   click('[data-go='+mode+']');click('#go')
   for turn in range(1200):
    p.wait_for_timeout(65)
    if errors:raise RuntimeError(errors[0])
    phase,chapter,floor,answered=snapshot()
    if p.evaluate('!!Vault.rescue()'):
     print(p.evaluate('state.realm.qg_realm_run'),flush=True)
     raise RuntimeError('save error')
    if f.locator('#home').count():
     p.wait_for_timeout(4100);shot(mode+'-end');print('END',mode,snapshot(),flush=True)
     assert phase=='win'
     click('#home');break
    if f.locator('.modal button.red').count():
     shot(mode+'-boss'+str(chapter));click('.modal button.red');continue
    if f.locator('.modal button.gold').count():click('.modal button.gold');continue
    if f.locator('.next-btn').count():
     click('.next-btn');continue
    if phase=='battle' and mode+'-battle' not in seen:
     shot(mode+'-battle');seen.add(mode+'-battle')
    if phase not in seen or phase=='map' and ('map'+str(chapter)) not in seen:
     print('ROOM',mode,snapshot(),flush=True);shot(mode+'-'+phase+str(chapter));seen.add(phase);seen.add(phase+str(chapter))
    if phase=='map':
     nodes=f.evaluate('CUR.availableNodes().map(n=>[n.type,n.id])')
     pref=[x for x in ['shop','camp','treasure','event','elite'] if x not in seen]+['battle','camp','shop','event','treasure','elite','boss']
     n=min(nodes,key=lambda v:pref.index(v[0]))
     click('.mnode.avail[data-id="'+str(n[1])+'"]')
    elif f.locator('.opt[data-l=B]:not(:disabled)').count():
     if mode=='free' and f.locator('[data-sk=k_smite]:enabled').count():
      click('[data-sk=k_smite]:enabled')
     click('.opt[data-l=B]')
     f.wait_for_selector('.next-btn',timeout=6000)
    elif phase=='shop':
     if f.locator('#sl button:not(:disabled)').count():
      before=f.evaluate('CUR.p.gold');click('#sl button:not(:disabled)');assert f.evaluate('CUR.p.gold')<before;shot('merchant')
     click('button.big.mt')
    elif phase=='doors':
     order=['shop','treasure','event','camp','battle']
     click(next((f'.door[data-d={k}]' for k in order if k not in seen and f.locator('.door[data-d='+k+']').count()),'.door'))
    elif phase=='rift':click('#rno')
    elif phase in ['choice','bossreward']:click('.choice-card')
    elif f.locator('.choice-card').count():click('.choice-card')
    elif f.locator('#ech button:not(:disabled)').count():click('#ech button:not(:disabled)')
    elif f.locator('#cc button:not(:disabled)').count():click('#cc button:not(:disabled)')
    elif f.locator('.main button.big:not(:disabled)').count():click('.main button.big:not(:disabled)')
    elif f.locator('button.gold.big').count():click('button.gold.big')
    else:raise RuntimeError(snapshot())
   else:raise RuntimeError('turns')
  click('[data-go=decor]');shot('shop')
  before=f.evaluate('Store.profile.gems');click('#dcP10')
  p.wait_for_timeout(2400);assert f.evaluate('Store.profile.gems')<before
  shot('gacha')
  print('game counts',f.evaluate('()=>[C.CLASSES.length,C.RELICS.length,C.MONSTERS.length,C.ACH.length,C.PETS.length,Store.profile.abyss.clears,Store.profile.stats]'),flush=True)
  print('keys',p.evaluate('Object.keys(state.realm)'))
  p.evaluate('()=>Vault.flush()')
  p.reload();act('adventure');p.wait_for_timeout(400);f=p.frames[1]
  assert f.evaluate('Store.profile.abyss.clears')>=1
  assert not errors,errors
  print('reloaded',seen,errors)
 except Exception as e:
  print(str(e)[:230]);traceback.print_exc(limit=2);info();shot('failure');raise
 b.close()
