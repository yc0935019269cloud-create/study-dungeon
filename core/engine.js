// Shared engine. No DOM, network, asset paths or course data.
const Dungeon = (() => {
  'use strict'
  const version='3.1.0'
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
  // Only the isolated interactive page can carry markup.
  const sandboxPage={type:'type',title:'text',body:'text',task:'text',html:'markup','height?':'height'}
  const glossary=[1,40,{zh:'term','en?':'term','match?':[1,8,'term'],parts:[0,8,[2,2,'text']],note:'text','rel?':'text'}]
  const pages={
    diagram:{"type":"type","title":"text","body":"text","img":"id","points":[1,30,{"name":"text","desc":"text","x":"coord","y":"coord"}],"mode?":"explore|both|quiz"},
    termlist:{"type":"type","title":"text","body":"text","groups":[1,12,{"name":"text","items":[1,30,{"zh":"text","en":"text","views":[0,6,{"img":"id","title":"text","x":"coord","y":"coord"}]}]}]},
    interactive:{"type":"type","title":"text","body":"text","task":"text","states":[2,12,{"label":"text","result":"text"}]},
    letters:{"type":"type","title":"text","body":"text","lang":"text","groups":[1,12,{"name":"text","items":[1,30,{"ch":"text","name":"text","roman":"text","desc":"text"}]}]},
    flashcards:{"type":"type","title":"text","body":"text","lang":"text","cards":[1,30,{"ch":"text","tag":"text","zy":"text","how":"text"}]},
    sheet:{"type":"type","title":"text","body":"text","points":[1,30,"text"],"qids":[1,30,"id"]},
    trial:{"type":"type","title":"text","body":"text","qids":[1,30,"id"]},
    // body is the explanation folded below the pairs.
    match:{"type":"type","title":"text","body":"text","pairs":[1,12,[2,2,"text"]],"memory?":"text","trap?":"text","img?":"id"},
    recall:{"type":"type","title":"text","body":"text","pairs":[1,60,[2,2,"text"]]}
  }
  function pageField(spec,v,at,media,ids,field){
    if(Array.isArray(spec)){
      array(v,spec[0],spec[1],at)
      v.forEach((x,i)=>pageField(spec[2],x,at+'['+(i+1)+']',media,ids,field))
    }else if(typeof spec==='object'){
      const keys=Object.keys(spec)
      shape(v,keys.filter(k=>!k.endsWith('?')),at,keys.filter(k=>k.endsWith('?')).map(k=>k.slice(0,-1)))
      for(const k of Object.keys(v))pageField(spec[k]||spec[k+'?'],v[k],at+'.'+k,media,ids,k)
    }else if(spec==='id'){
      ident(v,at)
      assert(field==='qids'?ids.has(v):media.get(v)?.startsWith('image/'),'link',at)
    }else if(spec==='coord')assert(Number.isFinite(v)&&v>=0&&v<=100,'invalid',at)
    else if(spec==='markup')assert(typeof v==='string'&&v.trim()&&[...v].length<=600000&&!/[\ud800-\udfff\x00-\x08\x0b-\x1f]/u.test(v),'text',at)
    else if(spec==='height')assert(Number.isInteger(v)&&v>=200&&v<=900,'invalid',at)
    else if(spec==='term')plain(v,at,80)
    else if(spec==='text')plain(v,at)
    else if(spec!=='type')assert(spec.split('|').includes(v),'invalid',at)
  }
  function resources(list){
    const media=new Map()
    array(list,0,16,'media')
    list.forEach((m,i)=>{
      const at='media['+(i+1)+']'
      shape(m,['id','mime','base64'],at)
      ident(m.id,at);assert(!media.has(m.id),'duplicate',at)
      const b=m.base64
      assert(typeof b==='string'&&b.length>=16&&b.length<=900000&&b.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(b),'invalid',at)
      const s=atob(b),u=i=>s.charCodeAt(i)
      let ok=false
      if(m.mime==='image/png'){
        const w=u(18)*256+u(19),h=u(22)*256+u(23)
        ok=s.startsWith('\x89PNG\r\n\x1a\n')&&s.slice(12,16)==='IHDR'&&!u(16)&&!u(17)&&!u(20)&&!u(21)&&w>0&&h>0&&w<=4096&&h<=4096&&s.slice(-8,-4)==='IEND'
      }else if(m.mime==='image/jpeg'&&s.startsWith('\xff\xd8')&&s.endsWith('\xff\xd9')){
        for(let j=2;j<s.length-8&&u(j)===255;){
          const len=u(j+2)*256+u(j+3)
          if(len<2||j+len+2>s.length)break
          if([192,193,194].includes(u(j+1))){
            const h=u(j+5)*256+u(j+6),w=u(j+7)*256+u(j+8)
            ok=w>0&&h>0&&w<=4096&&h<=4096;break
          }
          j+=2+len
        }
      }else if(m.mime==='audio/wav')ok=s.startsWith('RIFF')&&s.slice(8,12)==='WAVE'&&s.includes('fmt ')&&s.includes('data')&&s.length>44
      else if(m.mime==='audio/mpeg')ok=s.length>=128&&(s.startsWith('ID3')||u(0)===255&&(u(1)&224)===224)
      assert(ok,'invalid',at+'.mime')
      media.set(m.id,m.mime)
    })
    return media
  }
  function richQuestion(q,at,media){
    const t=q.type,choice=['single','multi','tf'].includes(t)
    assert(choice||t==='fill'||t==='open','invalid',at+'.type')
    array(q.options,choice?2:0,t==='tf'?2:choice?8:0,at+'.options')
    const n=q.options.length
    array(q.feedback,n,n,at+'.feedback');array(q.steps,3,3,at+'.steps')
    for(const k of ['options','feedback','steps'])q[k].forEach(v=>plain(v,at+'.'+k))
    assert(new Set(q.options.map(norm)).size===n,'same',at)
    plain(q.answer,at+'.answer')
    if(choice){
      const a=q.answer
      assert((t==='multi'?a.length>=2:a.length===1)&&[...a].every(c=>'ABCDEFGH'.slice(0,n).includes(c))&&[...new Set(a)].sort().join('')===a,'answer',at)
    }
    // Several credited combinations, or credit for everyone. answer stays the full solution.
    if(Object.hasOwn(q,'acceptedKeys')){
      const keys=q.acceptedKeys
      assert(t==='multi'&&!Object.hasOwn(q,'fullCredit'),'invalid',at+'.acceptedKeys')
      array(keys,2,32,at+'.acceptedKeys')
      assert(new Set(keys).size===keys.length&&keys.includes(q.answer)&&keys.every(k=>typeof k==='string'&&k&&
        [...k].every(c=>q.answer.includes(c))&&[...new Set(k)].sort().join('')===k),'answer',at+'.acceptedKeys')
    }
    if(Object.hasOwn(q,'fullCredit'))assert(choice&&q.fullCredit===true,'invalid',at+'.fullCredit')
    if(Object.hasOwn(q,'accept')){
      assert(t==='fill','invalid',at);array(q.accept,1,12,at)
      q.accept.forEach(v=>plain(v,at));assert(q.accept.includes(q.answer),'answer',at)
    }
    if(Object.hasOwn(q,'images'))pageField([1,6,'id'],q.images,at+'.images',media)
    if(Object.hasOwn(q,'audio')){ident(q.audio,at);assert(media.get(q.audio)?.startsWith('audio/'),'link',at)}
  }
  function validate(p){
    if(p?.error)fail('doubt')
    const rich=p?.version===3
    shape(p,['version','id','title','lessons','questions'],'unit',rich?['subject','media','books']:['subject'])
    assert(p.version===2||rich,'ver')
    const media=rich?resources(Object.hasOwn(p,'media')?p.media:[]):null
    if(Object.hasOwn(p,'subject'))assert(kinds.includes(p.subject),'subject')
    ident(p.id,'id');plain(p.title,'title',40)
    array(p.lessons,0,20,'lessons');array(p.questions,1,100,'questions')
    const ids=new Set(), stems=new Set()
    p.questions.forEach((q,i)=>{
      const at='questions['+(i+1)+']'
      shape(q,['id','ref','stem','options','answer','steps','feedback',...(rich?['type']:[])],at,rich?['subject','images','audio','accept','acceptedKeys','fullCredit']:['subject'])
      if(Object.hasOwn(q,'subject'))assert(kinds.includes(q.subject),'subject',at)
      ident(q.id,at+'.id');plain(q.stem,at+'.stem');plain(q.ref,at+'.ref')
      assert(!ids.has(q.id)&&!stems.has(norm(q.stem)),'duplicate',at)
      ids.add(q.id);stems.add(norm(q.stem))
      if(rich)return richQuestion(q,at,media)
      assert(typeof q.answer==='string'&&/^[A-D]$/.test(q.answer),'answer',at)
      for(const k of ['options','steps','feedback']){
        const n=k==='steps'?3:4
        array(q[k],n,n,at+'.'+k);q[k].forEach((s,j)=>plain(s,at+'.'+k+'['+(j+1)+']'))
      }
      assert(new Set(q.options.map(norm)).size===4,'same',at)
    })
    p.lessons.forEach((l,i)=>{
      const a='lessons['+(i+1)+']'
      shape(l,['goal','intuition','principle','example','trap','check'],a,rich?['pages','glossary']:[])
      if(rich&&Object.hasOwn(l,'glossary'))pageField(glossary,l.glossary,a+'.glossary',media,ids)
      if(rich&&Object.hasOwn(l,'pages')){
        array(l.pages,1,20,a+'.pages')
        l.pages.forEach((s,j)=>{
          const at=a+'.pages['+(j+1)+']'
          assert(typeof s?.type==='string'&&Object.hasOwn(pages,s.type),'invalid',at)
          pageField(s.type==='interactive'&&Object.hasOwn(s,'html')?sandboxPage:pages[s.type],s,at,media,ids)
        })
      }
      for(const k of ['goal','intuition','principle','trap'])plain(l[k],a+'.'+k)
      array(l.example,3,3,a+'.example');l.example.forEach(v=>plain(v,a+'.example'))
      assert(ids.has(l.check),'link',a+'.check')
    })
    if(rich&&Object.hasOwn(p,'books')){
      array(p.books,1,12,'books')
      const names=new Set()
      p.books.forEach((b,i)=>{
        const at='books['+(i+1)+']'
        shape(b,['name','qids'],at);plain(b.name,at+'.name',40)
        assert(!names.has(norm(b.name)),'duplicate',at);names.add(norm(b.name))
        pageField([1,100,'id'],b.qids,at+'.qids',media,ids,'qids')
        assert(new Set(b.qids).size===b.qids.length,'duplicate',at+'.qids')
      })
    }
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
