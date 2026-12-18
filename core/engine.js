// Shared engine. No DOM, network, asset paths or course data.
const Dungeon = (() => {
  'use strict'
  const version='3.0.0'
  const letters='ABCD', day=86400000
  const kinds=['auto','math','physics','other']
  // HP, ATK, DEF, unlock cost
  const jobs={knight:[70,10,2,0],mage:[50,13,0,80],ranger:[60,11,0,90],cleric:[65,9,1,100],
    berserker:[80,12,0,120],assassin:[54,11,0,140],monk:[72,10,1,150],bard:[62,9,1,160]}
  function fail(code,at=''){throw Object.assign(new Error(code),{code,at})}
  function assert(ok,code='invalid',at=''){if(!ok)fail(code,at)}
  const size=s=>new TextEncoder().encode(s).length
  function parse(raw,limit=1048576){
    assert(typeof raw==='string'&&raw.length<=limit&&size(raw)<=limit,'large')
    raw=raw.replace(/^\uFEFF/,'')
    // Count nesting and reject duplicate, including escaped, keys before parsing.
    const stack=[]
    for(const m of raw.matchAll(/"(?:[^"\\]|\\[\s\S])*"\s*:?|[{}\[\]]/gu)){
      let v=m[0]
      if(v==='{'||v==='['){assert(stack.length<24,'depth');stack.push(new Set())}
      else if(v==='}'||v===']')stack.pop()
      else if(v.endsWith(':')){
        let key
        try{key=JSON.parse(v.slice(0,-1))}catch{fail('json')}
        const top=stack.at(-1)
        assert(top&&!top.has(key),'duplicate')
        top.add(key)
      }
    }
    try{return JSON.parse(raw)}catch{fail('json')}
  }
  function shape(o,keys,at='',opts=[]){
    assert(o&&typeof o==='object'&&!Array.isArray(o),'invalid',at)
    for(const k of keys)assert(Object.hasOwn(o,k),'missing',at+'.'+k)
    assert(Object.keys(o).every(k=>keys.includes(k)||opts.includes(k)),'extra',at)
  }
  function array(v,min,max,at){
    assert(Array.isArray(v)&&v.length>=min&&v.length<=max,'count',at+' ('+min+(min===max?'':'–'+max)+')')
  }
  function plain(v,at,n=360){
    assert(typeof v==='string'&&v.trim()&&[...v].length<=n&&!/[\ud800-\udfff\x00-\x08\x0b-\x1f]|<(?:[!\/]|(?:script|iframe|img|svg|object|style|link|form|embed|meta)\b|[a-z][a-z0-9:-]*(?:\s+[^<>]*=([^<>]*))?\s*\/?>)|https?:\/\/|javascript:|data:|www\./iu.test(v),'text',at)
  }
  function ident(v,at){assert(typeof v==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(v),'id',at)}
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/ß/g,'ss').replace(/ς/g,'σ').replace(/\s+/gu,'')
  function validate(p){
    if(p?.error)fail('doubt')
    shape(p,['version','id','title','lessons','questions'],'unit',['subject'])
    assert(p.version===2,'ver')
    if(Object.hasOwn(p,'subject'))assert(kinds.includes(p.subject),'subject')
    ident(p.id,'id');plain(p.title,'title',40)
    array(p.lessons,0,20,'lessons');array(p.questions,1,100,'questions')
    const ids=new Set(), stems=new Set()
    p.questions.forEach((q,i)=>{
      const at='questions['+(i+1)+']'
      shape(q,['id','ref','stem','options','answer','steps','feedback'],at,['subject'])
      if(Object.hasOwn(q,'subject'))assert(kinds.includes(q.subject),'subject',at)
      ident(q.id,at+'.id');plain(q.stem,at+'.stem');plain(q.ref,at+'.ref')
      assert(!ids.has(q.id)&&!stems.has(norm(q.stem)),'duplicate',at)
      ids.add(q.id);stems.add(norm(q.stem))
      assert(typeof q.answer==='string'&&/^[A-D]$/.test(q.answer),'answer',at)
      for(const k of ['options','steps','feedback']){
        const n=k==='steps'?3:4
        array(q[k],n,n,at+'.'+k);q[k].forEach((s,j)=>plain(s,at+'.'+k+'['+(j+1)+']'))
      }
      assert(new Set(q.options.map(norm)).size===4,'same',at)
    })
    p.lessons.forEach((l,i)=>{
      const a='lessons['+(i+1)+']'
      shape(l,['goal','intuition','principle','example','trap','check'],a)
      for(const k of ['goal','intuition','principle','trap'])plain(l[k],a+'.'+k)
      array(l.example,3,3,a+'.example');l.example.forEach(v=>plain(v,a+'.example'))
      assert(ids.has(l.check),'link',a+'.check')
    })
    return p
  }
  function calc(pack,q){
    const subject=q.subject||pack.subject
    if(subject&&subject!=='auto')return subject!=='other'
    return /數學|数学|物理|代數|代数|路程|速率|加速度|方程|分數|函數|機率|微積分|折後價|雨深|幾何|三角形|公尺|百分比|算数|速度|確率|面積|\b(?:math[a-z]*|physics|algebra|velocity|acceleration|speed|equation|geometry|calculus|area|m\/s)\b|\d\s*[-+÷×*/=^]\s*\d/i.test([pack.id,pack.title,q.stem,q.ref,...q.steps].join(' '))
  }
  function quest({job='knight',level=1,mode=false,floor=1}={}){
    assert(Object.hasOwn(jobs,job))
    const [max,atk,def]=jobs[job]
    const hp=max+(level-1)*3
    return {job,level,mode,floor,hp,max:hp,atk:atk+level-1,def,enemy:0,maxEnemy:0,strokes:0,debt:0,choice:'',hits:0,correct:0,combo:0,seq:0,shield:0}
  }
  function encounter(r,mode){
    r.mode=mode;r.choice='';r.strokes=0;r.debt=0;r.refund=0;r.loss=0;r.dealt=0
    if(r.enemy===0)r.maxEnemy=r.enemy=50*(r.atk*(mode?3:2)+Math.floor(r.floor/3))
    return r
  }
  function strike(r){
    const hit=Math.max(1,8+Math.floor((r.floor-1)/3)-r.def)
    const absorb=Math.min(r.shield,hit)
    r.shield-=absorb
    r.loss=Math.min(r.hp,hit-absorb);r.hp-=r.loss
    return r.loss
  }
  // A health point is 50 subunits. Never round a stroke independently.
  function stroke(r,seq){
    if(!r.mode||r.hp<=0||r.choice||seq!==r.seq+1)return false
    r.seq=seq;r.strokes++;r.loss=0
    r.enemy=Math.max(0,r.enemy-r.atk)
    if(r.strokes%50===0)r.debt+=strike(r)
    return true
  }
  function answer(r,q,choice){
    if(r.hp<=0||r.choice||!/^[A-D]$/.test(choice))return null
    const ok=q.answer===choice
    r.choice=choice;r.loss=0;r.hits++
    if(ok){
      r.correct++;r.combo++
      r.dealt=r.atk
      if(!r.mode){
        if(r.job==='mage'||(r.job==='ranger'&&r.combo>=2)||r.job==='assassin'&&r.combo===1)r.dealt+=3
        if(r.job==='berserker'&&r.hp*2<r.max)r.dealt+=5
        if(r.job==='cleric'||r.job==='bard'&&r.combo%4===0)r.hp=Math.min(r.max,r.hp+4)
        if(r.job==='monk'&&r.combo%2===0)r.shield+=3
        if(r.job==='knight')r.shield+=1
      }
      r.enemy=Math.max(0,r.enemy-r.dealt*50)
      r.refund=Math.min(r.max-r.hp,r.debt);r.hp+=r.refund
    }else{r.combo=0;strike(r)}
    r.debt=0
    return ok
  }
  function review(old,ok,now){
    const streak=ok?(old?.streak||0)+1:0
    return {streak,miss:(old?.miss||0)+Number(!ok),due:now+(ok?day*[1,3,7,14,30][Math.min(4,streak-1)]:0)}
  }
  return {version,jobs,letters,kinds,size,parse,validate,calc,quest,encounter,stroke,answer,review,assert,shape,fail}
})()
if(typeof module!=='undefined')module.exports=Dungeon
