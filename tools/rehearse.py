"""Dry-run the upstream -> shared -> upstream flow. No write access to either consumer is needed."""
from pathlib import Path
import sys,json,subprocess as sp,tempfile,shutil
from sync import root,sha,sources,game_package
from zipfile import ZipFile
from io import BytesIO
def git(folder,*args):
 return sp.check_output(['git','-c','user.name=Local QA','-c','user.email=','-c','commit.gpgsign=false',*args],cwd=folder).decode().strip()
def simulate(folder):
 return json.loads(sp.check_output(['node',str(root/'tests/probe.cjs')],cwd=folder))
def sync(path):
 path=path.resolve()
 if not path.is_dir():raise ValueError('Source not found')
 with tempfile.TemporaryDirectory()as tmp:
  legacy=Path(tmp)/'legacy';clean=Path(tmp)/'blank'
  for dest in (legacy,clean):
   (dest/'js').mkdir(parents=True)
   (dest/'css').mkdir()
   git(dest,'init','-q','-b','isolated');git(dest,'config','core.autocrlf','false')
   for name in ['content','run']:
    src=(path/'js' if dest==legacy else root/'core/game')/(name+'.js')
    shutil.copyfile(src,dest/'js'/src.name)
   (dest/'index.html').write_text('<script src="js/content.js"></script><script src="js/run.js"></script>','utf8')
   git(dest,'add','.');git(dest,'commit','-qm','isolated interface')
  initial=simulate(legacy)
  assert initial==simulate(clean)
  with ZipFile(BytesIO(game_package()))as package:
   for dest in [legacy,clean]:
    for name in ('content.js','run.js'):
     (dest/'js'/name).write_bytes(package.read('core/game/'+name))
    git(dest,'add','.');git(dest,'commit','-qm','shared version', '--allow-empty')
    assert simulate(dest)==initial
  before=sources(legacy)
  prev=sha((legacy/'js/run.js').read_bytes())
  git(legacy,'switch','-qc','candidate')
  # The new feature is authored only on the temporary original-side branch.
  f=legacy/'js/run.js'
  anchor='  xpNeed() { return 40 + 30 * (this.p.lv - 1); }'
  feature=anchor+'\n  xpLeft() { return Math.max(0,this.xpNeed()-this.p.xp); }'
  s=f.read_text('utf8');assert s.count(anchor)==1
  f.write_bytes(s.replace(anchor,feature).encode())
  changed=sources(legacy)
  assert [k for k in changed if changed[k]!=before[k]]==['js/run.js']
  candidate=simulate(legacy)
  assert candidate['left']==23 and candidate['combat']==initial['combat']
  # Stage the reviewed path only. Refuse drift on the target.
  g=clean/'js/run.js';assert sha(g.read_bytes())==prev
  git(legacy,'add','js/run.js')
  patch=git(legacy,'diff','--cached','--','js/run.js')+'\n'
  assert patch.count('diff --git ')==1 and feature.splitlines()[-1] in patch
  sp.run(['git','apply','--check','-'],cwd=clean,input=patch.encode(),check=True)
  sp.run(['git','apply','-'],cwd=clean,input=patch.encode(),check=True)
  assert simulate(clean)==candidate
  assert sha(g.read_bytes())==sha(f.read_bytes())
  print('two consumers matched',len(initial['combat']),'classes; upgraded',prev,sha(g.read_bytes()),'xpLeft',candidate['left'])
  git(clean,'restore','js/run.js')
  git(legacy,'restore','--staged','js/run.js');git(legacy,'restore','js/run.js')
  for dest in (legacy,clean):
   assert simulate(dest)==initial and sha((dest/'js/run.js').read_bytes())==prev
  print('rollback OK')
if __name__=='__main__':sync(Path(sys.argv[1]))
