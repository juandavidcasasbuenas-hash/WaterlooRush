import { Race } from './course.js'
import { createWorld } from './world.js'
import '@fontsource/anton/latin-400.css'
const r=new Race()
const w=createWorld(document.querySelector('canvas'),r)
for(const p of r.people)p.moving=p.speed
window.seek=(s,u,entry=1)=>{
 while(r.s<s)r.update(1/120,{push:(r.s%9<4)})
 if(u!==undefined)r.u=u
 w.draw(r,r.t,entry)
 return [w.studio.renderer.info.render,r.u,r.t]
}
window.world=w;window.race=r;seek(0)
