// Separate player page. The application posts only media IDs and playback controls.
'use strict'
const appOrigin=decodeURIComponent(location.hash.slice(1))
const localPair=(location.hostname==='127.0.0.1'||location.hostname==='localhost')&&appOrigin===location.protocol+'//'+(location.hostname==='localhost'?'127.0.0.1':'localhost')+(location.port?':'+location.port:'')
if(!localPair&&(appOrigin!==Hosting.app||!Hosting.player||new URL(Hosting.player).origin!==location.origin))throw Error('Unexpected deployment')
if(!appOrigin||parent===window||appOrigin===location.origin||new URL(document.referrer).origin!==appOrigin)throw Error('Invalid player host')
let player,config,shuffled=false
const send=(kind,value)=>parent.postMessage({kind,value},appOrigin)
const apply=()=>{
  player.setVolume(config.volume)
  if(config.list){
    player.setLoop(config.loop)
    if(shuffled!==config.shuffle){player.setShuffle(config.shuffle);shuffled=config.shuffle}
  }
}
window.onYouTubeIframeAPIReady=()=>{
  const opts={width:'100%',height:'100%',playerVars:{origin:location.origin,playsinline:1,controls:1},
    events:{
      onReady:()=>{
        send('ready')
        player.playVideo()
        apply();shuffled=null
      },
      onStateChange:e=>{
        if(e.data===1){apply();send('playing')}
        if(e.data===2)send('paused')
        if(e.data===0&&!config.list){
          if(config.loop){player.seekTo(0,true);player.playVideo()}else send('paused')
        }
      },
      onAutoplayBlocked:()=>send('gesture'),
      onError:e=>send('error',e.data)
    }}
  if(config.list)Object.assign(opts.playerVars,{listType:'playlist',list:config.list})
  else opts.videoId=config.id
  player=new YT.Player('player',opts)
}
window.addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==appOrigin)return
  const {kind,value}=e.data||{}
  if(kind==='load'&&!config){
    config=value
    const js=document.createElement('script')
    js.src='https://www.youtube.com/iframe_api';js.onerror=()=>send('error')
    document.head.appendChild(js)
  }else if(player?.playVideo){
    if(kind==='pause')player.pauseVideo()
    if(kind==='play')player.playVideo()
    if(kind==='skip'&&config.list)player.nextVideo()
    if(kind==='settings'){Object.assign(config,value);apply()}
  }
})
send('init')
