"""助教互動卡：網頁直接算圖、步驟卡、三語、手機寬度、收藏、失敗退回、版本檢查。AI 一律用替身，不連外網。"""
from pathlib import Path
import functools,http.server,json,re,subprocess,sys,threading
from silent_edge import SilentEdge
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
shots=Path(sys.argv[1]) if len(sys.argv)>1 else None
base=json.loads(subprocess.check_output(['node',str(root/'tests/fixture.cjs')]))
release=re.search(r"const Release='([\d.]+)'",(root/'web/version.js').read_text('utf8'))[1]
major,minor,patch=map(int,release.split('.'));newer=f'{major}.{minor}.{patch+1}'
lock=json.loads((root/'core/game.lock.json').read_text('utf8'))['version']
assert release==lock,(release,lock)
passed=0
def ok(name,value,info=''):
 global passed
 assert value,(name,info)
 passed+=1
Q=['給我互動圖 薄透鏡5D 物體在他前面35公分','Interactive diagram: thin lens 5D, object 35 cm in front of it','インタラクティブ図 薄レンズ 5D 物体は前方35cm']
WRONG=['我沒辦法提供互動圖。物體在 2F 以外，像在透鏡後方約 23.33 公分處，是倒立、縮小的實像。',"I can't draw. The object is beyond 2F. The image is 23.33 cm behind the lens. It is real, inverted and reduced.",'像はレンズの後方 23.33 cm にできる倒立・縮小の実像です。']
RIGHT=['像在透鏡後方 46.7 cm，是倒立、放大的實像。放大率 −1.33。','The image is 46.7 cm behind the lens. It is real, inverted and enlarged.','像はレンズの後方 46.7 cm にできる倒立・拡大の実像です。']
WARN=['以上面的圖為準','Trust the diagram','上の図が正しい値'];SAY=['實像、倒立、放大','Real, inverted, enlarged','実像・倒立・拡大']
STUB="""()=>{
 window.fake={hold:null,answer:'',mode:'ok',sent:[],cached:true}
 LocalTutor.cached=()=>fake.cached
 LocalTutor.ask=async(msg,lang,show,reply,signal)=>{
  fake.sent.push(msg);show('answer')
  if(fake.hold)await fake.hold
  if(fake.mode==='fail')throw Error('engine')
  reply(fake.answer.slice(0,8));return fake.answer
 }
}"""
def prepare(browser,width,lang):
 context=browser.new_context(viewport={'width':width,'height':667 if width<500 else 900},has_touch=width<500,is_mobile=width<500)
 p=context.new_page();p.set_default_timeout(9000)
 errors=[];net=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.on('request',lambda r:net.append(r.url) if r.url.startswith('http') else None)
 p.add_init_script("try{if(top===window)localStorage.setItem('dng2.lang','%d')}catch{}"%lang)
 p.goto((root/'index.html').as_uri())
 f=p.locator('#adventure').element_handle().content_frame()
 f.click('.modal .gold');f.wait_for_selector('#camp')
 p.evaluate(STUB)
 f.click('#toolBtn');f.click('#aiMini');f.wait_for_selector('#aiPanel')
 return context,p,f,errors,net
