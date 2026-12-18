'use strict'
window.Adventure=(()=>{
 let frame,queued=false,penTimer=0
 function flushInk(){
   if(penTimer){clearTimeout(penTimer);penTimer=0;save()}
 }
 function renderRealm(){
  frame=document.createElement('iframe')
  frame.id='adventure';frame.title=t('adventure');frame.srcdoc=adventureDocument
  main.replaceChildren(frame)
 }
 function owns(w){return frame?.isConnected&&frame.contentWindow===w}
 function open(w){
  if(!owns(w))throw Error('Inactive game')
  return {demo:!!personal,lang,units:structuredClone(Links.list()),session:structuredClone(state.realm||{})}
 }
 function store(w,k,v,stroke=false){
  if(!owns(w)||k==='qg_realm_pad')return
  state.realm??={}
  if(v===null)delete state.realm[k];else state.realm[k]=v
  if(stroke&&!queued){
    if(!penTimer)penTimer=setTimeout(flushInk,120)
    return
  }
  clearTimeout(penTimer);penTimer=0
  if(!queued){queued=true;queueMicrotask(()=>{queued=false;save()})}
 }
 function review(w,k,ok){if(owns(w))state.records[k]=D.review(state.records[k],ok,Date.now())}
 function exit(page,q){
   flushInk()
   if(personal&&['import','restore','prompt','backup','reset'].includes(page))return notify('demoMode')
   if(page==='backup')return Vault.rescue()?notify('rescueHelp'):download()
   if(page==='reset')return resetProgress().catch(()=>notify('backupErr'))
   if(page==='music')return Radio.toggle()
   if(page==='variant'){
     keep('combat',q)
     return go('adventure')
   }
   if(page==='language')return setLanguage(q)
   if(page==='demo'){
     if(personal){state=personal;personal=null}
     else{personal=state;state=Vault.fresh();state.units=[random()]}
     return go('adventure')
   }
   if(page==='restore'&&q)q=new File([q],q.name,{type:q.type})
   go(page,q)
 }
 // Procedural practice only. No stored lesson, test bank or answer key.
 function random(){
   const a=2+Math.floor(Math.random()*40),b=2+Math.floor(Math.random()*40)
   const sum=a+b
   function make(x,y,id){
     const z=x+y,stem=x+' + '+y+' = ?'
     const options=[z-1,z,z+1,z+2].map(String)
     return {id,stem,ref:stem,options,answer:'ABCD'[options.indexOf(String(z))],steps:[stem,x+' + '+y+' = '+z,z+' − '+y+' = '+x],feedback:options.map(v=>v+' − '+y+' = '+(v-y)+' '+(v==z?'=':'≠')+' '+x)}
   }
   return {id:'rain-cup',version:2,title:t('demo'),subject:'math',questions:[make(a,b,'q1'),make(sum,b,'q2')],lessons:[{goal:t('demo'),intuition:'+',principle:'a + b = c ⇔ c − b = a',example:[a+' + 1',String(a+1),(a+1)+' − 1 = '+a],trap:'±',check:'q1'}]}
 }
 function silence(){if(frame?.isConnected)frame.contentWindow.dungeonAudio?.('music',0)}
 function resume(){if(frame?.isConnected)frame.contentWindow.dungeonAudio?.('music',1)}
 function sound(v){if(frame?.isConnected)frame.contentWindow.dungeonAudio?.('sfx',v/100)}
 return {flushInk,resume,get classic(){return read('combat')==='classic'},get demo(){return !!personal},get language(){return lang},silence,sound,random,renderRealm,open,store,review,exit,calc:Dungeon.calc}
})()
