'use strict'
window.Adventure=(()=>{
 let frame,queued=false
 function renderRealm(){
  frame=document.createElement('iframe')
  frame.id='adventure';frame.title=t('adventure');frame.srcdoc=adventureDocument
  main.replaceChildren(frame)
 }
 function owns(w){return frame?.isConnected&&frame.contentWindow===w}
 function open(w){
  if(!owns(w))throw Error('Inactive game')
  return {units:structuredClone(Links.list()),session:structuredClone(state.realm||{})}
 }
 function store(w,k,v){
  if(!owns(w)||k==='qg_realm_pad')return
  state.realm??={}
  if(v===null)delete state.realm[k];else state.realm[k]=v
  if(!queued){queued=true;queueMicrotask(()=>{queued=false;save()})}
 }
 function review(w,k,ok){if(owns(w))state.records[k]=D.review(state.records[k],ok,Date.now())}
 function exit(page,q){if(!personal||!['import','restore','prompt'].includes(page))go(page,q)}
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
 function sound(v){if(frame?.isConnected)frame.contentWindow.dungeonAudio?.('sfx',v/100)}
 return {silence,sound,random,renderRealm,open,store,review,exit,calc:Dungeon.calc}
})()
