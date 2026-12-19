const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const D=require('../core/engine.js')
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8')
const js=read('web/game.js')
const {readUnits,validateImport,importWarnings}=new Function('D','t',
  js.slice(js.indexOf('function readUnits('),js.indexOf('function ingest('))+
  'return {readUnits,validateImport,importWarnings}')(D,k=>k)
function batch(n,facts){
  const p=JSON.parse(read('prompts/lesson.txt').split('\n').find(l=>l.startsWith('{"version"')))
  p.batch={index:n,total:2}
  if(facts!==undefined)p.facts=facts
  for(const q of p.questions)q.stem+=' ('+String.fromCharCode(64+n)+')'
  return p
}
function check(...parts){
  const notes=new Map()
  const unit=readUnits(parts.map(p=>JSON.stringify(p)).join('\n'),1048576,notes)
  assert.equal(validateImport(unit,notes),unit)
  return {unit,notes,warnings:importWarnings(notes)}
}
test('facts transport, numeric and definition mismatches, original ordering',()=>{
  const a=batch(1,{price:'8',name:'lens'}),b=batch(2,{price:'9',name:'retina'})
  const {unit,notes,warnings}=check(b,a,a)
  assert.equal(notes.get('batchDuplicate'),1)
  assert.match(warnings,/price.*#1 8.*#2 9.*name.*lens.*retina/)
  assert.equal(unit.lessons[1].check,'q4')
  assert(!('facts' in unit||'batch' in unit))
  assert.throws(()=>D.validate(a))
  assert.throws(()=>check(a,b,{...a,facts:b.facts}),/batchConflict/)
  assert(!check(a,{...b,facts:{Price:'８',name:' lens '}}).notes.has('factConflict'))
  assert(!check(batch(1),batch(2)).notes.has('factConflict'))
})
test('strict metadata, answers and links',()=>{
  for(const facts of [[],{},null,'bad',{x:3},{x:'  '},{x:'a'.repeat(361)},{x:'a',X:'b'},
    {x:'<a>'},Object.fromEntries(Array.from({length:65},(_,i)=>[i,'a']))]){
    assert.throws(()=>check(batch(1,facts),batch(2)),/badFacts/)
  }
  const a=batch(1,{x:'y'})
  a.questions[0].answer='Z'
  assert.throws(()=>check(a,batch(2)),/answer/)
  a.questions[0].answer='B'
  a.lessons[0].check='q9'
  assert.throws(()=>check(a,batch(2)),/link/)
  delete a.batch
  assert.throws(()=>check(a),/badFacts/)
})
test('unreachable totals and valid remainders',()=>{
  for(const amount of [0,8,16,22,30,38,44,15,18,28,37]){
    const a=batch(1,{price:'8 元/杯',sale:'每滿3杯折2元（可累計）'})
    a.lessons[0].example[0]='折後付了'+amount+'元'
    assert.equal(check(a,batch(2)).notes.has('priceConflict'),[15,18,28,37].includes(amount))
  }
})
test('literal leaks, signed fill and same graphic, no answer edits',()=>{
  const a=batch(1),b=batch(2)
  a.questions[0].options[1]='apple'
  a.questions[0].stem='This apple is ...'
  a.questions[1].answer='-2'
  a.questions[1].stem='Write +2 or -2'
  const {unit,warnings}=check(b,a)
  assert.match(warnings,/answerOverlap.*#1 \/ q1.*#1 \/ q2/)
  assert.equal(unit.questions[1].answer,'-2')
  a.questions[1].stem='Write -20'
  assert.doesNotMatch(check(a,b).warnings,/#1 \/ q2/)
  a.questions[0].stem='■■■ ?'
  a.questions[1].stem='■■■ again?'
  a.questions[1].answer='apple'
  assert.match(check(a,b).warnings,/#1 \/ q2/)
})
