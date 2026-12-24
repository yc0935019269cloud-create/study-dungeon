"""Serve only public runtime assets at a loopback origin, or build an offline ZIP."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import argparse,hashlib,mimetypes,csv,zipfile,shutil
root=Path(__file__).resolve().parents[1]
def files():
 names=['vendor/three/LICENSE','vendor/three/three.min.js','core/game/interactive.html','core/game/interactive-3d.html','vendor/pdf/LICENSE','vendor/pdf/cmaps-LICENSE','vendor/pdf/pdf.js','vendor/pdf/pdf.worker.js','vendor/pdf/cmaps.js','web/planner.js','vendor/wllama/LICENSE','vendor/wllama/LLAMA-LICENSE','vendor/wllama/engine.js','web/local-ai.js','vendor/katex/LICENSE','vendor/katex/katex.min.js','web/formula.js','index.html','core/engine.js']+['web/'+n for n in
    'boot.js game-text.js locale.js hosting.js links.js frame.js realm.js try-three.js sample.js adventure.js art.js content.js game.css materials.css materials.js game.js lang.js media.js store.js tracks.js version.js youtube.html youtube.js'.split()]
 names+=sorted(str(f.relative_to(root).as_posix()) for f in (root/'core/game').iterdir() if f.suffix in ('.js','.css') or f.name.startswith(('PixelFX-','Cubic11-','Kenney-','Ambient-')))
 with (root/'docs/ASSETS.tsv').open(encoding='utf8') as f:
  for row in csv.DictReader(f,delimiter='\t'):
   path=row['path'];src=root/path
   if not src.resolve().is_relative_to((root/'assets').resolve()) or src.is_symlink():raise ValueError(path)
   if hashlib.sha256(src.read_bytes()).hexdigest()!=row['sha256']:raise ValueError(path)
   names.append(path)
 assert len(names)==len(set(names))
 return names
def build():
 out=root/'dist';out.mkdir(exist_ok=True)
 with zipfile.ZipFile(out/'study-dungeon.zip','w',compression=zipfile.ZIP_STORED)as z:
  for f in files()+['NOTICE','LICENSE','CITATION.cff','README.md','CHANGELOG.md','examples/study-tools.json','docs/ART_PROVENANCE.md','docs/ASSETS.tsv','docs/MUSIC.md','docs/ENGINE.md','docs/AI.md','docs/原站接入計畫.md','docs/PAGES.md','tools/pages.py','docs/unit.schema.json','docs/unit-v3.schema.json','docs/多媒體單元.md','docs/互動與名詞交付.md','docs/互動卡.md','docs/TESTING.md','docs/玩法對照表.md','docs/camp.png','tools/site.py']:
   z.write(root/f,f)
 print('dist/study-dungeon.zip')
def serve(port):
 allow=set('/'+p for p in files())
 class OnlyRuntime(BaseHTTPRequestHandler):
  def log_message(self,*args):pass
  def do_GET(self):
   route=self.path.split('?',1)[0]
   if route=='/':route='/index.html'
   if route not in allow:return self.send_error(404)
   f=root/route[1:]
   self.send_response(200)
   self.send_header('Content-Type',mimetypes.guess_type(f)[0] or 'application/octet-stream')
   self.send_header('Content-Length',str(f.stat().st_size))
   self.send_header('X-Content-Type-Options','nosniff')
   self.end_headers()
   try:
    with f.open('rb')as src:shutil.copyfileobj(src,self.wfile)
   except (ConnectionError,BrokenPipeError):pass
 print(f'http://127.0.0.1:{port}/',flush=True)
 ThreadingHTTPServer.request_queue_size=128
 ThreadingHTTPServer(('127.0.0.1',port),OnlyRuntime).serve_forever()
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--zip',action='store_true');p.add_argument('--port',type=int,default=8765)
 a=p.parse_args()
 if a.zip:build()
 else:serve(a.port)
