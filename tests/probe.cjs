const fs=require('node:fs'),vm=require('node:vm')
const ctx=vm.createContext({window:{QB:{subjects:[{id:'test',theme:'math'}]}},
 Store:{profile:{classes:{},activeClass:'knight',pets:{}},upg:()=>0,record(){},saveRun(){},petXp(){return 0}}})
for(const name of ['content','run'])vm.runInContext(fs.readFileSync('js/'+name+'.js','utf8'),ctx)
const result=vm.runInContext('('+function(){
 Math.random=()=>.64
 const combat=C.CLASSES.map(k=>{
   const r=Run.create({cls:k.id},['a','b','c'])
   r.s.phase='battle';r.s.floor=1;r.s.mon={hp:500,maxHp:500,traits:[],mechs:[],atk:9}
   const act=ok=>r.resolve({id:ok?'a':'b',type:'single'},{ok})
   const x=act(true),y=act(false)
   return [k.id,k.skills.map(s=>[s.id,s.lv,s.cd]),r.p.hp,r.s.mon.hp,r.s.combo,x,y]
 })
 const r=Run.create({},[]);r.p.xp=17
 return {combat,left:r.xpLeft?.()??null,progress:r.xpPercent?.()??null}
}.toString()+')()',ctx)
process.stdout.write(JSON.stringify(result))
