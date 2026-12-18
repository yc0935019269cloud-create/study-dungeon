"""Scan lesson text and accessibility labels in each UI language using a neutral fixture."""
import json,subprocess,re,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from navigation import action,manager
root=Path(__file__).resolve().parents[1]
subprocess.run([sys.executable,root/'tests/rich.py','--fixture'],check=True)
unit=json.loads((root/'local/a321/colors.json').read_text('utf8'))
def neutral(v):
 if isinstance(v,list):return list(map(neutral,v))
 if isinstance(v,dict):return {k:neutral(x) for k,x in v.items()}
 if isinstance(v,str):return re.sub('[一-龥]+',lambda m:'X'+''.join(str(ord(c)) for c in m[0]),v)
 return v
unit=neutral(unit)
unit['lessons'][0]['pages'][0]['mode']='both'
unit['lessons'][0]['pages'][-1]['qids']=[q['id'] for q in unit['questions']]
labels=set()
with sync_playwright() as pl:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-audio-output'])
 p=b.new_page(viewport={'width':390,'height':850})
 p.set_default_timeout(4500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(manager((root/'index.html').as_uri()))
 def act(k):action(p,k)
 act('import');p.fill('#raw',json.dumps(unit));act('preview');act('commit');act('learn:colors')
 f=p.frames[1]
 def scan():
  rows=f.evaluate("""()=>{
   const all=[]
   for(const e of document.querySelectorAll('body *')){
    if(!e.getClientRects().length||e.matches('script,style'))continue
    for(const n of e.childNodes)if(n.nodeType===3&&n.data.trim())all.push(()=>n.data.trim())
    for(const k of ['title','aria-label','placeholder','alt','data-tip'])if(e.hasAttribute(k))all.push(()=>e.getAttribute(k))
   }
   const read=i=>{parent.setLanguage(i);return all.map(fn=>fn())}
   const zh=read(0),en=read(1),ja=read(2),again=read(0)
   return zh.map((s,i)=>[s,en[i],ja[i],again[i]])
  }""")
  labels.update(map(tuple,rows))
 def click(s):
  f.locator(s).first.click()
  scan()
 f.wait_for_selector('.modal button.gold');scan();click('.modal button.gold')
 f.wait_for_selector('[data-play="0"]');scan();click('[data-play="0"]')
 click('.page-star');click('.page-star');click('[data-read-toggle]');click('[data-read-toggle]');click('#lpBattle');click('#lpBattle')
 def step():click('#lpNext')
 step();step();click('.dg-pin[data-i="0"]')
 click('#dgHide');click('#dgHide');click('#dgFix');click('#dgStop');click('#dgQuiz')
 for j in range(2):
  i=next(i for i,x in enumerate(unit['lessons'][0]['pages'][0]['points']) if x['name']==f.inner_text('.dg-ask b'))
  if not j:click(f'.dg-pin[data-i="{1-i}"]')
  click(f'.dg-pin[data-i="{i}"]')
  f.wait_for_selector('#dgFb b',state='detached');scan()
 step()
 click('.term-toggle');step();click('[data-state]:nth-child(2)');step()
 click('.kl-t');f.evaluate('U.clearModals()');step()
 click('[data-kfc-shuffle]');click('.kfc-card');click('[data-kfc-grade=no]')
 f.wait_for_selector('[data-kfc-retry]');scan();click('[data-kfc-retry]');click('[data-kfc-grade=yes]')
 f.wait_for_selector('.kfc-summary');scan();step()
 click('[data-example]');f.wait_for_selector('.qwrap .opt');scan();f.evaluate('U.clearModals()');step()
 for turn,j in enumerate([0,1,2,3,4,5,0]):
  if j==1:
   click('.trial-question .opt[data-l=A]');click('.trial-question .opt[data-l=C]');click('.trial-question .confirm')
  elif j==3:
   f.fill('.trial-question .fill-in','2');f.press('.trial-question .fill-in','Enter');scan()
  elif j in (4,5):
   click('.trial-question button.gold');click('.trial-question button.green.big')
  else:click('.trial-question .opt[data-l='+('B' if turn==0 else 'A')+']')
  click('.trial-question .next-btn')
 f.wait_for_selector('.trial-question:not(:has(.qwrap))')
 step();click('#exNext');click('#exAll');step();click('.opt[data-l=A]');click('.knowledge-answer-action button');step();step()
 # Check every randomly chosen line, including outcomes that this run did not draw.
 source=(root/'core/game/learn.js').read_text('utf8')
 lines=re.findall(r"'([^']+)'",source.split('const LINES = {',1)[1].split('};',1)[0])
 lines+=['這題已經收進錯題本，之後可以重刷。','回顧一下～看完按「繼續」往下。','這題是自編的練習題！']
 assert len(lines)>=30
 pairs=f.evaluate('''values=>{
   const read=i=>{parent.setLanguage(i);return values.map(gameLocale.translate)}
   const zh=read(0),en=read(1),ja=read(2),again=read(0)
   return zh.map((s,i)=>[s,en[i],ja[i],again[i],GameText[s]])
 }''',lines)
 for zh,en,ja,back,pair in pairs:
  assert pair==[en,ja] and zh!=ja,(zh,en,ja,pair)
  labels.add((zh,en,ja,back))
 for sample in ['⚔ 擊敗怪物 1 隻・最高 ', '連擊・受傷 1 次','OVERKILL！ 魂晶 +1','✨寶藏墨潮水窪 帶著寶藏逃走了！下次要打快一點！']:
  labels.add(tuple(f.evaluate('''s=>[0,1,2,0].map(i=>{parent.setLanguage(i);return gameLocale.translate(s)})''',sample)))
 assert not errors,errors
 b.close()
# Source material is neutralized above. Only key names, units and fixture identifiers remain.
allowed=set('AI JSON HP XP Enter Lv AC diagram interactive red flashcards sheet Red blue termlist trial letters'.split())
def valid(row):
 zh,en,ja,back=row
 return (zh==back and not re.search('[ぁ-ゖァ-ヺ]',zh) and not re.search('[ぁ-ゖァ-ヺ一-鿿]',en)
         and not re.search('這|樣|囉|頁|會|裡|題庫|還|閱|擊|絕|說|複習|開啟|標記|按鈕|與|戰|學|體|圖|對|讓|誤答時被',ja)
         and not (set(re.findall('[A-Za-z]{2,}',ja))-allowed)
         and not (set(re.findall('[A-Za-z]{2,}',zh))-allowed))
bad=[row for row in sorted(labels) if not valid(row)]
assert not bad,bad
for row in [('☆ 收藏此頁','☆ Bookmark page','☆ このページをお気に入りに追加'),('就是這樣！','That’s it!','その調子！'),('新的一課開始囉！','Time for a new lesson!','新しいレッスンを始めよう！'),('★ 已加入知識比較','★ Added to comparison','★ 比較に追加済み')]:
 assert (*row,row[0]) in labels,row
print(len(labels),'lesson strings checked in zh-Hant, en, ja, zh-Hant')
