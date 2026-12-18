// 同步起手沒有計時器或待播佇列。長招只使用一個播放槽。
(() => {
  const style = document.createElement('style')
  style.textContent = `
    body:has(#stage,#lbStage) #padPanel.pad {
      position:fixed;left:auto!important;right:8px!important;top:auto!important;bottom:6px!important;
      width:min(560px,calc(100vw - 16px))!important;
      height:min(480px,43dvh)!important;max-height:min(480px,43dvh)!important;min-height:0!important;
    }
    body:has(#stage,#lbStage) #padPanel .pad-paper{min-height:0}
    body:has(#stage,#lbStage) #padPanel .pad-head{cursor:default}
    body:has(#stage,#lbStage) #padPanel .win-grip{display:none}
    body:has(#stage,#lbStage):has(#padPanel:not([hidden])) #screen{padding-bottom:45dvh}
    @media(max-height:720px){
      body:has(#padPanel:not([hidden])) :is(#stage,#lbStage){zoom:.76}
      body:has(#stage,#lbStage) #padPanel .pad-tools{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;flex-shrink:0}
      #padPanel .pad-tools button{flex-shrink:0;height:27px}
      #padPanel .pad-head{padding:0}
      #padPanel .pad-foot{font-size:11px;white-space:nowrap;overflow:hidden}
    }
    @media(max-height:540px){
      body:has(#padPanel:not([hidden])) :is(#stage,#lbStage){zoom:.49}
      body:has(#padPanel:not([hidden])) #topbar{zoom:.8}
      body:has(#stage,#lbStage) #padPanel.pad{padding:2px 6px}
    }
  `
  document.head.append(style)
  const weapon = {
    knight: ['⚔',0,'#fff4ac'], mage: ['✦',1,'#bb88ff'], ranger: ['➶',2,'#adffa5'],
    cleric: ['✚',3,'#ffe99a'], berserker: ['🪓',2,'#ff9569'], assassin: ['🗡',1,'#baafff'],
    monk: ['✊',0,'#ffd063'], bard: ['♫',3,'#a1edff']
  }
  const slots = new WeakMap()
  function restart(el, frames, duration) {
    let anim = slots.get(el)
    if (!anim) {
      anim = el.animate(frames, {duration, easing:'ease-out'})
      slots.set(el, anim)
    } else {
      anim.currentTime = 0
      anim.play()
    }
  }
  function start(hero,enemy,cls) {
    const [symbol,variant,color] = weapon[cls] || weapon.knight
    if(hero.querySelector('.hero-sprite canvas'))HeroAnim.inkStart(hero,variant)
    else {
      // 經典造型沒有圖集，改用同一個身體和主手武器重啟職業動作。
      const body=hero.querySelector('.hero-body,.sp')
      const hand=hero.querySelector('.weapon.main')
      const angle=[-18,15,-26,24][variant]
      if(body)restart(body,[{rotate:angle+'deg',scale:'1.04'},{rotate:-angle/2+'deg',offset:.5},{rotate:'0deg',scale:'1'}],185)
      if(hand)restart(hand,[{rotate:'-65deg'},{rotate:'48deg',offset:.5},{rotate:'0deg'}],185)
    }
    let trail=hero.querySelector('.ink-weapon')
    if (!trail) {
      trail=document.createElement('span')
      trail.className='ink-weapon'
      trail.setAttribute('aria-hidden','true')
      trail.style.cssText='position:absolute;left:78%;top:34%;font: bold 30px/1 sans-serif;pointer-events:none;opacity:0;z-index:4;text-shadow:0 0 6px currentColor'
      hero.append(trail)
    }
    if(trail.dataset.job!==cls){trail.dataset.job=cls;trail.textContent=symbol;trail.style.color=color}
    restart(trail,[{transform:'translate(-6px,8px) rotate(-35deg)',opacity:1},
      {transform:'translate(26px,-12px) rotate(8deg)',opacity:1,offset:.55},
      {transform:'translate(55px,3px) rotate(45deg)',opacity:0}],180)
    restart(hero,[{translate:'3px 0'},{translate:'10px -3px',offset:.35},{translate:'0'}],165)
    restart(enemy,[{filter:'brightness(1.8)',translate:'3px 0'},{filter:'brightness(1)',translate:'0'}],145)
    hero.dispatchEvent(new CustomEvent('inkstart',{bubbles:true,detail:{cls,variant}}))
  }
  let flight=false,next=0
  document.addEventListener('inkstroke',()=>{
    if(document.hidden||!PAD.open||document.querySelector('#modalRoot .modal-bg'))return
    const battle=document.getElementById('stage'),run=window.CUR
    if(battle?(!run||run.s.phase!=='battle'||!run.s.curQ||!run.p.hp||document.querySelector('#qpanel .next-btn')):!document.getElementById('lbStage'))return
    const hero=document.getElementById(battle?'eHero':'lbHeroBody')
    const enemy=document.getElementById(battle?'eMon':'lbMonBody')
    if(!hero||!enemy)return
    const cls=battle?run.s.cls:Store.profile.activeClass
    start(hero,enemy,cls)
    const now=performance.now()
    if(flight||now<next)return
    next=now+720
    flight=true
    FX.impact('hit',{buzz:false})
    FX.attack(cls,{ink:true}).finally(()=>{flight=false})
  })
})()
