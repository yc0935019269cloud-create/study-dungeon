// New feature for the local upgrade demonstration. No course files or player saves.
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
test('XP remaining survives level-up, carry and reload',()=>{
  const context=vm.createContext({window:{QB:{subjects:[]}},
    Store:{profile:{activeClass:'knight',classes:{},pets:{}},upg:()=>0}})
  for(const name of ['content','run'])vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../core/game',name+'.js'),'utf8'),context)
  const values=vm.runInContext(`(()=>{
    const r=Run.create({cls:'knight'},[])
    const atStart=r.xpLeft()
    r.gainXp(17)
    const restored=new Run(JSON.parse(JSON.stringify(r.s)))
    const left=restored.xpLeft()
    restored.gainXp(24)
    return [atStart,left,restored.p.lv,restored.p.xp,restored.xpLeft()]
  })()`,context)
  assert.deepEqual(Array.from(values),[40,23,2,1,69])
})
