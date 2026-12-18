"""Network failure, cancel/retry and optional upstream gift regression."""
from pathlib import Path
import http.server,threading,sys,functools
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def handle(self):
  try:super().handle()
  except ConnectionError:pass
def serve(path):
 h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(path)))
 threading.Thread(target=h.serve_forever,daemon=True).start()
 return 'http://127.0.0.1:%s/'%h.server_port
with sync_playwright() as pl:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio'])
 p=b.new_page();p.set_default_timeout(10000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/assets/heroes/*.png',lambda r:r.abort())
 p.goto(serve(root))
 f=p.locator('#adventure').element_handle().content_frame()
 f.click('.modal .gold');f.wait_for_selector('#camp')
 f.wait_for_selector('.hero-loading[data-state=error]')
 p.unroute('**/assets/heroes/*.png')
 f.locator('.hero-loading[data-state=error]').first.click()
 f.wait_for_selector('#camp canvas[data-pose]')
 print('hero retry OK')
 f.click('#toolBtn');f.click('#aiMini')
 requests=[];blocked=[]
 def offline(r):
  requests.append(r.request)
  # Return each batch together. An immediate final failure cancels the other workers.
  blocked.append(r)
  if len(blocked)==5:
   batch=blocked[:];blocked.clear()
   for item in batch:item.abort()
 p.route('https://**/*',offline)
 p.route('**/vendor/wllama/engine.js',lambda r:blocked.append(r))
 f.fill('#aiPanel textarea','private-color')
 f.click('[data-act=send]');f.get_by_text('正在準備推論引擎…').wait_for()
 f.click('[data-act=cancel]');f.get_by_text('已取消').wait_for()
 assert len(blocked)==1
 blocked.pop().abort();p.unroute('**/vendor/wllama/engine.js');p.wait_for_timeout(250)
 f.click('[data-act=retry]')
 f.get_by_text('428.7 MB',exact=False).last.wait_for(timeout=20000)
 f.get_by_text('未完成。',exact=False).wait_for(timeout=18000)
 assert len(requests)==15 and all(r.method=='GET' and not r.post_data and 'private-color' not in r.url and 'authorization' not in r.headers for r in requests),len(requests)
 assert f.locator('[data-act=retry]').last.is_visible() and not errors,errors
 print('engine cancel, retry, model failure OK')
 assert not f.evaluate('Realm.classic')
 for classic in [True,False]:
  f.click('[data-act=close]') if f.locator('#aiPanel:visible').count() else None
  f.click('#toolBtn');f.click('#setMini');f.click('#switchCore')
  p.wait_for_timeout(500);p.reload()
  f=p.locator('#adventure').element_handle().content_frame();f.wait_for_selector('#toolBtn')
  assert f.evaluate('Realm.classic')==classic
 p.close()
 if len(sys.argv)>1:
  p=b.new_page();p.route('https://**/*',lambda r:r.abort())
  p.route('http://127.0.0.1:18769/**',lambda r:r.abort())
  base=serve(Path(sys.argv[1]));p.goto(base)
  assert p.evaluate('StudyCore.enabled')
  p.goto(base+'?sharedCore=0');p.goto(base)
  assert not p.evaluate('StudyCore.enabled')
  p.click('.modal .gold');p.wait_for_selector('#camp');p.wait_for_timeout(1600)
  p.evaluate("""()=>{U.clearModals();Object.assign(Store.profile,{newsSeen:[],gems:765});Store.saveProfile()}""")
  for mode in ['','?sharedCore=1','?sharedCore=0']:
   p.goto(p.url.split('?')[0]+mode);p.reload()
   for _ in range(5):
    p.wait_for_timeout(400)
    p.evaluate("()=>{U.clearModals();App.go('hub')}")
   stats=p.evaluate('[Store.profile.gems,Store.profile.newsSeen.length,new Set(Store.profile.newsSeen).size]')
   print('news',mode,stats)
   assert stats==[785,3,3]
  p.evaluate("localStorage.removeItem(SKEY('combatMode'))")
  p.goto(base)
  assert not p.evaluate('StudyCore.enabled') and p.evaluate('Store.profile.gems')==785
  p.goto(base+'?sharedCore=1');p.goto(base)
  assert p.evaluate('StudyCore.enabled') and p.evaluate('Store.profile.gems')==785
  print('new ink, existing classic, explicit choices persist')
  p.close()
 b.close()
