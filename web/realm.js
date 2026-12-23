'use strict'
// Plain data bridge between the local library and the original battle modules.
const Realm=(()=>{
  const host=parent.Adventure
  const classic=host.classic
  document.documentElement.classList.toggle('classic',classic)
  const {units,session}=host.open(window)
  window.QB={meta:{id:'realm',title:'刷題地牢'},subjects:[],exams:[],questions:[],groups:{},patterns:{},books:[]}
  const files=new Map()
  function media(key){
    const f=files.get(key)
    if(!f)return null
    if(!f.url){
      const bytes=Uint8Array.from(atob(f.base64),c=>c.charCodeAt(0))
      f.url=URL.createObjectURL(new Blob([bytes],{type:f.mime}))
    }
    return f.url
  }
  function page(u,s){
    const ref=k=>u.id+'/'+k
    // The explanation stays folded under a pair card.
    if(s.type==='match')return {type:'card',title:s.title,body:s.body,img:s.img&&ref(s.img),focus:{pairs:s.pairs,memory:s.memory,trap:s.trap}}
    if(s.type==='diagram')return {...s,img:ref(s.img),mode:s.mode||'explore'}
    if(s.type==='termlist')for(const g of s.groups)for(const x of g.items)for(const v of x.views)v.img=ref(v.img)
    if(s.type==='letters')for(const g of s.groups)for(const x of g.items)x.say=[{t:x.ch,label:x.name}]
    if(s.qids)return {...s,qids:s.qids.map(ref)}
    return s
  }
  for(const unit of units){
    const subj='s-'+unit.id,exam='e-'+unit.id
    QB.subjects.push({id:subj,name:unit.title.replaceAll('<','＜').replaceAll('>','＞'),theme:unit.subject==='physics'?'sci':unit.subject==='math'?'math':'mix'})
    QB.exams.push({id:exam,name:unit.title.replaceAll('<','＜').replaceAll('>','＞'),subj,path:[unit.title],count:unit.questions.length})
    for(const m of unit.media||[])files.set(unit.id+'/'+m.id,m)
    unit.questions.forEach((q,i)=>{
      const id=unit.id+'/'+q.id
      const type=q.type==='tf'?'single':q.type||'single'
      QB.questions.push({id,exam,n:i+1,subj,stem:q.stem,imgs:(q.images||[]).map(k=>unit.id+'/'+k),
        audio:q.audio?unit.id+'/'+q.audio:null,type,tf:q.type==='tf',opts:q.options.length,
        key:q.fullCredit?'ABCDEFGH'.slice(0,q.options.length):q.answer,
        ans:q.fullCredit?'一律給分':q.acceptedKeys?q.acceptedKeys.join('、')+' 均給分':q.answer,
        fullCredit:q.fullCredit,acceptedKeys:q.acceptedKeys,choices:q.options,accept:q.accept,
        ex:[...q.steps,...q.feedback.map((x,i)=>'ABCDEFGH'[i]+' · '+x),'▸ '+q.ref].join('\n'),calc:host.calc(unit,q)})
    })
    // Virtual books only point at existing questions. Units sharing a book name share the shelf.
    for(const b of unit.books||[]){
      const id='b:'+b.name
      let book=QB.books.find(x=>x.id===id)
      if(!book)QB.books.push(book={id,name:b.name,qids:[]})
      book.qids.push(...b.qids.map(k=>unit.id+'/'+k))
    }
  }
  let penWrite=false
  const storage={getItem:k=>Object.hasOwn(session,k)?session[k]:null,
    setItem(k,v){session[k]=String(v);host.store(window,k,String(v),penWrite)},
    removeItem(k){delete session[k];host.store(window,k,null)}}
  function exit(page,q){host.exit(page,q)}
  function review(id,ok){host.review(window,id,ok)}
  let active,hudFrame=0
  function releasePaper(){
    active=null
    if(typeof PAD!=='undefined'&&PAD.open)PAD.toggle()
  }
  function power(r){
    const {p,s}=r
    return Math.max(1,Math.round(Math.max(1,p.atk-(s.bf.curse||0))*p.atkMul*(s.bf.elixir?1.5:1)*(1+(s.bf.rage||0))*(1+(p.fury||0)*Math.floor((1-p.hp/p.maxHp)*10))*100))/100
  }
  function subtract(mon,damage){mon.hp=Math.max(0,Math.round((mon.hp-damage)*5000)/5000)}
  function bindPaper(r,q,hud,end){
    if(classic)return
    const s=r.s
    if(!s.ink||s.ink.id!==q.id)s.ink={id:q.id,n:0,debt:0}
    active={r,q,hud,end}
    if(q.calc&&!PAD.open)PAD.toggle()
    const indicator=document.createElement('button')
    indicator.className='px-btn small ink-toggle';indicator.textContent='📝 計算紙'
    indicator.onclick=()=>PAD.toggle()
    const meta=document.querySelector('#qpanel .qmeta')
    if(meta)meta.insertBefore(indicator,meta.querySelector('.fav-controls'))
    refresh()
  }
  function refresh(){
    const msg=document.querySelector('.pad-foot')
    if(!active||!msg)return
    const {r}=active,i=r.s.ink
    msg.textContent=i.n+' 筆 · 每筆 '+Number((power(r)/50).toFixed(4))+' · '+(50-i.n%50)+' 筆後反擊 · 答對補 '+i.debt+' HP'
  }
  document.addEventListener('inkstroke',()=>{
    if(!active||!document.querySelector('#qpanel')||!PAD.open)return
    const {r,q,hud,end}=active,{s,p}=r,i=s.ink
    if(!i||s.phase!=='battle'||i.id!==s.curQ||!p.hp)return
    subtract(s.mon,power(r)/50);i.n++
    if(i.n%50===0){
      let hit=Math.max(1,Math.round(r.monAtk()*p.hurtMul)-Math.max(0,p.def-(s.bf.rot||0)))
      const shield=Math.min(s.shield,hit)
      s.shield-=shield;hit=Math.min(p.hp,hit-shield)
      p.hp-=hit;i.debt+=hit;SFX.play('wrong');U.toast('反擊 −'+hit+' HP')
      if(p.hp<=0){
        if(p.revive>0){p.revive--;p.hp=r.has('phoenixheart')?p.maxHp:Math.round(p.maxHp*.5)}
        else if(r.useItemRaw('feather'))p.hp=Math.round(p.maxHp*.4)
        else{s.phase='dead';r.save();releasePaper();return end()}
      }
    }
    penWrite=true;try{r.save()}finally{penWrite=false}
    // 密集筆畫仍逐筆入帳，畫面只在下一個顯示畫格更新一次。
    if(!hudFrame)hudFrame=requestAnimationFrame(()=>{
      hudFrame=0
      if(active?.r===r && active.q===q){refresh();hud()}
    })
  })
  function answerPaper(r,q,res,ev){
    const {s,p}=r,i=s.ink
    if(classic||!res.ok||!i||i.id!==q.id||!i.n)return 0
    const atk=power(r)
    subtract(s.mon,atk)
    const refund=r.heal(i.debt)
    if(refund)ev.push({t:'heal',v:refund})
    return atk
  }
  const cache=new Map()
  function tile(id){
    if(cache.has(id))return cache.get(id)
    const item={7:'acad_board',29:'arc_candle',32:'acad_trophy',62:'acad_scroll',63:'acad_books',65:'acad_ink',66:'arc_lectern',74:'arc_crystal',86:'cabin_barrel',89:'cabin_crate',90:'cabin_crate',91:'arc_rune',92:'arc_portal',102:'arc_orb',115:'acad_hourglass',129:'arc_potion',130:'arc_lectern'}[id]
    if(item)return 'assets/decor/items/'+item+'.png'
    const c=document.createElement('canvas'),g=c.getContext('2d')
    c.width=c.height=16
    let seed=Array.from(String(id)).reduce((n,x)=>n*31+x.charCodeAt(0),7)>>>0
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    const hue=seed%360
    const code=parseInt(String(id).replace('sk:',''),10)
    if([84,85,87,88,96,97,98,99,100].includes(code)||String(id).startsWith('sk:')){
      const palette={'#':'#1a112c',s:'#ffce9b',h:'hsl('+hue+' 55% 33%)',g:'#f9cd6c',a:'hsl('+hue+' 70% 62%)',w:'#fff5e4'}
      const body=['.....######.....','....#haaaah#....','...#haawaagh#...','...#hhahhhha#...','...#hssssssh#...','...#hs#ss#sh#...','...#hssssssh#...','....#gggggg#....','...#aahwwhaa#...','..#aaahwwhaaa#..','..#ss#hgggh#ss#.','..###haaaaah###.','....#ahhhha#....','....###..###....','...#hh#..#hh#...','...####..####...']
      body.forEach((line,y)=>[...line].forEach((key,x)=>{if(key!=='.'){g.fillStyle=palette[key];g.fillRect(x,y,1,1)}}))
    }else if(typeof id==='number'&&id<60){
      g.fillStyle='hsl('+hue+' 14% 25%)';g.fillRect(0,0,16,16)
      for(let y=0;y<16;y+=4)for(let x=y%8?-4:0;x<16;x+=8){g.fillStyle='hsl('+hue+' 18% '+(32+rnd()*13)+'%)';g.fillRect(x,y,7,3)}
    }else{
      for(let y=0;y<8;y++)for(let x=0;x<4;x++){
        if((x<2||y<2||y===7)&&rnd()<.46)continue
        g.fillStyle='hsl('+hue+' 63% '+(35+Math.floor(rnd()*4)*11)+'%)'
        g.fillRect(x*2,y*2,2,2);g.fillRect(14-x*2,y*2,2,2)
      }
      for(const x of [4,10]){g.fillStyle='#241233';g.fillRect(x-1,5,4,5);g.fillStyle='#fff';g.fillRect(x,6,2,2)}
    }
    const url=c.toDataURL();cache.set(id,url);return url
  }
  // Only host-created demos may skip the gate. No field from imported JSON is trusted.
  const interactivePages=new WeakMap()
  const preference='dng2.lessonExecution.v1'
  function execution(){
    try{
      const saved=JSON.parse(localStorage.getItem(preference))
      if(saved?.enabled===true&&Array.isArray(saved.pages))
        return {enabled:true,pages:saved.pages.filter(k=>typeof k==='string'&&/^[0-9a-f]{64}$/.test(k)).slice(-256)}
    }catch{}
    return {enabled:false,pages:[]}
  }
  function setExecution(enabled,key){
    try{
      if(!enabled)localStorage.removeItem(preference)
      else {
        const pages=execution().pages.filter(id=>id!==key)
        if(key)pages.push(key)
        localStorage.setItem(preference,JSON.stringify({enabled:true,pages:pages.slice(-256)}))
      }
      return true
    }catch{return false}
  }
  async function pageKey(step){
    const scope=interactivePages.get(step)
    if(!scope||!window.crypto?.subtle)return null
    try{
      const bytes=new TextEncoder().encode(JSON.stringify([scope,step]))
      const hash=await crypto.subtle.digest('SHA-256',bytes)
      return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
    }catch{return null}
  }
  function teachingSteps(u,l,index){
    const pages=(l.pages||[]).map(s=>page(u,s))
    pages.forEach((s,i)=>{
      if(s.type==='interactive'&&s.html)interactivePages.set(s,[u.id,index,l.goal,i])
    })
    const example={type:'example',title:'範例',problem:l.example[0],steps:l.example.slice(1)}
    // A full concept lesson demonstrates the method before its first exercise.
    if(pages.length===2&&pages[0].type==='interactive'&&pages[1].type==='trial')
      return [pages[0],example,pages[1]]
    return [...pages,example]
  }
  window.LEARN={packs:units.filter(u=>u.lessons.length).map(u=>({
    id:u.id,subject:'s-'+u.id,title:u.title,banks:['e-'+u.id],path:[u.title],level:2,
    lessons:u.lessons.map((l,i)=>({id:'l'+(i+1),title:l.goal,goals:[l.goal],glossary:l.glossary,steps:[
      {type:'intro',title:l.goal,body:l.intuition},
      {type:'card',title:l.goal,body:l.principle,tip:l.trap},
      ...teachingSteps(u,l,i),
      {type:'practice',qids:[u.id+'/'+l.check]},
      {type:'recap',points:[l.principle,l.trap],flash:[{id:u.id+'-review-'+(i+1),front:l.goal,back:l.principle}]}
    ]}))
  }))}
  return {classic,media,tile,execution,setExecution,pageKey,official:host.demo,exit,storage,review,bindPaper,releasePaper,answerPaper,refresh}
})()
window.dungeonAudio=(kind,v)=>kind==='music'?BGM.hold(v===0):VOL.set(kind,v)
const IMP={load:async()=>{},tileDesc:()=>'新增、管理你的教材',screen:()=>Realm.exit('import')}
const PROMPTS_UI={screen:()=>Realm.exit('prompt')}
window.hideTutor=()=>{AI.toggle(false);const key=document.getElementById('key');if(key)key.value=''}

