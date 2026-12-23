'use strict'
// The dialog lives in the game document. The parent owns drafts, files and saves.
const Materials=(()=>{
 const limit=1048576, modes=['Lesson','Source','Bank','Explain']
 const tr=(k,...values)=>t(k).replace(/\{(\d+)\}/g,(_,i)=>values[i])
 const button=(action,label,cls='')=>'<button type="button" class="px-btn '+cls+'" data-m="'+action+'">'+label+'</button>'
 const link=(a,l)=>button(a,l,'m-link')
 const stats=u=>{
   const count=tr('mStats',u.lessons.length,u.questions.length)
   return t(u.subject||'auto')+' · '+(lang===1?count.replace(/\b1 lessons\b/,'1 lesson').replace(/\b1 questions\b/,'1 question'):count)
 }
 const defaults=()=>({step:1,task:'Lesson',subject:'auto',notes:'',reply:'',cuts:[],rich:false})
 function draft(){
   try{
     const d=JSON.parse(read('wizard'))
     if(modes.includes(d.task)&&D.kinds.includes(d.subject)&&[1,2,3].includes(d.step)
       &&typeof d.notes==='string'&&typeof d.reply==='string'&&Array.isArray(d.cuts))return d
   }catch{}
   return defaults()
 }
 function shell(w,title){
   const doc=w.document,dialog=doc.createElement('dialog')
   dialog.id='materials';dialog.className='panel';dialog.setAttribute('translate','no')
   dialog.setAttribute('aria-labelledby','materialTitle')
   dialog.innerHTML='<div class="m-head"><h2 id="materialTitle">'+w.bookIcon(66,32)+title+'</h2>'+button('close','✕','small')+'</div><div class="m-body"></div><div class="m-foot"></div>'
   doc.body.append(dialog)
   const find=s=>dialog.querySelector(s)
   const actions={close:()=>dialog.close()}
   find('[data-m=close]').setAttribute('aria-label',t('close'))
   dialog.onclick=e=>{
     const hit=e.target.closest('[data-m]')
     if(hit&&!hit.disabled)actions[hit.dataset.m]?.(hit)
   }
   dialog.onkeydown=e=>e.stopPropagation()
   const viewport=window.visualViewport
   function fit(){
     dialog.style.setProperty('--available',(viewport?.height||innerHeight)+'px')
     dialog.style.top=(viewport?.offsetTop||0)+'px'
     dialog.style.bottom=Math.max(0,innerHeight-(viewport?.height||innerHeight)-(viewport?.offsetTop||0))+'px'
   }
   fit()
   for(const type of ['resize','scroll'])viewport?.addEventListener(type,fit)
   function cleanup(){
     for(const type of ['resize','scroll'])viewport?.removeEventListener(type,fit)
     w.removeEventListener('pagehide',cleanup)
     dialog.remove()
   }
   w.addEventListener('pagehide',cleanup)
   dialog.addEventListener('close',cleanup)
   dialog.addEventListener('close',w.bookLock(),{once:true})
   dialog.showModal()
   return {dialog,find,actions,body:find('.m-body'),foot:find('.m-foot')}
 }
 function wizard(w,fromList=false){
   const ui=shell(w,t('newBook'))
   const {dialog,find,actions,body,foot}=ui
   const d=draft()
   function remember(){
     try{localStorage.setItem('dng2.wizard',JSON.stringify(d))}
     catch{w.bookToast(t('mLocal'))}
   }
   dialog.onclose=()=>{d.open=false;remember();if(fromList)library(w)}
   function step(n){
     d.step=n;d.open=true;remember()
     dialog.querySelector('.m-steps')?.remove()
     body.insertAdjacentHTML('beforebegin','<div class="m-steps">'+['pickTask','giveAI','bringBack'].map((k,i)=>
       '<span class="'+(i+1===n?'current':i<n?'done':'')+'">'+(i+1<n?'✓ ':'')+(i+1)+' <b>'+t(k)+'</b><i>'+t(['shortPick','giveAI','shortPaste'][i])+'</i></span>').join('')+'</div>')
     body.scrollTop=0;body.ondrop=null;body.ondragover=null
     foot.innerHTML=link('prev','‹ '+t('mPrev'))
     if(n===1)selectTask()
     if(n===2)copyStep()
     if(n===3)paste(ui,d,remember)
   }
   actions.prev=()=>step(d.step-1)
   actions.direct=()=>step(3)
   actions.first=()=>step(1)
   actions.second=()=>step(2)
   function selectTask(){
     body.innerHTML='<div class="m-grid">'+modes.map((key,i)=>button(key,w.bookIcon([66,63,105,84][i],36)+
       '<span>'+t('m'+key)+'<small>'+t('d'+key)+'</small></span>','m-task')).join('')+'</div>'+
       '<div class="m-row">'+button('pdf',t('mPDF'),'small')+'<input id="pdf" type="file" accept="application/pdf,.pdf" multiple hidden>'+
       '<span id="depth">'+button('deep',t('mDeep'),'small')+button('quick',t('mQuick'),'small')+'</span></div>'+
       '<div id="pdfStatus" class="small-t" role="status"></div><textarea class="px-in" id="notes" rows="4"></textarea><div class="m-row">'+t('subject')+
       D.kinds.map(k=>button(k,t(k),'small')).join('')+'</div>'+
       '<details><summary>'+t('mMore')+'</summary><div class="m-grid">'+['mLevel','mLang','mType','mTitle','mCode'].map(k=>
         '<label>'+t(k)+'<input id="'+k+'" class="px-in" maxlength="'+(k==='mTitle'?40:48)+'" value="'+esc(d[k])+'"></label>').join('')+
       '<label><input type="checkbox" id="rich" '+(d.rich?'checked':'')+'> '+t('mRich')+'</label></div></details>'
     const notes=find('#notes')
     notes.value=d.notes
     const file=find('#pdf'),status=find('#pdfStatus')
     actions.pdf=()=>file.click()
     file.onchange=async()=>{
       const files=[...file.files]
       if(!files.length)return
       file.value=''
       const busy=flag=>{for(const el of [notes,find('[data-m=pdf]'),find('[data-m=next]')])el.disabled=flag}
       busy(true);status.textContent=t('mReading')
       try{
         const raw=await Planner.extract(files,(i,n,count)=>{
           status.textContent='PDF '+i+' · '+n+' / '+count
           return notes.isConnected
         })
         if(!notes.isConnected)return
         d.planned=false
         d.notes=notes.value=[notes.value,raw].filter(Boolean).join('\n')
         d.volume=1;remember()
         status.textContent=t('mPrivate')+' '+t('mSplit')
       }catch{status.textContent=t('mFailPDF')}
       finally{if(notes.isConnected)busy(false)}
     }
     if(d.notes.includes('[[PDF '))status.textContent=t('mPrivate')
     for(const key of ['quick','deep'])actions[key]=()=>{d.quick=key==='quick';refresh();remember()}
     function refresh(){
       for(const k of [...modes,...D.kinds])find('[data-m="'+k+'"]').setAttribute('aria-pressed',d.task===k||d.subject===k)
       find('#depth').hidden=d.task!=='Lesson'
       for(const key of ['quick','deep'])find('[data-m="'+key+'"]').setAttribute('aria-pressed',!!d.quick===(key==='quick'))
       notes.placeholder=t(d.task==='Explain'?'dExplain':'mNotes')
       notes.setAttribute('aria-label',notes.placeholder)
     }
     for(const key of [...modes,...D.kinds])actions[key]=()=>{d[modes.includes(key)?'task':'subject']=key;refresh();remember()}
     refresh()
     find('#mCode').pattern='[a-z][a-z0-9\\-]{0,47}'
     actions.next=()=>{
       const code=find('#mCode')
       if(!code.validity.valid){find('details').open=true;code.reportValidity();return}
       step(2)
     }
     body.oninput=e=>{const el=e.target;if(el===file)return;if(el===notes){d.volume=1;d.planned=false};d[el.id]=el.type==='checkbox'?el.checked:el.value;remember()}
     foot.innerHTML=link('direct',t('mDirect'))+button('next',t('mNext'),'gold')
   }
   function copyStep(){
     body.oninput=null
     const job=Planner.create(d,lang),texts=job.batches.map(b=>b.prompt)
     const volumes=job.volumes>1?'<label>'+t('mLocalPlan')+' <select id="volume" class="px-in" '+(d.reply.trim()?'disabled':'')+'>'+
       Array.from({length:job.volumes},(_,i)=>'<option value="'+(i+1)+'" '+(i+1===job.volume?'selected':'')+'>'+tr('mVolume',i+1,job.volumes)+'</option>').join('')+'</select></label><p>'+t('mVolumeHelp')+'</p>':''
     body.innerHTML='<div class="m-copy">'+volumes+(texts.length>1?'<small>'+t('mSplit')+'</small>':'')+
       job.batches.map(({label,scan},i)=>'<div class="m-batch">'+button('copy'+i,(texts.length>1?tr('mBatch',i+1,texts.length)+' · ':'')+t('copy'),'gold')+
         (label?'<span>'+esc(label)+'</span>':'')+(scan?'<small class="m-scan">'+esc(scan)+'</small>':'')+'<span role="status"></span></div>').join('')+
       '<div id="copied" role="status"></div>'+(texts.length>1?'<p>'+t('mParts')+'</p>':'')+'<div class="m-row">'+[['ChatGPT','chatgpt.com'],['Gemini','gemini.google.com'],['Claude','claude.ai']].map(([name,url])=>
       '<a class="px-btn" target="_blank" rel="noopener noreferrer" href="https://'+url+'/">'+name+' ↗</a>').join('')+
       '</div><p>'+t('mWait')+'<br>'+t('mBring')+'</p><p class="dim small-t">'+t('mSafe')+'<br>'+t('mLimits')+'</p><details><summary>'+t('mFull')+
       '</summary>'+texts.map((_,i)=>'<textarea readonly class="px-in" rows="6" id="prompt'+i+'"></textarea>').join('')+'</details>'+
       '<details><summary>'+t('mResume')+'</summary><p>'+t('promptHelp')+'</p></details></div>'
     if(find('#volume'))find('#volume').onchange=e=>{d.volume=+e.target.value;remember();copyStep()}
     texts.forEach((v,i)=>{
       const box=find('#prompt'+i);box.value=v
       actions['copy'+i]=async hit=>{
         try{
           await navigator.clipboard.writeText(v)
           if(!hit.isConnected)return
           d.planned=job.fixed;remember()
           hit.classList.add('green')
           const status=texts.length>1?hit.parentNode.lastElementChild:find('#copied')
           status.textContent='✓ '+t(d.notes.trim()?'mCopied':'mEmpty')
         }catch{find('details').open=true;box.select();find('#copied').textContent=t('manual')}
       }
     })
     foot.insertAdjacentHTML('beforeend',button('direct',t('mReady'),'gold'))
   }
   step(d.step)
 }
 function missingFiles(value){
   const found=new Set(),need=new Set()
   for(const m of value.media||[])found.add(m.id)
   function visit(o){
     if(!o||typeof o!=='object')return
     for(const [k,v] of Object.entries(o)){
       if(['img','images','audio'].includes(k)){
         for(const id of [].concat(v))if(typeof id==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(id)&&!found.has(id))need.add(id)
       }else visit(v)
     }
   }
   visit(value.questions);visit(value.lessons)
   return [...need]
 }
 function diagnostics(e){
   const list=e.issues?.length?e.issues:[e]
   return list.map(err=>{
     const path=err.at||''
     const at=path.match(/^batch\[\d+\](?:\.(?:questions|lessons)\[\d+\])?/)?.[0]||''
     const code=({json:'mSyntax',batchMismatch:'mMismatch',duplicate:'mDup',id:'mCodeErr',link:'mLinkErr',ver:'invalid'})[err.code]||err.code
     const message=err.code==='answer'&&err.count===0&&err.answer?
       importMessage({...err,code:'mFill',answer:'',at,issues:null}).replace('%',()=>err.answer):
       importMessage({...err,code,at,issues:null})
     return {message,path}
   })
 }
 // This identifies planning language only. A valid lesson always takes
 // precedence, and broken lesson objects must still reach the strict parser.
 function looksLikeOutline(reply){
   const brace=reply.indexOf('{')
   const heading=brace<0?reply:reply.slice(0,brace)
   const plan=/大綱|分批|批次計畫|接力單|教材規劃|\b(?:outline|batch (?:plan|schedule))\b|目次|分割計画|バッチ計画|引き継ぎ計画/iu.test(heading)
   const next=/下一批|\bnext batch\b|次のバッチ/iu.test(reply)
   return brace<0?plan||next||/第\s*\d+\s*(?:[／/]\s*\d+\s*)?[批回]|\bbatch\s+\d+/iu.test(reply):plan&&next
 }
 function afterExample(raw){
   // A heading on its own line, unlike prose such as “here is an example”.
   // Keep this bounded and never discard a preceding lesson or error.
   const label=/^[ \t>*#【-]*(?:完整\s*)?(?:(?:v3|JSON|格式|輸出|full|output|complete)\s*)*(?:範例|示例|example|sample|見本|出力例)(?:[（(][^\n]{0,120}[)）])?[】*：: \t]*\r?\n(?:[ \t>]*\x60{3}(?:json)?\s*)?[ \t>]*(?=\{)/imu.exec(raw)
   if(!label||/["“＂](?:questions|lessons|error)["”＂]\s*[:：]/i.test(raw.slice(0,label.index)))return 0
   const start=label.index+label[0].length
   let depth=0,quoted=false
   for(let i=start;i<raw.length;i++){
     const c=raw[i]
     if(quoted&&c==='\\'){i++;continue}
     if(c==='"')quoted=!quoted
     if(quoted)continue
     if(c==='{')depth++
     if(c==='}'&&!--depth){
       const example=D.parse(raw.slice(start,i+1),limit)
       if(!Array.isArray(example.questions)||!Array.isArray(example.lessons)||example.error)return 0
       return i+1+(/^\s*>?[ \t]*\x60{3}/.exec(raw.slice(i+1))?.[0].length||0)
     }
   }
   return 0
 }
 function readReply(raw,notes,boundaries,partial){
   if(!boundaries.size&&raw.length<=limit&&looksLikeOutline(raw)&&
      !/^(?:依據|原題|Source|Original problem|根拠|原問)\s*=/mi.test(raw)){
     D.assert(D.size(raw)<=limit,'large')
     // Mask only the planning prefix. Preserve line and column positions and
     // pass the entire remaining text to the same importer as a normal paste.
     const end=afterExample(raw)
     if(end)raw=raw.slice(0,end).replace(/[^\n]/g,' ')+raw.slice(end)
     const first=raw.search(/\{\s*["“＂]/u)
     const head=first<0?raw:raw.slice(0,first)
     const prefix=head.replace(/\\(?:text|mathrm|operatorname|unit)\{[^{}\n]*\}/gu,v=>' '.repeat(v.length))
       .replace(/\{\x60?\s*(?:、\s*(?:尾|末)字元\s*\x60?|開頭、\s*)\}/gu,v=>' '.repeat(v.length))
     if(!prefix.includes('{')&&first>=0&&!/\x60{3}\s*(?:json)?\s*$/i.test(prefix))
       raw=prefix.replace(/[^\n]/g,' ')+raw.slice(first)
     else raw=prefix+raw.slice(head.length)
     if(!raw.includes('{'))return {outline:true}
   }
   try{return {value:readUnits(raw,limit,notes,boundaries,partial)}}
   catch(err){
     if(err.code!=='batchMissing'||partial)throw err
     const probe=new Map()
     const value=readUnits(raw,limit,probe,boundaries,true)
     const missing=probe.get('batchMissing').split(',').map(Number)
     const received=probe.get('merged')||1
     if(missing[0]!==received+1)throw err
     validateImport(value,probe)
     return {received,total:received+missing.length}
   }
 }
 // Only interactive text edits may supersede an earlier numbered batch.
 // The API, file imports and the general parser keep strict conflict handling.
 function updatedPaste(raw,ranges,job){
   const first=new Map(),last=new Map(),changed=new Set()
   let identity
   for(const [start,end] of ranges){
     const piece=raw.slice(start,end),notes=new Map()
     const unit=readUnits(piece,limit,notes,new Set(),true)
     validateImport(unit,notes)
     const index=notes.origins.batch
     const key=JSON.stringify([unit.version,unit.id,unit.title,unit.subject,notes.batchTotal])
     D.assert(notes.batchTotal&&(!identity||key===identity),'batchMismatch')
     identity=key
     if(first.has(index))changed.add(index)
     else first.set(index,piece)
     last.set(index,piece)
   }
   function validated(map){
     const text=[...map.values()].join('\n'),notes=new Map()
     const value=readUnits(text,limit,notes,new Set(),true)
     validateImport(value,notes)
     Planner.assess(value,notes,job,!job.fixed)
     return text
   }
   return {before:validated(first),after:validated(last),numbers:[...changed]}
 }
 function paste(ui,d,remember){
   const {body,foot,dialog,find,actions}=ui
   const prev=link('prev','‹ '+t('mPrev'))
   body.oninput=null
   body.innerHTML='<textarea id="raw" class="px-in" spellcheck="false" rows="5" placeholder="'+t('mPaste')+'" aria-label="'+t('mPaste')+'"></textarea>'+
     '<div id="batchUpdate" role="status"></div>'+
     '<div class="m-row">'+link('file',t('mFile'))+'<input id="file" hidden type="file" multiple accept=".json,.txt,application/json,text/plain">'+
     link('review',t('mReviewCopy'))+'</div><div id="reviewInfo" role="status"></div>'+
     '<div id="preview" aria-live="polite"></div>'
   const area=find('#raw'),box=find('#preview'),file=find('#file')
   const job=Planner.create(d,lang)
   const updated=find('#batchUpdate')
   let revision=0,undoText=null
   area.value=d.reply
   actions.file=()=>file.click()
   actions.review=async()=>{
     const info=find('#reviewInfo'),text=ReviewPrompts[lang]
     try{
       await navigator.clipboard.writeText(text)
       info.textContent='✓ '+t('copied')+' · '+t('mReviewHelp')
     }catch{
       info.innerHTML='<textarea class="px-in" readonly></textarea>'+t('manual')
       const field=info.firstElementChild
       field.value=text;field.select()
     }
   }
   actions.append=()=>{area.focus();area.setSelectionRange(area.value.length,area.value.length);area.scrollTop=area.scrollHeight}
   function progress(received=0,total=0){
     const next=job.fixed&&job.batches[received]
     const title=received?tr('mProgress',received,total):t('mPlan')
     box.innerHTML='<section class="m-card m-progress" role="status"><b>✓ '+title+'</b>'+
       '<div>'+(next?esc(t('mAppendNext')+' '+next.label)+(next.scan?'<small class="m-scan">'+esc(next.scan)+'</small>':''):t(received?'mProgressHelp':'mPlanHelp'))+'</div>'+
       button('nextBatch',t(next?'mPlanNext':'mCopyNext'),'green')+'</section>'+
       (received?'<div class="m-part">'+link('partial',t('mSavePart'))+' <small>'+t('mPartNote')+'</small></div>':'')
     actions.nextBatch=async hit=>{
       const request=next?next.prompt:t('mNextBatch')
       try{
         await navigator.clipboard.writeText(request)
         if(!hit.isConnected)return
         hit.textContent='✓ '+t('copied')+' · '+(next?next.index:request)
         // The next paste replaces an outline, but appends to an existing batch.
         area.focus({preventScroll:true})
         area.setSelectionRange(received?area.value.length:0,area.value.length)
         area.scrollTop=area.scrollHeight
       }catch{
         const input=box.ownerDocument.createElement('textarea')
         input.value=request;input.readOnly=true
         hit.replaceWith(input);input.select()
       }
     }
   }
   function problem(e,value){
     const code=({promptImport:'mPrompt',cutImport:'mCut',noUnit:'mNo'})[e.code]||e.code,at=e.at||'',messages=diagnostics(e)
     let title=tr('mBad',messages.length),help=messages.slice(0,3).map(x=>x.message).join('\n'),key='repair',label='mFix'
     let request=t('mAskFix')+'\n'+messages.map(x=>x.path+' '+x.message).join('\n')
     if(code==='mMismatchPlan'||code==='mCopiedSchema'){title=t(code);help='';key='second';label='mBack2'}
     else if(code==='mPrompt'){title=t(code);help=t('mReply');key='second';label='mBack2'}
     else if(code==='mNo'){title=t(code);help=t('mOnly');label='mCopyOnly';request=t('mAskOnly')}
     else if(code==='mCut'){title=t(code);help=t('mContinue');label='mCopyMore';request=t('mAskContinue')}
     else if(code==='doubt'){title=t('mDoubt');help=at.replace(/^#\d+ · /,'')||t('mDoubt');key='first';label='mBack1'}
     else if(code==='large'||(code==='count'&&(value?.questions?.length>100||value?.lessons?.length>20||at==='1–100'))){
       title=t('mBig');help=t('mLimit');key='second';label='mBack2'
     }else if(code==='batchMissing'){title=t('mMissing')+' '+at;help=t('mFillGap')+' '+t('mPartNote');key='partial';label='mSavePart'}
     else if(code==='backupErr'){title=t('mBusy');help='';key='first';label='mBack1'}
     const loc=messages.map(x=>x.path).join(' / ').replace(/L(\d+) · C(\d+)/g,(_,l,c)=>tr('mAt',l,c))
     box.innerHTML='<section id="error" role="alert"><b>'+esc(title)+'</b><div>'+esc(help)+'</div>'+button(key,t(label),'small')+
       (at&&code!=='doubt'?'<details><summary>'+t('mTech')+'</summary>'+esc(loc)+'</details>':'')+'</section>'
     actions.repair=async hit=>{
       try{await navigator.clipboard.writeText(request);hit.textContent='✓ '+t('copied')}
       catch{const el=box.ownerDocument.createElement('textarea');box.append(el);el.value=request;el.select()}
     }
   }
   async function load(files){
     if(!files.length)return
     const ticket=++revision
     foot.innerHTML=prev;box.replaceChildren()
     try{
       D.assert(files.length<=100&&files.reduce((sum,f)=>sum+f.size,0)<=limit,'large')
       const parts=[]
       for(const f of files){
         const bytes=await f.arrayBuffer()
         try{parts.push(new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/\r\n?/g,'\n'))}
         catch{D.fail('json','#'+(parts.length+1))}
       }
       if(!area.isConnected||revision!==ticket)return
       d.cuts=[];let n=0
       for(const part of parts.slice(0,-1)){n+=part.length;d.cuts.push(n++)}
       area.value=parts.join('\n');resetEdits()
     }catch(e){if(revision===ticket)problem(e)}
   }
   file.onchange=()=>{load([...file.files]);file.value=''}
   body.ondragover=e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()}
   body.ondrop=e=>{if(e.dataTransfer.files.length){e.preventDefault();load([...e.dataTransfer.files])}}
   // Reparse the original batches after attaching media or shortening a title.
   // Replacing the draft with the merged unit would lose facts and origins.
   function resetEdits(pasted=false){
     delete d.attachments;delete d.titleEdit
     undoText=null;updated.replaceChildren()
     check(false,pasted)
   }
   actions.undoBatch=()=>{
     if(undoText===null)return
     area.value=undoText;d.cuts=[];resetEdits()
   }
   // A tap to open the mobile paste menu can collapse the boost selection
   // inside another object. Route complete revisions by batch, not caret.
   area.onpaste=e=>{
     const incoming=e.clipboardData?.getData('text/plain')
     if(!incoming||!area.value||area.value.length+incoming.length+1>limit)return
     if(area.selectionStart===0&&area.selectionEnd===area.value.length)return
     try{
       const old=new Map(),add=new Map()
       readUnits(area.value,limit,old,new Set(d.cuts),true)
       readUnits(incoming,limit,add,new Set(),true)
       if(!old.batchTotal||!add.batchTotal||add.spans.size!==1||!old.spans.has(add.origins.batch))return
     }catch{return} // Malformed input still goes through the normal error UI.
     e.preventDefault()
     const original=area.value
     area.value+='\n'+incoming;d.cuts=[];resetEdits(true)
     if(undoText!==null)undoText=original
   }
   area.oninput=()=>{
     // A multiline paste may dispatch more input events after normalization.
     if(area.value===d.reply)return
     d.cuts=[];resetEdits(true)
   }
   actions.partial=()=>check(true)
   function check(partial=false,pasted=false){
     const ticket=++revision
     d.reply=area.value;remember()
     foot.innerHTML=prev;box.replaceChildren()
     let value
     const notes=new Map()
     try{
       if(!d.reply.trim()&&!d.cuts.length)return
       const parsed=readReply(d.reply,notes,new Set(d.cuts),partial)
       if(notes.has('batchDuplicate'))updated.textContent=t('batchDuplicate')+' · '+notes.get('batchDuplicate')
       if(parsed.outline)return progress()
       if(parsed.received){
         if(job.fixed){
           const report=Planner.accept(job,d.reply,new Set(d.cuts))
           if(!report.ok)D.fail(report.code,report.at)
         }
         return progress(parsed.received,parsed.total)
       }
       value=parsed.value
       if(d.attachments){
         D.assert(value.version===3&&(!Object.hasOwn(value,'media')||Array.isArray(value.media)),'invalid')
         value.media=[...(value.media||[]),...d.attachments]
       }
       if(typeof d.titleEdit==='string')value.title=d.titleEdit
       const need=value.version===3?missingFiles(value):[]
       if(need.length){
         box.innerHTML='<div class="m-card">'+tr('mNeed',need.length)+' · '+esc(need.join(', '))+'<input id="extras" type="file" multiple accept=".png,.jpg,.jpeg,.wav,.mp3"><div role="alert"></div></div>'
         find('#extras').onchange=async e=>{
           const files=[...e.target.files]
           e.target.value=''
           try{
             const media=[]
             D.assert(files.length<=16&&files.reduce((sum,f)=>sum+f.size,0)<=limit,'large')
             for(const f of files){
               const match=/^([a-z][a-z0-9-]{0,47})\.(png|jpe?g|wav|mp3)$/i.exec(f.name)
               D.assert(match&&need.includes(match[1].toLowerCase()),'link')
               const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',mp3:'audio/mpeg',wav:'audio/wav'}[match[2].toLowerCase()]
               const bytes=new Uint8Array(await f.arrayBuffer())
               let binary=''
               for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
               media.push({id:match[1].toLowerCase(),mime,base64:btoa(binary)})
             }
             if(ticket!==revision||!area.isConnected)return
             const next=JSON.stringify({...value,media:[...(value.media||[]),...media]})
             D.assert(D.size(next)<=limit,'large')
             d.attachments=[...(d.attachments||[]),...media];check(partial)
           }catch(err){if(ticket===revision)find('#preview [role=alert]').textContent=t(err.code==='large'?'mBig':'mLinkErr')}
         }
         return
       }
       if(typeof value.title==='string'&&[...value.title].length>40){
         box.innerHTML='<label>'+t('shortTitle')+' '+[...value.title].length+'<input class="px-in" id="shortTitle" value="'+esc(value.title)+'"></label>'+button('rename',t('useTitle'))
         actions.rename=()=>{d.titleEdit=find('#shortTitle').value;check(partial)}
         return
       }
       validateImport(value,notes)
       D.assert(D.size(JSON.stringify(value))<=limit,'large')
       // Existing standalone files are still importable from the direct-paste route.
       const standalone=!job.fixed||(!notes.batchTotal&&!job.pdf&&value.id!==job.id&&!d.planned)
       const report=Planner.assess(value,notes,job,standalone)
       const collision=unit(value.id)
       let choice=collision?'':'add'
       const sample=value.lessons.map(l=>detail(l.goal,[l.intuition,l.principle,...l.example,l.trap].join('\n'))).join('')+
         value.questions.map(q=>detail(q.stem,[...q.options.map((o,i)=>'ABCDEFGH'[i]+'. '+o),answerText(q),...q.steps,...q.feedback,q.ref].join('\n'))).join('')
       const warnings=importWarnings(notes)
       box.innerHTML='<section class="m-card"><b>✓ '+t('mRead')+' · '+esc(value.title)+'</b><div>'+stats(value)+'</div>'+
         (notes.has('batchMissing')?'<p>'+t('mMissing')+' '+notes.get('batchMissing')+' · '+t('mPartNote')+'</p>':'')+
         (notes.has('merged')?'<small>'+tr('mCombined',notes.get('merged'))+'</small>':'')+
         '<details><summary>'+t('mPeek')+'</summary>'+opts('subject',D.kinds,value.subject||'auto')+sample+'</details></section>'+
         (warnings?'<div class="m-warnings" role="note"><b>'+t('mCheck')+'</b><div>'+esc(warnings)+'</div></div>':'')+
         '<small>'+(notes.has('fixProse')?t('mSkipped'):'')+t('mReview')+'</small><div>'+link('append',t('mAppend'))+'</div>'
       if(report.reviewScope.length)box.insertAdjacentHTML('beforeend','<div class="m-depth" role="note" id="scopeCheck">'+esc(tr('mScopeCheck',report.reviewScope.join(', ')))+'</div>')
       if(report.unmatchedRefs.length)box.insertAdjacentHTML('beforeend','<div class="m-depth">'+t('mRefCheck')+' · '+report.unmatchedRefs.join(', ')+'</div>')
       if(report.unfilled)box.insertAdjacentHTML('beforeend','<div class="m-depth">'+t('mNoLesson')+'</div>')
       if(notes.meta.length)box.insertAdjacentHTML('beforeend','<div class="m-depth"><b>'+t('mAssume')+'</b>'+
         notes.meta.map(m=>'<div>#'+m.batch+' · '+esc(m.assumptions)+' / '+esc(m.skipped)+'</div>').join('')+'</div>')
       report.depths.forEach(({chars,min,steps,weak},i)=>{
         if(!weak)return
         const key='boost'+i
         box.insertAdjacentHTML('beforeend','<div class="m-depth">'+tr('mThin',i+1,steps,chars,min)+' '+button(key,t('mBoost'),'small')+'</div>')
         actions[key]=async hit=>{
           const origin=notes.origins.lessons[i]||{batch:notes.origins.batch,index:i+1}
           const [start,end]=notes.spans.get(origin.batch)
           const original=area.value.slice(start,end)
           const full=Planner.create({...d,task:'Lesson',quick:false},lang)
           const batch=full.batches[origin.batch-1]||full.batches[0]
           const request=tr('mRewrite',origin.index)+'\n'+batch.prompt+'\n'+original
           try{
             await navigator.clipboard.writeText(request)
             if(ticket!==revision||!area.isConnected)return
             hit.textContent=t(notes.batchTotal?'mReplace':'mSelected')
             if(batch.scan&&!hit.nextElementSibling)hit.insertAdjacentHTML('afterend','<small class="m-scan">'+esc(batch.scan)+'</small>')
             area.focus({preventScroll:true});area.setSelectionRange(start,end)
           }catch{
             const field=box.ownerDocument.createElement('textarea')
             field.value=request;hit.after(field);field.select()
           }
         }
       })
       function ready(){
         const lessons=value.lessons.length
         foot.innerHTML=prev+button('fight',t('mFight'),lessons?'':'gold')+(lessons?button('learn',t('mGo'),'gold'):'')
       }
       if(collision){
         box.insertAdjacentHTML('beforeend','<b>'+t('mConflict')+'</b>')
         foot.innerHTML=prev+(state.units.includes(collision)?button('update',t('mUpdate')):'')+button('copyAs',t('mSaveAs'),'gold')
         actions.update=()=>{choice='update';ready()}
         actions.copyAs=()=>{choice='copy';ready()}
       }else ready()
       async function commit(route){
         if(!choice||ticket!==revision||dialog.inert)return
         dialog.inert=true
         try{
           const u={...value},subject=find('#subject').value
           if(subject!==(u.subject||'auto'))u.subject=subject
           if(choice==='copy')for(let n=2;unit(u.id);n++)u.id=value.id.slice(0,42)+'-'+n
           if(u.media?.length)await decodeMedia([u])
           if(ticket!==revision||!dialog.isConnected||!dialog.open)return
           const hadMaterials=Links.list().length>0
           const candidate=choice==='update'?replaceUnit(collision,u):{...state,units:state.units.concat(u)}
           state=Vault.inspect(candidate)
           await save()
           dialog.onclose=null
           keep('wizard',job.volume<job.volumes?JSON.stringify({...d,reply:'',cuts:[],titleEdit:undefined,attachments:undefined,volume:job.volume+1,step:2,open:false}):'');if(!hadMaterials)Adventure.mark(1)
           enter(route,u.id);notify('reviewHint')
         }catch(err){foot.innerHTML=prev;problem(err,value)}
         finally{dialog.inert=false}
       }
       actions.fight=()=>commit('fight')
       actions.learn=()=>commit('learn')
     }catch(e){
       if(job.fixed&&notes.batchTotal&&notes.batchTotal!==job.batches.length)
         return problem({code:'mMismatchPlan'})
       if(pasted&&e.code==='batchConflict'&&notes.conflictRanges){
         try{
           const change=updatedPaste(d.reply,notes.conflictRanges,job)
           undoText=change.before
           area.value=change.after
           check()
           updated.innerHTML=esc(tr('mUpdatedBatch',change.numbers.join(', ')))+button('undoBatch',t('undo'),'small')
           updated.scrollIntoView({block:'nearest'})
           return
         }catch(invalid){e=invalid}
       }
       problem(e,value)
     }
   }
   check()
 }
 function replaceUnit(old,next){
   const id=old.id,realm={...state.realm},records={...state.records}
   const run=JSON.parse(realm.qg_realm_run||'null')
   D.assert(state.run?.unit!==id&&!run?.queue.some(k=>k.startsWith(id+'/'))&&
     !run?.cfg.subjects?.includes('s-'+id)&&!run?.cfg.exams?.includes('e-'+id),'backupErr')
   const keep=new Set((next?.questions||[]).filter(q=>old.questions.some(x=>x.id===q.id&&x.stem===q.stem)).map(q=>id+'/'+q.id))
   function prune(obj){
     for(const key of Object.keys(obj||{}))if(key.startsWith(id+'/')&&!keep.has(key))delete obj[key]
   }
   prune(records)
   for(const key of ['qg_realm_qstats','qg_realm_wrong','qg_realm_favorites','qg_realm_learn']){
     if(!realm[key])continue
     const data=JSON.parse(realm[key])
     if(key==='qg_realm_learn'){
       if(JSON.stringify(old.lessons)!==JSON.stringify(next?.lessons)){
         prune(data.les);prune(data.rev)
         if(data.last?.p===id)data.last=null
       }
     }else prune(key==='qg_realm_favorites'?data.items:data)
     realm[key]=JSON.stringify(data)
   }
   return {...state,records,realm,units:next?state.units.map(u=>u===old?next:u):state.units.filter(u=>u!==old)}
 }
 function enter(route,id){
   Adventure.flushInk()
   go('adventure',{route,id})
 }
 function library(w,connect=false){
   const {body,foot,dialog,actions,find}=shell(w,t('books'))
   const units=Links.list(),progress=JSON.parse(state.realm?.qg_realm_learn||'{}').les||{}
   body.innerHTML=Links.recovery(false)+Links.recovery(true)
   if(!units.length)body.innerHTML+='<p>'+t('mNone')+'</p>'
   units.forEach((u,i)=>{
     const local=state.units.includes(u)&&!personal
     const done=u.lessons.filter((l,j)=>progress[u.id+'/l'+(j+1)]?.done).length
     body.insertAdjacentHTML('beforeend','<section class="m-book"><div class="m-row"><div class="m-name"><b>'+esc(u.title)+'</b><small>'+stats(u)+' · '+tr('mDone',done)+'</small></div>'+
       (u.lessons.length?button('study'+i,t('study'),'blue'):'')+button('fight'+i,t('mQuiz'))+button('more'+i,'⋯')+'</div>'+
       '<div class="m-extra" id="extra'+i+'" hidden>'+(local?'<label>'+t('mChangeSubject')+' '+opts('subject'+i,D.kinds,u.subject||'auto')+'</label>':'')+
       button('export'+i,t('mExport'),'small')+(local?button('delete'+i,t('mDelete'),'red small'):'')+'</div></section>')
     actions['study'+i]=()=>enter('learn',u.id)
     actions['fight'+i]=()=>enter('fight',u.id)
     actions['more'+i]=()=>{const el=find('#extra'+i);el.hidden=!el.hidden}
     actions['export'+i]=()=>download(u,u.id+'.json')
     if(local){
       const subject=find('#subject'+i)
       subject.setAttribute('aria-label',t('subject'))
       subject.onchange=async()=>{
         const changed={...u,subject:subject.value}
         state=Vault.inspect({...state,units:state.units.map(x=>x===u?changed:x)})
         await save();enter('library')
       }
       actions['delete'+i]=async()=>{
         if(!await w.bookConfirm(t('mRemove'),u.title))return
         try{state=Vault.inspect(replaceUnit(u,null));await save();enter('library')}
         catch{w.bookToast(t('mBusy'))}
       }
     }
   })
   if(personal){
     foot.innerHTML=button('leave',t('leave'),'gold')
     actions.leave=()=>Adventure.exit('demo')
     return
   }
   body.insertAdjacentHTML('beforeend','<details id="folders"><summary>'+t('mFolder')+'</summary>'+Links.actions()+'</details>')
   const folder=find('#folders')
   function reconnect(){
     folder.open=true
     folder.scrollIntoView({block:'nearest'})
     find('[data-action=reconnect]')?.click()
   }
   body.onclick=async e=>{
     const hit=e.target.closest('[data-action]')
     if(!hit)return
     const [action,kind]=hit.dataset.action.split(':')
     if(action==='relink')return reconnect()
     if(action==='discard'){
       if(!await w.bookConfirm(t('discard'),t('discardConfirm')))return
       if(kind==='quick')state.run=null
       else delete state.realm.qg_realm_run
       save();enter('library');return
     }
     Links.command(action,dialog,()=>enter('library'))
   }
   foot.innerHTML=button('showcase',t('mShowcase'))+button('add','＋ '+t('newBook'),'gold')
   actions.showcase=()=>{dialog.close();Adventure.exit('showcase')}
   actions.add=()=>{dialog.close();wizard(w,true)}
   if(connect)reconnect()
 }
 async function restore(w,file){
   const {body,foot,dialog,actions}=shell(w,t('mRestore'))
   body.textContent=t('wait')
   try{
     D.assert(file.size<=Vault.limit,'large')
     const data=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
     const value=Vault.inspect(D.parse(data,Vault.limit))
     body.innerHTML='<b>'+value.units.length+' '+t('units')+'</b><p>'+t('overwrite')+'</p>'
     foot.innerHTML=button('backup',t('backup'))+button('restore',t('mRestore'),'gold')
     actions.backup=()=>download()
     actions.restore=async()=>{
       if(dialog.inert)return
       dialog.inert=true
       dialog.oncancel=e=>e.preventDefault()
       try{
         await decodeMedia(value.units)
         await Vault.restore(value,warning,state)
         Links.forgetLive();state=value;warning('');enter('settings')
       }catch(err){body.textContent=t(err.code||'backupErr')}
       finally{dialog.inert=false;dialog.oncancel=null}
     }
   }catch(err){body.textContent=t(err.code||'backupErr')}
 }
 function reuse(w){
   const dialog=w.document.querySelector('#materials[open]')
   if(!dialog)return false
   if(!dialog.contains(w.document.activeElement))dialog.focus({preventScroll:true})
   return true
 }
 function open(w,route,file){
   if(reuse(w))return
   if(route==='library'||route==='reconnect')return library(w,route==='reconnect')
   if(personal)return
   if(route==='restore')return restore(w,file)
   wizard(w)
 }
 function ready(w,target){
   if(reuse(w))return
   if(target?.route==='create'&&!personal)return wizard(w)
   if(target?.route==='learn'||target?.route==='fight'||target?.route==='settings')return w.bookStart(target.route,target.id)
   if(target?.route==='library'&&!draft().open)return library(w)
   if(!personal&&draft().open)wizard(w)
 }
 return {open,ready,enter}
})()
