import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {Race,road,height,DOWN,UP,FINISH,gates,gateLane,randomSequence,limit} from '../game/src/course.js'
import {lines} from '../game/src/lines.js'

// Kept out of git: anyone could submit it to the leaderboard.
const lapFile=new URL('./clean-run.json',import.meta.url)
const lap=existsSync(lapFile)&&JSON.parse(readFileSync(lapFile))
function run(controls){
  const notices=[]
  const course=new Race((name,data)=>notices.push([name,data]))
  for(let tick=0;tick<10800&&!course.finished;tick++){
    const old=course.s
    course.update(1/120,controls(tick,course))
    assert.ok(course.s>=old,'distance never goes backwards')
    assert.ok(Number.isFinite(course.u)&&Math.abs(course.u)<3.58)
    assert.ok(course.energy>=0&&course.energy<=1)
    if(course.s>DOWN+.1&&course.s<UP){
      assert.equal(course.u,.36)
      for(const p of course.rivals)assert.ok(Math.abs(p.s-course.s)>1.1,'stand on separate steps')
    }
  }
  assert.ok(course.finished)
  assert.equal(course.s,FINISH)
  assert.equal(course.checks.length,FINISH+1)
  for(let i=1;i<=FINISH;i++)assert.ok(course.checks[i]>course.checks[i-1])
  assert.equal(course.split.length,4)
  assert.equal(course.split[3],course.t)
  assert.equal(notices.filter(([e])=>e==='tap').length,2)
  return {course,notices}
}
test('continuous route, 7 metre descent and usable readers',()=>{
  let prev=road(0)
  for(let i=1;i<=1740;i++){
    const s=i/10,x=road(s)
    assert.ok(Math.hypot(x.x-prev.x,x.z-prev.z)<.100001)
    assert.ok(Math.abs(x.a-prev.a)<.015)
    assert.ok(Math.abs(x.y-prev.y)<.05)
    prev=x
  }
  assert.equal(height(UP),-7)
  for(const gate of gates)for(let u of gate.lanes)assert.ok(gate.open.includes(gateLane(u,gate)))
})
test('a real sequence of steer and boost inputs can win without a bump',{skip:!lap&&'clean-run.json is not in the repo'},()=>{
  let i=0
  const {course,notices}=run(tick=>{
    if(lap[i+1]?.[0]<=tick)i++
    return {steer:lap[i][1],push:lap[i][2]}
  })
  assert.equal(course.rank,1)
  assert.equal(course.hits,0)
  assert.equal(course.misses,0)
  assert.equal(course.passes,6)
  assert.equal(course.t.toFixed(2),'41.98')
  assert.ok(notices.some(([key])=>key==='ready'))
})
test('losing, exhaustion and scrapes do not prevent finishing',()=>{
  const a=run(()=>({})).course
  const b=run(()=>({push:true})).course
  assert.equal(a.rank,4);assert.equal(b.rank,4)
  assert.ok(a.hits>0&&b.hits>0);assert.ok(a.t>b.t)
  assert.ok(a.rivals.every(p=>p.time>0&&p.time<a.t))
})
test('extreme lines and changing inputs complete all sections',()=>{
  for(let dir of [-1,1]){
    const r=run((tick,course)=>({steer:dir,push:tick%540<340})).course
    assert.ok(r.t<80)
  }
  let steer=0,push=false
  for(let seed=1;seed<=16;seed++){
    const rng=randomSequence(seed)
    run(tick=>{
      if(tick%53===0){steer=Math.round(rng()*2)-1;push=rng()>.38}
      return {steer,push}
    })
  }
})
test('each caption has a bundled voice take',()=>{
  for(let key of Object.keys(lines))assert.ok(existsSync(new URL('../game/public/voice/'+key+'.mp3',import.meta.url)),key)
})