window.startImported=(id,ids)=>{
  const start=()=>{
    if(!ids)return App.go('learn',{pack:id})
    const next=()=>{if(ids.length)QV.practiceModal(Store.Q[id+'/'+ids.shift()],next)}
    next()
  }
  if(Store.profile.starterPicked)start()
  else document.querySelector('.modal .gold')?.addEventListener('click',()=>setTimeout(start,300),{once:true})
}

window.bookLock=()=>U.lockPageScroll()
window.bookConfirm=(title,text)=>U.confirm(U.esc(title),U.esc(text))
window.bookIcon=(id,size)=>SP.icon(id,size)
window.bookToast=text=>U.toast(text)
window.bookStart=(route,id)=>{
  function start(){
    if(route==='settings')return App.go('settings')
    if(route==='learn')return App.go('learn',{first:id})
    Screens.startRun({mode:'free',title:'自由遠征',count:20,...(parent.Adventure.trial?{ordered:true}:{}),status:'all',pref:'smart',
      subjects:['s-'+id],exams:['e-'+id],types:['single','multi','fill','open']})
  }
  if(Store.profile.starterPicked)start()
  else document.querySelector('.modal .gold')?.addEventListener('click',()=>setTimeout(start,0),{once:true})
}

// A practice boss takes one hit per solved question. No random perks, paper
// damage or defeat can shorten the three turns. QV handles normal grading.
window.playTrial=(run,updateHud,playEvents)=>{
  const s=run.s, panel=U.$('#qpanel'), side=U.$('.battle .side')
  const topics=['平均加速度','最高點的加速度','速率與動能']
  const last=()=>s.qi===s.total-1
  let controls,answer
  s.mon.maxHp=s.mon.hp=10*s.total
  s.mon.atk=0
  panel.classList.add('trial-quiz')
  U.$('#topTitle').textContent='先玩三題'
  U.$('#skills').hidden=true
  side.innerHTML='<section class="panel"><h3>高中物理</h3><div id="trialTopics"></div><button class="px-btn small mt" id="trialExit">結束試玩</button></section>'
  U.$('#trialExit').onclick=()=>Realm.exit('demo')
  function progress(){
    U.$('#trialTopics').innerHTML=topics.map((title,i)=>
      '<div class="'+(i<s.stats.correct?'green-t':i===s.qi?'gold-t':'dim')+'">'+(i<s.stats.correct?'✓':i+1)+'　'+title+'</div>').join('')
    const tag=U.$('.floor-tag')
    tag.setAttribute('translate','no')
    tag.textContent=(s.qi+1)+' / '+s.total
    updateHud()
    U.$('#mAtk').textContent=''
  }
  function result(){
    const next=panel.querySelector('.next-btn')
    next.textContent=!answer.ok?'再試一次':last()?'＋ 新增教材':'下一題 ▶'
    if(last()&&answer.ok){
      panel.querySelector('.verdict').textContent='✓ 三題過關！'
      next.id='trialCreate'
    }
  }
  function draw(){
    controls?.destroy()
    answer=null
    const q=Store.Q[run.currentQ()]
    controls=QV.render(panel,q,{
      onAnswer(res){
        answer=res
        s.stats.answered++
        SFX.play(res.ok?'correct':'wrong')
        if(res.ok){
          s.stats.correct++
          s.mon.hp-=10
          playEvents([{t:'hit',dmg:10}])
        }
        progress()
        result()
        const row=panel.querySelector('.result-box')
        if(row.querySelector('.next-btn').getBoundingClientRect().bottom>innerHeight)
          row.scrollIntoView({block:'start'})
      },
      onNext(res){
        if(res.ok&&last())return Realm.exit('create')
        if(res.ok)run.skipQuestion()
        draw()
      }
    })
    progress()
    window.scrollTo(0,0)
  }
  window.refreshTrial=unit=>{
    for(const [i,item] of unit.questions.entries()){
      const q=Store.Q[s.queue[i]]
      Store.EX[q.exam].name=unit.title
      q.stem=item.stem;q.choices=item.options
      q.ex=[...item.steps,...item.feedback.map((v,j)=>'ABCD'[j]+' · '+v),'▸ '+item.ref].join('\n')
    }
    const q=Store.Q[s.queue[s.qi]]
    panel.querySelector('.qmeta .tag').textContent=unit.title
    panel.querySelector('.qtext').innerHTML=U.md(q.stem)
    panel.querySelectorAll('.opt span').forEach((el,i)=>el.textContent=q.choices[i])
    if(answer){
      panel.querySelector('.explain').outerHTML=QV.explainHTML(q)
      result()
    }
    progress()
  }
  draw()
}