def tutor(browser,width,lang):
 context,p,f,errors,net=prepare(browser,width,lang);T=lambda s:f'{width}/{lang} {s}'
 idle=lambda:f.wait_for_function("()=>!document.querySelector('#aiPanel [data-act=send]').disabled")
 bot=lambda:f.locator('.ai-msg.bot').last
 fake=lambda **k:p.evaluate('k=>Object.assign(fake,k)',k)
 def ask(q,answer='',**k):
  fake(answer=answer,mode='ok',**k);f.fill('#aiPanel textarea',q);f.click('#aiPanel [data-act=send]');idle();return bot()
 def right(m):
  m.locator('.a2c-svg').first.wait_for()
  text=m.locator('.a2c-out').first.inner_text()
  return '+46.7 cm' in text and '−1.33' in text and SAY[lang] in m.locator('.a2c-say').first.inner_text()
 seen=lambda:f.evaluate("()=>{const r=[...document.querySelectorAll('.a2c-svg')].pop().getBoundingClientRect(),l=document.querySelector('.aip-list').getBoundingClientRect();return r.top>=l.top-1&&r.top<l.bottom-60}")
 fits=lambda:f.evaluate("()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.a2c,.ai-card-form')].every(e=>e.scrollWidth<=e.clientWidth+1)")
 han=lambda text:re.search('[一-鿿]',text)
 ok(T('輸入框提示跟著語言'),bool(han(f.locator('#aiPanel textarea').get_attribute('placeholder')))==(lang!=1))
 ok(T('標題有版本號'),f.locator('.aip-ver').inner_text()=='v'+release)
 ok(T('沒用到時不載入圖卡程式'),f.evaluate("()=>typeof A2UI==='undefined'"))
 # 模型還沒下載：只放圖，不下載、不問 AI
 m=ask(Q[lang],cached=False);ok(T('沒有模型也有正確的圖'),right(m) and p.evaluate('fake.sent.length')==0)
 if shots:p.screenshot(path=shots/f'diagram-{width}-{lang}.png')
 ok(T('圖在可視範圍'),seen());ok(T('圖有完整寬度'),m.locator('.a2c-svg').bounding_box()['width']>=(270 if width<500 else 300),m.locator('.a2c-svg').bounding_box())
 if shots:p.screenshot(path=shots/f'diagram-{width}-{lang}.png')
 fake(cached=True,answer=RIGHT[lang]);m.locator('[data-act=explain]').click();idle();ok(T('按了才請 AI 說明'),right(bot()) and p.evaluate('fake.sent.length')==1 and f.locator('.ai-msg.bot').count()==1)
 f.click('#aiPanel [data-act=new]')
 # AI 還沒回答、算錯
 p.evaluate('()=>{fake.hold=new Promise(r=>{fake.go=r})}');fake(answer=WRONG[lang],mode='ok')
 f.fill('#aiPanel textarea',Q[lang]);f.click('#aiPanel [data-act=send]');m=bot();ok(T('AI 回答前就有圖'),right(m))
 num=m.locator('.a2c-num').nth(1);num.fill('-30');ok(T('等待時能拉'),'+60.0 cm' in m.locator('.a2c-out').inner_text())
 p.evaluate('()=>{fake.go();fake.hold=null}');idle();m=bot();m.locator('.a2c-svg').wait_for()
 ok(T('保留拉過的位置'),'+60.0 cm' in m.locator('.a2c-out').inner_text());m.locator('.a2c-bar .px-btn').click();ok(T('回到起始值'),right(m))
 text=m.inner_text();ok(T('算錯有提示'),WARN[lang] in text and '23.33' in text and '+46.7 cm' in text,text)
 sent=p.evaluate('fake.sent.at(-1)');ok(T('固定事實交給 AI'),'+46.7 cm' in sent and '−1.33' in sent and '+20.0 cm' in sent and 'surfaceId' not in sent,sent)
 if lang==1:ok(T('英文卡片沒有中文'),not han(m.locator('.a2c').inner_text()) and not han(m.locator('.a2c-svg').get_attribute('aria-label')),m.locator('.a2c').inner_text())
 f.click('#aiPanel [data-act=new]');m=ask(Q[lang],RIGHT[lang]);ok(T('答對不提示'),right(m) and WARN[lang] not in m.inner_text())
 card=lambda c:'```a2ui\n'+json.dumps({'version':'1.0','createSurface':{'surfaceId':'c','catalogId':'study-dungeon:tutor-cards:1','components':[c]}})+'\n```'
 f.click('#aiPanel [data-act=new]');m=ask(Q[lang],RIGHT[lang]+'\n\n'+card({'id':'root','component':'ThinLensDiagram','power':5,'objectDistance':-100}));ok(T('AI 多畫的圖不重複'),right(m) and m.locator('.a2c-svg').count()==1)
 # 失敗、取消、重試
 f.click('#aiPanel [data-act=new]');fake(mode='fail');f.fill('#aiPanel textarea',Q[lang]);f.click('#aiPanel [data-act=send]');idle();ok(T('失敗時圖還在、可重試'),right(bot()) and bot().locator('[data-act=retry]').count()==1)
 fake(mode='ok',answer=RIGHT[lang]);bot().locator('[data-act=retry]').click();idle();ok(T('重試成功'),right(bot()) and f.locator('.ai-msg.bot').count()==1 and bot().locator('[data-act=retry]').count()==0)
 # 切語言：卡片與按鈕跟著換，拉桿位置保留
 bot().locator('.a2c-num').nth(1).fill('-30');other=(lang+1)%3;p.evaluate('l=>setLanguage(l)',other)
 ok(T('切換語言'),['薄透鏡成像','Thin lens image','薄レンズの結像'][other] in bot().inner_text() and '+60.0 cm' in bot().locator('.a2c-out').inner_text() and ['互動圖','Diagram','図'][other] in f.locator('[data-act=diagram]').inner_text())
 p.evaluate('l=>setLanguage(l)',lang)
 # 文字問題與畫不出來的主題
 f.click('#aiPanel [data-act=new]');q=['什麼是動能？','What is kinetic energy?','運動エネルギーとは？'][lang];m=ask(q,'<img src=x> OK');ok(T('一般問題維持文字'),m.locator('.a2c').count()==0 and m.locator('img').count()==0 and '<img src=x> OK' in m.inner_text() and p.evaluate('fake.sent.at(-1)').endswith(q))
 m=ask(['給我火山的互動圖','Interactive diagram of a volcano','火山のインタラクティブ図'][lang],'OK');ok(T('畫不出來有說明'),'📌' in m.inner_text() and m.locator('.a2c').count()==0)
 # 按鈕與表單
 rows=f.locator('.aip-tools .px-btn').evaluate_all("b=>b.map(x=>{const r=x.getBoundingClientRect();return [Math.round(r.top),r.left,r.right,x.scrollWidth>x.clientWidth+1]})")
 ok(T('按鈕不超出、不截字'),len(rows)==4 and all(not c and l>=0 and r<=width for _,l,r,c in rows) and len({t for t,*_ in rows})<=(1 if lang==0 else 2),rows)
 for act in ['table','flow','steps','diagram']:f.click(f'[data-act={act}]');ok(T('表單一次一個 '+act),f.locator('#aiPanel form:visible').count()==1)
 f.click('[data-act=diagram]');f.fill('#aiPanel textarea',Q[lang]);f.click('[data-act=diagram]')
 field=lambda k:f.locator(f'.ai-diagram-form [name={k}]');submit=lambda:f.click('.ai-diagram-form [type=submit]')
 ok(T('表單帶入數值'),field('power').input_value()=='5' and field('objectDistance').input_value()=='35' and fits())
 box=f.locator('.ai-diagram-form [type=submit]').bounding_box();form=f.locator('.ai-diagram-form').bounding_box();last=f.locator('.ai-diagram-fields input').last.bounding_box();ok(T('送出鈕沒有蓋住欄位'),last['y']+last['height']<=box['y']+1,(last,box));ok(T('表單送出鈕看得到'),box['y']+box['height']<=form['y']+form['height']+1,(box,form))
 if shots:p.screenshot(path=shots/f'form-{width}-{lang}.png')
 fake(answer=RIGHT[lang]);submit();idle();ok(T('互動圖按鈕'),right(bot()) and f.locator('#aiPanel textarea').input_value()=='')
 f.click('[data-act=diagram]');field('power').fill('abc');submit();ok(T('不是數字不送出'),field('power').is_visible())
 field('power').fill('－４');fake(answer='OK');submit();idle();bot().locator('.a2c-svg').wait_for();ok(T('空白用預設並說明'),'−30 cm' in bot().inner_text() and bot().locator('.a2c-num').first.input_value()=='-4')
 f.click('[data-act=diagram]');field('kind').select_option('VertexDistanceDiagram');field('spectaclePower').fill('-10');field('vertexDistance').fill('12');submit();idle();bot().locator('.a2c-svg').wait_for();ok(T('頂點距離'),'−8.93 D' in bot().locator('.a2c-out').inner_text())
 f.click('[data-act=diagram]');field('kind').select_option('RefractionDiagram');field('n1').fill('1.5');field('n2').fill('1');field('incidenceAngle').fill('60');submit();idle();bot().locator('.a2c-svg').wait_for();ok(T('折射'),'41.8°' in bot().locator('.a2c-out').inner_text())
 if shots:p.screenshot(path=shots/f'refraction-{width}-{lang}.png')
 topic=['水循環','Water cycle','水の循環'][lang];f.click('[data-act=steps]');f.fill('.ai-steps-form [name=topic]',topic);fake(answer='OK\n\n1. A [1]\n   - B\n2. C <b>\n3. D');f.click('.ai-steps-form [type=submit]');idle();m=bot();m.locator('.a2c').wait_for()
 ok(T('編號轉步驟卡'),m.locator('.a2c-prog').inner_text()=='1/3' and topic in m.locator('.a2c-title').inner_text());m.locator('.a2c-bar .gold').click();m.locator('.a2c-bar .gold').click();ok(T('逐步顯示、HTML 當文字'),m.locator('.a2c-step:visible').count()==3 and 'C <b>' in m.inner_text() and m.locator('.a2c b').count()==0 and fits())
 if shots:p.screenshot(path=shots/f'steps-{width}-{lang}.png')
 # 壞掉或截斷的卡片
 for raw,keep in [('{"version":"1.0","createSurface":{"components":[{"title":"T","steps":[{"text":"half','\nT'),('{"createSurface":1}',['資料不完整','incomplete','不完全'][lang])]:
  m=ask(q,'before\n```a2ui\n'+raw);t=m.locator('.ai-bub').inner_text();ok(T('壞卡片退回文字'),m.locator('.a2c').count()==0 and 'before' in t and keep in t and 'createSurface' not in t,t)
 ok(T('沒有錯誤、沒有連線'),not errors and not net,(errors,net));context.close()
