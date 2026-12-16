import './style.css'
import {wordmark} from './logo.js'
wordmark()
import {Race,FINISH,DOWN,UP,clamp,names,sectors,smooth} from './course.js'
import {createWorld} from './world.js'
import {AudioMix} from './sound.js'
import {raceNotes} from './annotations.js'
import {V} from './engine.js'
import {Recorder,STEP} from './replay.js'
import {createBoard,online} from './board.js'

const $=id=>document.getElementById(id)
const read=(key,fallback=null)=>{try{return JSON.parse(localStorage.getItem('rush.'+key))??fallback}catch{return fallback}}
const write=(key,value)=>{try{localStorage.setItem('rush.'+key,JSON.stringify(value))}catch{}}
const pad=n=>String(n).padStart(2,'0')
const clock=t=>{const n=Math.round(t*100);return pad(Math.floor(n/6000))+':'+pad(Math.floor(n/100)%60)+'.'+pad(n%100)}
const diff=d=>(d<0?'−':'+')+Math.abs(d).toFixed(2)
const ordinal=['','st','nd','rd','th']
const touch=()=>matchMedia('(pointer:coarse),(max-width:700px)').matches
const options={motion:matchMedia('(prefers-reduced-motion: reduce)').matches,voice:true,music:true,captions:true,muted:false,...read('prefs',{})}
const audio=new AudioMix(options,$('caption'))
const buttons=[...document.querySelectorAll('[data-option]')]
const badges=[...$('tags').children]
const playedKeys=new Set(),pointers=new Map()
const tmp=V(),notes=raceNotes($('notes'))
const board=createBoard({$,read,write,clock})
let record=read('best.v1'),world,race,paused='',state='menu',oldTime=0,elapsed=0,intro=0,duration=0
let accumulated=0,toastEnd=0,restarts=0,lastCount,finished=0,frameTime=0,slowTime=0,prepared=false,busy=false
let focusTarget=null,inputs=new Recorder()
function prefs(){
  audio.sync();write('prefs',options)
  document.body.classList.toggle('reduced',options.motion)
  for(const b of buttons){b.setAttribute('role','switch');b.setAttribute('aria-checked',options[b.dataset.option])}
  $('sound').classList.toggle('muted',options.muted)
  $('sound').setAttribute('aria-label',options.muted?'Unmute':'Mute')
  $('sound').title=(options.muted?'Unmute':'Mute')+' (M)'
}
function mute(){options.muted=!options.muted;prefs()}
prefs()
function show(next){
  state=next
  document.body.dataset.state=state
  const racing=state==='count'||state==='play'
  $('menu').hidden=state!=='menu'
  $('hud').hidden=!racing
  $('results').hidden=state!=='result'
  $('settings').hidden=state!=='menu'
  $('full').hidden=racing||!(document.fullscreenEnabled||document.webkitFullscreenEnabled)
  $('pause').hidden=!racing
  $('best').textContent=record?clock(record.t):'––:––.––'
  $('caption').hidden=true
  $('sound').hidden=state==='result'
  if(!racing){$('hit').style.opacity=0;$('streaks').style.opacity=0}
}
show('menu')
function clearKeys(){
  playedKeys.clear();pointers.clear()
  for(const k of document.querySelectorAll('[data-key]'))k.classList.remove('pressed')
}
const down=k=>playedKeys.has(k)||Array.from(pointers.values()).includes(k)
const input=()=>({steer:+!!(down('ArrowRight')||down('KeyD'))-!!(down('ArrowLeft')||down('KeyA')),push:down('Space')||down('KeyW')||down('ArrowUp')||down('ShiftLeft')||down('ShiftRight')})
function leavePanel(){
  if(!paused)return
  $('panel').hidden=true;paused='';oldTime=performance.now()
  for(const e of Array.from($('stage').children))e.inert=false
  if(state==='count'||state==='play'){
    audio.ctx?.resume().catch(()=>{})
    if(options.captions&&audio.sayNow)$('caption').hidden=false
  }else if(focusTarget&&focusTarget!==document.body)focusTarget.focus({preventScroll:true})
}
function panel(type){
  if(paused||state==='result'&&type!=='board')return
  clearKeys();paused=type;focusTarget=document.activeElement
  $('panel-title').textContent={pause:'Paused',help:'How to play',settings:'Settings',board:'Leaderboard'}[type]
  $('help').hidden=type!=='help';$('options').hidden=type==='help'||type==='board'
  $('board').hidden=type!=='board'
  if(type==='board')board.load()
  $('retry').hidden=$('quit').hidden=type!=='pause'
  $('confirm').firstElementChild.textContent={pause:'Resume',help:'Start race',settings:'Done',board:'Done'}[type]
  $('panel').hidden=false
  for(const e of Array.from($('stage').children))if(e!==$('panel'))e.inert=true
  $('caption').hidden=true
  $('confirm').focus({preventScroll:true})
  if(type==='pause')audio.ctx?.suspend().catch(()=>{})
}
function home(){
  audio.reset();leavePanel();clearKeys();show('menu')
}
function preload(){
  if(prepared)return
  race=new Race(onEvent)
  world=createWorld($('view'),race)
  world.draw(race,0,1)
  prepared=true
}
function fail(e){
  console.error(e);$('error').textContent='Waterloo Rush needs WebGL 2. Open the game in a browser with hardware acceleration enabled.';$('error').hidden=false
}
document.fonts.ready.then(()=>setTimeout(()=>{try{preload()}catch(e){fail(e)}},290))
function start(){
  if(busy)return
  busy=true
  audio.enable();audio.reset();leavePanel();clearKeys()
  document.activeElement?.blur()
  try{preload()}catch(e){fail(e);busy=false;return}
  const next=new Race(onEvent)
  next.people.forEach((p,i)=>{p.model=race.people[i].model;p.moving=0})
  race=next;inputs=new Recorder()
  intro=duration=restarts>0?1.54:2.97
  elapsed=0;accumulated=0;lastCount=null;toastEnd=0;finished=0;slowTime=0;frameTime=0
  $('notice').hidden=true;$('caption').hidden=true
  audio.say('start',restarts===0?'start':'brief week open start',3,3)
  restarts++
  show('count')
  oldTime=performance.now();busy=false
}
function toast(txt,style='',lasting=1.1){
  const node=$('notice')
  node.className=style;node.hidden=false;node.textContent=txt;toastEnd=elapsed+lasting
  if(!options.motion)node.animate([{scale:.85,opacity:0},{scale:1,opacity:1}],{duration:118,easing:'ease-out'})
}
function onEvent(kind,value){
  audio.effects(kind,value,race)
  if(kind==='hit')toast(value==='gate'?'Gate closed!':value==='lift'?'Mind the gap!':'Clipped!','bad',.88)
  if(kind==='close')toast((race.chain>1?race.chain+'× ':'')+'Close pass   +24%', '',.83)
  if(kind==='tap'&&race.s<55&&!value.bad)toast('Tapped out','',.76)
  if(kind==='ready')toast('Perfect timing!','gold')
  if(kind==='exit'&&value)toast('Flying start!')
  if(kind==='rank'&&race.rank<value&&race.rank===1)toast('In the lead!','gold')
  if(kind==='finish')finish()
}
function finish(){
  const r=race,win=r.rank===1,newPB=!record||record.t>r.t
  show('result');clearKeys()
  $('finish-place').textContent=r.rank+ordinal[r.rank]+' place'
  $('pb-tag').textContent=newPB?'Personal best':diff(r.t-record.t)+'s vs best'
  $('final-time').textContent=clock(r.t)
  const closest=r.rivals.reduce((a,b)=>Math.abs(b.s-r.s)<Math.abs(a.s-r.s)?b:a)
  $('margin').textContent=win?'You beat '+closest.name+' by '+(r.s-closest.s).toFixed(1)+' metres.':(r.t-r.rivals[0].time).toFixed(2)+' seconds behind Shaved Head.'
  $('splits').replaceChildren()
  r.split.forEach((time,i)=>{
    const spent=time-(r.split[i-1]||0)
    const gap=record?spent-(record.split[i]-(record.split[i-1]||0)):null
    const row=document.createElement('div'),label=document.createElement('strong'),split=document.createElement('span'),delta=document.createElement('b')
    label.textContent=names[i];split.textContent=clock(spent)
    delta.textContent=gap===null?'–':diff(gap)
    if(gap>.004)delta.className='slower'
    row.append(label,split,delta);$('splits').append(row)
  })
  $('summary').textContent=r.passes+' close pass'+(r.passes===1?'':'es')+'　 /　 '+r.hits+' bump'+(r.hits===1?'':'s')+'　 /　 '+(2-r.misses)+' clean tap'+(r.misses===1?'':'s')
  if(newPB){record={t:r.t,checks:r.checks,split:r.split};write('best.v1',record)}
  audio.say('finish',win?(newPB?'record win have':'win have'):'lost lose',5)
  board.offer(inputs.moves)
  finished=performance.now()
}
const tagPositions=[]
function markers(){
  tagPositions.length=0
  const cam=world.studio.camera,w=innerWidth,h=innerHeight
  for(const p of race.rivals){
    const tag=badges[p.id],delta=p.s-race.s
    tag.hidden=true
    if(delta<1.18||delta>22||!p.model.visible)continue
    tmp.copy(p.model.position);tmp.y+=1.903*p.model.scale.y
    tmp.project(cam)
    if(tmp.z>1||tmp.z< -1||Math.abs(tmp.x)>1.02)continue
    let x=(.5+.5*tmp.x)*w,y=(.5-.5*tmp.y)*h-9
    const font=Math.min(22,Math.max(13,w*.0122))
    if(y<font*4.26||y>h*.64)continue
    for(const prior of tagPositions){
      if(Math.abs(x-prior.x)<font*6.1&&Math.abs(y-prior.y)<font*1.8)y=prior.y-font*1.9
    }
    if(y<(w<=700?128:font*6.8)||x<font*2.45||x>w-font*2.45)continue
    tagPositions.push({x,y});tag.hidden=false
    tag.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%) scale('+clamp(1.09-delta*.016,.77,1)+')'
    tag.style.opacity=clamp((22-delta)/5)
  }
}
function hud(){
  const r=race,s=r.s,stairs=s>=DOWN&&s<UP,pct=100*s/FINISH
  $('pos').textContent=r.rank;$('suffix').textContent=ordinal[r.rank]
  $('timer').textContent=clock(r.t)
  $('delta').textContent=''
  if(record&&s>=1){
    const i=Math.floor(s),gap=r.t-(record.checks[i]*(1-s+i)+record.checks[i+1]*(s-i))
    $('delta').textContent=diff(gap)+' PB';$('delta').className=gap>.006?'behind':''
  }
  $('area').textContent=names[r.split.length];$('distance').textContent=Math.ceil(FINISH-s)+' m'
  $('dot').style.left=pct+'%';$('progress').style.width=pct+'%'
  $('energy').firstElementChild.style.transform='scaleX('+r.energy+')'
  $('energy-label').textContent=stairs?'Recovering':r.tired?'Catch your breath':r.boost?'Power walk':'Stamina'
  $('pace').textContent=stairs?'':(state==='count'?0:r.v*3.6).toFixed(1)+' km/h'
  $('speed').classList.toggle('recover',r.tired)
  $('hit').style.opacity=options.motion?0:r.bump*.98
  $('streaks').style.opacity=options.motion?0:clamp((r.v-3.22)*.46)
  $('streaks').style.scale=1+Math.sin(elapsed*39)*.04
  if(toastEnd<=elapsed)$('notice').hidden=true
  const count=state==='count'?Math.ceil(intro/(duration/3)):r.t<.53?'Go!':null
  if(count!==lastCount){
    $('count').hidden=!count
    if(count){
      $('count').textContent=count
      if(!options.motion)$('count').animate([{opacity:0,scale:1.26},{opacity:1,scale:1}],{duration:148})
      audio.tone(count==='Go!'?931:466,.23,.115)
    }
    lastCount=count
  }
  const press=touch()?'⚡':'Space'
  let hint=''
  if(s<10)hint=touch()?'Steer   ◀  ▶     •     Hold ⚡ to power walk':'←  →  Steer　 •　Hold Space to power walk'
  else if(s>31&&s<39.24||s>162&&s<169.96)hint='Aim for a green arrow'
  else if(stairs){
    if(s<119.5)hint='Stand right　 •　 No overtaking'
    else if(r.ready)hint='Boost ready'
    else hint=s>UP-1.85?'Press '+press+' now!':'Release '+press+'　 •　 Get set'
  }else if(r.tired&&input().push)hint='Release '+press+' to recharge'
  else if(s>147&&s<152)hint='Left or right?'
  $('prompt').textContent=hint
  notes(r,world.studio.camera,options.motion)
  markers()
}
function frame(now){
  requestAnimationFrame(frame)
  if(paused&&state!=='result'||state==='menu'){oldTime=now;return}
  const dt=clamp((now-oldTime)*.001,0,.25)
  oldTime=now;elapsed+=dt
  if(state==='result'){
    if(now-finished<12000)audio.update(dt,race,state,intro)
    else if(audio.sources.size)audio.reset()
    return
  }
  let run=dt
  if(state==='count'){
    intro-=dt
    if(intro<=0){run=-intro;intro=0;show('play');if(audio.sayNow&&options.captions)$('caption').hidden=false}
  }
  if(state==='play'){
    const controls=input()
    accumulated+=run
    while(accumulated>=STEP&&!race.finished){inputs.add(controls);race.update(STEP,controls);accumulated-=STEP}
  }
  audio.update(dt,race,state,intro)
  if(state==='result')return
  world.draw(race,elapsed,options.motion||duration<2?1:clamp((duration-intro)/1.54),options.motion)
  hud()
  if(elapsed>1){
    frameTime=frameTime*.95+dt*.05
    if(frameTime>.025)slowTime+=dt
    else slowTime=0
    if(slowTime>1.8&&world.studio.ratio>.61){
      world.studio.ratio=Math.max(.6,world.studio.ratio*.82);world.resize();slowTime=0
    }
  }
}
requestAnimationFrame(frame)
async function fullscreen(){
  const root=document.documentElement
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
    else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
  }catch{}
}
$('full').onclick=fullscreen
$('start').onclick=$('again').onclick=$('retry').onclick=start
$('close').onclick=leavePanel
$('home').onclick=$('quit').onclick=home
$('confirm').onclick=()=>paused==='help'?start():leavePanel()
$('settings').onclick=()=>panel('settings')
$('how').onclick=()=>panel('help')
$('board-open').hidden=!online
$('board-open').onclick=$('board-see').onclick=()=>panel('board')
$('sound').onclick=mute
$('pause').onclick=()=>panel('pause')
for(const b of buttons)b.onclick=()=>{const k=b.dataset.option;options[k]=!options[k];prefs()}
for(const k of document.querySelectorAll('[data-key]')){
  k.onpointerdown=e=>{
    e.preventDefault();k.setPointerCapture(e.pointerId);pointers.set(e.pointerId,k.dataset.key);k.classList.add('pressed')
  }
  k.onlostpointercapture=k.onpointerup=k.onpointercancel=e=>{pointers.delete(e.pointerId);k.classList.remove('pressed')}
  k.oncontextmenu=e=>e.preventDefault()
}
window.addEventListener('keydown',e=>{
  const c=e.code
  if(e.metaKey||e.altKey||e.ctrlKey)return
  // Letters typed as initials must not trigger the R, M, F and P shortcuts.
  if(e.target===$('initials')){if(c==='Escape')e.target.blur();return}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(c))e.preventDefault()
  if(e.repeat)return
  if(c==='KeyM'){mute();return}
  if(c==='KeyF'){fullscreen();return}
  if(c==='Escape'||c==='KeyP'){
    if(paused)leavePanel()
    else if(state==='count'||state==='play')panel('pause')
    else if(state==='result')home()
    return
  }
  if(c==='KeyR'&&(state!=='menu'&&(!paused||paused==='pause'))){start();return}
  if(paused)return
  if((state==='menu'||state==='result')&&['Space','Enter'].includes(c)){
    if(document.activeElement?.tagName==='BUTTON')return
    e.preventDefault();start();return
  }
  if(state==='count'||state==='play'){
    if(c==='Space'&&document.activeElement?.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible'))return
    if(c==='Space')e.preventDefault()
    playedKeys.add(c)
  }
})
window.addEventListener('keyup',e=>playedKeys.delete(e.code))
const freeze=()=>{
  clearKeys()
  if(state==='play'||state==='count')panel('pause')
  else if(state==='result')audio.reset()
}
window.addEventListener('blur',freeze)
document.addEventListener('visibilitychange',()=>{if(document.hidden)freeze()})
window.addEventListener('resize',()=>world?.resize())
document.addEventListener('fullscreenchange',()=>{$('full').title=document.fullscreenElement?'Exit fullscreen (F)':'Fullscreen (F)'})
