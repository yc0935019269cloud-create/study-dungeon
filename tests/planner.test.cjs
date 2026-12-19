const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')
const game=read('web/game.js')
const D=require('../core/engine.js')
const Planner=new Function('D','t',read('web/lang.js')+'\n'+read('web/content.js')+'\n'+
  game.slice(game.indexOf('function readUnits('),game.indexOf('function ingest('))+
  read('web/planner.js')+'\nreturn Planner')(D,k=>k)
const source='[[PDF 1 · 1]]\n第1章 面積\n面積規則\n[[PDF 1 · 2 ?]]\n[[PDF 1 · 3]]\n第2章 單價\n單價規則'
const job=Planner.create({notes:source})
function batch(n){
 const unit=JSON.parse(read('prompts/lesson.txt').split('\n').find(l=>l.startsWith('{"version"')))
 for(const q of unit.questions)q.stem+=' '+n
 return {...unit,id:job.id,title:job.title,subject:job.subject,batch:{index:n,total:2},meta:{assumptions:'A',skipped:'B'}}
}
test('each prompt carries only its own excerpt, scan request and fixed fields',()=>{
 for(let locale=0;locale<3;locale++){
   const {batches}=Planner.create({notes:source},locale)
   assert.equal(batches.length,2)
   assert(batches[0].scan.includes('2')&&!batches[1].scan)
   assert(!batches[0].prompt.includes('單價規則'))
   assert(batches[1].prompt.includes('單價規則')&&batches[1].prompt.includes('"index":2,"total":2'))
   assert(!batches[1].prompt.includes('面積規則'))
   assert(!Planner.create({notes:source,quick:true},locale).batches[0].prompt.includes('"states"'))
 }
})
test('no loss splitting symbols, scan-only packets, long volumes and headings',()=>{
 const raw='🦊'.repeat(6600)
 assert.equal(Planner.plan(raw).map(p=>p.text).join(''),raw)
 const notes=Array.from({length:34},(_,i)=>'## '+i+'\ntext').join('\n')
 const j=Planner.create({notes,volume:3,mCode:'x'.repeat(48)})
 assert.equal(j.id.length,48)
 assert.equal(j.batches.length,2)
 assert.equal(j.volumes,3)
 assert.deepEqual(Planner.plan(Array.from({length:7},(_,i)=>'[[PDF 1 · '+(i+1)+' ?]]').join('\n')).map(b=>b.scans.length),[3,3,1])
})
test('restart from serialized replies with strict validation, conflicts and ordered metadata',()=>{
 const a=batch(1),b=batch(2),check=(...list)=>Planner.accept(job,list.map(x=>JSON.stringify(x)).join('\n'))
 assert.equal(check(b).next,1)
 assert.equal(check(a).next,2)
 assert.equal(check(a,b).action,'expand')
 assert.deepEqual(check(b,a).meta.map(m=>m.batch),[1,2])
 assert(!('meta' in check(b,a).value))
 assert.equal(check(a,{...a,meta:{...a.meta,skipped:'X'}}).code,'batchConflict')
 for(const meta of [null,[],{assumptions:'A'},{...a.meta,extra:1},{...a.meta,skipped:'<script>'}]){
   assert.equal(check({...a,meta}).ok,false)
 }
 assert.equal(check({...b,batch:{index:1,total:1}}).ok,false)
 a.questions[0].answer='Z'
 assert.equal(check(a).ok,false)
})
test('full depth requires practice separate from check, not just long text',()=>{
 const l=batch(1).lessons[0]
 l.example=['a','b','c'].map(x=>x.repeat(35))
 for(const k of ['intuition','principle','trap'])l[k]='文字'.repeat(45)
 assert(Planner.depth(l,0,false).weak)
 assert(!Planner.depth(l,0,true).weak)
 l.pages=[{type:'interactive',body:'reason',states:[{result:'A'},{result:'B'}]},{type:'trial',body:'practice',qids:['q1']}]
 assert(!Planner.depth(l,0,false).weak)
 l.pages[1].qids=['q2']
 assert(Planner.depth(l,0,false).weak)
})

test('resuming after a failed attempt preserves valid batches',()=>{
 const a=Planner.append(job,null,JSON.stringify(batch(1)))
 const retry=Planner.append(job,JSON.parse(JSON.stringify(a)),'{"error":"missing"}')
 assert.equal(retry.action,'repair')
 assert.equal(retry.raw,a.raw)
 const b=Planner.append(job,retry,JSON.stringify(batch(2)))
 assert.deepEqual(b.received,[1,2])
 assert.equal(b.next,null)
 assert.equal(b.value.lessons[1].check,'q4')
})

test('all task templates carry the assignment, with CRLF and page numbers intact',()=>{
 for(const task of ['Lesson','Bank','Source','Explain','Rich']){
   for(let locale=0;locale<3;locale++){
     const j=Planner.create({notes:source.replaceAll('\n','\r\n'),task:task==='Rich'?'Lesson':task,rich:task==='Rich'},locale)
     assert.equal(j.batches.length,2)
     for(const b of j.batches){
       assert(b.prompt.includes(b.source))
       assert(b.prompt.includes('"index":'+b.index+',"total":2'))
       if(task==='Lesson'){
         assert(!b.prompt.includes('"error":'))
         assert(b.prompt.includes('ref'))
         assert(!b.prompt.includes('undefined'))
         assert.equal(Planner.accept(j,b.prompt.trim().split('\n').at(-1)).code,'mCopiedSchema')
       }
     }
   }
 }
})

