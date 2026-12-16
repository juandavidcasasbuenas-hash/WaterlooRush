import {Studio,T,V} from './engine.js'
import {road,DOWN,UP,smooth,clamp,lerp,PI,gates} from './course.js'
import {station} from './station.js'
import {crowd,hands} from './commuter.js'
export function createWorld(canvas,race){
  const studio=new Studio(canvas),cam=studio.camera
  const setStation=station(studio),setPeople=crowd(studio,race),setHands=hands(studio)
  let speed=0,side=0,last=0
  function draw(r,t,entry=1,reduced=false){
    const s=r.s,stairs=smooth(106,112,s)*smooth(126,121,s),dt=clamp(t-last,0,.1)
    last=t
    speed=lerp(speed,clamp((r.v-2.91)*.47),1-Math.exp(-dt*7))
    side=lerp(side,clamp(r.du/5,-1,1),1-Math.exp(-dt*12))
    const motion=reduced?.18:1
    const bob=(1-stairs)*motion*(.57+speed*.43)
    const u=r.u+Math.sin(r.walk)*.037*bob
    const p=road(s,u)
    const yaw=lerp(road(s-1.2).a,road(s+4.3).a,.68)
    const turn=road(s+3.1).a-road(s-2.9).a
    const hit=Math.sin(r.bump*26)*.041*r.bump*motion
    const tap=gates.reduce((a,g)=>Math.max(a,smooth(g.s-2,g.s-.66,s)*smooth(g.s+.1,g.s-.6,s)),0)
    const intro=smooth(.84,0,entry)
    cam.position.set(p.x-intro*3.31,p.y+1.652+Math.cos(r.walk*2)*.032*bob+.068*intro,p.z+intro*.21)
    cam.rotation.order='YXZ'
    cam.rotation.x=-.096-stairs*.44-.145*tap+Math.sin(r.walk*2)*.006*bob+hit-intro*.44
    cam.rotation.y=yaw-.061*side*motion-intro*1.405
    cam.rotation.z=.021*side*motion-.003*Math.sin(r.walk)*bob+hit+turn*.042*motion
    cam.fov=(cam.aspect<1?79:66)+speed*motion*7.8+3*intro
    cam.updateProjectionMatrix()
    setStation(s,t);setPeople(r,t);setHands(r,tap)
    studio.render(s)
  }
  return {studio,draw,resize:()=>studio.resize()}
}
