const {test}=require('node:test'),a=require('node:assert/strict')
const D=require('../core/engine.js'),demo=require('./fixture.cjs')
const q=demo.questions[0], r0=()=>D.encounter(D.quest(),true)
const write=(r,n)=>{for(let i=0;i<n;i++)a.ok(D.stroke(r,r.seq+1))}
test('all 8 classes and exact HP units',()=>{
  a.equal(Object.keys(D.jobs).length,8)
  for(const job of Object.keys(D.jobs)){
    const r=D.encounter(D.quest({job}),true)
    write(r,49);a.equal(r.hp,r.max);a.equal(r.enemy,r.maxEnemy-r.atk*49)
    write(r,1);a.ok(r.hp<r.max);a.equal(r.max-r.hp,r.debt)
    const hp=r.hp
    write(r,1);a.equal(r.hp,hp)
    write(r,49);a.equal(r.max-r.hp,2*(r.max-hp))
    a.equal(D.answer(r,q,'B'),true);a.equal(r.hp,r.max);a.equal(r.enemy,0)
    a.equal(D.answer(r,q,'B'),null);a.equal(D.stroke(r,r.seq+1),false)
  }
})
test('attack changes mid-question, no healing of unrelated HP',()=>{
  const r=r0();r.hp-=7;r.shield=3
  write(r,25);r.atk=20;write(r,25)
  a.equal(r.enemy/50,15);a.equal(r.debt,3)
  a.equal(D.stroke(r,r.seq),false)
  D.answer(r,q,'B');a.equal(r.dealt,20);a.equal(r.hp,63);a.equal(r.refund,3)
})
test('wrong answer, non-combat strokes and defeat',()=>{
  const r=r0();write(r,50);D.answer(r,q,'A');a.equal(r.hp,58);a.equal(r.refund,0)
  D.encounter(r,false);a.equal(D.stroke(r,51),false);a.equal(r.debt,0)
  D.encounter(r,true);r.hp=1;write(r,50);a.equal(r.hp,0);a.equal(D.answer(r,q,'B'),null)
})
test('review intervals and subjects',()=>{
  a.equal(D.review(null,false,12).due,12)
  a.equal(D.review(null,true,12).due,86400012)
  a.equal(D.calc(demo,q),true)
  a.equal(D.calc({...demo,subject:'other'},q),false)
  a.equal(D.calc({...demo,subject:'other'},{...q,subject:'math'}),true)
  a.equal(D.calc({...demo,subject:'auto'},q),true)
})
test('typed input and error handling',()=>{
  a.deepEqual(D.validate(D.parse('\uFEFF'+JSON.stringify(demo))),demo)
  for(const s of ['~{}','{"q":2,"\\u0071":1}','['.repeat(25)+']'.repeat(25),' '.repeat(1048577)])a.throws(()=>D.parse(s))
  for(const f of [
    p=>p.questions[0].answer='E',p=>p.id='constructor!',p=>p.lessons[0].check='wrong',
    p=>p.questions[0].stem=' ',p=>p.title='<img src=x>',p=>p.extra=1,p=>p.subject='unknown',
    p=>p.questions[1].id='q1',p=>p.questions[0].options=['a','Ａ','b','c'],
    p=>p.questions[0].ref='https://example.invalid',p=>p.lessons[0].example.pop(),
    p=>p.questions[0].feedback.pop(),p=>p.questions[0].options[1]=null,p=>p.questions[0].ref='\ud800',
    p=>p.questions[0].answer=['B'],p=>p.questions[0].steps[0]='x'.repeat(361)
  ]){const p=structuredClone(demo);f(p);a.throws(()=>D.validate(p))}
})
