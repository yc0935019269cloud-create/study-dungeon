'use strict'
// 每次發布改這個版本號。頁面會拿網站上的同一個檔案來比對。
const Release='3.8.0'
// 只向放遊戲的網站讀取 web/version.js，不帶任何學習資料。離線或雙擊開啟時不檢查。
window.Version=(()=>{
  const web=/^https?:$/.test(location.protocol),mark='dng2.reloadedFor'
  const words={
    found:['有新版 v{0}（目前 v{1}）','Version {0} is available (now {1})','新しいバージョン v{0} があります（現在 v{1}）'],
    note:['更新會重新載入頁面，進度會保留','Updating reloads the page. Your progress is kept.','更新するとページを再読み込みします。進捗は残ります。'],
    go:['更新','Update','更新'],later:['稍後再說','Later','あとで']
  }
  let last=-Infinity,busy=null,latest=Release,dismissed='',bar=null
  const say=k=>words[k][lang]||words[k][0]
  const newer=(a,b)=>{
    const x=a.split('.').map(Number),y=b.split('.').map(Number)
    for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i]
    return false
  }
  async function update(){
    try{sessionStorage.setItem(mark,latest)}catch{}
    try{Adventure.flushInk();await Vault.flush()}catch{}
    // 腳本網址沒有版本參數，先逐一換掉快取裡的舊檔，再重新載入。
    const docs=[document,document.querySelector('#adventure')?.contentDocument].filter(Boolean)
    const list=docs.flatMap(d=>[...d.querySelectorAll('script[src],link[rel=stylesheet]')].map(e=>e.src||e.href))
    list.push(...['cards.js','cards-ask.js','a2ui.js','a2ui.css'].map(n=>new URL('core/game/'+n,location.href).href),location.href.split('#')[0])
    await Promise.allSettled([...new Set(list)].map(u=>fetch(u,{cache:'reload'}).then(r=>r.arrayBuffer())))
    location.reload()
  }
  function close(){bar?.remove();bar=null}
  function show(){
    if(dismissed===latest)return
    close()
    bar=document.createElement('div');bar.id='updateBar';bar.setAttribute('role','status')
    const text=document.createElement('span'),note=document.createElement('small'),go=document.createElement('button'),no=document.createElement('button')
    text.textContent=say('found').replace('{0}',latest).replace('{1}',Release)
    note.textContent=say('note');text.append(document.createElement('br'),note)
    go.className='primary small';go.textContent=say('go');go.onclick=()=>{go.disabled=true;update()}
    no.className='small';no.textContent='✕';no.setAttribute('aria-label',say('later'));no.onclick=()=>{dismissed=latest;close()}
    bar.append(text,go,no);document.body.append(bar)
  }
  // 60 秒內不重複問。還沒碰過畫面才會自動換新，其餘只提示。
  function check(){
    if(!web)return Promise.resolve(Release)
    if(busy)return busy
    if(performance.now()-last<60000)return Promise.resolve(latest)
    last=performance.now()
    return busy=fetch('web/version.js',{cache:'no-store',credentials:'omit'}).then(r=>r.ok?r.text():'').then(text=>{
      const v=text.match(/const Release='(\d+\.\d+\.\d+)'/)?.[1]
      if(!v||!newer(v,Release))return Release
      latest=v
      let tried=v
      try{tried=sessionStorage.getItem(mark)}catch{}
      if(navigator.userActivation?.hasBeenActive===false&&performance.now()<15000&&tried!==v)update()
      else show()
      return v
    }).catch(()=>{last=-Infinity;return Release}).finally(()=>{busy=null})
  }
  if(web){
    if(document.readyState==='complete')check();else addEventListener('load',()=>check(),{once:true})
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
    addEventListener('pageshow',e=>{if(e.persisted)check()})
  }
  return {current:Release,check,relang(){if(bar)show()}}
})()
