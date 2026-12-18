"""Prepare two isolated HTTPS project sites. Does not deploy or contact either host."""
from pathlib import Path
from urllib.parse import urlsplit
import argparse,re,json,zipfile,importlib.util
root=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('public_files',root/'tools/site.py')
runtime=importlib.util.module_from_spec(spec);spec.loader.exec_module(runtime)
def checked(text):
 u=urlsplit(text)
 if not text.startswith('https://') or any(c.isspace() for c in text) or u.scheme!='https' or not u.hostname or u.netloc!=u.hostname or u.username or u.password or u.query or u.fragment or not re.fullmatch(r'[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:[.][a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+',u.hostname) or not re.fullmatch(r'/(?:[A-Za-z0-9_.-]+/)*',u.path) or any(s in ('.','..') for s in u.path.split('/')):
  raise ValueError('請用 HTTPS 網站與以 / 結尾的專案路徑，不可帶帳密、查詢或片段。')
 return 'https://'+u.hostname
def build(app,player,dest):
 a=checked(app);b=checked(player)
 if a==b:raise ValueError('同網域的兩個子路徑無法隔離播放器。')
 conf='const Hosting=Object.freeze('+json.dumps(dict(app=a,player=player+'youtube.html'))+')\n'
 dest.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(dest/'pages-app.zip','w') as z:
  z.writestr('.nojekyll','')
  z.writestr('web/hosting.js',conf)
  for name in runtime.files()+['LICENSE','NOTICE','docs/ART_PROVENANCE.md','docs/ASSETS.tsv','docs/MUSIC.md','docs/AI.md']:
   if name in ('web/hosting.js','web/youtube.js','web/youtube.html'):continue
   if name=='index.html':
    z.writestr(name,(root/name).read_text('utf8').replace("frame-src 'self' http://127.0.0.1:* http://localhost:* https:;", "frame-src 'self' "+b+';'))
   else:z.write(root/name,name)
 with zipfile.ZipFile(dest/'pages-player.zip','w') as z:
  z.writestr('.nojekyll','')
  z.writestr('hosting.js',conf)
  for name in ['youtube.html','youtube.js']:z.write(root/'web'/name,name)
  z.write(root/'LICENSE','LICENSE')
if __name__=='__main__':
 p=argparse.ArgumentParser()
 p.add_argument('--app',required=True);p.add_argument('--player',required=True)
 a=p.parse_args()
 build(a.app,a.player,root/'dist')
