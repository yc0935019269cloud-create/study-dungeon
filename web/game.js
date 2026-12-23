'use strict'
const $=s=>document.querySelector(s), main=$('main'), D=Dungeon
let lang=Number(read('lang'))||0
if(![0,1,2].includes(lang))lang=0
let state,personal,screen='camp',arg,toastTimer,aiAbort
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const t=k=>Lang[k]?.[lang]||k
function read(k){try{return localStorage.getItem('dng2.'+k)||''}catch{return ''}}
function keep(k,v){try{localStorage.setItem('dng2.'+k,v)}catch{}}
function notify(k){const n=$('#notice');n.textContent=t(k);clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.textContent='',4600)}
function warning(k){
  const box=$('#warning')
  box.dataset.key=k
  if(k&&Vault.rescue()&&!personal){
    box.textContent=(k==='large'?t('large')+' ':'')+t('rescueHelp')+' '
    box.insertAdjacentHTML('beforeend',btn('checkpoint','checkpoint','primary'))
    $('main [data-action=checkpoint]')?.remove()
    const normal=$('main [data-action=backup]')
    if(normal)normal.disabled=true
  }else box.textContent=t(k)
}
const btn=(action,label=action,cls='',disabled=false)=>'<button data-action="'+action+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+esc(t(label))+'</button>'
const select=(id,rows,val)=>'<select id="'+id+'" aria-label="'+esc(t(id))+'">'+rows.map(([k,label])=>'<option value="'+esc(k)+'" '+(k===val?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>'
const opts=(id,keys,val)=>select(id,keys.map(k=>[k,t(k)]),val)
const tag=s=>'<span class="tag">'+esc(s)+'</span>'
const row=(...xs)=>'<div class="row">'+xs.join('')+'</div>'
const title=k=>'<h2>'+esc(t(k))+'</h2>'
const detail=(heading,body)=>'<details><summary>'+esc(heading)+'</summary><p>'+Formula.render(body)+'</p></details>'
const unit=id=>Links.list().find(p=>p.id===id)
const question=()=>{const r=state.run;return r&&unit(r.unit)?.questions.find(q=>q.id===r.queue[r.index])}
const status=(p,q)=>state.records[p.id+'/'+q.id]
const level=()=>Math.min(100,1+Math.floor(state.xp/5))
function save(){if(!personal)return Vault.save(state,warning)}
function go(name='camp',data){
  aiAbort?.abort();screen=name;arg=data
  render();window.scrollTo(0,0)
}
function setLanguage(value){
  lang=+value;keep('lang',lang)
  if(screen==='adventure'){
    nav()
    const frame=$('#adventure')
    frame.title=t('adventure')
    frame.contentWindow.gameLocale?.change()
  }else render()
  Radio.render()
}
async function resetProgress(){
  const fresh=Vault.fresh()
  fresh.units=state.units
  if(state.linked)fresh.linked=state.linked
  await Vault.restore(fresh,warning,state)
  state=fresh;go('adventure')
}
function nav(){
  if($('#warning').dataset.key)warning($('#warning').dataset.key)
  document.documentElement.lang=['zh-Hant','en','ja'][lang];document.title=t('app')
  const footer=$('#classicControls')
  footer.hidden=screen==='adventure'
  document.body.classList.toggle('playing',footer.hidden)
  footer.replaceChildren()
  if(footer.hidden)return
  footer.innerHTML=row(btn('adventure','adventure','small'),btn('camp',Vault.rescue()?'storage':'mPractice','small'),
    select('language',[[0,'繁中'],[1,'EN'],[2,'日本語']],lang),
    '<details id="tools"><summary>'+t('mAdvanced')+'</summary><div>'+btn('library')+btn('style')+btn('ai')+btn('music')+btn('prompt')+btn('import')+'</div></details>')
  $('#language').onchange=e=>setLanguage(e.target.value)
}
const loaded=new Map()
function actor(id,pose=0){
  const cv=$('#actor')
  if(!cv)return
  const img=loaded.get(id)||new Image()
  const draw=()=>{
    if(!cv.isConnected)return
    const [x,y,w,h,px,py,scale,cut]=Art.heroes[id][pose]
    const c=cv.getContext('2d'),f=395/scale
    c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingEnabled=false
    const l=cv.width/2-px*f,top=404-py*f
    c.drawImage(img,x,y,w,h,l,top,w*f,h*f)
    for(const [a,b,n] of cut)c.clearRect(l+a*f,top+b*f,n*f+1,f+1)
  }
  if(img.complete&&img.naturalWidth)draw()
  else{img.onload=draw;img.src='assets/heroes/'+id+'.png';loaded.set(id,img)}
  if(loaded.size>8)loaded.delete(loaded.keys().next().value)
}
function art(battle=false){
  return '<div class="hero" style="background-image:url('+state.scene+')">'+
    '<canvas id="actor" width="850" height="430" class="actor"></canvas><img alt="" class="pet" src="'+state.pet+'/idle0.png">'+
    (battle?'<div class="meters" id="meters"></div><svg class="imp" viewBox="0 0 16 16" aria-hidden="true"><path fill="#221435" d="M2 1h3v2h6V1h3v4h2v9h-2v2H2v-2H0V5h2z"/><path fill="#9653da" d="M3 3h1v2h8V3h1v3h1v7H2V6h1z"/><path fill="#d69bff" d="M3 6h10v2H3z"/><path fill="white" d="M4 7h3v3H4zm5 0h3v3H9z"/><path fill="#301843" d="M6 8h1v2H6zm3 0h1v2H9zm-3 3h4v1H6z"/></svg>':
    '<img alt="" class="deco" src="'+state.item+'"><span class="fire"></span><span class="badge">'+esc(t(Vault.job(state.hero)))+' · Lv.'+level()+'</span><span class="tag corner">◆ '+state.gems+'</span>')+'</div>'
}
function library(){
  const available=Links.list()
  return '<section>'+row(title('library'),tag(available.length+' '+t('units')))+
    (!available.length?'<p class="muted">'+t('blank')+'</p>':available.map(p=>{
      const due=p.questions.filter(q=>status(p,q)?.due<=Date.now()).length
      const miss=p.questions.filter(q=>status(p,q)?.streak===0).length
      return '<div class="tile"><h3>'+esc(p.title)+'</h3><small>'+p.questions.length+' '+t('questions')+' · '+esc(p.id)+'</small>'+
        row(p.lessons.length?btn('learn:'+p.id,'study'):'',btn('adventure','adventure','primary'),btn('run:'+p.id,'start'),miss?btn('wrong:'+p.id,t('wrong')+' '+miss):'',due?btn('due:'+p.id,t('due')+' '+due):'')+'</div>'
    }).join(''))+(!personal?row(btn('import'),btn('prompt'))+Links.actions():'')+'</section>'
}
function camp(){
  main.innerHTML='<div class="grid"><div><section><h1>'+t('mPractice')+'</h1><p>'+t('hint')+'</p>'+
    row(btn('adventure','adventure','primary'),btn('demo'),btn('style'))+'</section><section>'+title('storage')+'<p class="muted">'+t('private')+'</p>'+
    row(btn('backup','backup','',!!personal||!!Vault.rescue()),btn('restore','restore','',!!personal),!personal&&Vault.rescue()?btn('rescue'):'',!personal&&!Vault.rescue()?btn('checkpoint'):'')+'</section></div>'+library()+'</div>'
}
function wardrobe(){
  const job=Vault.job(state.hero)
  const list=(id,arr,v)=>select(id,arr.map((k,i)=>[k,t(id)+' '+(i+1)+' · '+k.replace('assets/pets/','').split('/').at(-1).replace(/\.png|scene_/g,'')]),v)
  main.innerHTML=art()+'<section>'+title('style')+row(opts('hero',Object.keys(D.jobs),job),'<div id="skins"></div>','<div id="cost"></div>')+
   '<p id="power"></p>'+row(list('pet',Art.pets,state.pet),list('scene',Art.scenes,state.scene),list('item',Art.items,state.item))+
   '<p></p>'+btn('camp')+'</section>'
  function choose(){
    const id=$('#skin').value,j=Vault.job(id),[hp,atk,def,unlock]=D.jobs[j]
    const cost=state.owned.includes(id)?0:state.owned.some(k=>Vault.job(k)===j)?0:unlock
    const free=id==='knight_m2'||id.endsWith('1')
    const price=cost+(state.owned.includes(id)||free?0:[160,180,200,240,200,220,240,260][Number(id.at(-1))-1])
    actor(id)
    $('#power').textContent='HP '+hp+' · '+t('power')+' '+atk+' · DEF '+def+' · '+t('hero')+' ◆ '+cost+' · '+t('skin')+' ◆ '+(price-cost)
    $('#cost').innerHTML=btn('equip',price?t('buy')+' ◆ '+price:t('kit'),'primary',price>state.gems||!!state.run)
    $('#cost button').onclick=()=>{
      if(state.run||price>state.gems)return
      state.hero=id;state.gems-=price;if(!state.owned.includes(id))state.owned.push(id)
      save();render()
    }
  }
  function skins(){
    const j=$('#hero').value
    $('#skins').innerHTML=select('skin',Object.keys(Art.heroes).filter(id=>Vault.job(id)===j).map(id=>[id,t('skin')+' '+id.split('_')[1]+(state.owned.includes(id)?' ✓':'')]),job===j?state.hero:j+'_m1')
    $('#skin').onchange=choose;choose()
  }
  $('#hero').onchange=skins;skins()
  for(const key of ['pet','scene','item'])$('#'+key).onchange=e=>{state[key]=e.target.value;save();render()}
}
function lesson(){
  const p=unit(arg)
  if(p.version===3)return richPractice(p)
  main.innerHTML='<section><h1>'+esc(p.title)+'</h1>'+p.lessons.map((l,i)=>'<div class="tile">'+title((i+1)+' · '+l.goal)+
    '<p>'+Formula.render(l.intuition)+'</p><div class="paper">'+Formula.render(l.principle)+'</div>'+detail(t('example'),l.example.join('\n'))+
    detail(t('trap'),l.trap)+btn('check:'+p.id+':'+l.check,'check','primary')+'</div>').join('')+row(btn('adventure','adventure','primary'),btn('run:'+p.id,'start'),btn('library'))+'</section>'
}
function richPractice(p,ids){
  go('adventure')
  const f=$('#adventure')
  f.addEventListener('load',()=>f.contentWindow?.startImported?.(p.id,ids),{once:true})
}
function launch(id,kind='all',only){
  if(state.run)return notify('busy')
  const p=unit(id)
  const queue=p.questions.filter(q=>kind==='check'?q.id===only:kind==='wrong'?status(p,q)?.streak===0:kind==='due'?status(p,q)?.due<=Date.now():true).map(q=>q.id)
  if(!queue.length)return
  if(p.version===3)return richPractice(p,queue)
  state.run={...D.quest({job:Vault.job(state.hero),level:level()}),unit:id,queue,index:0,kind:['wrong','due'].includes(kind)?'review':kind}
  begin()
}
function begin(){
  const r=state.run
  D.encounter(r,D.calc(unit(r.unit),question()))
  save();go('battle')
}
function meters(){
  const r=state.run
  const meter=(label,h,max)=>'<div>'+esc(label)+'　'+h+'/'+max+'<meter min="0" max="'+max+'" value="'+h+'"></meter></div>'
  $('#meters').innerHTML=meter(t(r.job),r.hp,r.max)+meter(t('enemy'),r.enemy/50,r.maxEnemy/50)
  const stats=$('#strokeStats')
  if(stats)stats.innerHTML=row(tag(r.strokes+' '+t('stroke')+' · −'+r.atk/50),tag(t('counter')+' '+(50-r.strokes%50)),tag(t('refund')+' '+r.debt))
}
function pad(){
  const r=state.run,cv=$('.sheet')
  if(!cv)return
  let drawing=null,erase=false
  const paths=[],c=cv.getContext('2d')
  function paint(){
    c.clearRect(0,0,cv.width,cv.height);c.lineCap=c.lineJoin='round'
    for(const line of drawing?[...paths,drawing]:paths){
      c.globalCompositeOperation=line.erase?'destination-out':'source-over';c.lineWidth=line.erase?36:5
      c.strokeStyle='#30224c';c.beginPath();const [x,y]=line.pts[0]
      c.moveTo(x,y);c.lineTo(x+.1,y)
      for(const pair of line.pts)c.lineTo(...pair)
      c.stroke()
    }
  }
  function point(e){const b=cv.getBoundingClientRect();return [(e.clientX-b.left)*cv.width/b.width,(e.clientY-b.top)*cv.height/b.height]}
  cv.onpointerdown=e=>{
    if(!e.isPrimary||drawing||r.choice||!r.hp||![0,5].includes(e.button))return
    e.preventDefault();cv.setPointerCapture(e.pointerId)
    drawing={id:e.pointerId,erase:erase||e.button===5,pts:[point(e)]};paint()
  }
  cv.onpointermove=e=>{if(drawing?.id===e.pointerId){drawing.pts.push(point(e));paint()}}
  window.onblur=()=>{if(drawing){drawing=null;paint()}}
  cv.onpointercancel=cv.onlostpointercapture=e=>{if(drawing?.id===e.pointerId){drawing=null;paint()}}
  cv.onpointerup=e=>{
    if(drawing?.id!==e.pointerId)return
    const path=drawing;drawing=null;paths.push(path);paint()
    if(!path.erase&&D.stroke(r,r.seq+1)){
      meters();save()
      if(r.loss){notify(t('hurt')+' −'+r.loss);Radio.fx(false)}
      if(!r.hp){state.records[r.unit+'/'+question().id]=D.review(state.records[r.unit+'/'+question().id],false,Date.now());finish()}
    }
  }
  for(const k of ['pen','erase'])$('#'+k).onclick=()=>{erase=k==='erase';$('#pen').classList.toggle('active',!erase);$('#erase').classList.toggle('active',erase)}
  $('#undo').onclick=()=>{paths.pop();paint()}
  $('#clear').onclick=()=>{paths.length=0;paint()}
}
function battle(){
  const r=state.run,p=unit(r.unit),q=question()
  const result=!!r.choice
  const good=r.choice===q.answer
  const options=q.options.map((o,i)=>{
    const a='ABCD'[i]
    return '<button data-action="answer:'+a+'" '+(result?'disabled class="'+(a===q.answer?'right':a===r.choice?'wrong':'')+'"':'')+'><b>'+a+'</b>'+Formula.render(o)+'</button>'
  }).join('')
  const paper=r.mode&&!result?'<section id="padPanel"><div id="strokeStats"></div><canvas aria-label="'+t('pad')+'" class="sheet" width="1024" height="644"></canvas>'+row(...['pen','erase','undo','clear'].map(k=>'<button class="small '+(k==='pen'?'active':'')+'" id="'+k+'">'+t(k)+'</button>'))+'<small>'+t('padHelp')+'</small></section>':''
  const report=result?'<section id="feedback"><h2 class="'+(good?'good':'bad')+'">'+t(good?'correct':'incorrect')+' · '+q.answer+' '+(r.refund?'+'+r.refund+' HP':'')+(r.loss?' −'+r.loss+' HP':'')+'</h2><p>'+Formula.render(q.feedback['ABCD'.indexOf(r.choice)])+'</p><ol>'+q.steps.map(s=>'<li>'+Formula.render(s)+'</li>').join('')+'</ol>'+q.options.map((o,i)=>detail('ABCD'[i]+'　'+o,q.feedback[i])).join('')+detail(t('sourceLabel'),q.ref)+btn('next',!r.hp||r.index===r.queue.length-1?'end':'next','primary')+'</section>':''
  main.innerHTML='<div class="battle">'+art(true)+'</div><div class="grid"><section>'+row(tag(p.title),tag((r.index+1)+' / '+r.queue.length),tag(t('power')+' '+r.atk),tag(t('combo')+' '+r.combo),tag(t('floor')+' '+r.floor))+
    '<div class="paper">'+Formula.render(q.stem)+'</div><div class="stack">'+options+'</div><p></p>'+row(!result?btn('togglePad','pad'):'',btn('ai'),btn('stop','stopRun','small'))+'</section><div>'+paper+report+'</div></div>'
  meters();pad()
}
function submit(a){
  const r=state.run,q=question(),ok=D.answer(r,q,a)
  if(ok===null)return
  const key=r.unit+'/'+q.id
  state.records[key]=D.review(state.records[key],ok,Date.now())
  if(ok){state.xp++;state.gems+=20+(r.enemy===0?10:0)}
  Radio.fx(ok);save();render()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    actor(state.hero,ok?2+r.hits%4:1)
    const id=state.hero;setTimeout(()=>{if(screen==='battle'&&state.run===r)actor(id)},380)
  }
  $('#feedback')?.scrollIntoView({block:'nearest'})
}
function finish(){
  const r=state.run;state.run=null;save();go('results',r)
}
function results(){
  const r=arg
  main.innerHTML=art()+'<section>'+title(r.hp?'outcome':'lose')+'<h1>'+r.correct+' / '+r.queue.length+'</h1>'+
    row(btn('run:'+r.unit,'retry','primary'),btn('camp'))+'</section>'
}


function download(data=state,filename){
  const blob=new Blob([JSON.stringify(data)],{type:'application/json'})
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename||'study-save-'+new Date().toISOString().slice(0,10)+'.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
// Direct import only. Backups and linked files always use the strict parser.
function readUnits(raw,limit,notes,boundaries=new Set(),partial=false){
  D.assert(D.size(raw)<=limit,'large')
  if(!raw.trim())D.fail('emptyImport')
  if(/^(?:依據|原題|Source|Original problem|根拠|原問)\s*=/mi.test(raw))D.fail('promptImport')
  if(!raw.includes('{'))D.fail('noUnit')
  const parts=[],numbers=new Map(),spans=new Map()
  // Keep source positions outside both the unit and the list of automatic fixes.
  const origins=notes.origins={questions:[],lessons:[]}
  let fileStart=0,depth=0,start=0,quote='',out='',fence=false
  function at(i){
    const prefix=raw.slice(0,i)
    return 'L'+prefix.split('\n').length+' · C'+(i-prefix.lastIndexOf('\n'))
  }
  // When the object cannot be parsed, report only the last recognizable
  // question and key before the syntax error, never synthesize a missing value.
  function near(i){
    const prefix=out.slice(0,i-start)
    const b=prefix.match(/"batch"\s*:\s*\{[^{}]*?"index"\s*:\s*(\d{1,3})\b/)?.[1]||parts.length+1
    const q=prefix.split(/"questions"\s*:\s*\[/)[1]
    const id=q&&Array.from(q.matchAll(/"id"\s*:\s*"q(\d{1,3})"/g)).at(-1)?.[1]
    const key=q&&Array.from(q.matchAll(/"(id|type|ref|stem|options|answer|acceptedKeys|fullCredit|accept|steps|feedback|images|audio|subject)"\s*:/g)).at(-1)?.[1]
    return 'batch['+b+']'+(id?'.questions['+id+']':'')+(key?'.'+key:'')+' · '+at(i)
  }
  function fix(key,i){if(!notes.has(key))notes.set(key,at(i))}
  for(let i=0;i<raw.length;i++){
    if(boundaries.has(i)){
      if(depth||quote||fence)D.fail('cutImport',near(i))
      if(parts.length===fileStart)D.fail('noUnit',at(i))
      fileStart=parts.length
    }
    let c=raw[i]
    if(quote){
      if(c==='\\'){
        if(boundaries.has(i+1))D.fail('cutImport',near(i))
        out+=c+(raw[++i]||'')
        continue
      }
      if(c===quote){quote='';c='"'}
      else if(c==='"'||c==='\n')D.fail('json',near(i))
      out+=c
      continue
    }
    if(depth&&(c==='，'||c==='：')){
      fix('fixPunctuation',i)
      c=c==='，'?',':':'
    }
    if(!depth){
      if(/\s/.test(c))continue
      if(raw.startsWith('\x60\x60\x60',i)){
        fix('fixFence',i)
        i+=2
        if(!fence&&raw.slice(i+1,i+5).toLowerCase()==='json')i+=4
        fence=!fence
        continue
      }
      if(c!=='{'){
        // Ignore prose only outside objects. Do not discard a JSON array,
        // unmatched delimiter, broken sibling or an entire non-JSON file.
        if(fence||'[]}'.includes(c))D.fail('json',at(i))
        fix('fixProse',i)
        continue
      }
      start=i
    }
    if(c==='"'||c==='＂'||c==='“'){
      if(c!=='"')fix('fixQuote',i)
      quote=c==='“'?'”':c
      c='"'
    }else if(c==='{'||c==='[')depth++
    else if(c==='}'||c===']')depth--
    else if(c===','){
      let j=i+1
      while(j<raw.length&&/\s/.test(raw[j]))j++
      let k=i-1
      while(k>=0&&/\s/.test(raw[k]))k--
      if(raw[k]===':'||raw[k]==='：')D.fail('json',near(i))
      if((raw[j]===']'||raw[j]==='}')&&!',[{'.includes(raw[k])){
        fix('fixComma',i);out+=' ';continue
      }
    }
    out+=c
    if(!depth){
      try{parts.push(D.parse(out,limit));spans.set(parts.at(-1),[start,i+1])}
      catch(e){
        let pos=0
        try{JSON.parse(out)}catch(err){
          const offset=err.message.match(/position (\d+)/)?.[1]
          // Some browsers report an unexpected token without its offset.
          const unknown=/"(?:[^"\\]|\\[\s\S])*"|[\s{}\[\],:]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|(.)/gy
          let match,previous=''
          if(offset)pos=Number(offset)
          else while((match=unknown.exec(out))&&match[0]){
            const token=match[0]
            if(!token.trim())continue
            // Edge can omit the offset for a missing value or an extra comma.
            if(match[1]||(':,[{'.includes(previous)&&previous&&token===',')||
               (previous===':'&&'}]'.includes(token))){pos=match.index;break}
            previous=token
          }
        }
        D.fail(e.code,near(start+pos))
      }
      D.assert(parts.length<=100,'count','1–100')
      out=''
    }
  }
  if(depth||quote||fence)D.fail('cutImport',near(raw.length))
  if(parts.length===fileStart)D.fail('noUnit',at(raw.length))
  for(const [i,p] of parts.entries())if(p.error)D.fail('doubt','#'+(i+1)+' · '+(typeof p.error==='string'?p.error.slice(0,240):''))
  // Batch is transport metadata only. A repeated number must have identical data,
  // including answers and links. JSON object key order does not matter.
  if(parts.some(p=>Object.hasOwn(p,'batch'))){
    const byNumber=new Map(),total=parts[0].batch?.total
    notes.batchTotal=total
    const same=(a,b)=>a===b||!!(a&&b&&typeof a==='object'&&typeof b==='object'
      &&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length
      &&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k])))
    for(const [i,p] of parts.entries()){
      const b=p.batch,label='#'+(i+1)
      D.assert(p.version===3&&b&&Object.keys(b).length===2&&Number.isInteger(total)&&total>=1&&total<=100
        &&b.total===total&&Number.isInteger(b.index)&&b.index>=1&&b.index<=total,'batchNumber',label)
      numbers.set(p,b.index)
      delete p.batch
      if(byNumber.has(b.index)){
        if(!same(byNumber.get(b.index),p)){
          // Strict imports still fail. Give the paste editor the original object
          // boundaries so it can validate an explicit revision independently.
          notes.conflictRanges=parts.map(part=>spans.get(part))
          D.fail('batchConflict','#'+b.index)
        }
        notes.set('batchDuplicate',(notes.get('batchDuplicate')||0)+1)
      }else byNumber.set(b.index,p)
    }
    parts.length=0
    const missing=[]
    for(let i=1;i<=total;i++){
      if(byNumber.has(i))parts.push(byNumber.get(i))
      else missing.push(i)
    }
    if(missing.length){
      if(!partial)D.fail('batchMissing',missing.join(', '))
      notes.set('batchMissing',missing.join(', '))
    }
  }
  // Keep the transport fields through duplicate comparison. They never enter the save.
  notes.spans=new Map()
  notes.meta=[]
  for(const [i,p] of parts.entries()){
    const batch=numbers.get(p)||i+1
    notes.spans.set(batch,spans.get(p))
    if(!Object.hasOwn(p,'meta'))continue
    const m=p.meta
    D.assert(p.version===3&&m&&typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).length===2&&
      [m.assumptions,m.skipped].every(s=>typeof s==='string'&&s.trim()&&[...s].length<=360&&
        !/[<>\u0000-\u001f\u007f]|https?:|javascript:|data:|www\./i.test(s)),'invalid','batch['+batch+'].meta')
    notes.meta.push({batch,...m})
    delete p.meta
  }
  checkBatchFacts(parts,numbers,notes)
  const first=parts[0]
  origins.batch=numbers.get(first)||1
  // Only whitespace may be discarded automatically. Never truncate a title.
  for(const p of parts){
    if(typeof p.title==='string'&&[...p.title].length>40&&p.title.trim()&&[...p.title.trim()].length<=40&&!/[\x00-\x08\x0b-\x1f]/.test(p.title)){
      p.title=p.title.trim()
      notes.set('trimTitle','')
    }
  }
  if(parts.length===1)return first
  notes.set('merged',parts.length)
  const result={...first,questions:[],lessons:[]}
  delete result.books
  for(const [i,p] of parts.entries()){
    const batch=numbers.get(p)||i+1,label='batch['+batch+']'
    D.assert(p.id===first.id&&p.version===first.version&&p.subject===first.subject&&p.title===first.title,'batchMismatch',label)
    D.assert([2,3].includes(p.version)&&Array.isArray(p.questions)&&p.questions.length&&Array.isArray(p.lessons),'invalid',label)
    D.assert(Object.keys(p).every(k=>['id','version','title','subject','lessons','questions','books'].includes(k)),'batchMedia',label)
    const ids=new Map()
    for(const [index,q] of p.questions.entries()){
      const at=label+'.questions['+(index+1)+'].id'
      origins.questions.push({batch,index:index+1})
      D.assert(typeof q?.id==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(q.id),'id',at)
      D.assert(!ids.has(q.id),'duplicate',at)
      ids.set(q.id,'q'+(result.questions.length+1))
      result.questions.push({...q,id:ids.get(q.id)})
    }
    function link(k,at){D.assert(ids.has(k),'link',at);return ids.get(k)}
    for(const [index,l] of p.lessons.entries()){
      const at=label+'.lessons['+(index+1)+']'
      origins.lessons.push({batch,index:index+1})
      D.assert(l&&typeof l==='object','invalid',at)
      l.check=link(l.check,at+'.check')
      if(Array.isArray(l.pages))for(const [j,s] of l.pages.entries()){
        if(Array.isArray(s?.qids))s.qids=s.qids.map(k=>link(k,at+'.pages['+(j+1)+'].qids'))
      }
      result.lessons.push(l)
    }
    // The same book can continue in later batches.
    if(Object.hasOwn(p,'books')){
      D.assert(Array.isArray(p.books),'invalid',label+'.books')
      result.books??=[]
      for(const [j,b] of p.books.entries()){
        const at=label+'.books['+(j+1)+']'
        D.assert(typeof b?.name==='string'&&Array.isArray(b.qids),'invalid',at)
        const qids=b.qids.map(k=>link(k,at+'.qids')),prior=result.books.find(x=>x.name===b.name)
        if(prior)prior.qids.push(...qids)
        else result.books.push({...b,qids})
      }
    }
  }
  return result
}


