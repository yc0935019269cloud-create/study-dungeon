// 收訊時先核對目前播放器與來源，通過後才能讀取指令。
function acceptsPlayerMessage(event, player, url) {
  return !!player?.contentWindow && event.source===player.contentWindow &&
    !!url && url.origin!=='null' && event.origin===url.origin
}
const Radio=(()=>{
  'use strict'
  let ctx,audio,timer,frame,watchdog,playing=false,message='',source='synth',folded=false
  let volume=read('volume')===''?24:Number(read('volume')),fxVol=read('fx')===''?32:Number(read('fx'))
  let loop=read('loop')!=='0',shuffle=read('shuffle')==='1',url=read('youtube'),target=null
  const panel=$('#radio'),box=$('#controls'),video=$('#video')
  const settings=()=>({volume,loop,shuffle})
  function wake(){
    if(!ctx)ctx=new AudioContext()
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }
  function note(hz,len,vol,type='square'){
    if(!vol)return
    wake()
    const osc=ctx.createOscillator(),g=ctx.createGain()
    osc.type=type;osc.frequency.value=hz;g.gain.value=vol*.00075
    g.gain.exponentialRampToValueAtTime(.00001,ctx.currentTime+len)
    osc.connect(g).connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+len)
  }
  function fx(good){note(good?660:130,.13,fxVol);setTimeout(()=>note(good?880:93,.19,fxVol),100)}
  function parseURL(raw){
    let u
    try{u=new URL(raw.trim())}catch{return null}
    if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port)return null
    const h=u.hostname,path=u.pathname.split('/').filter(Boolean)
    if(!['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(h))return null
    const list=u.searchParams.get('list')
    if(list&&/^[a-zA-Z0-9_-]{10,100}$/.test(list))return {list}
    const id=h==='youtu.be'?path[0]:['shorts','embed','live'].includes(path[0])?path[1]:path[0]==='watch'?u.searchParams.get('v'):null
    return id&&/^[a-zA-Z0-9_-]{11}$/.test(id)?{id}:null
  }
  function playerUrl(){
    const u=new URL('web/youtube.html',location.href)
    if(u.hostname==='127.0.0.1')u.hostname='localhost'
    else if(u.hostname==='localhost')u.hostname='127.0.0.1'
    else {
      if(!Hosting.player||Hosting.app!==location.origin||location.protocol!=='https:')return null
      const remote=new URL(Hosting.player)
      if(remote.origin===location.origin||remote.protocol!=='https:'||remote.username||remote.password)return null
      remote.hash=encodeURIComponent(location.origin)
      return remote
    }
    u.hash=encodeURIComponent(location.origin)
    return u
  }
  function post(kind,value){frame?.contentWindow?.postMessage({kind,value},playerUrl().origin)}
  function label(){
    if($('#play'))$('#play').textContent=t(playing?'pause':'play')
    if($('#musicStatus'))$('#musicStatus').textContent=message?t(message):''
  }
  function stop(){
    clearInterval(timer);clearTimeout(watchdog)
    if(audio){audio.onended=audio.onerror=null;audio.pause();audio=null}
    frame?.remove();frame=null;Adventure.resume();playing=false;target=null;folded=false;box.hidden=false
    label()
  }
  function chips(){
    let beat=0
    const melody=[392,494,587,494,330,392,494,587,294,370,440,370,262,330,392,330]
    clearInterval(timer)
    function step(){
      note(melody[beat%melody.length],.32,volume*.7,'triangle')
      if(beat%4===0)note(melody[beat%16]/2,.7,volume*.33)
      if(++beat===64&&!loop){clearInterval(timer);playing=false;label()}
    }
    step();timer=setInterval(step,320)
  }
  function fallback(reason){
    stop();Adventure.silence();message=reason;source='synth';playing=true;chips();render()
    notify(reason)
  }
  function start(){
    message='';wake();Adventure.silence();document.querySelector('#adventure')?.contentWindow?.hideTutor?.()
    if(frame){post('play');return}
    if(source==='yt'){
      target=parseURL(url)
      if(!target){message='badURL';return label()}
      keep('youtube',url)
      if(!navigator.onLine)return fallback('offline')
      if(!/^https?:$/.test(location.protocol)||!playerUrl())return fallback('origin')
      frame=document.createElement('iframe');frame.title='YouTube'
      forget()
      if(screen==='ai')go('camp')
      frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture'
      frame.referrerPolicy='strict-origin-when-cross-origin'
      frame.src=playerUrl().href
      video.replaceChildren(frame)
      video.scrollIntoView({block:'nearest'})
      watchdog=setTimeout(()=>fallback('blocked'),25000)
      message='wait';label();return
    }
    playing=true;label()
    if(source==='synth')return chips()
    if(!audio){
      audio=new Audio(Tracks[+source].file)
      audio.onerror=()=>fallback('blocked')
      audio.onended=()=>{if(loop||shuffle)skip();else{playing=false;label()}}
    }
    audio.volume=volume/100
    const current=audio
    audio.play().catch(()=>{if(audio===current){playing=false;message='gesture';label()}})
  }
  function pause(){
    if(frame)post('pause')
    clearInterval(timer);audio?.pause();playing=false;Adventure.resume();label()
  }
  function skip(){
    if(frame&&target?.list)return post('skip')
    const i=Number(source)
    stop();source=String(shuffle?(Number.isFinite(i)?(i+1+Math.floor(Math.random()*(Tracks.length-1)))%Tracks.length:Math.floor(Math.random()*Tracks.length)):Number.isFinite(i)?(i+1)%Tracks.length:0)
    render();start()
  }
  function render(){
    if(panel.hidden)return
    box.innerHTML=row(title('music'),'<button id="hideRadio">× '+t('close')+'</button>')+
    select('track',[['synth',t('synth')],['yt','YouTube'],...Tracks.map((r,i)=>[String(i),r.title])],source)+
    (source==='yt'?'<label>'+t('ytURL')+'<input id="ytUrl" autocomplete="off" maxlength="1024"></label><small>'+t('ytHelp')+'</small><br><a target="_blank" rel="noopener" href="https://www.youtube.com/t/terms">'+t('terms')+'</a> · <a target="_blank" rel="noopener" href="https://policies.google.com/privacy">'+t('privacy')+'</a><br><button id="forgetURL">'+t('forget')+'</button>':'')+
    row('<button id="play" class="primary"></button><button id="skip">'+t('skip')+'</button>')+
    '<small role="status" id="musicStatus"></small>'+
    row(...['loop','shuffle'].map(k=>'<label><input type="checkbox" id="'+k+'" '+(settings()[k]?'checked':'')+'>'+t(k)+'</label>'))+
    ['bgm','sound'].map((k,i)=>'<label>'+t(k)+' <input id="'+k+'" type="range" min="0" max="100" value="'+(i?fxVol:volume)+'"></label>').join('')
    $('#track').onchange=e=>{stop();source=e.target.value;message='';render()}
    $('#play').onclick=()=>playing?pause():start()
    $('#skip').onclick=skip
    $('#hideRadio').onclick=toggle
    if($('#ytUrl')){
      $('#ytUrl').value=url
      $('#ytUrl').oninput=e=>{stop();url=e.target.value;message='';label()}
      $('#forgetURL').onclick=()=>{stop();url='';keep('youtube','');render()}
    }
    $('#loop').onchange=e=>{loop=e.target.checked;keep('loop',+loop);post('settings',settings())}
    $('#shuffle').onchange=e=>{shuffle=e.target.checked;keep('shuffle',+shuffle);post('settings',settings())}
    $('#bgm').oninput=e=>{volume=+e.target.value;keep('volume',volume);if(audio)audio.volume=volume/100;post('settings',settings())}
    $('#sound').oninput=e=>{fxVol=+e.target.value;keep('fx',fxVol);Adventure.sound(fxVol)}
    label()
  }
  function toggle(){
    if(frame){folded=!folded;box.hidden=folded;return}
    panel.hidden=!panel.hidden;render()
    if(!panel.hidden&&innerWidth<=920)window.scrollTo(0,0)
  }
  function init(){
    addEventListener('offline',()=>{if(frame)fallback('offline')})
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&frame)pause()})
    addEventListener('message',e=>{
      if(!frame||!acceptsPlayerMessage(e,frame,playerUrl()))return
      const {kind,value}=e.data||{}
      if(kind==='init')post('load',{...target,...settings()})
      if(kind==='error')return fallback(value===153?'origin':'blocked')
      if(kind==='playing'&&document.hidden){pause();return}
      if(['playing','paused','gesture'].includes(kind)){
        clearTimeout(watchdog);playing=kind==='playing';message=kind==='gesture'?'gesture':''
        if(playing)Adventure.silence();else Adventure.resume()
        if(document.hidden&&playing)pause()
        label()
      }
    })
  }
  return {init,toggle,render,fx,parseURL,closeVideo(){if(frame){stop();panel.hidden=true}}}
})()