test('independent prompts retain reasoning checks, transfer and scan limits in all languages',()=>{
 for(const [locale,checks] of [
   [0,['反例','同類量','直接拼合','只換數字','未核對']],
   [1,['counterexample','within a dimension','direct fit','new decision','unverified']],
   [2,['反例','同種の量','等積','新たな判断','未確認']]
 ]){
   for(const rich of [false,true]){
     const batch=Planner.create({notes:source,rich},locale).batches[0]
     for(const phrase of checks)assert(batch.prompt.includes(phrase),phrase)
     assert(batch.prompt.includes(batch.source))
     assert(batch.prompt.includes('"index":1,"total":2'))
   }
 }
})

test('lesson prompts and second review distinguish assumptions and preserve valid alternatives',()=>{
 const markers=[['必要條件','別解','同一組條件','具體錯步'],['necessary conditions','valid alternative','same conditions','specific mistake'],['必要条件','別解','同じ条件','誤りの原因']]
 for(const [locale,[condition,alternative,fix,mistake]] of markers.entries()){
   for(const rich of [false,true]){
     const job=Planner.create({notes:source,rich},locale)
     for(const {prompt} of job.batches){
       for(const phrase of [condition,alternative,fix])assert(prompt.includes(phrase),phrase)
       if(!rich)assert(JSON.parse(prompt.trim().split('\n').at(-1)).lessons[0].trap.includes(mistake))
     }
   }
   assert(read('prompts/review/'+['zh','en','ja'][locale]+'.txt').includes(alternative))
 }
})

test('review an unsupported converse within its own batch without changing the answer or depth',()=>{
 for(const [locale,[ref,claim,plain,guard]] of [
   ['積分達標時，可以換票。','只有積分達標才能換票。','本例積分足夠，可以換票。','只有 A 才 B'],
   ['If the pass is valid, the gate opens.','The gate opens only if the pass is valid.','Here a valid pass opens the gate.','B only if A'],
   ['会員なら予約できる。','会員のときだけ予約できる。','この例では会員なので予約できる。','AのときだけB']
 ].entries()){
   const j=Planner.create({notes:'## A\n'+ref+'\n## B\n'+ref},locale)
   assert(j.batches.every(b=>b.prompt.includes(guard)))
   const a=batch(1),b=batch(2)
   for(const u of [a,b]){
     u.title=j.title
     for(const q of u.questions)q.ref=ref
     u.lessons[0].principle=plain
   }
   const check=()=>Planner.accept(j,[b,a].map(u=>JSON.stringify(u)).join('\n'))
   assert.deepEqual(check().reviewScope,[])
   b.lessons[0].principle=claim
   const r=check()
   assert(r.ok)
   assert.deepEqual(r.reviewScope,[2])
   assert.equal(r.value.questions[2].answer,b.questions[0].answer)
   assert.deepEqual(r.depths[1],Planner.depth(b.lessons[0],locale,false))
   b.questions[1].ref=claim
   assert.deepEqual(check().reviewScope,[])
   b.questions[0].answer='Z'
   assert.equal(check().ok,false)
 }
})

