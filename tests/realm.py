from navigation import action,manager,language
"""Exercise the runtime without sending any study data."""
import json,subprocess,sys,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pl,tempfile.TemporaryDirectory() as tmp:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio','--disable-audio-output'])
 p=b.new_page(viewport={'width':390,'height':850})
 err=[];net=[]
 p.on('pageerror',lambda e:err.append(str(e)))
 p.on('request',lambda r:net.append(r.url) if r.url.startswith('http') else None)
 p.set_default_timeout(4500)
 p.goto(manager((root/'index.html').as_uri()))
 act=lambda a:action(p,a)
 act('import')
 unit=json.loads(subprocess.check_output(['node',str(root/'tests/fixture.cjs')]))
 unit['subject']='auto'
 for i,q in enumerate(unit['questions']):
  q['subject']='math';q['stem']=str(i)+r' P(A<B) $\frac{1}{2}$'
 p.fill('#raw',json.dumps(unit));act('preview');p.select_option('#subject','other');act('commit')
 assert p.evaluate('state.units[0].questions[0].subject')=='math'
 act('adventure')
 f=p.frames[1]
 f.click('.modal button.gold')
 for k in ['map','classes','pets','decor','upg','relics','bestiary','ach','pomo','bank','char','settings','free']:
  f.click('[data-go='+k+']');f.wait_for_selector('#screen .panel')
  if k!='free':f.click('#btnHome')
 f.click('#go')
 if f.locator('.modal button.red').count():f.click('.modal button.red')
 f.wait_for_selector('.pad-paper canvas')
 assert f.locator('.qtext math').count()
 assert f.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.wait_for_timeout(2450)
 if '--capture' in sys.argv:p.screenshot(path=root/'docs/第三階段實測/mobile.png')
 for _ in range(50):f.locator('.pad-paper canvas').click(position={'x':15,'y':10})
 assert f.evaluate('CUR.s.ink.n===50&&CUR.s.ink.debt>0')
 f.click('.pad .calc-x')
 f.click('.opt[data-l=B]')
 assert f.evaluate('CUR.p.hp===CUR.p.maxHp')
 p.wait_for_timeout(1600)
 f.click('#btnHome')
 act('camp');p.evaluate('()=>Vault.flush()')
 with p.expect_download()as got:act('backup')
 backup=Path(tmp)/'save.json';got.value.save_as(backup)
 act('restore');p.locator('#file').set_input_files(backup);act('commit');p.wait_for_selector('[data-action=backup]')
 act('adventure');f=p.frames[1];f.wait_for_selector('#camp')
 assert f.evaluate('Store.profile.stats.answered===1')
 report=f.evaluate("""()=>{
 const counts={};for(const key of ['CLASSES','ALL_SKILLS','PETS','MONSTERS','EVENTS','RELICS','ACH','TALENTS','DIFFS','UPGRADES','ITEMS','TRAITS','BOSS_DEFS'])counts[key]=Object.keys(C[key]).length
 const out=[]
 for(const cls of C.CLASSES){
   const run=()=>Run.create({cls:cls.id,mode:'free',subjects:Object.keys(C.SUBJECTS)},QB.questions.map(q=>q.id))
   const skillcheck=[]
   for(const k of cls.skills){
     const r=run()
     if(r.skillOK(k))throw Error(k.name)
     r.p.lv=k.lv
     if(!r.skillOK(k)||r.skills().find(s=>s.id===k.id)!==k)throw Error(k.id)
     if(k.cd){if(!r.useSkill(k.id)||r.useSkill(k.id))throw Error(k.id+' cd')
       for(let i=0;i<k.cd;i++)r.tickCooldowns()
       if(!r.skillReady(k.id))throw Error('CD')}
     else if(!r.passive(k.kind))throw Error(k.name+' passive')
     skillcheck.push([k.id,k.name,k.lv,k.cd])
   }
   const r=run();r.spawn()
   r.s.mon.traits=[];r.s.mon.mechs=[];r.s.mon.hp=r.s.mon.maxHp=1000
   r.s.mon.atk=8
   const q=Store.Q[r.currentQ()]
   const ev=r.resolve(q,{ok:true});if(!ev.some(e=>e.t==='hit'))throw Error('ordinary '+cls.name)
   const v=run();v.spawn();v.s.mon.hp=v.s.mon.maxHp=1000;v.s.mon.atk=8;v.s.mon.mechs=[];v.s.mon.traits=[]
   const inkQ=Store.Q[v.currentQ()]
   v.s.ink={n:50,id:inkQ.id,debt:3};v.p.hp-=3
   const hits=v.resolve(inkQ,{ok:true})
   if(!hits.some(e=>e.t==='hit'&&e.dmg===v.p.atk)||v.p.hp!==v.p.maxHp)throw Error('paper '+cls.name)
   out.push([cls.name,skillcheck])
 }
 return {counts,out}
 }""")
 assert sum(len(a[1]) for a in report['out'])==40
 if '--capture' in sys.argv:(root/'docs/第三階段實測/skills.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),'utf8')
 print(report['counts'],flush=True)
 assert not err and not net,(err,net)
 b.close()
