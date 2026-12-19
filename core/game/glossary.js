// 教材只提供文字與已驗證的圖解。查圖限同一個教材單元。
const PICFIND=(()=>{
  const norm=s=>String(s||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase()
  function siteImages(pack,entry){
    const keys=new Set([entry.zh,entry.en,...(entry.match||[])].filter(Boolean).map(norm))
    const matches=(...names)=>names.some(n=>keys.has(norm(n)))
    const views=new Map()
    function add(img,x,y,title){
      if(!img||![x,y].every(v=>Number.isFinite(v)&&v>=0&&v<=100))return
      const key=JSON.stringify([img,x,y])
      if(!views.has(key))views.set(key,{img,x,y,title})
    }
    for(const lesson of pack.lessons)for(const step of lesson.steps){
      if(step.type==='diagram')for(const p of step.points){
        const names=p.name.match(/^([\u3400-\u9fff]+)\s*([a-zA-Z].*)$/)
        if(matches(p.name,p.zh,p.en,...(names?.slice(1)||[])))add(step.img,p.x,p.y,step.title)
      }
      if(step.type==='termlist')for(const g of step.groups)for(const item of g.items){
        if(matches(item.zh,item.en))for(const v of item.views)add(v.img,v.x,v.y,v.title)
      }
    }
    return [...views.values()]
  }
  function open(views,term){
    const m=U.modal({title:U.esc(term)})
    m.el.classList.add('wide')
    for(const v of views){
      const section=document.createElement('section')
      section.innerHTML='<h4 translate="no">'+U.esc(v.title)+'</h4><div class="dg-wrap"><img alt="'+U.esc(term)+'">'+
        '<span class="dg-pin on" style="left:'+v.x+'%;top:'+v.y+'%">◎</span></div>'
      section.querySelector('img').src=U.img(v.img)
      m.body.append(section)
    }
  }
  return {siteImages,open}
})()

const GLOSS=(()=>{
  const scope='[data-glossary]'
  const skip='button,a,input,textarea,select,code,pre,.gl,.dg-pin,.dg-list,.lc-opt,.lc-key,.lp-src,script,style,svg,math,[contenteditable]'
  const dictionaries=new Map(),entries=new WeakMap()
  let pop,current
  for(const p of LEARN_UI.packs)for(const l of p.lessons){
    const terms=l.glossary||p.glossary||window.LEARN?.glossary
    if(terms?.length)dictionaries.set(JSON.stringify([p.id,l.id]),{terms,pack:p})
  }
  function compile(dict){
    const map=new Map()
    for(const e of dict.terms)for(const word of [e.zh,e.en,...(e.match||[])]){
      if(word?.trim()&&!map.has(word.toLowerCase()))map.set(word.toLowerCase(),e)
    }
    const patterns=[...map.keys()].sort((a,b)=>b.length-a.length).map(word=>
      (/^[a-z0-9]/.test(word)?'(?<![a-z0-9])':'')+
      word.replace(/[.*+?^$#{}()|[\]\\]/g,'\\$&')+
      (/[a-z0-9]$/.test(word)?'(?![a-z0-9])':''))
    dict.map=map
    dict.regex=new RegExp(patterns.join('|'),'gi')
  }
  function scan(root){
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
    const nodes=[]
    while(walker.nextNode())nodes.push(walker.currentNode)
    for(const n of nodes){
      const el=n.parentElement,host=el?.closest(scope)
      const dict=dictionaries.get(host?.dataset.glossary)
      if(!dict||el.closest(skip)||!n.data.trim())continue
      if(!dict.map)compile(dict)
      if(!dict.map.size)continue
      let start=0
      const frag=document.createDocumentFragment()
      for(const hit of n.data.matchAll(dict.regex)){
        const entry=dict.map.get(hit[0].toLowerCase())
        if(!entry)continue
        const span=document.createElement('span')
        span.className='gl'
        span.tabIndex=0
        span.setAttribute('role','button')
        span.setAttribute('aria-haspopup','dialog')
        span.textContent=hit[0]
        entries.set(span,{entry,pack:dict.pack})
        frag.append(n.data.slice(start,hit.index),span)
        start=hit.index+hit[0].length
      }
      if(start)n.replaceWith(frag,n.data.slice(start))
    }
  }
  function close(){
    pop?.remove()
    current?.classList.remove('on')
    current=pop=null
  }
  function open(el){
    if(current===el)return close()
    close()
    const {entry:e,pack}=entries.get(el)
    const views=PICFIND.siteImages(pack,e)
    current=el
    el.classList.add('on')
    pop=document.createElement('div')
    pop.className='gl-pop'
    pop.setAttribute('role','dialog')
    pop.setAttribute('aria-label',e.zh)
    pop.innerHTML='<div class="gl-h"><b translate="no">'+U.esc(e.zh)+'</b>'+LEARN_UI.glossStar(e,el)+
      (e.en?'<span class="gl-en" translate="no">'+U.esc(e.en)+'</span><button class="gl-play" aria-label="播放發音">🔊</button>':'')+
      (views.length?'<button class="px-btn small gl-picture">🖼 看圖</button>':'')+'</div>'+
      '<div translate="no" class="gl-parts">'+e.parts.map(([part,meaning])=>
        '<div class="gl-part"><span class="gl-w">'+U.esc(part)+'</span><span>'+U.esc(meaning)+'</span></div>').join('')+'</div>'+
      '<div translate="no" class="gl-note">'+U.esc(e.note)+'</div>'+
      (e.rel?'<div translate="no" class="gl-rel">🔗 '+U.esc(e.rel)+'</div>':'')
    pop.querySelector('.gl-play')?.addEventListener('click',()=>LEARN_UI.speakLocal(e.en))
    pop.querySelector('.gl-picture')?.addEventListener('click',()=>{close();PICFIND.open(views,e.zh)})
    document.body.append(pop)
    const rect=el.getBoundingClientRect(),w=Math.min(340,innerWidth-16)
    pop.style.width=w+'px'
    pop.style.left=U.clamp(rect.left+(rect.width-w)/2,8,innerWidth-w-8)+'px'
    const h=pop.offsetHeight
    const top=rect.bottom+h+16>innerHeight&&rect.top>=h+16?rect.top-h-8:rect.bottom+8
    pop.style.top=U.clamp(top,8,innerHeight-h-8)+'px'
  }
  if(dictionaries.size){
    document.addEventListener('click',event=>{
      const term=event.target.closest?.('.gl')
      if(entries.has(term)){event.preventDefault();event.stopPropagation();open(term)}
      else if(!pop?.contains(event.target))close()
    },true)
    document.addEventListener('keydown',event=>{
      if(pop&&event.key==='Escape'){close();event.stopImmediatePropagation();return}
      if(entries.has(event.target)&&['Enter',' '].includes(event.key)){
        event.preventDefault();event.stopImmediatePropagation();open(event.target)
      }
    },true)
    addEventListener('scroll',e=>{if(pop&&!pop.contains(e.target))close()},true)
    addEventListener('resize',close)
    const observer=new MutationObserver(records=>{
      if(current&&!current.isConnected)close()
      const roots=new Set()
      for(const {target,addedNodes} of records){
        if(!addedNodes.length)continue
        if(target.closest?.(scope))roots.add(target)
        else for(const n of addedNodes){
          if(n.matches?.(scope))roots.add(n)
          else n.querySelectorAll?.(scope).forEach(el=>roots.add(el))
        }
      }
      observer.disconnect()
      for(const root of roots)if(root.isConnected)scan(root)
      observe()
    })
    const observe=()=>observer.observe(document.body,{childList:true,subtree:true})
    scan(document.body)
    observe()
  }
  return {scan,close,open,speak:LEARN_UI.speakLocal}
})()