function checkBatchFacts(parts,numbers,notes){
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/gu,'')
  const seen=new Map(),conflicts=[],prices=[]
  for(const p of parts){
    if(!Object.hasOwn(p,'facts'))continue
    const facts=p.facts,b=numbers.get(p),at='batch['+(b||1)+'].facts'
    D.assert(b&&facts&&typeof facts==='object'&&!Array.isArray(facts)
      &&Object.keys(facts).length>0&&Object.keys(facts).length<=64,'badFacts',at)
    const keys=new Set()
    for(const [name,value] of Object.entries(facts)){
      // Metadata is never rendered as markup or stored with the unit.
      D.assert(name.trim()&&name.length<=80&&typeof value==='string'&&value.trim()&&value.length<=360
        &&!/[<>\u0000-\u001f\u007f]|https?:|javascript:|data:|www\./i.test(name+value),'badFacts',at)
      const key=norm(name)
      D.assert(!keys.has(key),'badFacts',at)
      keys.add(key)
      const prev=seen.get(key)
      if(!prev)seen.set(key,{b,value})
      else if(norm(prev.value)!==norm(value)&&conflicts.length<5)
        conflicts.push(name+' (#'+prev.b+' '+prev.value.slice(0,90)+' ↔ #'+b+' '+value.slice(0,90)+')')
    }
    const rules=norm(Object.values(facts).join('；'))
    // Only infer a price schedule for a single explicit, cumulative group discount.
    const unit=[...rules.matchAll(/每([杯件份本個瓶])([1-9]\d{0,5})元/g)]
    for(const m of rules.matchAll(/([1-9]\d{0,5})元\/([杯件份本個瓶])/g))unit.push([m[0],m[2],m[1]])
    const sale=[...rules.matchAll(/每滿?([2-9二三四五六七八九])([杯件份本個瓶])折([1-9]\d{0,5})元/g)]
    if(unit.length===1&&sale.length===1&&unit[0][1]===sale[0][2]&&/可累計/.test(rules)){
      const price=+unit[0][2],group=+sale[0][1]||'零一二三四五六七八九'.indexOf(sale[0][1])
      const bundle=price*group-Number(sale[0][3])
      const samples=[]
      if(Array.isArray(p.lessons))for(const l of p.lessons)if(Array.isArray(l?.example))samples.push(...l.example.slice(0,3))
      if(Array.isArray(p.questions))for(const q of p.questions)samples.push(q?.stem)
      for(const sample of samples){
        if(bundle<=0||typeof sample!=='string'||sample.length>720)continue
        for(const m of norm(sample).matchAll(/折(?:扣)?後(?:的)?(?:[\p{L}]{0,8}?)?(\d{1,9})元/gu)){
          const amount=+m[1]
          // Full groups plus 0 .. group-1 items. No need to enumerate every purchase.
          if(!Array.from({length:group},(_,i)=>amount-i*price).some(n=>n>=0&&n%bundle===0))
            prices.push('#'+b+' '+amount+' 元')
        }
      }
    }
    delete p.facts
  }
  if(conflicts.length)notes.set('factConflict',conflicts.join(' · '))
  if(prices.length)notes.set('priceConflict',[...new Set(prices)].slice(0,5).join(' · '))
}