test('PDF page headers always travel with text or an explicit image request',()=>{
 const mark='[[PDF 1 · 1]]\n'
 for(const line of ['A'.repeat(6100),'Energy and motion. '.repeat(330).trim(),'🦊'.repeat(7000),'## Topic\n'+'B'.repeat(5984)]){
   const chunks=Planner.plan(mark+line)
   assert(chunks.length>1)
   assert(chunks.every(c=>c.range==='PDF 1 · 1'&&c.text.startsWith(mark)&&c.text.length<=6000&&
     c.text.slice(mark.length).trim()&&!/[\uD800-\uDFFF]/u.test(c.text)))
   assert.equal(chunks.map(c=>c.text.slice(mark.length)).join(''),line)
 }
 const line='Energy and motion. '.repeat(330).trim()
 const groups=Planner.plan(mark+line+'\n[[PDF 1 · 2 ?]]')
 assert.equal(groups.length,2)
 assert.deepEqual(groups[1].scans,['2'])
 assert.equal(groups[1].range,'PDF 1 · 1–2')
 assert.equal(groups.map(c=>c.text.replace(/^\[\[PDF .+?\]\]\n?/gm,'')).join('').trim(),line)
 const scans=Planner.create({notes:'[[PDF 1 · 1 ?]]\n## AA\nabc\n## BB\nxyz'}).batches
 assert.equal(scans.length,2)
 for(const b of scans){
   assert(b.scan.includes('1'))
   assert(b.source.startsWith('[[PDF 1 · 1 ?]]'))
   assert(b.prompt.includes('第 1 頁無影像，未核對'))
 }
 const blocks=Planner.plan('[[PDF 2 · 4 ?]]\n'+'a'.repeat(14000)+'\n[[PDF 2 · 5]]\n## XY\nlast')
 assert.deepEqual(blocks.map(c=>c.scans),[['4'],['4'],['4'],[]])
 for(const c of Planner.plan('[[PDF 1 · 1]]\n\n[[PDF 1 · 2 ?]]')){
   assert(c.scans.length&&c.text.includes('?]]'))
 }
})
test('single plan rejects another plan, extra units, mismatched totals and out-of-range indexes',()=>{
 const single=Planner.create({notes:'[[PDF 1 · 1]]\nA long enough physics course on motion'})
 const one=batch(1);delete one.batch
 const old=Planner.append(single,null,JSON.stringify(one))
 assert(old.ok&&old.next===null)
 const valid={...one,batch:{index:1,total:1}}
 assert.equal(Planner.accept(single,JSON.stringify(valid)).next,null)
 const extra=structuredClone(one)
 for(const q of extra.questions)q.stem+=' extra'
 for(const reply of [
   JSON.stringify({...one,batch:{index:1,total:6}}),
   JSON.stringify({...one,batch:{index:2,total:1}}),
   [batch(1),batch(2)].map(x=>JSON.stringify(x)).join('\n'),
   [one,extra].map(x=>JSON.stringify(x)).join('\n')
 ]){
   const r=Planner.accept(single,reply)
   assert.equal(r.ok,false)
   assert.equal(r.action,'repair')
   assert(!r.next)
 }
 const refused=Planner.append(single,old,JSON.stringify(extra))
 assert(!refused.ok&&refused.raw===old.raw&&refused.rejected===JSON.stringify(extra))
 assert.equal(Planner.accept(single,JSON.stringify({...one,id:'other'})).code,'batchMismatch')
 const last=Planner.create({notes:Array.from({length:17},(_,n)=>'## Unit '+n+'\nContent').join('\n'),volume:2})
 assert.equal(last.batches.length,1)
 assert.equal(Planner.accept(last,JSON.stringify(batch(1))).code,'mMismatchPlan')
 const same=JSON.stringify(valid)
 assert.equal(Planner.accept(single,same+same).duplicates,1)
})
test('paste-only revision keeps strict imports, validates every version, supports restoration',()=>{
 const src=read('web/materials.js')
 const {revise,readUnits}=new Function('D','t','limit','Planner',
   game.slice(game.indexOf('function readUnits('),game.indexOf('function ingest('))+
   src.slice(src.indexOf('function updatedPaste('),src.indexOf('function paste(ui,'))+
   'return {revise:updatedPaste,readUnits}')(D,k=>k,1048576,Planner)
 function change(...units){
   const raw=units.map(x=>JSON.stringify(x)).join('\n'),notes=new Map()
   assert.throws(()=>readUnits(raw,1048576,notes),/batchConflict/)
   return revise(raw,notes.conflictRanges,job)
 }
 const a=batch(1),b=batch(2),c=structuredClone(a)
 c.lessons[0].goal='Updated'
 const update=change(a,b,c)
 assert.deepEqual(update.numbers,[1])
 assert.equal(Planner.accept(job,update.after).value.lessons[0].goal,'Updated')
 assert.deepEqual(Planner.accept(job,update.before).value.lessons[0],a.lessons[0])
 assert.equal(Planner.accept(job,update.after).value.lessons[1].check,'q4')
 assert.throws(()=>change(a,b,{...c,id:'other'}),/batchMismatch/)
 const bad=structuredClone(c)
 bad.questions[0].answer='Z'
 assert.throws(()=>change(a,b,bad),/answer/)
 assert.throws(()=>change(bad,b,c),/answer/)
 assert.throws(()=>change(a,b,bad,c),/answer/)
})

test('三語和分批提示均含名詞、網頁及 3D 規則，網頁程式碼不計入教學深度',()=>{
 for(const rich of [false,true])for(const notes of ['三角形',source])for(let locale=0;locale<3;locale++){
   for(const {prompt} of Planner.create({notes,rich},locale).batches){
     for(const key of ['"glossary"','"parts"','"html"','THREE r159'])assert(prompt.includes(key),key)
   }
 }
 const a=batch(1),b=batch(2)
 const term={zh:'形狀',parts:[],note:'輪廓'}
 for(const part of [a,b]){
   const lesson=part.lessons[0]
   lesson.glossary=[term]
   lesson.pages=[{type:'interactive',title:'圖',task:'旋轉',body:'先想一想',html:'<canvas></canvas>'+' '.repeat(5)+'x'.repeat(2000)},
                 {type:'trial',title:'練習',body:'判斷',qids:['q1']}]
   assert(Planner.depth(lesson,0,false).chars<320)
 }
 const result=Planner.accept(job,JSON.stringify(a)+'\n'+JSON.stringify(b))
 assert.equal(result.action,'expand')
 assert.deepEqual(result.value.lessons[1].glossary,[term])
 assert.equal(result.value.lessons[1].pages[0].html,b.lessons[0].pages[0].html)
 assert.deepEqual(result.value.lessons[1].pages[1].qids,['q3'])
})
