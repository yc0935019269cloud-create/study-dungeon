from navigation import action,manager,language
import sys, tempfile,zipfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
d=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(d/'tools'))
from pages import build
app='https://school.example.invalid/learn/'
player='https://music.example.invalid/embed/'
with tempfile.TemporaryDirectory()as t,sync_playwright()as pl:
 out=Path(t);build(app,player,out)
 for bad in ['https://music.example.invalid/../','https://music.example.invalid:443/a/','https://music.example.invalid/embed',app+'second/','http://music.example.invalid/embed/','https://music.example.invalid/embed/?other=1']:
  try:build(app,bad,out)
  except ValueError:continue
  raise AssertionError(bad)
 sites={base:zipfile.ZipFile(out/('pages-'+kind+'.zip'))for base,kind in [(app,'app'),(player,'player')]}
 assert 'web/youtube.js' not in sites[app].namelist()
 assert b"frame-src 'self' https://music.example.invalid;" in sites[app].read('index.html')
 assert b'localhost' not in sites[app].read('index.html')
 assert set(sites[player].namelist())=={'.nojekyll','youtube.js','youtube.html','hosting.js','LICENSE'}
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-audio-output'])
 p=b.new_page();p.set_default_timeout(6000)
 errors=[];requests=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def handle(route):
  url=route.request.url.split('#')[0].split('?')[0];requests.append(url)
  if url=='https://www.youtube.com/iframe_api':
   route.fulfill(content_type='text/javascript',body="""window.YT={Player:class {
    constructor(id,o){window.opts=o;setTimeout(()=>o.events.onReady(),1)}
    setVolume(v){window.vol=v} setShuffle(v){window.mix=v} setLoop(v){window.repeat=v}
    playVideo(){window.opts.events.onStateChange({data:1})} pauseVideo(){window.opts.events.onStateChange({data:2})}
    nextVideo(){window.skipped=true}
   }};onYouTubeIframeAPIReady()""");return
  for base,z in sites.items():
   if url.startswith(base):
    name=url[len(base):]or'index.html'
    if name in z.namelist():
     import mimetypes
     route.fulfill(content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream',body=z.read(name));return
  errors.append(url);route.fulfill(status=404)
 p.route('**/*',handle);p.goto(manager(app))
 click=lambda a:action(p,a)
 click('adventure');p.frames[1].click('.modal .gold');p.frames[1].wait_for_selector('#camp')
 click('camp');assert all(u.startswith(app) for u in requests)
 click('music');p.select_option('#track','yt')
 for v in ['https://youtu.be/M7lc1UVf-VE','https://www.youtube.com/playlist?list=PL0000000000']:
  p.fill('#ytUrl',v);p.click('#play')
  p.wait_for_timeout(600);f=p.frames[1]
  assert f.url.startswith(player) and f.evaluate('typeof window.vol==="number"')
  assert f.evaluate('()=>{try{parent.document.body;return false}catch{return true}}')
  if 'list=' in v:
   p.click('#shuffle');p.click('#skip');p.wait_for_timeout(160)
   assert f.evaluate('window.skipped&&window.mix')
 assert not errors,errors
 print('strict HTTPS projects, isolated player, single + playlist',len(requests))
 b.close()
 for z in sites.values():z.close()