function checkAnswerOverlap(value,notes){
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s$，。、「」“”]/gu,'')
  const prior=new Map(),hits=new Set()
  for(const [i,q] of value.questions.entries()){
    const origin=notes.origins?.questions[i]
    const where='#'+(origin?.batch||notes.origins?.batch||1)+' / '+(origin?'q'+origin.index:q.id)
    const stem=norm(q.stem)
    const answers=q.options.length?[...q.answer].map(a=>q.options[a.charCodeAt(0)-65]):[q.answer,...(q.accept||[])]
    const figures=(q.images||[]).join('/')||q.stem.match(/[■◧▲●★◆]{2,}/g)?.join('/')
    const previous=prior.get(figures)||new Set()
    for(const answer of answers){
      const a=norm(answer)
      if(!a)continue
      const numeric=/^[+−-]?\d+(?:\.\d+)?$/.test(a)
      const inStem=numeric?[...stem.matchAll(/[+−-]?\d+(?:\.\d+)?/g)].some(m=>m[0]===a):
        (a.length>=2||/\p{Script=Han}/u.test(a))&&stem.includes(a)
      if(inStem&&q.type!=='tf')hits.add(where)
      if(figures&&previous.has(a))hits.add(where)
      if(figures&&value.lessons.some(l=>l.example.some(e=>norm(e).includes(a)&&(!numeric||/[=＝答得為]/.test(e)))))
        hits.add(where)
    }
    if(figures){
      for(const answer of answers)previous.add(norm(answer))
      prior.set(figures,previous)
    }
  }
  if(hits.size)notes.set('answerOverlap',[...hits].slice(0,8).join(' · '))
}
function importWarnings(notes){
  return ['factConflict','priceConflict','answerOverlap'].filter(k=>notes.has(k))
    .map(k=>t(k)+' '+notes.get(k)).join(' · ')
}

