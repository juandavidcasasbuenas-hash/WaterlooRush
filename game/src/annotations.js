import {V} from './engine.js'
import {road,smooth,clamp} from './course.js'

// The race commentator sketches directly over the live camera. Points are
// projected from the course, so marks stay put as you change your line.
export function raceNotes(canvas){
  const g=canvas.getContext('2d'),tmp=V()
  const blue='#0084eb',white='#fffefa'
  let active=false
  function ink(draw,w=4,col=blue){
    g.beginPath();draw()
    g.strokeStyle=col;g.lineWidth=w+3.7;g.stroke()
    g.strokeStyle=white;g.lineWidth=w;g.stroke()
  }
  function numeral(which,x,y,k){
    g.save()
    g.translate(x,y);g.rotate(which===2?.085:-.127);g.scale(k,k)
    ink(()=>{
      if(which===1){
        g.moveTo(-9,-5);g.lineTo(2,-14);g.lineTo(1,13);g.moveTo(-8,13);g.lineTo(11,13)
      }else if(which===2){
        g.moveTo(-10,-7);g.bezierCurveTo(-6,-19,10,-15,9,-6);g.quadraticCurveTo(8,1,-10,12);g.lineTo(10,13)
      }else{
        g.moveTo(-9,-10);g.bezierCurveTo(8,-22,17,-6,-1,-1);g.bezierCurveTo(18,-2,9,22,-10,11)
      }
    },4.6)
    g.restore()
  }
  return (r,cam,reduced)=>{
    const s=r.s,split=s>14&&s<23,three=s>66&&s<74,gap=s>144.5&&s<152.1
    if(!(split||three||gap)){
      if(active){canvas.hidden=true;active=false}
      return
    }
    const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,1.7),k=clamp(Math.min(h/655,w/870),.71,1.35)
    if(!active||canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr)){
      canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr)
      g.setTransform(dpr,0,0,dpr,0,0);active=true;canvas.hidden=false
    }
    g.clearRect(0,0,w,h);g.lineCap='round';g.lineJoin='round'
    const point=(t,u,dy=.055)=>{
      const p=road(t,u);tmp.set(p.x,p.y+dy,p.z).project(cam)
      return [(tmp.x+1)*w/2,(1-tmp.y)*h/2]
    }
    if(split){
      g.globalAlpha=.94*smooth(14,14.6,s)*smooth(23,21.65,s)
      for(let j of [0,1]){
        ink(()=>{
          const length=reduced?1:smooth(14,16.5,s)
          for(let i=0;i<34*length;i++){
            const f=i/33,along=Math.max(19.8,s+2.1)+(30-Math.max(19.8,s+2.1))*f
            const [x,y]=point(along,1.52+j*2.06+.028*Math.sin(f*11+3*j))
            if(!i)g.moveTo(x,y)
            else g.lineTo(x,y)
          }
        },3.16*k)
      }
    }else if(three){
      let i=0
      for(const p of r.people){
        if(p.trigger<66||p.trigger>69||!p.trigger)continue
        const k0=i++
        if(p.s<s+1.6)continue
        const [x,y]=point(p.s,p.u,2.105)
        g.globalAlpha=smooth(66+k0*.43,66.6+k0*.43,s)*smooth(74,72.56,s)
        if(y>h*.19)numeral(i,x,y,k)
      }
    }else{
      g.globalAlpha=smooth(144.5,146.1,s)*smooth(152.1,150.64,s)
      for(let side of [-1,1]){
        const [x,y]=point(153.42,side*2.14,.47)
        const [x1,y1]=point(153.42,side*1.33,.2),[x2,y2]=point(153.42,side*2.91,.2)
        g.fillStyle=blue
        for(let i=0;i<=6;i++){g.beginPath();g.arc(x1+(x2-x1)*i/6,y1+(y2-y1)*i/6,3.38*k,0,Math.PI*2);g.fill()}
        g.save();g.translate(x,y);g.scale(k,k);g.rotate(side*.1-.12)
        numeral(1,-13,-1,1.01)
        ink(()=>{g.moveTo(1,10);g.lineTo(1,-6);g.quadraticCurveTo(12,-14,12,8);g.quadraticCurveTo(18,-16,24,5)},3.7)
        g.restore()
      }
    }
    g.globalAlpha=1
  }
}