def saved(browser):
 """收藏的卡片重整後仍可操作，備份驗證接受，載入失敗保留文字。"""
 context=browser.new_context(viewport={'width':375,'height':667});p=context.new_page();p.set_default_timeout(9000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto((root/'index.html').as_uri())
 get=lambda:p.locator('#adventure').element_handle().content_frame()
 f=get();f.click('.modal .gold');f.wait_for_selector('#camp')
 f.click('#toolBtn');f.click('#libraryMini');f.click('[data-m=add]');f.click('[data-m=direct]');f.fill('#raw',json.dumps(base));f.click('[data-m=learn]')
 p.frame_locator('#adventure').locator('#lpNext').wait_for();f=get();p.evaluate(STUB);f.evaluate('()=>AI.open()')
 p.evaluate('a=>Object.assign(fake,{answer:a})',WRONG[0]);f.fill('#aiPanel textarea',Q[0]);f.click('[data-act=send]');f.locator('.ai-msg.bot [data-act=star]').click();f.locator('.modal .gold').click()
 f.evaluate('()=>AI.toggle(false)');p.evaluate('()=>Vault.flush()')
 ok('備份驗證接受收藏',p.evaluate('()=>{Vault.inspect(JSON.parse(JSON.stringify(state)));return true}'))
 p.reload();f=get();f.wait_for_selector('#camp');f.evaluate("()=>App.go('learn',{tab:'notes'})");f.locator('#knowledgeType').select_option('ai');k=f.locator('.knowledge-ai').first;k.locator('.a2c-svg').wait_for()
 ok('收藏重開仍是互動圖','+46.7 cm' in k.locator('.a2c-out').inner_text() and WARN[0] in k.inner_text() and f.evaluate('()=>document.documentElement.scrollWidth<=innerWidth'))
 k.locator('.a2c-num').nth(1).fill('-30');ok('收藏的圖可拉','+60.0 cm' in k.locator('.a2c-out').inner_text())
 p.route('**/core/game/a2ui.js',lambda r:r.abort());p.reload();f=get();f.wait_for_selector('#camp');f.evaluate("()=>App.go('learn',{tab:'notes'})");f.locator('#knowledgeType').select_option('ai');k=f.locator('.knowledge-ai').first;k.wait_for();p.wait_for_timeout(400)
 ok('圖卡程式載入失敗保留文字',k.locator('.a2c').count()==0 and '−35' in k.inner_text());ok('收藏流程沒有錯誤',not errors,errors);context.close()
def proxy(browser):
 """自備代理：先看到圖與完整送出內容，取消不送，確認才送一次；模型自己寫的卡片也能用。"""
 context,p,f,errors,_=prepare(browser,375,0);sent=[]
 f.click('#aiPanel [data-act=close]');f.click('#toolBtn');f.click('#setMini');f.select_option('#provider','proxy');f.fill('#endpoint','https://mock.invalid/completions');f.fill('#model','fake');f.fill('#key','fixture-secret');f.click('#saveAI')
 reply={'text':WRONG[0]}
 def handler(route):
  if route.request.method=='POST':sent.append(route.request.post_data)
  route.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type'},json={'choices':[{'message':{'content':reply['text']}}]})
 p.route('https://mock.invalid/**',handler)
 f.evaluate('()=>AI.open()');f.fill('#aiPanel textarea',Q[0]);f.click('#aiPanel [data-act=send]')
 modal=f.locator('.modal');modal.locator('.gold').wait_for();ok('確認視窗列出圖的結果','+46.7 cm' in modal.inner_text() and 'mock.invalid' in modal.inner_text() and not sent)
 f.click('.modal > .row button:first-child');m=f.locator('.ai-msg.bot').last;m.locator('.a2c-svg').wait_for();ok('取消後圖還在、沒有送出',not sent and '+46.7 cm' in m.inner_text())
 m.locator('[data-act=explain]').click();f.click('.modal > .row .gold');f.get_by_text(WARN[0]).wait_for();ok('確認後只送一次',len(sent)==1 and f.locator('.ai-msg.bot').count()==1)
 reply['text']='```a2ui\n'+json.dumps({'version':'1.0','createSurface':{'surfaceId':'s','catalogId':'study-dungeon:tutor-cards:1','components':[{'id':'root','component':'StepCard','title':'水循環','steps':[{'text':'蒸發'},{'text':'凝結'}]}]}})+'\n```'
 f.fill('#aiPanel textarea','一步一步說明水循環');f.click('#aiPanel [data-act=send]');f.click('.modal > .row .gold');m=f.locator('.ai-msg.bot').last;m.locator('.a2c-step').first.wait_for();ok('模型寫的步驟卡',m.locator('.a2c-prog').inner_text()=='1/2')
 ok('代理流程沒有錯誤',not errors,errors);context.close()
def updates(browser):
 """真的 HTTP 快取：max-age=600，伺服器中途換新版。攔截請求會停用快取，所以這裡不攔截。"""
 state={'new':False,'docs':0,'missing':[]}
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
  def handle(self):
   try:super().handle()
   except ConnectionError:pass
  def send_error(self,code,*a):state['missing'].append((code,self.path));super().send_error(code,*a)
  def end_headers(self):self.send_header('Cache-Control','max-age=600');self.send_header('Vary','Sec-Fetch-Dest');super().end_headers()
  def do_GET(self):
   # 只算真正開頁；更新前逐一換快取的 fetch 不算
   if self.path=='/' and self.headers.get('Sec-Fetch-Dest')=='document':state['docs']+=1
   if state['new']!=False and self.path=='/web/version.js' and not (state['new']=='stuck' and self.headers.get('Sec-Fetch-Dest')=='script'):
    data=(root/'web/version.js').read_bytes().replace(release.encode(),newer.encode());self.send_response(200);self.send_header('Content-Type','text/javascript; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
   super().do_GET()
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
 def page():
  context=browser.new_context(viewport={'width':375,'height':667},has_touch=True,is_mobile=True);p=context.new_page();p.set_default_timeout(15000);p.errors=[]
  p.on('pageerror',lambda e:p.errors.append(str(e)));p.on('console',lambda m:p.errors.append(m.text) if m.type=='error' else None);return p
 current=lambda p:p.evaluate('Version.current')
 start=lambda p:(p.goto(url),p.frame_locator('#adventure').locator('.modal .gold').wait_for())
 later="()=>{const t=performance.now.bind(performance),n=t()+70000;performance.now=()=>t()+n;document.dispatchEvent(new Event('visibilitychange'))}"
 p=page();start(p);ok('最新版沒有提示',current(p)==release and p.locator('#updateBar').count()==0)
 state.update(new=True,docs=0);p.goto('about:blank');p.goto(url);p.wait_for_function('v=>typeof Version!=="undefined"&&Version.current===v',arg=newer);p.wait_for_timeout(1200)
 ok('快取裡是舊檔時，剛打開就自動換新且只換一次',state['docs']<=2 and p.locator('#updateBar').count()==0 and not p.errors,(state,p.errors));p.context.close()
 state['new']=False;p=page();start(p);p.frame_locator('#adventure').locator('.modal .gold').click();p.frame_locator('#adventure').locator('#camp').wait_for();state['new']=True;p.evaluate(later)
 bar=p.locator('#updateBar');bar.wait_for();p.wait_for_timeout(300);ok('用到一半只提示',current(p)==release and newer in bar.inner_text());box=bar.bounding_box();ok('提示不超出 375',box['x']>=0 and box['x']+box['width']<=375,box)
 if shots:p.screenshot(path=shots/'update-375.png')
 p.evaluate('()=>setLanguage(1)');ok('提示跟著語言','available' in bar.inner_text());p.evaluate('()=>setLanguage(0)')
 bar.locator('button').last.click();ok('可以關掉',bar.count()==0);p.evaluate(later);p.wait_for_timeout(400);ok('同一版不再提示',bar.count()==0);p.context.close()
 state['new']=False;p=page();start(p);p.frame_locator('#adventure').locator('.modal .gold').click();p.frame_locator('#adventure').locator('#camp').wait_for();state['new']=True;p.evaluate(later);bar=p.locator('#updateBar');bar.wait_for();bar.locator('button').first.click()
 p.wait_for_function('v=>typeof Version!=="undefined"&&Version.current===v',arg=newer);p.frame_locator('#adventure').locator('#camp').wait_for();ok('按更新到新版、進度保留',not p.errors,p.errors);p.context.close()
 state.update(new='stuck',docs=0);p=page();p.goto(url);p.wait_for_timeout(3500);ok('換新沒成功不會一直重載',state['docs']==2 and p.locator('#updateBar').count()==1,state);p.context.close()
 ok('沒有 HTTP 錯誤',not [m for m in state['missing'] if 'favicon' not in m[1]],state['missing']);server.shutdown()
only=sys.argv[2:] # 可只跑幾段，例如 375/0 saved updates
with sync_playwright() as pl:
 b=SilentEdge(pl)
 for name,run in [*[(f'{w}/{l}',functools.partial(tutor,b,w,l)) for w in (375,1280) for l in (0,1,2)],('saved',lambda:saved(b)),('proxy',lambda:proxy(b)),('updates',lambda:updates(b))]:
  if not only or name in only:run();print(name,'OK',passed,flush=True)
 b.close()
print('互動卡',passed,'項通過')
