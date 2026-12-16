import {replay} from '../game/src/replay.js'

const KEY='rush:board:v1', TOP=10, KEEP=1000, PER_MINUTE=10, MAX_BODY=100_000
const BLOCKED=new Set('ASS CUM FAG FUC FUK FUQ FUX GAS JAP JEW KKK KYS NGR NIG PAK PIS SEX SHT TIT TWT WOG VAG COK COC DIK CNT'.split(' '))
const PLAYER=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const row=(member,score)=>({initials:member.split(':')[0],time:Number(score)})

export function leaderboard(store){
  const guard=handler=>async request=>{
    try{return await handler(request)}
    catch(e){
      console.error('Leaderboard storage failed:',e.name)
      return reply(503,{error:'The leaderboard is unavailable right now.'})
    }
  }
  return {
    GET:guard(async()=>reply(200,{scores:await store.top()})),
    POST:guard(async request=>{
      const text=await request.text()
      if(text.length>MAX_BODY)return reply(413,{error:'That race is too long to post.'})
      let body
      try{body=JSON.parse(text)}catch{}
      const {initials,player,moves}=body??{}
      const name=typeof initials==='string'?initials.toUpperCase():''
      if(!/^[A-Z]{1,3}$/.test(name))return reply(400,{error:'Enter one to three letters.'})
      if(BLOCKED.has(name))return reply(400,{error:'Please pick different initials.'})
      if(typeof player!=='string'||!PLAYER.test(player))return reply(400,{error:'That race could not be checked.'})
      // x-real-ip is set by Vercel and cannot be supplied by the visitor.
      if(await store.hits(request.headers.get('x-real-ip')||'unknown')>PER_MINUTE)return reply(429,{error:'Too many tries. Wait a minute and post again.'})
      const run=replay(moves)
      if(!run)return reply(400,{error:'That race could not be checked.'})
      return reply(200,{time:run.time,...await store.add(name,player,run.time)})
    })
  }
}

// For tests and local development. Scores vanish when the process stops.
export function memoryStore(){
  const board=new Map(),counts=new Map()
  const sorted=()=>[...board].sort((a,b)=>a[1]-b[1])
  const top=()=>sorted().slice(0,TOP).map(([m,t])=>row(m,t))
  return {
    async top(){return top()},
    async hits(ip){
      const now=Date.now(),old=counts.get(ip),entry=old&&old.until>now?old:{n:0,until:now+60_000}
      entry.n++;counts.set(ip,entry);return entry.n
    },
    async add(initials,player,time){
      const member=initials+':'+player,old=board.get(member),improved=old===undefined||time<old
      if(improved)board.set(member,time)
      return {best:board.get(member),place:sorted().findIndex(([m])=>m===member)+1,improved,scores:top()}
    }
  }
}

// Upstash Redis over its REST API. Vercel adds these variables when the database is connected.
export function redisStore(env,request=fetch){
  const url=env.KV_REST_API_URL||env.UPSTASH_REDIS_REST_URL
  const token=env.KV_REST_API_TOKEN||env.UPSTASH_REDIS_REST_TOKEN
  async function run(...commands){
    if(!url||!token)throw Object.assign(new Error(),{name:'NotConfigured'})
    const res=await request(url.replace(/\/$/,'')+'/pipeline',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(commands)})
    if(!res.ok)throw Object.assign(new Error(),{name:'RedisHttp'+res.status})
    const replies=await res.json()
    if(replies.some(r=>r.error))throw Object.assign(new Error(),{name:'RedisCommandError'})
    return replies.map(r=>r.result)
  }
  const range=['ZRANGE',KEY,0,TOP-1,'WITHSCORES']
  const rows=flat=>Array.from({length:flat.length/2},(_,i)=>row(flat[i*2],flat[i*2+1]))
  return {
    async top(){return rows((await run(range))[0])},
    async hits(ip){
      const key='rush:rate:'+ip
      return (await run(['INCR',key],['EXPIRE',key,60,'NX']))[0]
    },
    async add(initials,player,time){
      const member=initials+':'+player
      const [old,,rank,best,list]=await run(['ZSCORE',KEY,member],['ZADD',KEY,'LT',time,member],['ZRANK',KEY,member],
        ['ZSCORE',KEY,member],range,['ZREMRANGEBYRANK',KEY,KEEP,-1])
      return {best:Number(best),place:rank+1,improved:old===null||time<Number(old),scores:rows(list)}
    }
  }
}
