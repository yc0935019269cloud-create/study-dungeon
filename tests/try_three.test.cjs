// 蘇白 · Compute numerical answers independently of the sample text.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const D=require('../core/engine.js')
const trial=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/try-three.js'),'utf8')+'\nphysicsTrial')
const close=(a,b)=>Math.abs(a-b)<1e-8
const key=(q,match)=>{
  const hits=q.options.map((v,i)=>match(v)?'ABCD'[i]:'').filter(Boolean)
  assert.deepEqual([...hits],[q.answer])
}
for(let lang=0;lang<3;lang++)test('Physics trial '+lang,()=>{
  const pack=D.validate(trial(lang))
  assert.equal(pack.questions.length,3)
  for(const q of pack.questions){
    assert.equal(q.steps.length,3)
    assert.equal(new Set(q.feedback).size,4)
    assert.ok(q.feedback.every(v=>v.length>=8))
  }
  const [car,ball,cart]=pack.questions
  // Reconstruct the final velocity using each acceleration and elapsed time.
  assert.deepEqual(car.stem.match(/\d+/g).sort(),['12','3','6'])
  key(car,v=>6+3*parseFloat(v)===12)
  // Central differences of position on either side of the apex.
  assert.match(ball.stem,/20 m\/s/)
  assert.match(ball.stem,/10 m\/s²/)
  const y=t=>20*t-5*t*t, top=2, h=0.1
  const velocity=(y(top+h)-y(top-h))/(2*h)
  const acceleration=(y(top+h)-2*y(top)+y(top-h))/(h*h)
  assert.ok(close(velocity,0)&&close(acceleration,-10))
  key(ball,v=>{
    const direction=v.startsWith(['向下','Down','下向き'][lang])?-1:1
    return close(direction*Number(v.match(/\d+/)[0]),acceleration)
  })
  // Compare work done by a constant force accelerating a 2 kg cart from rest.
  assert.deepEqual(cart.stem.match(/\d+/g),['3','6'])
  const force=8, mass=2
  function work(v){
    const t=v/(force/mass)
    return force*(v/2)*t
  }
  key(cart,v=>work(3)*parseFloat(v)===work(6))
})
