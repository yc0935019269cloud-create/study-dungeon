"""Two viewports, real pointer events and pen cadence. Optionally verify a second site."""
import sys,json,http.server,threading,functools,subprocess,time
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'local'/'pen-evidence'
out.mkdir(parents=True,exist_ok=True)
unit=json.loads(subprocess.check_output(['node',str(root/'tests/fixture.cjs')]))
unit.update(title='10 + 2',subject='math')
unit['questions']=[dict(unit['questions'][0],id='q'+str(i),stem=str(i)+' + 2 = ?',options=[str(i+j) for j in range(1,5)])for i in range(1,21)]
qb=dict(meta=dict(id='sandbox',title='刷題地牢'),subjects=[dict(id='s-garden',name='10 + 2',theme='math')],exams=[dict(id='e-garden',name='10 + 2',subj='s-garden',path=['10 + 2'],count=20)],questions=[dict(id='garden/'+q['id'],exam='e-garden',n=i+1,subj='s-garden',stem=q['stem'],imgs=[],type='single',opts=4,key='B',ans='B',choices=q['options'])for i,q in enumerate(unit['questions'])],groups={},patterns={})
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def handle(self):
  try:super().handle()
  except ConnectionError:pass
http.server.ThreadingHTTPServer.request_queue_size=128
def serve(d):
 h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(d)))
 threading.Thread(target=h.serve_forever,daemon=True).start()
 return 'http://127.0.0.1:%s/'%h.server_port
sites=[('new',serve(root))]
if len(sys.argv)>1:
 orig=serve(Path(sys.argv[1]))
 sites.extend([('original',orig+'?sharedCore=1'),('classic',orig+'?sharedCore=0')])
with sync_playwright()as pl:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio'])
 for site,url in sites:
  for w in [390,1280]:
   ctx=b.new_context(viewport={'width':w,'height':900});p=ctx.new_page();p.set_default_timeout(8000)
   errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   ctx.route('https://**/*',lambda r:r.abort())
   ctx.route('http://127.0.0.1:18769/**',lambda r:r.abort())
   for name,data in [('bank',qb),('learn',{'packs':[]}),('prompts',{})]:
    ctx.route('**/data/'+name+'.js*',lambda r,req=None,n=name,d=data:r.fulfill(content_type='text/javascript',body='window.'+{'bank':'QB','learn':'LEARN','prompts':'PROMPTS'}[n]+'='+json.dumps(d)))
   p.goto(url)
   backup=p.evaluate('({...localStorage})')
   try:
    if site=='new':
     p.wait_for_selector('#adventure')
     p.evaluate("u=>{state.units=[u];go('adventure')}",unit)
     f=p.locator('#adventure').element_handle().content_frame()
    else:f=p
    f.click('.modal .gold');p.wait_for_timeout(2600)
    f.evaluate("""()=>{U.clearModals()
      const q=QB.questions[9]
      const r=Run.create({mode:'free',cls:'knight',subjects:[q.subj],types:['single']},QB.questions.slice(9).map(x=>x.id))
      App.go('run',r)
    }""")
    f.wait_for_selector('#eHero canvas[data-pose]')
    if not f.evaluate('PAD.open'):f.click('#toolBtn');f.click('#padMini')
    cv=f.locator('.pad-paper canvas');cv.wait_for()
    f.evaluate("""()=>{window.results={attacks:[],hits:[],sounds:[],poses:[],inks:0,max:0}
     document.addEventListener('inkstroke',()=>{results.inks++;results.max=Math.max(results.max,document.querySelectorAll('#stage .fx').length)})
     for(const [o,k,n]of [[FX,'attack','attacks'],[FX,'impact','hits'],[SFX,'play','sounds']]){
       const fn=o[k];o[k]=function(...args){results[n].push([performance.now(),args[0]]);return fn.apply(this,args)}
     }
     new MutationObserver(rows=>rows.forEach(x=>results.poses.push(x.target.dataset.pose))).observe(document.querySelector('#eHero canvas'),{attributes:true,attributeFilter:['data-pose']})
    }""")
    p.wait_for_timeout(260)
    rect=cv.bounding_box()
    x,y=rect['x']+65,rect['y']+50
    def snap(s):p.screenshot(path=out/f'{site}-{w}-{s}.png')
    snap('01')
    hp=f.evaluate('CUR.s.mon.hp')
    p.mouse.move(x-12,y+12);p.mouse.down();p.mouse.move(x,y,steps=4);p.mouse.move(x,y+41,steps=6);p.mouse.up()
    p.wait_for_timeout(125);snap('02')
    p.wait_for_timeout(122);snap('03')
    p.wait_for_timeout(170);snap('04')
    p.wait_for_timeout(550)
    assert f.evaluate("results.attacks.length===1 && results.attacks[0][1]==='knight' && results.hits[0][1]==='hit' && results.sounds.some(a=>a[1]==='thump') && results.poses.some(n=>+n>=2)"),f.evaluate('results')
    f.click('[data-tool=erase]');cv.click(position={'x':12,'y':16});f.click('[data-tool=pen]')
    assert f.evaluate('results.inks===1')
    p.mouse.click(x+16,y)
    p.wait_for_timeout(1000)
    assert f.evaluate('results.inks===2 && results.attacks.length===2 && results.hits.length===2')
    for i in range(48):p.mouse.click(x+22+i%9*3,y+i//9*5)
    p.wait_for_timeout(1350)
    a=f.evaluate('results')
    assert a['inks']==50 and 2<=len(a['attacks'])<10 and a['max']<45,a
    assert all(y[0]-x[0]>640 for x,y in zip(a['attacks'],a['attacks'][1:]))
    assert f.evaluate('CUR.s.stats.answered===0 && !document.querySelector("#stage .fx")')
    if site!='classic':
     assert f.evaluate('CUR.s.ink.n===50 && CUR.s.ink.debt>0')
     assert abs(hp-f.evaluate('CUR.s.mon.hp')-10)<.001
    else:assert hp==f.evaluate('CUR.s.mon.hp')
    assert not errors,errors
    print(site,w,'strokes',a['inks'],'full attacks',len(a['attacks']),'max effects',a['max'],flush=True)
   except Exception:
    snap('failed');print('errors',errors,flush=True);raise
   finally:
    p.evaluate('s=>{localStorage.clear();for(const [k,v]of Object.entries(s))localStorage.setItem(k,v)}',backup)
    ctx.close()
 b.close()
