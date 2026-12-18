"""One-way clean core release and read-only upstream drift detection."""
import argparse,hashlib,json,re,subprocess,zipfile,io
from pathlib import Path
root=Path(__file__).resolve().parents[1]
core='core/engine.js'
lock='core/release.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def engine(data):
 text=data.decode('utf8')
 if re.search(r'fetch\(|localStorage|document\.|https?://|peglin|eye_[a-z]+|supabase|api_key|assets/|data/bank|\.github\.io|[a-z0-9]@[\w.-]+\.',text,re.I):
  raise SystemExit('核心出現站點、資料或網路依賴，請人工拆分。')
 return dict(version=re.search(r"const version='([\d.]+)'",text)[1],sha256=sha(data))
def package():
 payload=(root/core).read_bytes()
 info=engine(payload)
 if json.loads((root/lock).read_text('utf8'))!=info:raise SystemExit('核心版本或雜湊與核准檔不符。')
 subprocess.run(['node','--test','tests/engine.test.cjs'],cwd=root,check=True)
 out=io.BytesIO()
 with zipfile.ZipFile(out,'w') as z:
  for name in [core,lock,'LICENSE']:
   z.writestr(zipfile.ZipInfo(name,date_time=(2026,1,1,0,0,0)),(root/name).read_bytes())
 return out.getvalue()
def game_package():
 manifest='core/game.lock.json'
 approved=json.loads((root/manifest).read_text('utf8'))
 out=io.BytesIO()
 with zipfile.ZipFile(out,'w') as z:
  for name,expected in approved['files'].items():
   path=(root/name).resolve()
   if not path.is_relative_to(root/'core/game') or sha(path.read_bytes())!=expected:raise SystemExit('遊戲核心未核准或雜湊不符')
   z.writestr(zipfile.ZipInfo(name,date_time=(2026,1,1,0,0,0)),path.read_bytes())
  for name in [manifest,'LICENSE','NOTICE']:
   z.writestr(zipfile.ZipInfo(name,date_time=(2026,1,1,0,0,0)),(root/name).read_bytes())
 return out.getvalue()
def sources(path):
 # The upstream tree is never an output directory.
 path=path.resolve(strict=True)
 if not (path/'js/run.js').is_file():raise SystemExit('找不到原站 js/run.js')
 return ({'index.html':sha((path/'index.html').read_bytes())} if (path/'index.html').is_file() else {}) | {str(f.relative_to(path).as_posix()):sha(f.read_bytes()) for sub in ('js','css','shared/game') for f in sorted((path/sub).rglob('*')) if f.suffix in ('.js','.css','.html') and not f.is_symlink() and f.resolve().is_relative_to(path) and f.stem not in {'cloud','cloud-config','peglin','novel-audio','novel-audio-data','picfind'}}
if __name__=='__main__':
 p=argparse.ArgumentParser()
 p.add_argument('cmd',choices=['audit','baseline','pack','verify'])
 p.add_argument('path',type=Path,nargs='?')
 a=p.parse_args()
 if a.cmd in ('audit','baseline'):
  if not a.path:p.error('請給來源目錄')
  nextmap=sources(a.path)
  local=root/'local';local.mkdir(exist_ok=True)
  f=local/'upstream.json'
  if a.cmd=='baseline':
   f.write_text(json.dumps(nextmap,indent=2),'utf8');print(len(nextmap));raise SystemExit()
  if not f.is_file():raise SystemExit('先檢查初始版本並建立 baseline。')
  old=json.loads(f.read_text('utf8'))
  changes=[k for k in sorted(set(old)|set(nextmap)) if old.get(k)!=nextmap.get(k)]
  print('待判定',len(changes),*changes,sep='\n')
  raise SystemExit(2 if changes else 0)
 data=package();game=game_package()
 if a.cmd=='pack':
  out=root/'dist';out.mkdir(exist_ok=True)
  f=out/'core.zip';f.write_bytes(data)
  print(f.name,sha(data))
  (out/'adventure.zip').write_bytes(game);print('adventure.zip',sha(game))
 else:
  if a.path and a.path.name=='adventure.zip':data=game
  if not a.path or a.path.read_bytes()!=data:raise SystemExit('非本版核准核心，拒絕使用。')
  print('OK',sha(data))
