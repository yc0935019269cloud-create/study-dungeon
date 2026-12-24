'use strict'
// Only the fixed public weight file is requested. No prompt, page URL or credential is sent.
window.LocalTutor=(()=>{
 const url='https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_0.gguf'
 const digest='7671c0c304e6ce5a7fc577bcb12aba01e2c155cc2efd29b2213c95b18edaf6ed'
 const size=428730208
 let ready,engine,running=false
 const block=8*1024*1024
 function storage(){
   return new Promise((resolve,reject)=>{
     const req=indexedDB.open('study-model-'+digest,1)
     req.onupgradeneeded=()=>req.result.createObjectStore('parts')
     req.onerror=req.onblocked=reject;req.onsuccess=()=>resolve(req.result)
   })
 }
 function part(db,key,value){
   return new Promise((resolve,reject)=>{
     const tx=db.transaction('parts',value?'readwrite':'readonly')
     const store=tx.objectStore('parts')
     const req=value?store.put(value,key):store.get(key)
     tx.oncomplete=()=>resolve(req.result);tx.onabort=reject
   })
 }
 async function weights(show,signal){
   const db=await storage().catch(()=>null)
   const chunks=[],stop=new AbortController()
   const combined=AbortSignal.any([signal,stop.signal])
   let next=0,done=0
   show(0)
   async function load(){
     while(next<size){
       combined.throwIfAborted()
       const start=next,end=Math.min(start+block,size)-1
       next+=block
       let blob=db&&await part(db,start).catch(()=>null)
       if(blob?.size!==end-start+1){
         for(let attempt=0;attempt<3;attempt++){
           try{
             const res=await fetch(url,{headers:{Range:'bytes='+start+'-'+end},credentials:'omit',
               referrerPolicy:'no-referrer',signal:AbortSignal.any([combined,AbortSignal.timeout(150000)])})
             if(res.status!==206){await res.body?.cancel();throw Error('range')}
             blob=await res.blob()
             if(blob.size!==end-start+1)throw Error('length')
             break
           }catch(e){
             if(combined.aborted||attempt===2)throw e
             await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)))
           }
         }
         if(db)await part(db,start,blob).catch(()=>{})
       }
       chunks[start/block]=blob
       done+=blob.size;show(Math.floor(done*100/size),done)
     }
   }
   try{
     await Promise.all(Array.from({length:5},load))
     combined.throwIfAborted()
     const file=new Blob(chunks)
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('')
     if(hash!==digest){
       db?.transaction('parts','readwrite').objectStore('parts').clear()
       throw Error('integrity')
     }
     return file
   }finally{stop.abort();db?.close()}
 }

 function runtime(){
   if(window.LocalGGUF)return
   return engine??=new Promise((resolve,reject)=>{
     const s=document.createElement('script');s.onload=resolve;s.onerror=()=>{engine=null;reject(Error('engine'))}
     s.src='vendor/wllama/engine.js';document.head.appendChild(s)
   })
 }
 try{if(localStorage.getItem('dng2.loadedModel')===digest)runtime()?.catch(()=>{})}catch{}
 async function init(show,signal){
   show('engine')
   await Promise.race([runtime(),new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))])
   signal.throwIfAborted()
   const file=await weights(show,signal)
   try{localStorage.setItem('dng2.loadedModel',digest)}catch{}
   signal.throwIfAborted()
   show('model')
   const wasm=URL.createObjectURL(new Blob([Uint8Array.from(atob(LocalGGUF.binary),c=>c.charCodeAt(0))],{type:'application/wasm'}))
   const model=new LocalGGUF.Wllama({'single-thread/wllama.wasm':wasm},{suppressNativeLog:true})
   try{await model.loadModel([file],{n_ctx:2048,n_threads:1,n_batch:128});return model}
   catch(e){try{await model.exit()}catch{}throw e}
   finally{URL.revokeObjectURL(wasm)}
 }
 async function ask(text,locale,show,reply,signal){
   if(running)throw Error('busy')
   running=true
   try{
     ready??=init(show,signal).catch(e=>{ready=null;throw e})
     const model=await ready
     signal.throwIfAborted()
     show('answer')
     const rule=['你是學習助教。以繁體中文簡短回答，分步解釋。資料不足請說不知道。','Explain briefly in English. State if unsure.','日本語で簡潔に説明し、不明な場合はそう伝えてください。'][locale]
     const prompt='<|im_start|>system\n'+rule+'<|im_end|>\n<|im_start|>user\n'+text.replaceAll('<|','＜|')+'<|im_end|>\n<|im_start|>assistant\n'
     if((await model.tokenize(prompt,true)).length>1690)throw Error('large')
     return await model.createCompletion(prompt,{nPredict:320,sampling:{temp:0.2,top_k:24,repeat_penalty:1.12},abortSignal:signal,onNewToken:(_i,_v,s)=>{if(!signal.aborted&&!s.endsWith('�'))reply(s)}})
   }finally{running=false}
 }
 function status(locale,phase,done=0){
   if(phase==='engine')return ['正在準備推論引擎…','Preparing engine…','エンジンを準備中…'][locale]
   if(phase==='model')return ['正在啟動模型…','Starting model…','モデルを起動中…'][locale]
   if(phase==='answer')return ['正在產生回答…','Generating answer…','回答を作成中…'][locale]
   return ['讀取模型（含快取）','Loading model (incl. cache)','モデル読込（キャッシュ含む）'][locale]+' '+(done/1e6).toFixed(1)+' / 428.7 MB · '+phase+'%'
 }
 // 模型下載過才算準備好，沒下載過時不為了放圖而自動下載。
 function cached(){try{return localStorage.getItem('dng2.loadedModel')===digest}catch{return false}}
 return {ask,status,cached}
})()
