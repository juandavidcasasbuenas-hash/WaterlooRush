import {lines} from './lines.js'
import {smooth,clamp} from './course.js'

const fx=['rush','station','train','steps','swish','escalator']
const embedded=JSON.parse(document.querySelector('#audio-data')?.textContent||'{}')
const clip=async path=>{
  if(!embedded[path])return (await fetch('./'+path)).arrayBuffer()
  const data=atob(embedded[path])
  const out=new Uint8Array(data.length)
  for(let i=0;i<data.length;i++)out[i]=data.charCodeAt(i)
  return out.buffer
}
export class AudioMix{
  constructor(settings,caption){
    this.settings=settings;this.caption=caption;this.buffers={};this.sources=new Set();this.last={}
    this.ctx=null;this.reset()
    this.raw={}
    const files=[...fx,...Object.keys(lines)]
    for(const file of files){
      const name=(fx.includes(file)?'sound/':'voice/')+file+'.mp3'
      this.raw[file]=clip(name).catch(()=>null)
    }
  }
  enable(){
    if(!window.AudioContext)return
    if(!this.ctx){
      this.ctx=new AudioContext()
      this.master=this.ctx.createGain()
      const limiter=this.ctx.createDynamicsCompressor()
      limiter.threshold.value=-8;limiter.ratio.value=6;limiter.attack.value=.005;limiter.release.value=.15
      this.master.connect(limiter).connect(this.ctx.destination)
      for(const [file,buffer] of Object.entries(this.raw)){
        buffer.then(data=>data&&this.ctx.decodeAudioData(data)).then(b=>{this.buffers[file]=b}).catch(()=>{})
      }
      this.sync()
    }
    this.ctx.resume().catch(()=>{})
  }
  sync(){
    if(!this.ctx)return
    this.master.gain.setTargetAtTime(this.settings.muted?0:.94,this.ctx.currentTime,.018)
    if(!this.settings.voice)this.endLine()
    if(!this.settings.captions)this.caption.hidden=true
  }
  play(name,gain=1,{loop=false,start=0,length,rate=1,pan=0,bus=this.master}={}){
    const ctx=this.ctx,b=this.buffers[name]
    if(!ctx||!b)return
    const source=ctx.createBufferSource(),level=ctx.createGain()
    source.buffer=b;source.playbackRate.value=rate;source.loop=loop;level.gain.value=gain
    source.connect(level)
    if(pan&&ctx.createStereoPanner){
      const stereo=ctx.createStereoPanner();stereo.pan.value=clamp(pan,-1,1);level.connect(stereo).connect(bus)
    }else level.connect(bus)
    source.start(0,start,length);this.sources.add(source)
    source.onended=()=>{this.sources.delete(source);source.disconnect();level.disconnect()}
    return {source,level}
  }
  tone(f,duration=.12,gain=.15,delay=0,end=f,type='sine'){
    if(!this.ctx)return
    const c=this.ctx,osc=c.createOscillator(),vol=c.createGain(),t=c.currentTime+delay
    osc.type=type;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration)
    vol.gain.setValueAtTime(.001,t);vol.gain.linearRampToValueAtTime(gain,t+.007)
    vol.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(vol).connect(this.master);osc.start(t);osc.stop(t+duration)
    this.sources.add(osc);osc.onended=()=>{osc.disconnect();vol.disconnect();this.sources.delete(osc)}
  }
  reset(){
    for(let src of this.sources)src.stop()
    this.sources.clear();this.caption.hidden=true
    this.started=false;this.intro=false;this.time=0;this.busy=0;this.wait=0;this.sayNow=null;this.pending=null
    this.music=this.ambience=this.rail=null;this.step=0;this.passCount=0;this.spoken=new Set()
  }
  endLine(){
    if(this.sayNow){this.sayNow.source.stop();this.sayNow=null}
    this.caption.hidden=true;this.pending=null;this.busy=this.time
  }
  say(group,names,priority=0,expiry=1.35){
    if(!this.settings.voice||this.spoken.has(group))return
    if(this.pending&&priority<this.pending.priority)return
    if(priority>=5)this.endLine()
    this.pending={group,names:names.split(' '),priority,until:this.time+expiry}
  }
  voice(){
    if(this.time>=this.busy){
      this.caption.hidden=true;this.sayNow=null
      if(this.pending&&(this.time>=this.busy+this.wait||this.pending.priority>=5)){
        const {names,group,until}=this.pending
        const list=names.filter(k=>this.buffers[k]&&(names.length===1||k!==this.last[group]))
        if(!list.length&&this.ctx&&this.time<until)return
        this.pending=null
        if(this.time>until)return
        const name=list[Math.floor(Math.random()*list.length)]||names[0]
        if(!lines[name])return
        this.last[group]=name;this.spoken.add(group)
        this.sayNow=this.play(name,.96)
        this.busy=this.time+(this.buffers[name]?.duration||2.9);this.wait=.75
        if(this.settings.captions){
          this.caption.textContent=lines[name];this.caption.hidden=false
        }
      }
    }
  }
  effects(kind,value,r){
    if(kind==='hit'){
      this.tone(134,.28,.25,0,42,'triangle');this.play('swish',.58,{rate:.83})
      if(value==='gate')this.tone(295,.33,.106,.02,267,'square')
      if(value==='phone'&&r.s>148)this.say('phone','phone',4)
      else if(value==='gate')this.say('badgate','late giraffe',3)
      else if(value==='orange')this.say('bag','bagline orange',3)
      else if(value==='cut')this.say('cut','cut',4)
      else if(['pole','lift','board','column','rail','post','bin'].includes(value))this.say('wall','giraffe pants',1)
      else this.say('sorry','line sorry',1)
    }else if(kind==='close'){
      this.play('swish',.39,{rate:1.15,pan:(value.u-r.u)*.9})
      this.tone(698.46,.127,.085,0,784);this.tone(1046.5,.217,.06,.064)
      if(value.id===0&&r.s>30)this.say('overtake','glories ahead',2)
      else if(r.chain===3)this.say('chain','diesel excuse',1)
    }else if(kind==='tap'){
      this.tone(1142,.146,.103);this.tone(1450,.188,.115,.065)
      if(r.s<50&&!value.bad)this.say('tap','tap',1)
    }else if(kind==='ready'){
      this.tone(370,.44,.155,0,1290)
    }else if(kind==='exit'&&value)this.play('swish',.82)
    else if(kind==='finish'){
      const win=r.rank===1
      ;(win?[523,659,784,1046,1318]:[659,523,392]).forEach((n,i)=>this.tone(n,.63,.129,.088*i,n,'triangle'))
    }
  }
  update(dt,r,state,intro){
    this.time+=dt
    if(!this.ambience)this.ambience=this.play('station',.28,{loop:true})
    if(!this.music)this.music=this.play('rush',0,{loop:true})
    if(!this.intro&&this.buffers.train){
      this.intro=true
      this.play('train',.38,{start:state==='count'&&intro>1.6?.72:2.2,pan:-.22})
    }
    if(!this.rail&&r.s>98)this.rail=this.play('escalator',0,{loop:true})
    if(state==='play'){
      const s=r.s
      const cue=(at,key,options,prio=2,expire=1.48)=>{
        if(s>=at&&!this.spoken.has('cue'+key)){
          this.spoken.add('cue'+key);this.say(key,options,prio,expire)
        }
      }
      if(s<7)cue(6.1,'bag','orange bagline',2,2)
      if(r.u<.4)cue(16,'split','split',1,.9)
      if(r.s<61&&r.rivals[0].s>r.s)cue(47,'bald','bald',2,2.65)
      cue(63,'hat','hat',2,1.3)
      if(r.rank===1)cue(83,'lead','diesel ahead excuse',1)
      cue(96,'coat','coat',2,1.8)
      cue(109.6,'stairs','cheat stairs rest',3,2.15)
      if(s<128)cue(122.5,'red','red',1,1.38)
      if(s<143)cue(139.5,'cut','cut',1,.9)
      cue(144,'gap','gap',2,1.68)
      if(s>156&&s<164)cue(159,'last','final diesel have',2,.78)
      let step=Math.floor(r.walk/Math.PI)
      if(this.step!==step){
        this.step=step
        if(s<109||s>124)this.play('steps',.72,{start:[.642,1.292,1.935,2.55,3.164,3.78,4.371][step%7],length:.24,pan:step%2?.17:-.17,rate:.89+Math.random()*.18})
      }
    }
    this.voice()
    const on=state==='result',stair=smooth(101,110,r.s)*smooth(130,124,r.s)
    const gain=(obj,to,t)=>{if(obj)obj.level.gain.setTargetAtTime(to,this.ctx.currentTime,t)}
    gain(this.ambience,on?.073:.34-.208*stair,.22)
    gain(this.rail,stair*.97,.25)
    gain(this.music,this.settings.music?(on?.052:(this.sayNow?.196:.392)*(1-.56*stair)):0,on?.33:this.sayNow?.06:.28)
  }
}
