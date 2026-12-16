// Distances follow the centre line. Positive offsets are on the walker's right.
export const PI=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)), lerp=(a,b,t)=>a+(b-a)*t
export function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function randomSequence(seed=733){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
export const TURN=46, HALL=TURN+4*PI, BEND=HALL+34, DOOR=BEND+3.5*PI,
  DOWN=109, UP=124, CORNER=129, LOWER=CORNER+3.5*PI, FORK=155, FINISH=174
export const sectors=[0,42,DOWN,UP,FINISH], names=['Platform 9','Concourse','Escalator','Ticket hall']
export function height(s){return -7*clamp((s-DOWN)/(UP-DOWN))}
export function road(s,u=0){
  let x=0,z=-s,a=0
  if(s>=CORNER){
    a=clamp((s-CORNER)/7,0,PI/2)
    x=-56+7*Math.cos(a)-Math.max(0,s-LOWER); z=-61-(CORNER-DOOR)-7*Math.sin(a)
  }else if(s>=DOOR){
    x=-49;z=-61-(s-DOOR)
  }else if(s>=BEND){
    a=PI/2-(s-BEND)/7;x=-42-7*Math.cos(a);z=-61+7*Math.sin(a)
  }else if(s>=HALL){
    a=PI/2;x=-8-(s-HALL);z=-54
  }else if(s>=TURN){
    a=(s-TURN)/8;x=-8+8*Math.cos(a);z=-46-8*Math.sin(a)
  }
  return {x:x+u*Math.cos(a),y:height(s),z:z-u*Math.sin(a),a}
}
export function limit(s){
  if(s>97&&s<130)return 3.55-3.12*smooth(97,107.5,s)+3.12*smooth(125,130,s)
  return 3.55
}
export const gates=[{s:42,lanes:[-3.2,-1.6,0,1.6,3.2],open:[-3.2,0,1.6,3.2]},
 {s:172.7,lanes:[-3.2,-1.6,0,1.6,3.2],open:[-3.2,-1.6,1.6,3.2]}]
export const fixtures=[
  {s:27,u:.35,w:.85,d:2.35,kind:'post'},
  {s:31,u:.35,w:.49,d:.49,kind:'column'},
  {s:69,u:2.4,w:.18,d:.18,kind:'pole'},
  {s:82,u:-2.95,w:.2,d:.2,kind:'pole'},
  {s:96,u:2.12,w:.37,d:.32,kind:'board'},
  {s:144,u:-3.4,w:.38,d:.48,kind:'bin'},
  {s:FORK,u:0,w:1.26,d:1.36,kind:'lift'},
  {s:FORK,u:3.52,w:.68,d:1.34,kind:'rail'},
  {s:FORK,u:-3.57,w:.53,d:1.34,kind:'rail'}
]
const nearest=(v,arr)=>arr.reduce((a,b)=>Math.abs(v-b)<Math.abs(v-a)?b:a)
export function gateLane(u,gate){return nearest(u,gate.open)}
function pathAt(points,s){
  for(let i=2;i<points.length;i+=2){
    if(s<points[i])return lerp(points[i-1],points[i+1],smooth(points[i-2],points[i],s))
  }
  return points[points.length-1]
}
const opponents=[
  ['Shaved Head','shaved',2.6,4.026,[0,-.25,10,-.8,20,.65,25,1.85,34,1.72,40,1.6,44,1.6,55,-1.5,64,-.64,72,.6,81,-1.4,91,1,99,.64,107,.36,125,.36,134,.72,146,.27,153,2.33,157,2.32,165,1.85,171,1.6]],
  ['Blue Puffer','blue',5.1,3.57,[0,-1.98,17,-2.5,32,-2.96,39,-3.2,44,-3.2,56,.46,63,1.66,75,-.12,92,-1.94,104,-.54,108,.38,125,.38,134,-1.6,147,-2.4,156,-2.06,167,-3.2]],
  ['The Suit','suit',1.35,3.29,[0,-2.13,12,-1.6,26,-1.32,33,-1.35,39,0,44,0,62,-2.3,77,-1.52,94,.14,101,-.6,108,.36,125,.36,137,1.9,144,.3,153,-2.56,158,-2.52,169,-1.6]]
]
function pedestrian(style,s,u,speed=0,extra={}){
  return {style,s,u,speed,face:speed<0?PI:0,base:u,init:s,step:s*8,lastHit:-100,...extra}
}
// Each encounter starts on approach so a slow player can still see it.
export function field(){
  let crowd=opponents.map(([name,style,s,pace,path],id)=>pedestrian(style,s,path[1],pace,{name,id,pace,path}))
  const add=(...a)=>crowd.push(pedestrian(...a))
  const cross=(style,s,u,end,trigger,duration,speed=0)=>add(style,s,u,speed,{end,trigger,duration,age:0})
  cross('orange',12,-3.45,1.8,4.2,2.45,1.44)
  add('pack',13,-1.74,1.57);add('camel',12,-2.92,1.32);add('bag',18,-2.44,1.53)
  add('scarf',21,-.98,1.24);add('phone',28,3.14,.53);add('coat',23,-3.45,1.29)
  add('tote',25,-2.4,1.37);add('hat',28,-1.53,.82);add('case',32,2.14,.46)
  add('jeans',35,-2.6,1.01)
  cross('red',50,3.75,-4.8,43,3.5)
  add('camel',50,-2.65,1.09);add('pack',57,-.7,1.43);add('suit',58,2.87,.98)
  cross('bag',64,-4.5,5,54,4.1,.41)
  add('coat',70,.65,-1.57);add('jeans',71,2.99,1.16)
  cross('case',76,-4.4,4.68,66.8,4.8,.1)
  cross('hat',78.3,4.35,-4.84,68,4.15,-.28)
  add('business',77,1.66,-.72,{trigger:68})
  add('scarf',81,-2.09,.93);add('blue',81,-3.62,1.3)
  cross('tote',90,4.5,-5,81,3.8,.71)
  cross('pack',94,-5,4.7,85.4,3.83,.06)
  add('case',88,-1.18,1.11)
  cross('burgundy',101.46,-3.55,.36,93.5,2.8,2.13)
  add('ruck',104.55,-.54,1.86,{trigger:102.8,cheat:true})
  add('red',128,-2.24,1.42,{trigger:122});add('pack',130,.76,1.56,{trigger:122})
  cross('bag',134,4,-4,126,4.71,.52)
  add('suit',139,2.5,-1.06,{trigger:128})
  add('jeans',141,-2.27,1.09,{trigger:131})
  cross('cut',144,3.7,-2.75,137,2.96,1.25)
  add('phone',153.18,1.53,0,{face:PI})
  add('camel',158,-2.23,.82,{trigger:149})
  add('scarf',161,2.65,1.51,{trigger:152})
  cross('tote',166,-4.8,4.8,157,4.22)
  return crowd
}
const railSpeed=2.43
export class Race{
  constructor(emit=()=>{}){
    this.emit=emit;this.people=field();this.rivals=this.people.slice(0,3)
    Object.assign(this,{t:0,s:0,u:-1.12,du:0,v:2.42,energy:1,tired:false,bump:0,hits:0,flash:0,
      boost:0,misses:0,rank:4,passes:0,chain:0,walk:0,split:[],gate:null,kick:0,checks:[0]})
  }
  traffic(dt){
    for(const p of this.people){
      if(p.done||p.s>FINISH+9||p.s<this.s-13&&!p.name)continue
      const old=p.s,side=p.u
      if(p.trigger!=null&&this.s<p.trigger){p.moving=0;continue}
      if(p.name){
        p.speed=p.pace+.19*Math.sin(.19*p.s+p.id*4)
        if(p.id===0&&p.s>146)p.speed=4.48
        if(p.id===0&&p.s<18)p.speed=3.31
        if(p.s>=DOWN&&p.s<UP)p.speed=railSpeed
        p.s+=p.speed*dt
        p.u=pathAt(p.path,p.s)
        if(p.s>=FINISH&&!p.time)p.time=this.t-(p.s-FINISH)/p.speed
      }else{
        p.s+=p.speed*dt
        if(p.end!=null){
          p.age+=dt
          p.u=lerp(p.base,p.end,smooth(-.2,p.duration+.2,p.age))
          if(p.age>p.duration&&Math.abs(p.end)>4)p.done=true
        }else if(p.speed!==0&&!p.cheat)p.u=p.base+Math.sin((p.s-p.init)*.52)*.13
        if(p.init<42&&p.s>35){
          const lane=gateLane(p.base,gates[0])
          p.u=lerp(p.u,lane,smooth(35,40,p.s))
          if(p.s>45)p.u+=Math.sign(p.u||1)*smooth(45,56,p.s)*3.7
          if(p.s>56)p.done=true
        }
        if(p.style==='burgundy'){
          if(old<DOWN){
            // The burgundy bag nips in before the queue closes.
            const enter=clamp((this.s-p.trigger)/13.1)
            p.s=old+Math.min(dt*3.44,Math.max(0,lerp(p.init,DOWN,enter)-old))
            p.u=lerp(p.base,p.end,smooth(93.5,105.23,this.s))
          }else if(old<UP)p.s=old+railSpeed*dt
          if(p.s>UP){p.u+=smooth(UP,130,p.s)*4.06;if(p.s>133)p.done=true}
        }else if(p.cheat){
          if(p.s>DOWN&&p.s<UP)p.s=old+3.62*dt
          if(p.s>UP)p.u=p.base-smooth(UP,139,p.s)*2.8
        }else if(p.init<DOWN&&p.s>101){
          p.u+=(p.base>0?1:-1)*smooth(101,105,p.s)*5
          if(p.s>105)p.done=true
        }
        if(p.s>151&&p.s<157&&Math.abs(p.u)<1.77)p.u=Math.sign(p.u||1)*1.77
        if(p.s>169)p.done=true
      }
      let ds=p.s-old,du=p.u-side
      const still=p.s>DOWN&&p.s<UP&&!p.cheat
      p.moving=still?0:Math.hypot(ds,du)/dt
      if(p.moving>.06){
        const diff=Math.atan2(-du,ds)-p.face
        p.face+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*13)
        p.step+=Math.hypot(ds,du)*(p.moving>2.2?3.45:4.56)
      }
    }
  }
  knock(item,dir,type){
    if(this.bump>.03||this.t-(item.lastHit??-100)<1.5)return
    item.lastHit=this.t;this.hits++;this.chain=0;this.bump=.69;this.v=.62
    this.du=dir*2.85;this.emit('hit',type)
  }
  update(dt,{steer=0,push=false}={}){
    if(this.finished)return
    this.t+=dt
    const waiting=this.s<129&&(this.rivals[0].s>102||this.s>100)
    if(waiting)for(const p of this.people)p.previous=p.s
    this.traffic(dt)
    let old=this.s
    this.bump=Math.max(0,this.bump-dt);this.kick=Math.max(0,this.kick-dt)
    const stairs=old>=DOWN&&old<UP
    this.boost=!!(push&&!stairs&&!this.tired&&this.bump<=0)
    this.energy=clamp(this.energy+dt*(stairs?.23:this.boost?-.173:this.tired&&push?.028:.115))
    if(!this.energy)this.tired=true
    if(this.energy>=.27&&!push)this.tired=false
    const curve=old>TURN&&old<HALL?1:old>BEND&&old<DOOR?-1:old>CORNER&&old<LOWER?1:0
    let target=stairs?railSpeed:this.bump>0?1.15:this.kick>0?5.85:this.boost?5.12:2.91
    this.v=stairs?target:lerp(this.v,target,1-Math.exp(-dt*4.4))
    this.du=lerp(this.du,steer*(this.boost?4.6:4.12),1-Math.exp(-dt*(this.bump>.34?2.4:15)))
    this.u=clamp(this.u+this.du*dt,-limit(old),limit(old))
    if(old>104&&old<125.2){this.u=lerp(this.u,.36,smooth(104,108.75,old)*(1-Math.exp(-dt*32)));this.du*=Math.exp(-dt*20)}
    if(stairs){this.u=.36;this.du=0}
    if(this.gate!=null){
      const {s,lane}=this.gate
      this.u=lerp(this.u,lane,Math.min(1,dt*13));this.du=0
      if(old>s+1.05)this.gate=null
    }
    this.s+=dt*this.v/(1+curve*this.u*.064)
    if(waiting){
      // Lock the order at the comb plate. Leave three steps per person.
      const queue=[...this.rivals,this.people.find(p=>p.style==='burgundy'),this]
        .filter(p=>p.s>=104&&p.s<127).sort((a,b)=>(b===this?old:b.previous)-(a===this?old:a.previous))
      for(let i=1;i<queue.length;i++){
        const back=queue[i],front=queue[i-1]
        const previous=back===this?old:back.previous
        const ahead=front.s-previous
        const room=lerp(1,clamp((ahead-1.18)*3.2),smooth(104,107,previous))
        back.s=lerp(previous,back.s,room)
        if(back!==this&&room<.995)back.moving*=room
      }
    }
    if(!stairs)this.walk+=(this.s-old)*3.15
    if(old<UP&&this.s>=UP){
      this.kick=this.ready?.93:0;this.emit('exit',!!this.ready)
    }
    if(old>UP-1.85&&old<UP&&push&&!this.prevPush){this.ready=true;this.emit('ready')}
    this.prevPush=push
    for(let g of gates){
      if(old<g.s-2.65&&this.s>=g.s-2.65){
        const lane=gateLane(this.u,g),bad=Math.abs(this.u-lane)>.85
        this.gate={s:g.s,lane,bad}
        if(bad){this.misses++;this.knock(this.gate,0,'gate')}
      }
      if(old<g.s-.66&&this.s>=g.s-.66)this.emit('tap',this.gate)
    }
    for(let f of fixtures){
      if(Math.abs(this.s-f.s)>f.d+.27||Math.abs(this.u-f.u)>f.w+.23)continue
      let dir=this.u>f.u?1:-1
      // Fixtures against a wall have no room behind them, so push back onto the path.
      if(Math.abs(f.u+dir*(f.w+.238))>limit(this.s))dir=-dir
      if(old<f.s-f.d-.264)this.knock(this,dir,f.kind)
      this.u=f.u+dir*(f.w+.238)
    }
    if(!stairs&&!this.gate&&old<FINISH-3.5&&(old<104.5||old>126)){
      for(let p of this.people){
        if(p.done||p.s<this.s-1||p.s>this.s+1.2)continue
        const gap=p.s-this.s,dx=Math.abs(this.u-p.u),r=p.style==='case'?.64:.475
        if(dx<r&&gap>-.05&&gap<.63&&(p.s>old||p.speed<0)&&!p.passed){
          const dir=(p.u>2.94||p.u>-2.94&&this.u<p.u)?-1:1
          this.knock(p,dir,p.style)
        }
        if(gap<-.16&&!p.passed&&!(p.trigger>this.s)){
          p.passed=true
          if(dx>=r&&dx<1.15&&p.lastHit<0&&this.bump<=0){
            this.energy=clamp(this.energy+.24);this.passes++;this.chain++;this.emit('close',p)
          }
        }
        if(gap>1.03&&p.name)p.passed=false
      }
    }
    const lastRank=this.rank
    this.rank=1+this.rivals.filter(p=>p.s>this.s).length
    if(lastRank!==this.rank)this.emit('rank',lastRank)
    for(const s of sectors.slice(1)){
      if(old<s&&this.s>=s){
        this.split.push(this.t-dt*(this.s-s)/(this.s-old));this.emit('split',s)
      }
    }
    if(Math.floor(this.s)>Math.floor(old))this.checks[Math.floor(this.s)]=this.t
    if(this.s>=FINISH){
      this.finished=true;this.t=this.split.at(-1);this.s=FINISH;this.checks[FINISH]=this.t
      this.emit('finish')
    }
  }
}
