// Keep a read-only handle separately. Neither the handle nor linked bodies enter a backup.
const Links=(()=>{
 let source=null,live=[],db=null,serial=0,pending=null
 const directory=()=>isSecureContext&&typeof window.showDirectoryPicker==='function'
 const file=()=>isSecureContext&&typeof window.showOpenFilePicker==='function'
 async function init(){
   try{
     source=await new Promise((ok,fail)=>{
       const r=indexedDB.open('dungeon-source-v1',1)
       r.onupgradeneeded=()=>r.result.createObjectStore('handles')
       r.onerror=r.onblocked=fail
       r.onsuccess=()=>{db=r.result;const req=db.transaction('handles').objectStore('handles').get('recent');req.onsuccess=()=>ok(req.result);req.onerror=fail}
     })
   }catch{db=null}
 }
 function remember(value){
   return new Promise((ok,fail)=>{
     if(!db)return fail()
     const tx=db.transaction('handles','readwrite'),os=tx.objectStore('handles')
     if(value)os.put(value,'recent');else os.delete('recent')
     tx.oncomplete=ok;tx.onabort=fail
   })
 }
 function list(){return personal?state.units:[...state.units,...live]}
 function forgetLive(){serial++;pending=null;live=[]}
 function actions(){
   if(personal)return ''
   const saved=source?.name||read('lastSource')
   return '<div class="tile"><h3>'+t('linkLocal')+'</h3><p class="muted">'+t('linkHelp')+'</p>'+
    (saved?row(tag(saved),source?.handle?btn('reconnect',live.length?'refresh':'reconnect','primary'):tag(t('reselect')),btn('unlink')):'')+
    row(btn('dir'),btn('localFile'))+
    '<input hidden type="file" webkitdirectory multiple id="dirPick"><input hidden type="file" multiple accept=".json" id="localPick">'+
    '<small>'+t('linkLimits')+'</small><div id="readState" role="status"></div></div>'
 }
 async function* entries(h,level=0){
   if(level>12)D.fail('depth')
   if(h.kind==='file'){if(h.name.toLowerCase().endsWith('.json'))yield await h.getFile();return}
   for await(const child of h.values()){
     if(child.name.startsWith('.'))continue
     yield* entries(child,level+1)
   }
 }
 async function fingerprint(unit){
   const bytes=new TextEncoder().encode(JSON.stringify(unit))
   const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
   return 'l-'+Array.from(hash.slice(0,16),n=>n.toString(16).padStart(2,'0')).join('')
 }
 function command(k,root=document,refresh){
 const $=s=>root.isConnected?root.querySelector(s):null
 function msg(code){
   const out=$('#readState')
   if(out)out.textContent=t(code)
   else notify(code)
 }
 async function readAll(pick){
   const ticket=++serial,owner=state
   pending=null;msg('wait')
   try{
     if(pick.handle?.queryPermission){
       const access={mode:'read'}
       if(await pick.handle.queryPermission(access)!=='granted'&&await pick.handle.requestPermission(access)!=='granted')D.fail('denied')
     }
     const packs=new Map()
     let bytes=0,bad=0,n=0,count=0
     for await(const f of pick.handle?entries(pick.handle):pick.files){
       if(ticket!==serial||owner!==state||personal)return
       if(!f.name.toLowerCase().endsWith('.json'))continue
       if(++n>2000||(bytes+=f.size)>128*1024*1024)D.fail('linkLimits')
       if(f.size>1048576){bad++;continue}
       const raw=await f.arrayBuffer()
       let pack
       try{pack=D.validate(D.parse(new TextDecoder('utf8',{fatal:true}).decode(raw)))}
       catch{bad++;continue}
       const id=await fingerprint(pack)
       if(packs.has(id)){bad++;continue}
       if(state.units.some(u=>u.id===id))D.fail('duplicate')
       if((count+=pack.questions.length)>50000)D.fail('linkLimits')
       packs.set(id,{...pack,id})
     }
     if(owner!==state||ticket!==serial||!$('#readState'))return
     D.assert(packs.size,'noValid')
     const candidate=[...packs.values()]
     const index=new Map((state.linked||[]).map(x=>[x.id,x]))
     for(const p of candidate)index.set(p.id,{id:p.id,ids:p.questions.map(q=>q.id)})
     const linked=[...index.values()]
     Vault.inspect({...state,linked})
     pending={owner,ticket,candidate,linked,pick}
     if(source?.handle&&pick===source&&!bad&&candidate.every(p=>state.linked?.some(u=>u.id===p.id)))return run('bind')
     $('#readState').innerHTML='<p class="gold">'+candidate.length+' '+t('units')+' · '+count+' '+t('questions')+' · '+t('skipped')+' '+bad+'</p><p>'+candidate.slice(0,4).map(p=>esc(p.title)).join(' · ')+'</p>'+btn('bind','bind','primary')
   }catch(e){
     if(ticket!==serial||owner!==state)return
     if(e.name==='AbortError')return msg('cancel')
     msg(e.code&&Lang[e.code]?e.code:['SecurityError','NotAllowedError'].includes(e.name)?'denied':'missingFile')
   }
 }
 async function run(k){
   if(personal)return
   if(k==='bind'){
     if(!pending||pending.owner!==state||pending.ticket!==serial)return
     const {candidate,linked,pick}=pending;pending=null
     for(const p of candidate)keep('deck.'+p.id,p.title)
     live=candidate;state.linked=linked;source={name:pick.name,handle:pick.handle||null}
     keep('lastSource',source.name)
     try{await remember(source)}catch{notify('reselect')}
     if(refresh&&!state.units.length)Adventure.mark(1)
     await save();return refresh?refresh():go('library')
   }
   if(k==='unlink'){
     try{await remember(null)}catch{if(db)return msg('denied')}
     keep('lastSource','');source=null;forgetLive();return refresh?refresh():render()
   }
   if(k==='reconnect')return readAll(source)
   const dir=k==='dir'
   const fallback=()=>{
     const input=$(dir?'#dirPick':'#localPick')
     input.value=''
     input.onchange=()=>{
       const files=[...input.files]
       if(files.length)readAll({name:files[0].webkitRelativePath?.split('/')[0]||files[0].name,files})
     }
     input.click()
   }
   if(!(dir?directory():file()))return fallback()
   try{
     const handle=dir?await window.showDirectoryPicker({mode:'read'}):(await window.showOpenFilePicker({multiple:false,types:[{description:'JSON',accept:{'application/json':['.json']}}]}))[0]
     await readAll({handle,name:handle.name})
   }catch(e){
     if(e.name!=='AbortError'){msg('denied');if(e.name==='SecurityError')fallback()}
   }
 }
 return run(k)
 }
 function missing(quick=false){
   if(personal)return []
   const loaded=new Set(list().map(p=>p.id)),needed=new Set()
   if(quick&&state.run)needed.add(state.run.unit)
   if(!quick&&state.realm?.qg_realm_run){
     const r=JSON.parse(state.realm.qg_realm_run)
     for(const id of r.queue)needed.add(id.split('/')[0])
     for(const id of r.cfg.subjects||[])needed.add(id.slice(2))
     for(const id of r.cfg.exams||[])needed.add(id.slice(2))
   }
   return [...needed].filter(id=>!loaded.has(id))
 }
 function recovery(quick){
   const lost=missing(quick)
   if(!lost.length)return ''
   const kind=quick?'quick':'realm'
   const names=lost.map(id=> (read('deck.'+id)||t('units'))+' · '+id.slice(0,12)).join(', ')
   return '<section role="alert">'+title(quick?'start':'adventure')+'<p>'+t('offlineUnit')+'</p><small>'+esc(names)+'</small>'+row(btn('relink:'+kind,'relink'),btn('discard:'+kind,'discard'))+'</section>'
 }
 function needsFile(){return missing().length>0}
 return {init,list,actions,command,offline:()=>!personal&&!live.length&&!!(source||read("lastSource")||needsFile()||missing(true).length),forgetLive,needsFile,missing,recovery}
})()
