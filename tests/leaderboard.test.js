import test from 'node:test'
import assert from 'node:assert/strict'
import {Race} from '../game/src/course.js'
import {Recorder,replay,STEP} from '../game/src/replay.js'
import {leaderboard,memoryStore,redisStore} from '../server/leaderboard.js'

// Plays a race the way main.js does, recording inputs as it goes.
function play(controls){
  const race=new Race(),log=new Recorder()
  for(let tick=0;!race.finished;tick++){
    const c=controls(tick);log.add(c);race.update(STEP,c)
  }
  return {time:race.t,rank:race.rank,moves:log.moves}
}
const slow=play(()=>({steer:0,push:false}))
const quick=play(tick=>({steer:0,push:tick%540<340}))
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const post=(api,body,ip='1.1.1.1')=>api.POST(new Request('http://x/api/scores',{method:'POST',headers:{'x-real-ip':ip},body:typeof body==='string'?body:JSON.stringify(body)}))
const top=async api=>(await (await api.GET()).json()).scores

test('a recorded race replays to exactly the same result',()=>{
  for(const run of [slow,quick]){
    const r=replay(JSON.parse(JSON.stringify(run.moves)))
    assert.equal(r.time,run.time);assert.equal(r.rank,run.rank)
  }
  assert.ok(quick.time<slow.time)
})
test('malformed or unfinished replays are refused',()=>{
  const bad=[null,{},[],[[0,0]],[[1,0,false]],[[0,2,false]],[[0,0,1]],[[0,.5,false]],[[0,0,false],[0,1,false]],[[0,0,false],[5.5,1,false]],
    [[0,0,false],[1e9,1,false]],Array.from({length:5000},(_,i)=>[i,i%2,false])]
  for(const moves of bad)assert.equal(replay(moves),null,JSON.stringify(moves)?.slice(0,60))
})
test('the server works out the time and ignores any claimed time',async()=>{
  const api=leaderboard(memoryStore())
  const res=await post(api,{initials:'jdc',player:id(1),moves:slow.moves,time:1})
  assert.equal(res.status,200)
  const data=await res.json()
  assert.equal(data.time,slow.time);assert.equal(data.place,1);assert.equal(data.improved,true)
  assert.deepEqual(data.scores,[{initials:'JDC',time:slow.time}])
  assert.deepEqual(await top(api),data.scores)
})
test('each player keeps only their best time, and shared initials stay separate',async()=>{
  const api=leaderboard(memoryStore())
  await post(api,{initials:'AB',player:id(1),moves:quick.moves})
  const worse=await (await post(api,{initials:'AB',player:id(1),moves:slow.moves})).json()
  assert.equal(worse.improved,false);assert.equal(worse.best,quick.time);assert.equal(worse.place,1)
  assert.equal((await top(api)).length,1)
  const other=await (await post(api,{initials:'AB',player:id(2),moves:slow.moves})).json()
  assert.equal(other.place,2);assert.equal(other.scores.length,2)
})
test('bad submissions get a clear refusal',async()=>{
  const api=leaderboard(memoryStore())
  const good={initials:'JDC',player:id(1),moves:slow.moves}
  for(const body of ['nope','null',{...good,initials:''},{...good,initials:'ABCD'},{...good,initials:'<b>'},{...good,initials:7},{...good,player:'x'},{...good,moves:[]},'x'.repeat(200000)]){
    const res=await post(api,body)
    assert.ok([400,413].includes(res.status),String(res.status));assert.ok((await res.json()).error)
  }
  assert.equal((await post(api,{...good,initials:'ass'})).status,400)
  assert.deepEqual(await top(api),[])
})
test('only ten submissions a minute per address',async()=>{
  const api=leaderboard(memoryStore())
  const body={initials:'JDC',player:id(1),moves:slow.moves}
  for(let i=0;i<10;i++)assert.equal((await post(api,body)).status,200)
  assert.equal((await post(api,body)).status,429)
  assert.equal((await post(api,body,'2.2.2.2')).status,200)
})
test('the list stops at ten, fastest first',async()=>{
  const store=memoryStore(),api=leaderboard(store)
  for(let i=0;i<14;i++)await store.add('AAA',id(i),90-i)
  const scores=await top(api)
  assert.equal(scores.length,10)
  assert.deepEqual(scores.map(x=>x.time),[77,78,79,80,81,82,83,84,85,86])
})
test('without storage the API says so instead of crashing',async()=>{
  const api=leaderboard(redisStore({}))
  assert.equal((await api.GET()).status,503)
  assert.equal((await post(api,{initials:'JDC',player:id(1),moves:slow.moves})).status,503)
})
test('a storage failure is reported without leaking details',async()=>{
  const env={KV_REST_API_URL:'https://db.example',KV_REST_API_TOKEN:'sekret'}
  for(const fake of [async()=>{throw new Error('sekret')},async()=>new Response('{"error":"sekret"}',{status:401}),async()=>Response.json([{error:'sekret'}])]){
    const log=console.error;console.error=()=>{}
    const res=await leaderboard(redisStore(env,fake)).GET();console.error=log
    assert.equal(res.status,503);assert.ok(!(await res.text()).includes('sekret'))
  }
})
test('Redis gets the right commands and its replies are understood',async()=>{
  const calls=[],replies=[
    [{result:1},{result:1}],
    [{result:null},{result:1},{result:0},{result:String(slow.time)},{result:['JDC:'+id(1),String(slow.time)]},{result:0}]
  ]
  const fake=async(url,init)=>{calls.push({url,auth:init.headers.Authorization,body:JSON.parse(init.body)});return Response.json(replies.shift())}
  for(const env of [{KV_REST_API_URL:'https://db.example',KV_REST_API_TOKEN:'t'},{UPSTASH_REDIS_REST_URL:'https://db.example',UPSTASH_REDIS_REST_TOKEN:'t'}])assert.ok(redisStore(env,fake))
  const api=leaderboard(redisStore({KV_REST_API_URL:'https://db.example',KV_REST_API_TOKEN:'t'},fake))
  const data=await (await post(api,{initials:'JDC',player:id(1),moves:slow.moves})).json()
  assert.deepEqual(data,{time:slow.time,best:slow.time,place:1,improved:true,scores:[{initials:'JDC',time:slow.time}]})
  assert.equal(calls[0].url,'https://db.example/pipeline');assert.equal(calls[0].auth,'Bearer t')
  assert.equal(calls[0].body[0][0],'INCR');assert.deepEqual(calls[0].body[1].slice(2),[60,'NX'])
  assert.deepEqual(calls[1].body.map(c=>c[0]),['ZSCORE','ZADD','ZRANK','ZSCORE','ZRANGE','ZREMRANGEBYRANK'])
  assert.deepEqual(calls[1].body[1].slice(2),['LT',slow.time,'JDC:'+id(1)])
})