// Previews must show what earns credit, not only the full solution.
const answerText=q=>q.fullCredit?q.answer+' · '+t('fullCredit'):q.acceptedKeys?q.acceptedKeys.join(' / ')+' · '+t('acceptedKeys'):q.answer
// Validate with the unchanged engine. Extra probes explain failures only, never
// replace the original object or authorize a partial commit.
function validateImport(value,notes){
  try{D.validate(value)}
  catch(error){
    const issues=error.issues=[]
    function record(e,path){
      const m=path.match(/^(questions|lessons)\[(\d+)\](.*)$/)
      if(!m)return
      const [,kind,n,tail]=m,origins=notes.origins
      const {batch,index}=origins?.[kind]?.[n-1]||{batch:origins?.batch||1,index:+n}
      const q=value[kind][n-1]
      let field=tail.split(' ')[0]
      if(!field&&kind==='questions'){
        if(e.code==='answer')field='.answer'
        if(e.code==='same')field='.options'
        if(e.code==='duplicate')field='.id / stem'
        if(e.code==='count'&&Array.isArray(q?.options)){
          const choice=['single','multi','tf'].includes(q.type)
          const min=value.version===2?4:choice?2:0,max=value.version===2?4:q.type==='tf'?2:choice?8:0
          field=q.options.length<min||q.options.length>max?'.options':
            !Array.isArray(q.feedback)||q.feedback.length!==q.options.length?'.feedback':'.steps'
        }
      }
      const at='batch['+batch+'].'+kind+'['+index+']'+field
      issues.push({code:e.code,at,answer:e.code==='answer'&&typeof q?.answer==='string'?q.answer.slice(0,12):'',count:q?.options?.length})
    }
    record(error,error.at||'')
    const first=error.at?.match(/^questions\[(\d+)\]/)
    if(first&&value.questions.length<=100&&!value.media?.length){
      for(let i=+first[1];i<value.questions.length&&issues.length<3;i++){
        try{D.validate({...value,lessons:[],questions:[value.questions[i]]})}
        catch(e){if(e.code!=='link')record(e,e.at.replace(/^questions\[1\]/,'questions['+(i+1)+']'))}
      }
    }
    throw error
  }
  if(notes)checkAnswerOverlap(value,notes)
  return value
}
function importMessage(error){
  if(error.code==='batchMissing')return t('batchMissing').replace('%',error.at)
  const list=error.issues?.length?error.issues:[error]
  return list.map(e=>{
    const at=(e.at||'').replace(/^batch\[(\d+)\](?:\.(questions|lessons)\[(\d+)\])?\.?/,(_,b,k,i)=>
      t('batchAt').replace('%',b)+' '+(k?t(k==='questions'?'questionAt':'lessonAt').replace('%',i)+' ':''))
    const reason=e.answer&&Number.isInteger(e.count)?t('answerAt').replace('%a',()=>e.answer).replace('%n',e.count):t(e.code||'invalid')
    return (at?at+' · ':'')+reason
  }).join(' / ')
}

