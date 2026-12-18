from navigation import action,manager,language as select_language
"""Edge focus test: the outer selector must preserve a live game and user text."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,subprocess,re,sys
root=Path(__file__).resolve().parents[1]
pack=json.loads(subprocess.check_output(['node',str(root/'tests/fixture.cjs')]))
pack.update(title='自訂題本：測試用',subject='other')
for q in pack['questions']:
 q.update(stem='自由遠征 '+q['id'],options=['深淵遠征','計算紙','職業殿堂','出戰'],steps=['計算紙','自由遠征','職業殿堂'])
with sync_playwright() as pl:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-audio-output'])
 p=b.new_page(viewport={'width':390,'height':850})
 p.set_default_timeout(6500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.goto(manager((root/'index.html').as_uri()))
 act=lambda s:action(p,s)
 act('import');p.fill('#raw',json.dumps(pack));act('preview');act('commit')
 def language(i):
  select_language(f,str(i))
  assert f.evaluate('document.documentElement.lang')==['zh-Hant','en','ja'][i]
 def check(view):
  body=f.locator('body').inner_text()
  if '--show' in sys.argv:print(view,body[:800] if view in ('free','camp','first','battle','abyss') else body[:60])
  assert f.evaluate('document.documentElement.scrollWidth<=innerWidth'),view
  if f.evaluate('document.documentElement.lang')=='en':
   clean=body.replace(pack['title'],'')
   for q in pack['questions']:
    for s in [q['stem'],*q['options']]:clean=clean.replace(s,'')
   left=set(re.findall('[一-龥]+',clean))
   assert not left,(view,sorted(left)[:30])
 p.select_option('#language','1');act('adventure');f=p.frames[1]
 f.wait_for_selector('.modal button.gold')
 check('first')
 assert 'Choose your first companion' in f.locator('.modal').inner_text()
 language(2);assert '最初の仲間' in f.locator('.modal').inner_text()
 f.click('.modal button.gold');f.wait_for_selector('#camp')
 for i in (2,1):
  language(i)
  assert ['Free expedition','自由遠征'][i-1] in f.locator('[data-go=free]').inner_text()
  check('camp')
  assert f.evaluate("gameLocale.translate('第 3 章')")==['Chapter 3','第 3 章'][i-1]
  assert f.evaluate("gameLocale.translate('解鎖新難度')")==['New difficulty unlocked','新しい難易度を解放'][i-1]
  for view in ['map','pets','decor','upg','relics','bestiary','ach','pomo','bank','char','settings','classes','abyss','free']:
   f.click('[data-go='+view+']');f.wait_for_selector('#screen .panel')
   check(view)
   if view=='bank':
    choices=f.locator('.bank-card .qpreview-choices').first
    assert choices.is_visible()
    for target in (i,0,2,1,i):
     language(target)
     assert choices.get_attribute('aria-label')==['選項','Options','選択肢'][target]
     assert choices.locator('.qpreview-text').all_text_contents()==pack['questions'][0]['options']
    assert f.evaluate("gameLocale.translate('你答錯時被電麻，下一次答對無法暴擊')")==[
     'A wrong answer paralyzes you. Your next correct answer cannot deal a critical hit',
     '誤答すると麻痺し、次の正解時に会心の一撃が出ません'][i-1]
    assert f.evaluate("gameLocale.translate('麻痺：下次無法暴擊')")==[
     'Paralyzed · No critical hit on your next correct answer','麻痺・次の正解時は会心なし'][i-1]
    assert f.evaluate("gameLocale.translate('麻痺：暴擊失效')")==[
     'Paralyzed · Critical hit canceled','麻痺・会心の一撃が無効に'][i-1]
   if view=='free':
    assert pack['title'] in f.locator('#fsj').inner_text()
   if view=='abyss':assert ['Charged Slash','ため斬り'][i-1] in f.locator('#screen').inner_text()
   if i==2 or view!='free':f.click('#btnHome')
 f.click('#go')
 if f.locator('.modal button.red').count():f.click('.modal button.red')
 f.wait_for_selector('.opt[data-l=B]')
 turn=f.evaluate('JSON.stringify(CUR.s)')
 for i in (1,2,0,2,1):
  language(i)
  check('battle')
  assert f.evaluate('JSON.stringify(CUR.s)')==turn
  assert '自由遠征' in f.locator('.qtext').first.inner_text()
  assert '計算紙' in f.locator('.opt[data-l=B]').inner_text()
  assert ['計算紙','Scratchpad','計算用紙'][i] in f.locator('#qpanel button').first.inner_text()
 f.click('.opt[data-l=B]')
 f.wait_for_selector('.next-btn')
 assert f.evaluate('Store.profile.stats.answered')==1
 assert not errors,errors
 print('locale OK')
 b.close()
