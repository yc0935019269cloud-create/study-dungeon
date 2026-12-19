// 蘇白 · Public synthetic tests. Optional real response files stay outside the release.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const D=require('../core/engine.js')
const read=p=>fs.readFileSync(p,'utf8')
const source=file=>read(path.join(__dirname,'..','web',file))
const game=source('game.js'),ui=source('materials.js')
const {looksLikeOutline,readReply,validateImport}=new Function('D','limit','t',
  game.slice(game.indexOf('function readUnits('),game.indexOf('function ingest('))+
  ui.slice(ui.indexOf('function looksLikeOutline('),ui.indexOf('function paste(ui,'))+
  'return {looksLikeOutline,readReply,validateImport}')(D,1048576,k=>k)
function check(raw,boundaries=new Set()){
  const notes=new Map()
  const result=readReply(raw,notes,boundaries,false)
  if(result.value)validateImport(result.value,notes)
  return result
}
function unit(n,total=2){
  const u=JSON.parse(read(path.join(__dirname,'../prompts/lesson.txt')).split('\n').find(s=>s.startsWith('{"version"')))
  if(n)u.batch={index:n,total}
  for(const q of u.questions)q.stem+=' '+(n||0)
  return JSON.stringify(u)
}
const plan='章節大綱\n原點 $0\\text{ m}$，請回「下一批」\n'
const example=plan+'【完整 v3 格式範例（含 facts、batch）】\n'+unit(1,4)+'\n'
const prose='依大綱產出，例題用生活範例說明：\n'
const tail='\n若要繼續請回「下一批」'
test('plain plans, LaTeX, samples and actual units pasted together',()=>{
  for(const prefix of [plan,example,'Chapter outline\nExample\n'+unit(1,4)+'\nNext batch\n','章の目次\n見本\n'+unit(1,4)+'\n次のバッチ\n']){
    assert.deepEqual(check(prefix),{outline:true})
    assert.deepEqual(check(prefix+unit(1)),{received:1,total:2})
    assert.equal(check(prefix+unit(1)+unit(2)).value.questions.length,4)
  }
  assert.equal(check(prose+unit()+tail).value.questions.length,2)
  assert.equal(check('Here is batch 1/3 from the outline:\n'+unit(1,3)+'\nNext batch').received,1)
})
test('outline words cannot suppress damaged or untrusted material',()=>{
  const wrong=JSON.parse(unit())
  wrong.questions[0].answer='Z'
  for(const raw of [unit().slice(0,-2),'{"error":"add context"}','{"version":3,"id":,}','{"questions":[]}',JSON.stringify(wrong),unit(2),unit(1,3)+unit(3,3)]){
    assert.throws(()=>check(prose+raw+tail))
    assert.throws(()=>check(example+raw))
  }
  assert.throws(()=>check(plan+unit(),new Set([plan.length-1])))
  assert.throws(()=>check(read(path.join(__dirname,'../prompts/lesson.txt'))))
})
if(process.env.SD_PLAN_DIR)test('external outline and real batch corpus',()=>{
  const dir=process.env.SD_PLAN_DIR
  const plans=fs.readdirSync(dir,{recursive:true}).filter(f=>/plan.*\.txt$/.test(path.basename(f))&&!f.includes('.input'))
  assert.ok(plans.length>=31)
  for(const f of plans){
    const raw=read(path.join(dir,f))
    assert.equal(looksLikeOutline(raw),true,f)
    assert.deepEqual(check(raw),{outline:true},f)
  }
  const fixtures=path.join(dir,'免費版複驗2','精靈回歸')
  const rows=JSON.parse(read(path.join(fixtures,'cases.json')))
  assert.equal(rows.length,12)
  const batches=[]
  for(const row of rows){
    const raw=read(path.join(fixtures,row.file))
    assert.equal(looksLikeOutline(raw),row.outline,row.file)
    if(row.outline){
      assert.deepEqual(check(raw),{outline:true},row.file)
      assert.equal(check(raw+'\n'+unit(1)+'\n'+unit(2)).value.questions.length,4,row.file)
    }else batches.push(raw)
  }
  assert.equal(batches.length,4)
  for(const list of [batches,[...batches].reverse()]){
    const merged=check(list.join('\n')).value
    assert.equal(merged.lessons.length,4)
    assert.deepEqual(merged.lessons.map(l=>l.check),['q2','q4','q6','q8'])
    assert(!('facts' in merged || 'batch' in merged))
    assert.equal(merged.questions.length,batches.reduce((n,s)=>n+JSON.parse(s).questions.length,0))
  }
  console.log(plans.length,'plans and',rows.length,'labeled replies checked')
})