function ingest(restore){
  const notes=new Map()
  const changes=()=>Array.from(notes,([k,v])=>k==='batchMissing'?t(k).replace('%',v):t(k)+' '+v).join(' · ')

  main.innerHTML='<section>'+title(restore?'restore':'import')+'<label>'+t(restore?'pick':'pickMany')+'<input id="file" type="file" '+(restore?'':'multiple ')+'accept=".json,.txt,application/json,text/plain"></label>'+
    (restore?'':'<label>'+t('addMedia')+'<input id="extras" type="file" multiple accept=".png,.jpg,.jpeg,.wav,.mp3"></label>')+
    '<label>'+t(restore?'pasteBackup':'paste')+'<textarea id="raw" rows="6" spellcheck="false"></textarea></label>'+row(btn('preview','preview','primary'),btn('cancel','back'))+
    '<div role="alert" id="error" class="bad"></div></section><div id="preview"></div>'
  const limit=restore?Vault.limit:1048576
  const reset=()=>{notes.clear();$('#preview').replaceChildren();$('#error').textContent=''}
  const issue=e=>{$('#error').textContent=importMessage(e)}
  const area=$('#raw')
  function checkUnit(value){
    try{validateImport(value,notes)}
    catch(e){
      if(e.code!=='text'||e.at!=='title'||typeof value.title!=='string'||[...value.title].length<=40)throw e
      const label=document.createElement('label'),input=document.createElement('input'),apply=document.createElement('button')
      label.textContent=t('shortTitle')+' '+[...value.title].length
      input.value=value.title
      input.id='shortTitle'
      apply.textContent=t('useTitle')
      apply.onclick=()=>{
        const edited=JSON.stringify({...value,title:input.value})
        if(D.size(edited)>limit){issue({code:'large'});return}
        boundaries.clear();area.value=edited
        $('#preview').replaceChildren()
        $('#error').textContent=''
        preview(true)
      }
      label.append(input)
      $('#preview').replaceChildren(label,apply)
      input.focus()
      return false
    }
    return true
  }
  let revision=0,partial=false
  const boundaries=new Set()
  function changed(){revision++;partial=false;boundaries.clear();reset()}
  const read=()=>readUnits(area.value,limit,notes,boundaries,partial)
  area.oninput=changed
  $('#file').onchange=e=>loadFiles(Array.from(e.target.files))
  if(restore&&arg instanceof File)loadFiles([arg])
  if(!restore)$('#extras').onchange=async e=>{
    const input=e.target,files=Array.from(input.files),source=area.value
    reset();input.value=''
    if(!files.length)return
    try{
      const value=read(),ticket=++revision
      D.assert(value?.version===3,'v3media')
      value.media??=[]
      D.assert(Array.isArray(value.media)&&files.length<=16&&files.reduce((n,f)=>n+f.size,0)<=limit,'large')
      for(const file of files){
        const match=/^([a-z][a-z0-9-]{0,47})\.(png|jpe?g|mp3|wav)$/i.exec(file.name)
        D.assert(match,'v3media')
        const id=match[1].toLowerCase()
        const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',mp3:'audio/mpeg',wav:'audio/wav'}[match[2].toLowerCase()]
        const data=new Uint8Array(await file.arrayBuffer())
        let binary=''
        for(let i=0;i<data.length;i+=16384)binary+=String.fromCharCode(...data.subarray(i,i+16384))
        value.media.push({id,mime,base64:btoa(binary)})
      }
      if(!area.isConnected||revision!==ticket||area.value!==source)return
      const next=JSON.stringify(value)
      D.assert(D.size(next)<=limit,'large')
      if(!checkUnit(value))return
      boundaries.clear();area.value=next;preview(true)
    }catch(error){issue(error)}
  }
  async function loadFiles(files){
    if(!files.length)return
    changed()
    area.value=''
    const ticket=revision
    try{
      D.assert(files.length<=(restore?1:100)&&files.reduce((n,f)=>n+f.size,0)<=limit,'large')
      const contents=[]
      for(const file of files){
        const data=await file.arrayBuffer()
        if(!area.isConnected||ticket!==revision)return
        try{contents.push(new TextDecoder('utf-8',{fatal:true}).decode(data).replace(/\r\n?/g,'\n'))}
        catch{D.fail('json','#'+(contents.length+1))}
      }
      let offset=0
      for(const part of contents.slice(0,-1)){
        offset+=part.length
        boundaries.add(offset++)
      }
      area.value=contents.join('\n')
      preview()
    }catch(error){if(ticket===revision)issue(error)}
  }
  $('[data-action=preview]').onclick=preview
  function preview(keepNotes){
    if(keepNotes!==true)reset()
    try{
      const value=restore?D.parse(area.value,limit):read()
      const box=$('#preview')
      let candidate
      if(restore){
        candidate=Vault.inspect(value)
        box.innerHTML='<section><h2>'+candidate.units.length+' '+t('units')+' · ◆ '+candidate.gems+'</h2><p>'+t('overwrite')+'</p>'+row(btn('backup','backup','',!!Vault.rescue()),btn('commit','restore','primary'))+'</section>'
      }else{
        if(!checkUnit(value))return
        D.assert(D.size(JSON.stringify(value))<=limit,'large')
        const collision=unit(value.id)
        if(collision&&JSON.stringify(collision)===JSON.stringify(value))D.fail('identical')
        const base=value.id.slice(0,42)
        for(let i=2;unit(value.id);i++)value.id=base+'-'+i
        candidate=Vault.inspect({...state,units:state.units.concat(value)})
        box.innerHTML='<section>'+(notes.size?'<p class="gold">'+esc(changes())+'</p>':'')+'<h2>'+esc(value.title)+'</h2>'+row(tag(value.id),tag(value.questions.length+' '+t('questions')),opts('subject',D.kinds,value.subject||'auto'))+
        '<p class="muted">'+t('review')+'</p>'+(collision?'<p class="gold">'+t('collision')+'</p>':'')+
        value.lessons.map(l=>detail(l.goal,[l.intuition,l.principle,...l.example,l.trap].join('\n'))).join('')+
        value.questions.map(q=>detail(q.stem,[...q.options.map((o,i)=>'ABCDEFGH'[i]+'. '+o),answerText(q),...q.steps,...q.feedback,q.ref].join('\n'))).join('')+btn('commit','accept','primary')+'</section>'
      }
      $('[data-action=commit]').onclick=async e=>{
        try{
          e.target.disabled=true
          if(!restore&&$('#subject').value!==(value.subject||'auto')){
            value.subject=$('#subject').value
            // Per-question overrides always take precedence.
          }
          Vault.inspect(candidate)
          if(restore?candidate.units.some(u=>u.media?.length):value.media?.length){
            await decodeMedia(restore?candidate.units:[value])
            if(!e.target.isConnected)return
          }
          if(restore){
            try{
              document.body.inert=true
              $('#warning').textContent=t('saving')
              await Vault.restore(candidate,warning,state)
              Links.forgetLive();state=candidate;warning('')
            }finally{
              document.body.inert=false
              if($('#warning').textContent===t('saving'))warning(Vault.rescue()?'memory':'')
            }
          }
          else{state=candidate;await save()}
          go(restore?'camp':'library')
          if(!restore)notify('reviewHint')
        }catch(error){e.target.disabled=false;issue(error)}
      }
      box.scrollIntoView({block:'nearest'})
    }catch(e){
      issue(e)
      if(!restore&&e.code==='batchMissing'){
        const only=document.createElement('button')
        only.textContent=t('batchPartial')
        only.onclick=()=>{partial=true;preview()}
        $('#preview').replaceChildren(only)
      }
    }
  }
}
function prompts(){
  main.innerHTML='<section>'+title('prompt')+'<p>'+t('promptHelp')+'</p><p class="muted">'+t('mLimits')+' '+t('mReview')+'</p>'+opts('mode',['lesson','bank','explain','source','rich','reviewMode'],'lesson')+
  '<details><summary>'+t('mFull')+'</summary><textarea id="promptText" rows="13" aria-label="'+t('prompt')+'"></textarea></details>'+row(btn('copy','copy','primary'),btn('import'),btn('library'))+'</section>'
  const box=$('#promptText')
  function update(){
    box.value=$('#mode').value==='reviewMode'?ReviewPrompts[lang]:Prompts[$('#mode').value+['','-en','-ja'][lang]]
  }
  $('#mode').onchange=update;update()
  $('[data-action=copy]').onclick=async()=>{try{await navigator.clipboard.writeText(box.value);notify('copied')}catch{box.closest('details').open=true;box.select();notify('manual')}}
}
const tutor={url:'',model:'',key:''}
function forget(){aiAbort?.abort();tutor.key='';tutor.url='';tutor.model='';if($('#key'))$('#key').value=''}
function assistant(){
  Radio.closeVideo()
  const q=arg||question()
  main.innerHTML='<section>'+title('ai')+'<p class="muted">'+t('localHelp')+'</p>'+
    '<label>'+t('ask')+'<textarea id="ask" rows="3" maxlength="3000"></textarea></label>'+
    (q?'<label><input type="checkbox" id="attach"> '+t('attach')+'</label>':'')+
    row(btn('localAsk','localAsk','primary'),btn('stopAsk','cancel'),btn(state.run?'battle':'camp','back'))+
    '<div id="reply" role="status" style="white-space:pre-wrap"></div><hr><h3>'+t('proxySettings')+'</h3><p class="muted">'+t('aiHelp')+'</p>'+
    ['endpoint','model','key'].map((id,i)=>'<label>'+t(id)+'<input type="'+(i===2?'password':'text')+'" id="'+id+'" spellcheck="false" autocomplete="off" maxlength="1024"></label>').join('')+
    row(btn('peek','preview'),btn('forgetAI','off'))+'<div id="body"></div></section>'
  const reply=$('#reply')
  $('[data-action=stopAsk]').onclick=()=>{aiAbort?.abort();reply.textContent=''}
  $('[data-action=localAsk]').onclick=async e=>{
    const msg=$('#ask').value.trim()
    if(!msg){$('#ask').focus();return}
    const include=q&&$('#attach').checked
    const prompt=include?[q.stem,...q.options,msg].join('\n'):msg
    aiAbort?.abort()
    const ctrl=aiAbort=new AbortController()
    e.target.disabled=true
    const paint=text=>{if(!ctrl.signal.aborted)reply.textContent=text}
    try{
      paint(t('wait'))
      paint(await LocalTutor.ask(prompt,lang,(v,n)=>paint(LocalTutor.status(lang,v,n)),paint,ctrl.signal))
    }catch{paint(t('localError'))}
    finally{e.target.disabled=false}
  }
  $('#endpoint').value=tutor.url;$('#model').value=tutor.model;$('#key').value=tutor.key
  $('[data-action=forgetAI]').onclick=()=>{forget();render()}
  $('[data-action=peek]').onclick=()=>{
    let url
    try{
      url=new URL($('#endpoint').value.trim())
      if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error()
    }catch{return notify('badAI')}
    const questionText=$('#ask').value.trim(),model=$('#model').value.trim(),key=$('#key').value.trim()
    if(!model||!key||!questionText||/[\r\n]/.test(key))return notify('badAI')
    const data={model,messages:[{role:'user',content:questionText}]}
    if(q&&$('#attach').checked)data.messages.push({role:'user',content:JSON.stringify({stem:q.stem,options:q.options})})
    const body=JSON.stringify(data,null,2)
    $('#body').innerHTML='<div class="paper"></div>'+btn('send','approve','primary')+btn('abort','cancel')
    $('#body .paper').textContent=url.href+'\n'+body
    $('[data-action=abort]').onclick=()=>{aiAbort?.abort();$('#body').replaceChildren();$('#reply').textContent=''}
    $('[data-action=send]').onclick=async e=>{
      e.target.disabled=true
      const target=$('#reply')
      Object.assign(tutor,{key,model,url:url.href})
      const ctrl=new AbortController();aiAbort=ctrl
      const timeout=setTimeout(()=>ctrl.abort(),25000)
      target.textContent=t('wait')
      try{
        const res=await fetch(url,{method:'POST',body,headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},signal:ctrl.signal,referrerPolicy:'no-referrer',credentials:'omit',redirect:'error',cache:'no-store'})
        if(!res.ok)throw Error()
        const text=(await res.json()).choices?.[0]?.message?.content
        if(typeof text!=='string'||!text.trim())throw Error()
        target.textContent=text.replaceAll(key,'•••').slice(0,12000)
      }catch{if(target.textContent===t('wait'))target.textContent=t('aiFail')}
      finally{clearTimeout(timeout)}
    }
  }
  for(const el of main.querySelectorAll('input,textarea'))el.oninput=()=>{
    if(el.id==='endpoint'){$('#key').value='';forget()}
    $('#body').replaceChildren();$('#reply').textContent='';aiAbort?.abort()
  }
}
function render(){
  if(!state)return
  window.onblur=null
  nav()
  const pages={adventure:Adventure.renderRealm,camp,library:()=>main.innerHTML=library(),learn:lesson,battle,style:wardrobe,ai:assistant,results,import:()=>ingest(false),restore:()=>ingest(true),prompt:prompts}
  pages[screen]()
  if(screen==='adventure')return
  if(screen!=='style')actor(state.hero)
  const banner=document.createElement('div')
  if(personal)banner.innerHTML=row(tag(t('demoMode')),btn('leave','leave','small'))
  if(state.run&&screen!=='battle')banner.innerHTML+=unit(state.run.unit)?row(btn('battle','resume','primary')):row(tag(t('offlineUnit')))
  banner.innerHTML+=Links.recovery(true)+Links.recovery(false)
  if(banner.children.length){banner.style.marginBottom='12px';main.prepend(banner)}
  if(document.documentElement.dataset.storage==='memory'&&!$('#warning').textContent)warning('memory')
}
document.addEventListener('click',e=>{
  const hit=e.target.closest('[data-action]')
  if(!hit||hit.disabled||!state)return
  const [name,a,b]=hit.dataset.action.split(':')
  if(['dir','localFile','bind','unlink','reconnect'].includes(name))return Links.command(name)
  if(name==='adventure'&&Links.needsFile()){notify('offlineUnit');return go('library')}
  if(name==='checkpoint'){
    if(!personal)Vault.checkpoint().then(v=>v?download(v):notify('noCopy')).catch(()=>notify('checkpointUnavailable'))
    return
  }
  if(name==='relink'){
    go('library');const picker=$('#reconnect')||$('[data-action=reconnect]')||$('[data-action=dir]')
    picker?.scrollIntoView({block:'center'});picker?.focus()
    if(picker?.dataset.action==='reconnect')picker.click()
    return
  }
  if(name==='discard'&&Links.missing(a==='quick').length){
    if(!confirm(t('discardConfirm')))return
    if(a==='quick')state.run=null
    else delete state.realm.qg_realm_run
    save();go('library');return
  }
  if(name==='music'){$('#tools')?.removeAttribute('open');return Radio.toggle()}
  if(name==='leave'){state=personal;personal=null;go();return}
  if(name==='demo'){
    if(!personal)personal=state
    state=Vault.fresh();const practice=Adventure.random();state.units=[practice];go('learn',practice.id);return
  }
  if(name==='rescue')return download(Vault.rescue())
  if(personal&&['backup','restore'].includes(name))return
  if(name==='backup'){download();return}
  if(name==='cancel')return go()
  if(name==='run'||name==='check'||name==='wrong'||name==='due')return launch(a,name==='run'?'all':name,b)
  if(name==='answer')return submit(a)
  if(name==='stop'&&confirm(t('confirmStop')))return finish()
  if(name==='next'){
    const r=state.run
    if(!r.choice)return
    if(!r.hp||r.index+1===r.queue.length)return finish()
    r.index++;if(!r.enemy)r.floor++;return begin()
  }
  if(name==='togglePad'){
    const r=state.run
    if(!r.mode){r.mode=true;save();render();$('#padPanel').scrollIntoView({block:'nearest'})}
    else $('#padPanel').hidden=!$('#padPanel').hidden
    return
  }
  if(['camp','adventure','library','study','learn','style','ai','battle','restore','import','prompt'].includes(name))go(name,a)
})
window.addEventListener('beforeunload',e=>{if(Vault.pending){e.preventDefault();e.returnValue=''}})
window.addEventListener('pagehide',forget)
addEventListener('DOMContentLoaded',async()=>{state=await Vault.open();await Links.init();Radio.init()
  if(location.search==='?demo=1'){
    personal=state;state=Vault.fresh();state.units=[Adventure.random()]
  }
  screen=location.hash==='#quick'||Vault.rescue()?'camp':'adventure'
  if(screen==='adventure'&&location.hash==='#library')arg={route:'library'}
  render()
  if(screen!=='adventure')finishBoot()})

