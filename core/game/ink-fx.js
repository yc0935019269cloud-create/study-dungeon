// 落筆只負責演出。傷害、反擊與冷卻一律由戰鬥規則計算。
(() => {
  const cadence = 720
  let flight = false, next = 0, frame = 0
  const pulses = new WeakMap()
  function pulse(target, frames) {
    if (!target.animate) return
    let animation = pulses.get(target)
    if (!animation) {
      animation = target.animate(frames, { duration: 145, easing: 'ease-out' })
      pulses.set(target, animation)
    } else {
      animation.currentTime = 0
      animation.play()
    }
  }
  function current() {
    if (document.hidden || !PAD.open || document.querySelector('#modalRoot .modal-bg')) return
    const run = window.CUR
    const stage = document.getElementById('stage')
    if (stage) {
      if (!run || run.s.phase !== 'battle' || !run.s.curQ || !run.p.hp || document.querySelector('#qpanel .next-btn')) return
      return [stage, 'eHero', 'eMon', run.s.cls]
    }
    const lesson = document.getElementById('lbStage')
    if (lesson) return [lesson, 'lbHeroBody', 'lbMonBody', Store.profile.activeClass]
  }
  document.addEventListener('inkstroke', () => {
    const target = current()
    if (!target || frame) return
    const [stage, heroId, enemyId, cls] = target
    frame = requestAnimationFrame(now => {
      frame = 0
      if (!stage.isConnected || current()?.[0] !== stage) return
      const hero = document.getElementById(heroId), enemy = document.getElementById(enemyId)
      if (!hero || !enemy || !stage.getClientRects().length) return
      // 同一畫格最多一次，重用兩個動畫，不建立連續的浮字或待播佇列。
      pulse(hero, [{translate:'0'}, {translate:'6px -2px',offset:0.26}, {translate:'0'}])
      pulse(enemy, [{filter:'brightness(1.75)',translate:'3px 0'}, {filter:'brightness(1)',translate:'0'}])
      if (flight || now < next) return
      next = now + cadence
      flight = true
      FX.impact('hit', {buzz:false})
      // 直接呼叫職業的招式、武器、角色圖集與合成音效，不呼叫 Run.resolve。
      FX.attack(cls).finally(() => { flight = false })
    })
  })
})()
