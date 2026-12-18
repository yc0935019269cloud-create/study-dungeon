'use strict'
// Plain data bridge between the local library and the original battle modules.
const Realm=(()=>{
  const host=parent.Adventure
  const {units,session}=host.open(window)
  window.QB={meta:{id:'realm',title:'刷框架'},subjects:[],exams:[],questions:[],groups:{},patterns:{}}
  const raw=new Map()
  for(const unit of units){
    const subj='s-'+unit.id,exam='e-'+unit.id
    QB.subjects.push({id:subj,name:unit.title.replaceAll('<','＜').replaceAll('>','＞'),theme:unit.subject==='physics'?'sci':unit.subject==='math'?'math':'mix'})
    QB.exams.push({id:exam,name:unit.title.replaceAll('<','＜').replaceAll('>','＞'),subj,path:[unit.title],count:unit.questions.length})
    unit.questions.forEach((q,i)=>{
      const id=unit.id+'/'+q.id
      raw.set(id,q)
      QB.questions.push({id,exam,n:i+1,subj,stem:q.stem,imgs:[],type:'single',opts:4,key:q.answer,ans:q.answer,choices:q.options,
        ex:[...q.steps,...q.feedback.map((x,i)=>'ABCD'[i]+' · '+x),'▸ '+q.ref].join('\n'),calc:host.calc(unit,q)})
    })
  }
  const storage={getItem:k=>Object.hasOwn(session,k)?session[k]:null,
    setItem(k,v){session[k]=String(v);host.store(window,k,String(v))},
    removeItem(k){delete session[k];host.store(window,k,null)}}
  function exit(page,q){host.exit(page,q)}
  function review(id,ok){host.review(window,id,ok)}
  let active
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
    const s=r.s
    if(!s.ink||s.ink.id!==q.id)s.ink={id:q.id,n:0,debt:0}
    active={r,q,hud,end}
    if(q.calc&&!PAD.open)PAD.toggle()
    const indicator=document.createElement('button')
    indicator.className='px-btn small';indicator.textContent='📝 計算紙'
    indicator.onclick=()=>PAD.toggle()
    document.querySelector('#qpanel')?.prepend(indicator)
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
    r.save();refresh();hud()
  })
  function answerPaper(r,q,res,ev){
    const {s,p}=r,i=s.ink
    if(!res.ok||!i||i.id!==q.id||!i.n)return 0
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
  // Generate four loopable beds without copying any ambient recordings.
  function ambient(k){
    const n=16000*8,buf=new ArrayBuffer(44+2*n),d=new DataView(buf)
    for(const [at,x] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])for(let i=0;i<x.length;i++)d.setUint8(at+i,x.charCodeAt(i))
    for(const [at,v]of [[4,36+n*2],[16,16],[24,16000],[28,32000],[40,n*2]])d.setUint32(at,v,true)
    for(const [at,v]of [[20,1],[22,1],[32,2],[34,16]])d.setUint16(at,v,true)
    let h=0
    for(let i=0;i<n;i++){h=h*[.5,.97,.85,.91][k]+(Math.random()-.5)*1800;d.setInt16(44+i*2,h*(k===1?.5+.45*Math.sin(i/n*4*Math.PI):1)+(k===3&&Math.random()<.001?5500:0),true)}
    return URL.createObjectURL(new Blob([buf],{type:'audio/wav'}))
  }
  document.addEventListener('click',e=>{
    const id=e.target.closest('[data-askai]')?.dataset.askai
    if(raw.has(id))exit('ai',raw.get(id))
  })
  return {tile,ambient,exit,storage,review,bindPaper,releasePaper,answerPaper,refresh}
})()
window.dungeonAudio=(kind,v)=>VOL.set(kind,v)
const IMP={load:async()=>{},tileDesc:()=>'從本機匯入 v2 JSON',screen:()=>Realm.exit('import')}
const PROMPTS_UI={screen:()=>Realm.exit('prompt')}
const LEARN_UI={leave(){},tileDesc:()=>QB.exams.length+' 個單元',screen:()=>Realm.exit('library'),exportData:()=>null,
 starredTermCount:()=>Object.keys(Store.favorites.items).length,starredQids(mode){
  const keys=Object.keys(Store.favorites.items),ex=new Set(keys.map(id=>Store.Q[id]?.exam))
  return new Set(mode==='related'?QB.questions.filter(q=>ex.has(q.exam)).map(q=>q.id):keys)
 }}
const AI={open:()=>Realm.exit('ai')}