// This bridge never exposes the API key to a frame. Proxy use is opt-in for this tab.
window.Tutor=(()=>{
  let mode='local'
  function clear(){mode='local';forget()}
  function set(provider,url,model,key){
    clear()
    if(provider!=='proxy')return
    const u=new URL(url.trim())
    if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!key.trim()||!model.trim()||/[\r\n]/.test(key))throw Error()
    Object.assign(tutor,{url:u.href,model:model.trim(),key:key.trim()})
    mode='proxy'
  }
  async function send(question,signal){
    if(mode!=='proxy'||!tutor.key)throw Error()
    const {url,model,key}=tutor
    const r=await fetch(url,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
      body:JSON.stringify({model,messages:[{role:'user',content:question}]}),signal:AbortSignal.any([signal,AbortSignal.timeout(45000)])})
    if(!r.ok)throw Error()
    const v=(await r.json()).choices?.[0]?.message?.content
    if(typeof v!=='string'||!v.trim())throw Error()
    return v.replaceAll(key,'••••').slice(0,12000)
  }
  const canSave=s=>!/<[/!a-z][^>]*>|javascript:|https?:\/\/|data:text|<[^>]+\son[a-z]+\s*=/i.test(s)
  return {set,clear,send,canSave,config:()=>({url:tutor.url,model:tutor.model}),get proxy(){return mode==='proxy'&&!!tutor.key},opened:()=>Radio.closeVideo()}
})()
window.addEventListener('pagehide',Adventure.flushInk)
document.addEventListener('visibilitychange',()=>{if(document.hidden)Adventure.flushInk()})

async function decodeMedia(units){
  for(const u of units)for(const m of u.media||[]){
    const blob=new Blob([Uint8Array.from(atob(m.base64),c=>c.charCodeAt(0))],{type:m.mime})
    try{
      if(m.mime.startsWith('image/')){
        const image=await createImageBitmap(blob)
        image.close()
      }else{
        const url=URL.createObjectURL(blob),audio=new Audio()
        try{
          await new Promise((resolve,reject)=>{
            const timer=setTimeout(reject,8000)
            audio.onloadedmetadata=()=>{clearTimeout(timer);Number.isFinite(audio.duration)&&audio.duration>0?resolve():reject()}
            audio.onerror=()=>{clearTimeout(timer);reject()}
            audio.preload='metadata';audio.src=url
          })
        }finally{audio.removeAttribute('src');URL.revokeObjectURL(url)}
      }
    }catch{D.fail('badMedia',m.id)}
  }
}
