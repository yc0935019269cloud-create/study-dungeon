"""Use the real game stage and Web Audio nodes in an isolated, muted Edge session."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,subprocess
from navigation import action,manager
root=Path(__file__).resolve().parents[1]
unit=json.loads(subprocess.check_output(['node',str(root/'tests/fixture.cjs')]))
unit.update(subject='other')
with sync_playwright() as pl:
 b=pl.chromium.launch(channel='msedge',headless=True,args=['--mute-audio'])
 p=b.new_page(viewport={'width':1280,'height':900})
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(9000)
 p.goto(manager((root/'index.html').as_uri()))
 action(p,'import');p.fill('#raw',json.dumps(unit));action(p,'preview');action(p,'commit');action(p,'adventure')
 f=p.frames[1];f.click('.modal .gold');f.wait_for_selector('#camp')
 classes=f.evaluate('C.CLASSES.map(c=>c.id)')
 assert len(classes)==8
 f.evaluate("""()=>{
  window.audit={poses:new Set(),attacks:[],sounds:[],effects:[],impacts:[],tones:0}
  const tone=AudioContext.prototype.createOscillator
  AudioContext.prototype.createOscillator=function(...args){audit.tones++;return tone.apply(this,args)}
  for(const [obj,key,field] of [[SFX,'play','sounds'],[PFX,'play','effects'],[FX,'impact','impacts']]){
   const original=obj[key]
   obj[key]=function(id,...args){audit[field].push(id);return original.call(this,id,...args)}
  }
  new MutationObserver(rows=>{for(const row of rows){
    if(row.target.closest('#eHero'))audit.poses.add(row.target.dataset.pose)
  }}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-pose']})
  const attack=FX.attack
  FX.attack=async(...args)=>{const v=await attack(...args);audit.attacks.push(v);return v}
 }""")
 for cls in classes:
  f.evaluate("""cls=>{
   const q=QB.questions[0]
   Store.profile.activeClass=cls
   Store.profile.classes[cls]={lv:1,xp:0}
   Store.profile.heroSkin??={}
   Store.profile.heroSkin[cls]='px_'+cls+'_f1'
   Store.profile.ownedHeroSkins=[cls+':'+Store.profile.heroSkin[cls]]
   const r=Run.create({mode:'free',cls,types:['single'],subjects:[q.subj]},Array(20).fill(q.id))
   r.p.crit=1
   App.go('run',r)
   Object.assign(r.s.mon,{hp:5000,maxHp:5000,traits:[],mechs:[]})
   audit.attacks=[];audit.poses.clear();audit.sounds=[];audit.effects=[];audit.impacts=[];audit.tones=0
  }""",cls)
  f.wait_for_selector('#eHero canvas[data-pose]')
  f.click('.opt[data-l=B]')
  for _ in range(80):
   if f.evaluate('audit.attacks.length>0'):break
   p.wait_for_timeout(90)
  result=f.evaluate("""()=>({actor:document.querySelector('#eHero [data-hero-actor]').dataset.heroActor,
    ...audit,poses:[...audit.poses],moves:Object.keys(FX.ATTACKS[CUR.s.cls]),audio:AUDIO_ENGINE.status().state})""")
  assert result['actor']=='px_'+cls+'_f1' and len(result['moves'])==4,(cls,result)
  assert result['attacks'][0] in result['moves'] and '7' in result['poses'],(cls,result)
  assert 'crit' in result['sounds'] and 'crit' in result['impacts'] and result['effects'],(cls,result)
  assert result['tones']>0 and result['audio']=='running',(cls,result)
  print(cls,result['attacks'][0],result['poses'],result['tones'],flush=True)
 for cls in classes:
  result=f.evaluate("""async cls=>{
    const q=QB.questions[0]
    Store.profile.activeClass=cls
    Store.profile.ownedHeroSkins=[cls+':'+Store.profile.heroSkin[cls]]
    const r=Run.create({mode:'free',cls,types:['single'],subjects:[q.subj]},Array(20).fill(q.id))
    App.go('run',r)
    if(!PAD.open)PAD.toggle()
    const hero=document.querySelector('#eHero')
    const actor=hero.querySelector('[data-hero-actor]').dataset.heroActor
    await HeroAnim.load(HeroAnim.get(actor)).ready
    const starts=[]
    hero.addEventListener('inkstart',e=>starts.push([+hero.querySelector('canvas').dataset.pose,hero.querySelector('.ink-weapon').dataset.job]))
    for(let i=0;i<12;i++)document.dispatchEvent(new Event('inkstroke'))
    return {starts,count:hero.querySelectorAll('.ink-weapon').length}
  }""",cls)
  assert result['count']==1 and len(result['starts'])==12 and all(2<=pose<=5 and job==cls for pose,job in result['starts']),result
  p.wait_for_timeout(850)
  classic=f.evaluate('''cls=>{
    const q=QB.questions[0]
    Store.profile.heroSkin[cls]=''
    // Three classes only ship with an atlas. Exercise the tile fallback with the classic knight tile too.
    const originalTile=Store.heroTile
    Store.heroTile=()=>97
    const r=Run.create({mode:'free',cls,types:['single'],subjects:[q.subj]},Array(20).fill(q.id))
    App.go('run',r)
    if(!PAD.open)PAD.toggle()
    const hero=document.querySelector('#eHero')
    Store.heroTile=originalTile
    let starts=0
    hero.addEventListener('inkstart',()=>starts++)
    for(let i=0;i<12;i++)document.dispatchEvent(new Event('inkstroke'))
    return [starts,hero.querySelector('.ink-weapon').dataset.job,hero.querySelector('.hero-body').getAnimations().some(a=>a.effect.getTiming().duration===185)]
  }''',cls)
  assert classic==[12,cls,True],classic
  p.wait_for_timeout(850)
 print('8 classes, atlas and classic, 12 same-frame restarts per class OK')
 assert not errors,errors
 b.close()
