'use strict'
// The source stays in the editable draft. Page coordinates refer to the selected
// files in order, never their names. Only the student's copy action exports text.
const Planner=(()=>{
 let loading
 async function extract(files,progress=()=>true){
   if(!loading)loading=Promise.all(['pdf.worker','pdf','cmaps'].map(name=>new Promise((resolve,reject)=>{
     const s=document.createElement('script')
     s.src='vendor/pdf/'+name+'.js';s.onload=resolve;s.onerror=reject;document.head.append(s)
   }))).catch(err=>{loading=null;throw err})
   await loading
   class Maps{
     async fetch({name}){
       if(!Object.hasOwn(localCMaps,name))throw Error('CMap')
       return {cMapData:Uint8Array.from(atob(localCMaps[name].join('')),c=>c.charCodeAt(0)),isCompressed:true}
     }
   }
   let out=''
   for(const [i,file] of files.entries()){
     if(file.size>128*1024*1024)throw Error('size')
     const task=pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer()),CMapReaderFactory:Maps,
       useWorkerFetch:false,isEvalSupported:false,disableFontFace:true,useWasm:false})
     try{
       const doc=await task.promise
       for(let n=1;n<=doc.numPages;n++){
         if(!progress(i+1,n,doc.numPages))throw Error('cancel')
         const page=await doc.getPage(n)
         let text=''
         try{
           const content=await page.getTextContent()
           for(const item of content.items)text+=item.str+(item.hasEOL?'\n':'')
         }catch{ text='' }
         page.cleanup()
         text=text.trim()
         const scan=(text.match(/[\p{L}]/gu)||[]).length<12||/[\uFFFD\uE000-\uF8FF]/u.test(text)
         out+='[[PDF '+(i+1)+' · '+n+(scan?' ?':'')+']]\n'+text+'\n'
         if(out.length>1500000)throw Error('size')
         if(n%4===0)await new Promise(resolve=>setTimeout(resolve,0))
       }
     }finally{await task.destroy()}
   }
   return out.trim()
 }
 const heading=/^(?:#{1,4}\s+\S|第\s*[〇零一二三四五六七八九十百\d]+\s*(?:[章節課部講]|單元)|(?:chapter|unit|lesson|section|topic)\s+\w|\d{1,2}(?:\.\d{1,2}){1,2}\s+\D|【.{1,48}】)/iu
 function plan(raw){
   const parts=[],limit=6000
   let text='',title='',file='',first='',last='',scans=[]
   function flush(continued=false){
     if(text.trim())parts.push({text:continued?text:text.trim(),title,scans,range:first?'PDF '+file+' · '+first+(first!==last?'–'+last:''):''})
     text='';scans=[];first=last=''
   }
   for(const block of raw.replace(/\r\n?/g,'\n').split(/(?=^\[\[PDF \d{1,10} · \d{1,10}(?: \?)?\]\]$)/m)){
     const marker=block.match(/^\[\[PDF (\d{1,10}) · (\d{1,10})( \?)?\]\](?:\n|$)/)
     const body=block.slice(marker?.[0].length||0)
     const page=marker?.[2]||'',empty=!body.trim(),scan=!!marker&&(!!marker[3]||empty)
     const header=marker?'[[PDF '+marker[1]+' · '+page+(scan?' ?':'')+']]\n':''
     if(marker&&file!==marker[1]){flush();file=marker[1];title=''}
     // Page coordinates are context, not a paragraph. Attach them only when
     // emitting content, and repeat them after every heading or capacity break.
     function add(piece){
       if(page&&last!==page){
         if(!first)first=page
         last=page
         text+=header
         if(scan)scans.push(page)
       }
       text+=piece
     }
     if(scan&&scans.length>=3)flush()
     if(empty){
       // A real image-only page is still an assignment with an attachment hint.
       if(scan){
         if(text.length+header.length>limit)flush()
         add(text.length+header.length+body.length<=limit?body:'')
       }
       continue
     }
     for(let line of body.split(/(?<=\n)/)){
       const label=line.trim()
       if(!label&&(!text||page!==last||text.length+line.length>limit))continue
       if(label.length<=90&&heading.test(label)&&label!==title){flush();title=label}
       const prefix=page&&last!==page?header.length:0
       if(text&&text.length+prefix+line.length>limit&&
          (line.length+header.length<=limit||text.length>limit/2)&&
          (!title||text.trim()!==(header+title).trim()))flush(true)
       while(line){
         const space=limit-text.length-(page&&last!==page?header.length:0)
         if(line.length<=space){add(line);break}
         // Keep sentences and words together where possible. Never split a surrogate pair.
         const head=line.slice(0,space).replace(/[\uD800-\uDBFF]$/,'')
         let cut=Math.max(...['。','！','？','. ','! ','? '].map(ch=>head.lastIndexOf(ch)+ch.length))
         if(cut<space/2)cut=Math.max(head.lastIndexOf('\t'),head.lastIndexOf(' '))+1
         if(cut<space/2)cut=head.length
         const piece=line.slice(0,cut)
         if(piece.trim())add(piece)
         flush(true)
         line=line.slice(cut)
       }
     }
   }
   flush()
   return parts.length?parts:[{text:'',title:'',scans:[],range:''}]
 }
 function depth(l,lang,quick){
   const length=s=>[...s.replace(/\s/gu,'')].length
   const pages=l.pages||[]
   const worked=length(l.example.join(''))
   const core=[l.intuition,l.principle,l.trap].map(length)
   const chars=core.reduce((a,b)=>a+b,worked)+pages.reduce((n,p)=>n+length(p.body)+
     (p.type==='interactive'&&!Object.hasOwn(p,'html')?p.states.reduce((a,s)=>a+length(s.result),0):0),0)
   const min=quick?100:lang===1?900:320
   const steps=5+pages.length
   const weak=chars<min||(!quick&&(steps<7||worked<90||Math.min(...core)<40||
     !pages.some(p=>p.type==='interactive')||!pages.some(p=>p.type==='trial'&&p.qids.some(id=>id!==l.check))))
   return {chars,min,steps,weak}
 }
 function create(d,locale=0){
   const tr=(k,...args)=>Lang[k][locale].replace(/\{(\d+)\}/g,(_,n)=>args[n])
   const task=d.task||'Lesson',mode=d.rich?'rich':task.toLowerCase()
   const all=plan(d.notes||''),volumes=Math.ceil(all.length/16)
   const volume=Math.min(volumes,Math.max(1,d.volume||1))
   const chunks=all.slice((volume-1)*16,volume*16)
   const multi=chunks.length>1
   const suffix=volumes>1?'-'+volume:''
   const id=(d.mCode||'my-'+mode).slice(0,48-suffix.length)+suffix
   const title=[...(d.mTitle||tr('m'+task))].slice(0,40-suffix.length).join('')+suffix
   const subject=d.subject||'auto'
   const template=Prompts[mode+['','-en','-ja'][locale]]
   const batches=chunks.map(({text,title:topic,range,scans},i)=>{
     const label=[range,topic].filter(Boolean).join(' · ')
     const scan=scans.length?tr(scans.length===1?'mScan':'mScans',scans.join(', ')):''
     const fixed={id,title,subject}
     if(multi)fixed.batch={index:i+1,total:chunks.length}
     const scope=multi||range||volumes>1?tr('mSourcePart',JSON.stringify(fixed),label):''
     const readable=text.replace(/^\[\[PDF .*?\]\]$/gm,'').trim()
     const goal=[d.rich&&task!=='Lesson'?tr('m'+task):'',scope,scans.length?tr('mScanNote',scans.join(', ')):''].filter(Boolean).join(' · ')
     const fields=[subject==='auto'?'':tr(subject),d.mLevel,d.mLang,goal,scope?title:d.mTitle,d.mType]
     const original=task==='Explain'&&!d.rich
     // Show actual fixed fields in the example as well as in the assignment.
     // This removes the competing sample batch number for small models.
     const assigned=scope?template.replace('"batch":{"index":1,"total":3}',multi?'"batch":'+JSON.stringify(fixed.batch):'batch'):template
     let prompt=assigned.split('\n').map(line=>{
       if(scope&&line.startsWith('{"version":')){
         const sample=JSON.parse(line)
         const pages=template.match(/ "pages":(\[.*\])$/m)
         if(pages&&sample.lessons[0]&&!d.quick)sample.lessons[0].pages=JSON.parse(pages[1])
         const meta=JSON.parse(template.match(/"meta":(\{[^}]+\})/)[1])
         return JSON.stringify({...sample,...fixed,meta})
       }
       if(d.quick&&/^(完整學習|Full lesson:|しっかり学習)/.test(line))return tr('mQuickRule')
       if(d.quick&&/^(以下是最小|Minimal unit|以下は最小)/.test(line))return ''
       if(/^id =/.test(line)&&(scope||d.mCode))return 'id = '+id
       if(/^(選填|Optional|任意)/.test(line)&&line.endsWith('=')&&fields.some(Boolean))
         return line+' '+fields.join(' / ').replace(/( \/ )+$/,'')
       if(line===(original?['原題 =','Original problem =','原問 =']:['依據 =','Source =','根拠 ='])[locale]&&text)return line+' '+text
       return line
     }).join('\n')
     // A readable excerpt already satisfies the input requirement. Do not
     // supply an error example, or an unrelated worked answer for the model to copy.
     if(scope&&readable&&mode==='lesson'&&!d.mType){
       const lines=prompt.split('\n')
       const exemplar=JSON.parse(lines.find(s=>s.startsWith('{"version":')))
       const [,defaults,,,math,diagram,lesson,depthRule,teaching]=lines
       const safety=defaults.replace(/只有完全沒有可用教材.*|Only if there is no usable material.*|教材が全く読めない場合のみ.*/,'')
       const quoteRule=lines.find(s=>/^(ref |Quote an exact )/.test(s))
       const l=exemplar.lessons[0]
       const [g,intuition,principle,problem,reason,verify,trap,ref,basic,transfer,answer]=tr('mSlots').split('·')
       Object.assign(l,{goal:g,intuition,principle,example:[problem,reason,verify],trap})
       exemplar.questions=exemplar.questions.map((q,i)=>({id:q.id,type:'fill',ref,stem:i?transfer:basic,options:[],answer,steps:[principle,reason,verify],feedback:[]}))
       if(multi)exemplar.facts={[g]:ref}
       prompt=[tr('mFillSchema'),safety,label,scans.length?tr('mScanNote',scans.join(', ')):'',
         [d.mLevel,d.mLang].filter(Boolean).join(' / '),
         '---',tr('mQuote')+' = '+text,'---',lesson,depthRule.split(' "pages":')[0],teaching,
         math,diagram,quoteRule,lines.find(s=>s.startsWith('glossary ')),
         JSON.stringify(exemplar)].filter(Boolean).join('\n')
     }
     return {label,scan,prompt,index:i+1,source:text}
   })
   const pdf=chunks.some(chunk=>chunk.range)
   const fixed=multi||volumes>1||pdf
   return {volume,volumes,batches,id,title,subject,locale,quick:!!d.quick,task,fixed,pdf}
 }
 // Flag a possible change of implication, never try to prove or correct it.
 // Compare with each batch's own citations, including for reverse-order imports.
 function scopeChecks(value,notes){
   const conditional=/(?:時\s*[,，、]|若[^。！？\n]{1,80}則|\b(?:if|when)\b|なら|場合|とき[、，])/iu
   const exclusive=/(?:只有[^。！？\n]{1,80}才|只在[^。！？\n]{1,80}時(?:才|成立)|必要條件[是為]|\bonly (?:if|when)\b|\bthe necessary condition is\b|ときだけ|場合に限|必要条件は)/iu
   const origin=(key,i)=>notes.origins[key][i]?.batch||notes.origins.batch
   const quotes=new Map(),found=new Set()
   for(const [i,q] of value.questions.entries()){
     const batch=origin('questions',i)
     if(!quotes.has(batch))quotes.set(batch,[])
     quotes.get(batch).push(q.ref)
   }
   for(const [i,l] of value.lessons.entries()){
     const batch=origin('lessons',i),refs=quotes.get(batch)||[]
     if(!refs.some(r=>conditional.test(r))||refs.some(r=>exclusive.test(r)))continue
     const claims=[l.intuition,l.principle,l.trap]
     for(const page of l.pages||[])if(page.type==='interactive')
       if(Object.hasOwn(page,'html'))claims.push(page.body,page.task)
       else claims.push(...page.states.map(s=>s.result))
     for(const term of l.glossary||[])claims.push(term.note,term.rel||'')
     if(claims.some(s=>exclusive.test(s)))found.add(batch)
   }
   return [...found]
 }
 function assess(value,notes,job,standalone=false){
   const depths=value.lessons.map(l=>depth(l,job.locale,job.quick))
   const missing=(notes.get('batchMissing')||'').split(',').filter(Boolean).map(Number)
   const total=job.batches.length
   const received=[...notes.spans.keys()]
   if(!standalone){
     // The local plan owns the range, even when a single reply has no batch field.
     D.assert((notes.batchTotal??1)===total&&received.length<=total&&
       [...received,...missing].every(n=>job.batches[n-1]?.index===n),'mMismatchPlan')
     if(job.fixed)D.assert(value.id===job.id&&value.title===job.title&&value.subject===job.subject,'batchMismatch')
   }
   const normalize=s=>s.normalize('NFKC').replace(/\s+/gu,'')
   const misses=new Set()
   const samples=Lang.mSlots.map(s=>s.split('·'))
   for(const [i,l] of value.lessons.entries()){
     D.assert(!samples.some(a=>l.goal===a[0]&&l.intuition===a[1]&&l.principle===a[2]),'mCopiedSchema')
   }
   for(const [i,q] of value.questions.entries()){
     const batch=notes.origins.questions[i]?.batch||notes.origins.batch
     const source=job.batches[batch-1]?.source
     if((!standalone||!job.fixed&&value.id===job.id)&&source&&!normalize(source).includes(normalize(q.ref)))misses.add(batch)
   }
   const unfilled=job.task==='Lesson'&&value.lessons.length<received.length
   return {depths,received,missing,duplicates:notes.get('batchDuplicate')||0,unmatchedRefs:[...misses],reviewScope:scopeChecks(value,notes),next:standalone?null:(missing[0]||null),unfilled,warnings:importWarnings(notes)}
 }
 // Keep raw responses, since replacing them with a merged unit would erase
 // provenance, batch numbers and conflicts. The same strict parser handles UI and automation.
 function accept(job,raw,boundaries=new Set()){
   const notes=new Map(),limit=1048576
   try{
     const value=readUnits(raw,limit,notes,boundaries,true)
     validateImport(value,notes)
     D.assert(D.size(JSON.stringify(value))<=limit,'large')
     const report=assess(value,notes,job)
     return {ok:true,raw,value,...report,meta:notes.meta||[],action:report.next?'next':(report.unfilled||report.depths.some(x=>x.weak))?'expand':'review'}
   }catch(e){return {ok:false,raw,code:e.code||'invalid',at:e.at,issues:e.issues,action:'repair'}}
 }
 function append(job,state,reply){
   const raw=(state?.raw?state.raw+'\n':'')+reply
   const report=accept(job,raw)
   if(!report.ok)return {...report,raw:state?.raw||'',rejected:reply}
   return report
 }
 return {extract,plan,depth,create,assess,accept,append}
})()
