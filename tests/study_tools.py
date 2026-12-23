"""配對卡、收合說明、遮答速記、虛擬題本、可複選給分：390×844 與 1280×800 實際操作。

單一靜音無頭 Edge，經本機 HTTP 開啟，任何 JS 錯誤、HTTP 錯誤或水平溢出都算失敗。
"""
import json,subprocess,sys,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from silent_edge import SilentEdge
root=Path(__file__).resolve().parents[1]
out=root/'local/study-tools';out.mkdir(parents=True,exist_ok=True)
sample=json.loads((root/'examples/study-tools.json').read_text('utf8'))
fresh=subprocess.check_output(['node','-e',"process.stdout.write(JSON.stringify(require('./web/sample.js')(0)))"],cwd=root)
assert sample==json.loads(fresh),'請重跑 tools/bundle.py'
# LaTeX 在 JS 與 JSON 都要寫成雙反斜線，解析後才會剩一個。
for f in ('web/sample.js','examples/study-tools.json'):
 import re
 text=(root/f).read_text('utf8')
 assert text.count(r'\\sin')>10 and not re.search(r'(?<!\\)\\(?![\\n"])',text),f

server=subprocess.Popen([sys.executable,'-B','-u',str(root/'tools/site.py'),'--port','8791'],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
server.stdout.readline()
problems=[]
def run(b,width,height,lang):
 ctx=b.new_context(viewport=dict(width=width,height=height),has_touch=width<500)
 page=ctx.new_page();page.set_default_timeout(15000)
 page.on('pageerror',lambda e:problems.append('JS '+str(e)))
 page.on('console',lambda m:problems.append('console '+m.text) if m.type=='error' else None)
 page.on('response',lambda r:problems.append(f'{r.status} {r.url}') if r.status>=400 else None)
 page.goto('http://127.0.0.1:8791/',wait_until='domcontentloaded')
 game=page.frame_locator('#adventure');q=game.locator
 name=f'{width}-{["zh","en","ja"][lang]}'
 def frame():return page.locator('#adventure').element_handle().content_frame()
 def shot(n):
  f=frame()
  for target in (page,f):
   size=target.evaluate('[document.documentElement.scrollWidth,innerWidth]')
   assert size[0]<=size[1],(name,n,size)
  # 可見內容不得超出自己的卡片。
  bad=f.evaluate('''()=>[...document.querySelectorAll('.focus-pair,.focus-memory,.focus-trap,.st-books,.opt,.verdict')].filter(e=>e.getClientRects().length&&(e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+1)).map(e=>e.className+' '+e.textContent.slice(0,40))''')
  assert not bad,(name,n,bad)
  page.screenshot(path=out/f'{name}-{n}.png')
 def menu(k):q('#toolBtn').click();q('#'+k).click()
 q('#starterLang').select_option(str(lang))
 q('.starter-dialog .gold').click();q('#camp').wait_for()
 before=page.evaluate('JSON.stringify(state)')
 menu('libraryMini');q('[data-m=showcase]').click()
 step=lambda:q('#lpNext').click()
 q('.lp-body.t-intro').wait_for()
 assert page.evaluate('Adventure.demo') and page.evaluate('state.units[0].id')=='study-tools'
 step();step()
 # 1 配對卡、2 收合說明
 expect(q('div.focus-pair')).to_have_count(3)
 assert q('.focus-pair .katex').count()>=3 and q('.focus-memory').is_visible() and q('.focus-trap').is_visible()
 fold=q('.focus-card details')
 assert fold.get_attribute('open') is None and not fold.locator('.md').is_visible()
 shot('1-match')
 fold.locator('summary').click();expect(fold.locator('.md')).to_be_visible();shot('2-unfolded')
 # 鍵盤也只操作收合，不會跳到下一頁
 fold.locator('summary').focus();page.keyboard.press('Enter');expect(fold.locator('.md')).to_be_hidden()
 step()
 # 3 遮答速記
 cards=q('button.focus-pair');expect(cards).to_have_count(6)
 answer=lambda i:cards.nth(i).locator('b')
 hidden=answer(0).inner_text()
 assert all(answer(i).inner_text()==hidden for i in range(6))
 assert q('.lp-body').inner_html().count('frac')==0,'遮住時畫面不應含答案'
 shot('3-masked')
 cards.nth(0).click();expect(cards.nth(0)).to_have_attribute('aria-expanded','true')
 assert answer(0).inner_text()!=hidden and answer(1).inner_text()==hidden
 cards.nth(0).click();expect(answer(0)).to_have_text(hidden)
 cards.nth(1).focus();page.keyboard.press('Enter');expect(cards.nth(1)).to_have_attribute('aria-expanded','true')
 cards.nth(2).focus();page.keyboard.press('Space');expect(cards.nth(2)).to_have_attribute('aria-expanded','true')
 q('[data-all]').click();expect(q('button.focus-pair[aria-expanded=true]')).to_have_count(6);shot('3-revealed')
 q('[data-all]').click();expect(q('button.focus-pair[aria-expanded=false]')).to_have_count(6)
 q('[data-more]').click();expect(cards).to_have_count(2);expect(q('[data-more]')).to_be_disabled()
 q('[data-prev]').click();expect(cards).to_have_count(6)
 if lang==0:
  # 走完兩課，確認新頁型不卡住課程，並會收進筆記
  step();q('.trial-question .opt[data-l=B]').click();q('.trial-question .next-btn').click()
  step();q('#exAll').click();step();q('.opt[data-l=B]').click();step();q('.lp-recap').wait_for();step()
  for _ in range(60):
   if frame().evaluate('LEARN_UI.exportData().stat.lessons')==1:break
   page.wait_for_timeout(100)
  else:raise AssertionError('課程未完成')
 # 4 虛擬題本
 f=frame();f.evaluate('U.clearModals();App.go("bank")')
 expect(q('.st-books .chip')).to_have_count(2)
 total=f.evaluate('QB.questions.length');assert total==6
 cnt=lambda n:expect(q('.bank-card')).to_have_count(n)
 cnt(6);books=q('.st-books .chip')
 books.nth(0).click();cnt(4);expect(books.nth(0)).to_have_attribute('aria-pressed','true')
 books.nth(1).click();cnt(5) # q3 同在兩本，只出一次
 books.nth(0).click();cnt(2);q('.st-books').scroll_into_view_if_needed();shot('4-books')
 q('[data-clear]').click();cnt(6)
 # 收藏資料夾也是自訂題本
 f.evaluate('''()=>{const id=Store.createFavoriteFolder('Mix');Store.setFavoriteFolders('study-tools/q5',[id]);Store.setFavoriteFolders('study-tools/q6',[id])}''')
 expect(books).to_have_count(3);books.nth(2).click();cnt(2)
 # 與一般題本聯集也不重複，科目統計維持原題數
 f.evaluate('App.go("free")');books.nth(1).click()
 assert f.evaluate('QB.exams[0].count')==6
 q('.st-sets .chip[data-v]').click()
 expect(q('#cnt')).to_contain_text('6' if lang else '符合條件：6 題')
 q('.st-sets .chip[data-v]').click()
 q('#go').click();q('#qpanel .opt').first.wait_for()
 run_=f.evaluate('JSON.parse(Realm.storage.getItem("qg_realm_run"))')
 assert sorted(run_['queue'])==['study-tools/q3','study-tools/q4'],run_['queue']
 page.evaluate('Vault.inspect(structuredClone(state))');shot('4-run')
 # 深淵只從虛擬題本抽題，設定會保留
 f.evaluate('App.go("abyss")');books.nth(1).click()
 expect(q('#cnt')).to_contain_text('2');q('#go').click()
 if q('.modal .gold').count():q('.modal .gold').first.click()
 for _ in range(100):
  r=f.evaluate('JSON.parse(Realm.storage.getItem("qg_realm_run"))')
  if r['mode']=='abyss':break
  page.wait_for_timeout(50)
 assert r['mode']=='abyss' and len(r['cfg']['books'])==1 and r['cfg']['subjects']==['s-study-tools']
 assert f.evaluate('new Run(Store.loadRun()).pool().map(q=>q.id).sort()')==['study-tools/q3','study-tools/q4']
 page.evaluate('Vault.inspect(structuredClone(state))')
 # 5 可複選給分
 def practice(qid,keys):
  f.evaluate('id=>{U.clearModals();QV.practiceModal(Store.Q[id],()=>{})}','study-tools/'+qid)
  box=q('.modal .qwrap');box.wait_for()
  for k in keys:box.locator(f'.opt[data-l={k}]').click()
  if box.locator('.confirm').count():box.locator('.confirm').click()
  v=box.locator('.verdict');v.wait_for();return box,v.get_attribute('class')
 ok,part,no='green-t','gold-t','red-t'
 for qid,keys,want in [('q3','A',ok),('q3','BC',ok),('q3','ABC',ok),('q3','AD',no),('q3','D',no),
   ('q2','A',part),('q2','AB',ok),('q2','AC',no),('q4','A',ok),('q4','C',ok),('q4','D',ok),('q1','A',no),('q1','B',ok)]:
  box,got=practice(qid,keys);assert want in got,(qid,keys,got)
  if (qid,keys) in (('q3','BC'),('q4','A')):
   if not box.locator('.explain').count():box.locator('.result-box .px-btn').first.click()
   text=box.locator('.explain').first.inner_text()
   if lang==0:assert ('均給分' if qid=='q3' else '一律給分') in text,text
   else:assert '給分' not in text,text
   shot('5-'+qid)
 # 刪去法不會把可給分的選項當成錯項
 assert f.evaluate('''()=>{const d=document.createElement('div');document.body.append(d);const c=QV.render(d,Store.Q['study-tools/q4'],{}),x=[c.canEliminate(),c.eliminate(3)];c.destroy();d.remove();return x}''')==[False,0]
 if lang:
  left=f.evaluate('''()=>{App.go('bank');return [...document.querySelectorAll('.st-books summary,.bank-bar')].map(e=>e.innerText).join(' ')}''')
  page.wait_for_timeout(200);left=q('.st-books summary').inner_text();assert '虛擬題本' not in left,left
 # 離開示範，個人存檔逐欄不變
 f.evaluate('U.clearModals()');menu('libraryMini');q('[data-m=leave]').click();q('#toolBtn').wait_for()
 page.wait_for_function('!Adventure.demo');assert page.evaluate('JSON.stringify(state)')==before
 if lang==0:
  # 同一份範本可直接匯入，分兩批時同名題本會合併並重編題號
  parts=[]
  for i,(ids,lesson) in enumerate([(['q1','q2','q5'],0),(['q3','q4','q6'],1)],1):
   u=json.loads(json.dumps(sample));u['batch']=dict(index=i,total=2)
   u['questions']=[x for x in u['questions'] if x['id'] in ids];u['lessons']=[u['lessons'][lesson]]
   u['books']=[dict(name=b['name'],qids=[k for k in b['qids'] if k in ids]) for b in u['books']]
   u['books']=[b for b in u['books'] if b['qids']];parts.append(json.dumps(u,ensure_ascii=False))
  merged=page.evaluate('raw=>{const n=new Map(),v=readUnits(raw,1048576,n);validateImport(v,n);return v}','\n'.join(parts))
  assert [(b['name'],b['qids']) for b in merged['books']]==[('考前衝刺',['q1','q2','q4','q6']),('給分規則示範',['q4','q5'])],merged['books']
  menu('libraryMini');q('[data-m=add]').click();q('[data-m=direct]').click()
  q('#raw').fill(json.dumps(sample,ensure_ascii=False));q('#preview summary').first.wait_for()
  assert '一律給分' in q('#preview').inner_html() and '均給分' in q('#preview').inner_html()
  q('[data-m=learn]').click();q('.lp-body.t-intro').wait_for()
  page.reload(wait_until='domcontentloaded');q('#toolBtn').wait_for()
  page.wait_for_function('state.units.length===1');assert page.evaluate('state.units[0].books.length')==2
 ctx.close();print(name,'OK',flush=True)
try:
 with sync_playwright() as pl:
  b=SilentEdge(pl)
  for width,height in [(390,844),(1280,800)]:
   for lang in (0,1,2):run(b,width,height,lang)
  b.close()
finally:server.terminate()
assert not problems,problems
print('study tools OK · 0 JS / HTTP errors · no horizontal overflow')
