"""Offline release checks. Uses only checked-in inputs and local tools."""
import subprocess as sp,hashlib,json,sys,re,zipfile,io
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'tools'))
from sync import package,game_package
import importlib.util
spec=importlib.util.spec_from_file_location('runtime',root/'tools/site.py')
runtime=importlib.util.module_from_spec(spec);spec.loader.exec_module(runtime)
def git(*args):return sp.check_output(['git','--no-optional-locks',*args],cwd=root)
names=set(git('ls-files','-z').decode('utf8').rstrip('\0').split('\0'))
allow=set(runtime.files())
assert allow<=names,allow-names
assert len([x for x in allow if x.endswith('.png')])==671
assert len([x for x in allow if x.endswith('.mp3')])==14
assert {x for x in allow if x.endswith('.ogg')}=={'assets/ambient/'+k+'.ogg' for k in ['rain','waves','stream','fire']}
assert not [n for n in names if n.startswith(('local/','.env','dist/','docs/tests/','docs/prompts/'))]
assert not [n for n in names if n.startswith('assets/') and n not in allow]
deny=r'(?i)(?:sk-[a-zA-Z0-9_-]{20,}|AIza[\w-]{34,}|gh[pousr]_\w{32,}|github_pat_\w{25,}|eyJ[\w-]{12,}\.[\w-]{10,}\.[\w-]+|sb_(?:publishable|secret)_[\w-]{20,}|-----BEGIN .{0,10}PRIVA' r'TE KEY|[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}|[A-Z]:[\\/]+(?:Users|NEWTEST)|\.github\.io/|\.supabase\.co/)'
for n in sorted(names):
 p=root/n
 if n.endswith('.ogg'):
  assert n in allow and p.read_bytes().startswith(b'OggS'),n
  continue
 if n.endswith(('.png','.mp3')):continue
 txt=p.read_text('utf8')
 assert not re.search(deny,txt),n
 if n in allow:
  assert not re.search('peg'+'lin|彈'+'珠|eye_'+'anat|視光'+'學|國'+'考|u_.*?\\.mp3|<iframe[^>]*hidden',txt,re.I),n
 if n.endswith(('.js','.cjs')):sp.run(['node','--check',n],cwd=root,check=True)
 if n.endswith('.md'):
  for link in re.findall(r'\]\(([^)]+)\)',txt):
   if not link.startswith(('http:','https:')):assert (p.parent/link).exists(),(n,link)
print('tracked',len(names),'runtime',len(allow),'images 671 / music 14')
assert not {'examples/rain.json','docs/demo.json'}&names
assert 'const Demo=' not in (root/'web/content.js').read_text('utf8')
game=game_package()
assert set(zipfile.ZipFile(io.BytesIO(game)).namelist())=={n for n in names if n.startswith('core/game/')}|{'core/game.lock.json','LICENSE','NOTICE'}
for lang in ('','-en','-ja'):
 for task in ['bank','source','explain','lesson','rich']:
  template=(root/('prompts/'+task+lang+'.txt')).read_text('utf8')
  assert '^[a-z][a-z0-9-]{0,47}$' in template and '"error"' in template
  if lang=='-en':assert 'Subject' in template and 'Source' in template and not re.search('[一-鿿]',template)
  if lang=='-ja':assert '根拠' in template and '日本語' in template
data=package()
assert set(zipfile.ZipFile(io.BytesIO(data)).namelist())=={'core/engine.js','core/release.json','LICENSE'}
import tempfile
with tempfile.TemporaryDirectory() as td:
 for i in range(2):
  rel=Path(td)/'check.json'
  rel.write_bytes(sp.check_output(['node','tests/fixture.cjs'],cwd=root))
  sp.run([sys.executable,'-B','-X','utf8','docs/validate.py',str(rel)],cwd=root,check=True)
sp.run([sys.executable,'-B','-X','utf8','docs/test_validate.py'],cwd=root,check=True)
print('clean core',hashlib.sha256(data).hexdigest())
