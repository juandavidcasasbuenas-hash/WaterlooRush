import {T,V,Batch,glow,shade} from './engine.js'
import {Graphics} from './graphics.js'
import {road,PI,randomSequence,DOWN,UP,LOWER,FORK,DOOR,fixtures,gates,clamp,smooth} from './course.js'
const navy=0x183457,iron=0x284867,black=0x101d31,steel=0xabb8be,cream=0xffe8bf,light=glow(0xfff9dc),gold=0xffba17,lamp=glow(0xfed577),red=0xdc361c
export function station(studio){
  const g=new Graphics(studio),rand=randomSequence(44),place=(b)=>studio.put(b)
  const panel=(...a)=>g.panel(...a)
  studio.floor(0,0,0,-12,9.46,56)
  studio.floor(1,-21,0,-52,87,24)
  studio.floor(1,-49,0,-65.22,8.4,2.48)
  studio.floor(2,-70,-7,-95.9,67,21)
  studio.floor(2,-49,-7,-83.35,23,4.1)
  const batch=new Batch()
  function arch(b,c,cx,base,z,rx,ry,width,depth,count=22){
    for(let i=0;i<count;i++){
      const a=i*PI/count,t=(i+1)*PI/count
      b.bar(c,cx+rx*Math.cos(a),base+ry*Math.sin(a),z,cx+rx*Math.cos(t),base+ry*Math.sin(t),z,width,depth)
    }
  }
  function pillar(b,x,z,h,col=iron){
    b.cyl(col,x,h*.5,z,.265,h,12)
    for(let [y,r,l,c] of [[.45,.42,.9,black],[.095,.51,.19,iron],[.9,.45,.11,navy],[1.02,.33,.08,gold],[h-.36,.33,.29,col],[h-.22,.41,.11,cream],[h-.1,.48,.18,iron]]){
      b.cyl(c,x,y,z,r,l,12)
    }
    for(let side of [-1,1])b.bar(col,x,h-1.7,z,x+1.7*side,h,z,.12,.22)
  }
  function roof(cx,from,to){
    let b=new Batch()
    const bay=5.8,num=Math.ceil((to-from)/bay),radius=9.44,base=7.86,tall=6.2
    for(let i=0;i<=num;i++){
      const z=from+i*bay
      arch(b,iron,cx,base,z,radius,tall,.19,.25)
      arch(b,navy,cx,base,z,radius-.62,tall-.68,.105,.16)
      for(let k=0;k<40;k++){
        let a=PI*k/40,t=PI*(k+1)/40
        b.bar(iron,cx+Math.cos(a)*(radius-k%2*.62),base+Math.sin(a)*(tall-k%2*.68),z,cx+Math.cos(t)*(radius-(k+1)%2*.62),base+Math.sin(t)*(tall-(k+1)%2*.68),z,.048,.073)
      }
      b.box(iron,cx,base,z,radius*2,.23,.24)
      for(let j=-3;j<=3;j++)b.bar(iron,cx+j*2.2,base,z,cx+j*2.2,base+5.6*Math.sqrt(1-(j*2.2/8.8)**2),z,.035,.054)
      if(i%2===0){
        if(z<=-41&&(z> -49||z< -59))pillar(b,cx-9.44,z,base)
        for(let k of [-1,1]){
          let x=cx+k*4.8
          b.bar(navy,x,7.8,z,x,5.53,z,.022)
          b.cyl(iron,x,5.55,z,.32,.24);b.cyl(light,x,5.414,z,.29,.045)
          if(Math.abs(x)<10||z< -43)g.halo(x,5.25,z,1.65,.27)
        }
      }
      if(i===num)continue
      for(let l=1;l<=2;l++)arch(b,0x6c91aa,cx,base,z+l*bay/3,radius,tall,.044,.055,18)
    }
    for(let i=0;i<=28;i++){
      const a=PI*i/28
      let x=cx+radius*Math.cos(a),y=base+tall*Math.sin(a)
      b.box(i%4===0?iron:0x4e7390,x,y,from+num*bay*.5,i%4===0?.128:.048,.086,num*bay)
    }
    for(let side of [-1,1]){
      const x=cx+radius*side
      b.box(navy,x-.09,base,(to+from)*.5,.33,.6,to-from)
      b.box(steel,x,base+.32,(to+from)*.5,.68,.09,to-from)
    }
    place(b)
  }
  for(let j=-3;j<=1;j++)roof(j*18.88,-65,j===0?11:j===1?-16:-34)
  // Train flanks, rubber seals, illuminated windows, door wells and yellow nosing.
  function train(side){
    const b=new Batch().at(-side*4.74,0,0,side===1?0:PI)
    const mid=-11*side
    b.box(black,-1.47,.43,mid,2.82,.86,57)
    b.box(0xebeae0,-1.52,2.05,mid,2.97,2.94,57)
    b.box(navy,-.057,1.98,mid,.14,2.21,57)
    b.box(0x25b3c5,.011,3.28,mid,.055,.092,57)
    b.box(gold,.022,.85,mid,.065,.048,57)
    b.box(iron,-1.52,3.57,mid,2.56,.18,57)
    for(let i=-4;i<10;i++){
      const z=-i*3.95*side
      b.box(black,.011,1.77,z-1.64,.065,2.87,.025)
      if(i%3===0){
        b.box(0xe8e9df,.035,1.65,z,.18,2.68,2.57)
        b.box(black,.145,1.54,z,.065,2.66,1.99)
        if(side===1&&i===0){
          b.box(0x837e74,.185,1.56,z,.06,2.55,1.87)
          b.box(0xede0b4,.224,.077,z,.36,.155,2)
        }else for(let k of [-1,1]){
          b.box(0x368a9d,.185,1.59,z+k*.485,.075,2.54,.929)
          b.box(black,.229,2.04,z+k*.485,.037,1.2,.69)
          b.box(0x5e8393,.251,2.04,z+k*.485,.04,1.063,.604)
          b.box(0xb7d1d6,.273,2.49,z+k*.485,.02,.026,.57)
        }
        b.box(black,.149,1.17,z+1.12,.035,.26,.14)
        b.ball(glow(0x82ffa4),.175,1.184,z+1.12,.013,.054,.054)
        if(side===1)panel(g.ground('MIND THE GAP'),-3.7,.016,z,3.05,.297,PI/2,-PI/2)
      }else{
        b.box(black,.021,2.034,z,.1,1.23,3.16)
        b.box(0x416078,.085,2.034,z,.04,1.11,3.025)
        b.box(0x83a0ac,.108,2.29,z,.018,.5,3.025)
        for(let j=-2;j<=2;j++){
          b.box(0x28384d,.125,1.8,z+j*.58,.045,.59,.36)
          b.box(0x607b89,.153,2.05,z+j*.58,.025,.116,.358)
        }
        b.box(cream,.145,2.515,z,.05,.048,2.998)
        for(const j of [-1,1])b.box(black,.14,2.036,z+j*1.014,.09,1.13,.044)
        if(side===1&&i%3===1) panel(g.sign('South Western Railway','#102640','#eff5f9',9),-4.61,1.178,z,2.49,.325,PI/2)
      }
    }
    place(b)
  }
  train(1);train(-1)
  // Train vestibule, rubber gaskets, threshold and grab poles.
  for(let sign of [-1,1]){
    const z=sign*1.02
    batch.box(0xede7ce,-4.48,1.47,z,.56,3.05,.17)
    batch.box(black,-4.16,1.46,z,.12,3.02,.137)
    batch.bar(gold,-4.15,.42,z*.909,-4.15,2.27,z*.909,.036)
    batch.box(black,-4.019,1.205,z,.131,.566,.224)
    batch.ball(glow(0x80ffb1),-3.926,1.104,z*.963,.058,.047,.038)
  }
  batch.box(cream,-4.386,2.55,0,.44,.19,2.13)
  batch.box(0x8b929b,-4.36,.053,0,.49,.107,2.126)
  batch.box(gold,-4.178,.111,0,.088,.03,1.96)
  for(let i=0;i<5;i++)pillar(batch,4.37,4-i*7.38,7.9)
  for(let i=0;i<4;i++){
    const z=-5.5-i*7.4
    batch.box(black,3.768,3.91,z,2.28,.86,.18)
    panel(g.sign('Waterloo',undefined,undefined,3.68),3.77,3.92,z+.11,2.23,.803)
    batch.bar(iron,3.01,4,z,3.01,7.83,z,.044,.053)
    if(i%2===0){
      batch.box(black,-2.89,4.12,z-2,1.3,1.39,.19)
      panel(g.sign('9',undefined,undefined,1),-2.89,4.12,z-1.891,1.27,1.33)
      batch.bar(iron,-2.89,4.8,z-2,-2.89,7.8,z-2,.044,.085)
    }
  }
  // Upper walkway and passage to the ticket readers
  batch.box(navy,0,4.59,-36,98,.87,8.45)
  batch.box(steel,0,5.01,-31.79,96,.29,.16)
  for(let j=-11;j<=10;j++){
    batch.box(iron,j*3,6.28,-31.803,.13,2.98,.14)
    batch.box(0x64869a,j*3+1.5,5.98,-31.95,2.89,1.8,.13)
  }
  batch.box(black,0,6.99,-31.797,98,.12,.19)
  for(let j of [-3.5,-1.2,1.24,3.59]){
    batch.box(light,j,4.12,-36,.165,.05,7.82);g.halo(j,4,-33,2.2,.32)
  }
  for(let i=0;i<9;i++){
    batch.box(iron,.35,1.6,-25.2-i*.43,1.64,3.2,.34)
    batch.box(0xe9e3d3,.35,.65,-25.1-i*.43,1.68,1.3,.46)
  }
  batch.box(black,.35,2,-24.986,1.71,4.01,.2)
  panel(g.advert(0),.35,1.76,-24.866,1.49,2.47)
  pillar(batch,.35,-31,4.36,0xf2eeee)
  const banner=(x,y,z,rot,txt,w=5.5,h=.94,style=0)=>{
    let b=new Batch().at(x,y,z,rot)
    b.box(black,0,0,0,w+.09,h+.106,.19)
    for(let v of [-1,1])b.bar(black,v*w*.422,h/2,0,v*w*.422,style===2?1.27:3.33,0,.044,.064)
    b.box(lamp,0,-h/2-.066,.02,w*.965,.025,.12)
    place(b)
    panel(g.sign(txt,style===1?'#191b1b':'#0c2549',style===1?'#ffdb2e':'#fff8e8',w/h),x+Math.sin(rot)*.113,y,z+Math.cos(rot)*.113,w,h,rot)
  }
  banner(0,3.4,-16,0,'Way out   ↑',4.84,.91,1)
  banner(.06,3.21,-36.95,0,'↑   Tickets & Underground',6.24,.78)
  function bank(gate,index){
    const p=road(gate.s),b=new Batch().at(p.x,p.y,p.z,p.a)
    for(let j=-7;j<=8;j++){
      const u=(j-.5)*1.6
      b.box(iron,u,.48,0,.45,.93,1.97);b.box(steel,u,.58,0,.49,.83,1.91)
      b.box(black,u,.961,0,.52,.12,2.02)
      b.box(black,u,.73,1,.47,.55,.13)
      b.box(navy,u,.16,1,.44,.27,.083)
      b.box(0x526e75,u,1.035,-.254,.45,.039,.97)
      b.cyl(gold,u,1.043,.668,.195,.07,20)
      b.cyl(lamp,u,1.082,.668,.146,.017,20)
      const lane=Math.round((u-.8)*10)/10
      const open=gate.open.includes(lane)||Math.abs(lane)>4&&j%3!==0
      b.box(open?glow(0x51ffa2):glow(0xff352f),u,1.02,.999,.43,.063,.068)
      if(!open){
        b.box(black,lane,.673,-.04,1.18,.59,.143)
        b.box(0xe64939,lane,.75,.04,1.13,.106,.026)
      }else for(let k of [-1,1])b.box(navy,lane+k*.56,.73,-.15,.11,.58,.76)
      if(Math.abs(u)<6){
        const a=road(gate.s-1.075,u)
        panel(g.gate(open),a.x,p.y+.75,a.z,.397,.399,p.a)
        if(open){
          for(let i=0;i<2;i++){
            const r=road(gate.s-1.85-i*.82,lane)
            panel(g.arrow(),r.x,p.y+.018,r.z,.63,.72,p.a,-PI/2)
          }
        }
      }
    }
    if(index===0){
      b.box(0xe3d5ae,0,.006,1.92,24,.01,1.06)
      for(let j of [-1,1])pillar(b,j*5.45,1.26,6.92,cream)
    }
    place(b)
  }
  gates.forEach(bank)
  function arrows(s,offsets){
    for(let i=0;i<3;i++){
      for(let u of offsets){
        let p=road(s+i*1.65,u)
        panel(g.arrow(),p.x,p.y+.023,p.z,.99,1.21,p.a,-PI/2)
      }
    }
  }
  arrows(20,[-1.65,2.29]);arrows(46,[0]);arrows(89,[0]);arrows(100,[0]);arrows(129,[0]);arrows(147,[-2.22,2.21])
  place(batch)
  const hall=new Batch()
  // From the platforms, turn left under the clock past the shops.
  banner(-.28,3.55,-54.63,0,'←   Underground',5.5,.87)
  panel(g.roundel('UNDERGROUND','transparent'),3.32,3.59,-54.61,1.72,1.42)
  banner(-14.65,3.67,-53.36,PI/2,'Underground   ↑',5.14,.88)
  banner(-36,3.64,-54.13,PI/2,'Underground   →',5.55,.88)
  for(let x of [0,-20.55,-41.45]){
    const z=-47.58
    hall.box(black,x,5.62,z,10.41,3.396,.47)
    panel(g.departures(),x,5.62,z+.256,10.19,3.133)
    panel(g.departures(),x,5.62,z-.256,10.19,3.133,PI)
    for(let j of [-4,4])hall.bar(iron,x+j,7.2,z,x+j,10.3,z,.12,.12)
    for(let k=0;k<3;k++){
      let xp=x-6-k*1.55
      hall.box(navy,xp,.87,z,1.28,1.76,.75)
      hall.box(0x7493a1,xp,1.096,z-.45,1.15,1.03,.29)
      hall.box(0x8fd0de,xp,1.32,z-.63,.77,.42,.04)
      hall.box(gold,xp,.65,z-.64,.86,.11,.05)
    }
  }
  for(let x of [-6.1,-26.3,-47.3]){
    hall.bar(iron,x,7.99,-52,x,5.99,-52,.08,.092)
    panel(g.clock(),x,5.63,-52,2.35,2.35,PI/2)
  }
  for(let x=-54;x<=17;x+=4.5){
    hall.box(0xae6f48,x,8.16,-64.55,4.56,6.3,.6)
    hall.box(0x84b7c9,x,10.8,-64.14,4.23,5.4,.31)
    hall.box(cream,x,8.25,-63.95,.16,5.46,.27)
  }
  const shops=[
    ['COFFEE','#055b65'],['TICKETS','#182e6f'],['BUN RUN','#ae3432'],['BOOKS','#283854'],
    ['BAKERY','#981c2a'],['BEAN & GONE','#164040'],['PRETZELS','#b33720'],['COFFEE','#164265'],['FLOWERS','#52785e']
  ]
  for(let j=0;j<9;j++){
    let x=-58+j*9,z=-64.17
    const [name,color]=shops[j]
    hall.box(0x8f553a,x,6.85,z,9,.78,.8)
    hall.box(cream,x,7.39,z+.25,9,.32,1.14)
    hall.box(cream,x,7.59,z+.45,9,.12,1.32)
    if(j!==1){
      hall.box(0x8b543b,x,3.61,z,9,7.2,.58)
      panel(g.brick(),x,3.67,z+.32,9,7.14)
      hall.box(0x345663,x,3.5,z+.39,6.86,5.57,.15)
      hall.box(black,x,1.99,z+.61,6.96,3.89,.31)
      panel(g.sign(name,color,'#fff9e9',6.8),x,3.63,z+.82,6.76,.77)
      for(let k=0;k<6;k++){
        let x1=x-2.81+1.127*k
        hall.box(k%3===1?iron:0x875747,x1,1.63,z+.84,1.08,2.96,.069)
        hall.box(light,x1,2.92,z+.9,.89,.052,.06)
        hall.box(navy,x1,.45,z+.94,1.08,.91,.28)
        if((j+k)%3===1){
          hall.box(0x28384a,x1,1.53,z+.91,1.014,2.71,.075)
          hall.box(0x547484,x1,1.86,z+.98,.862,1.86,.04)
          hall.box(0xd2c7b0,x1,1.47,z+1.03,.78,.09,.09)
        }else if(j%3===0){
          hall.box(0x453127,x1,1.98,z+.976,1.017,1.73,.055)
          for(let q=0;q<7;q++)hall.box(q?cream:gold,x1,2.64-q*.154,z+1.02,.42+.42*rand(),q?.027:.085,.041)
          hall.box(0x794329,x1,.78,z+1.133,1.128,1.06,.42)
          hall.box(cream,x1,1.315,z+1.143,1.13,.096,.51)
        }else for(let t=0;t<3;t++){
          hall.box(cream,x1,1.1+t*.52,z+.94,1.06,.069,.11)
          for(let m=-2;m<=2;m++)hall.box([gold,cream,red,0xc7b695][Math.floor(rand()*4)],x1+m*.19,1.31+t*.52,z+.94,.126,.24+rand()*.11,.11)
        }
      }
      g.halo(x,3.09,z+1,4.85,.17)
    }else{
      hall.box(iron,x,5.56,z+.51,8.44,3.3,.58)
      panel(g.sign('↓   Underground',undefined,undefined,5.88),x,3.54,z+.89,6.74,1.1)
      panel(g.roundel('UNDERGROUND','transparent'),x,5.61,z+.92,2.86,2.32)
    }
    arch(hall,0xc09c73,x,3.17,z+1,3.85,3.47,.71,.84,20)
    arch(hall,cream,x,3.17,z+1.27,3.85,3.48,.37,.67,22)
    hall.box(cream,x,6.69,z+1.346,.68,.87,.63)
    for(let side of [-1,1]){
      const xc=x+side*3.98
      hall.box(0xd3b289,xc,1.61,z+1,1.1,3.25,.93)
      hall.box(cream,xc,3.16,z+1,1.35,.26,1.47)
      hall.box(0x8a7768,xc,.42,z+1.15,1.32,.84,1.19)
    }
  }
  for(let i=0;i<8;i++){
    if(i!==6)pillar(hall,-1.8-7.68*i,-60.37,7.67,0x6a5274)
    panel(g.advert(i%5),-6.88-6.47*i,1.54,-49.76,1.56,2.56,PI)
    hall.box(black,-6.88-6.47*i,1.5,-49.65,1.71,2.96,.18)
  }
  for(let o of fixtures){
    let p=road(o.s,o.u)
    hall.at(p.x,p.y,p.z,p.a)
    if(o.kind==='pole')pillar(hall,0,0,7.78,0x835582)
    if(o.kind==='board'){
      hall.box(black,0,.71,0,.91,1.38,.1,-.23)
      hall.box(black,0,.71,-.28,.91,1.38,.1,.23)
      panel(g.advert(2),p.x+Math.sin(p.a)*.07,.71,p.z+Math.cos(p.a)*.07,.817,1.23,p.a,-.23)
    }
    hall.free()
  }
  enclose(hall,g)
  place(hall)
  const stair=escalator(studio,g,banner)
  underground(studio,g,banner)
  g.pack()
  return stair
}
function escalator(studio,g,banner){
  const b=new Batch(),z=road(DOWN).z,x=-49
  const angle=-Math.atan2(7,15),distance=Math.hypot(7,15)
  b.at(x,0,z)
  for(let dx of [-4.2,1.89]){
    const dir=dx>0?-1:1
    b.box(0xac6b50,dx,-.92,-6.97,.52,10.95,18.2)
    for(let i=0;i<4;i++)g.panel(g.brick(),x+dx+dir*.274,1-i*1.85,z-.22-4.1*i,4.28,5.43,dir*PI/2)
  }
  b.box(0xeddfc9,-1.12,3.06,1.924,6.19,.22,3.9)
  b.box(0xeee3d8,-1.12,.116,-7.34,6.19,.23,distance+.56,angle)
  b.box(0xc6bcb1,-1.12,-3.31,-16.16,6.19,.29,2.44)
  for(let i=0;i<8;i++){
    const d=i*2.01
    b.box(steel,-1.11,3.37-d*7/15,-d,6.1,.087,.042,angle)
    for(let dx of [-2.46,.19]){
      b.cyl(light,dx,3.26-d*7/15,-d,.339,.14,20)
      g.halo(x+dx,3.14-d*7/15,z-d,1.87,.31)
    }
    if(i%2===0)g.panel(g.advert(i/2+1),x+1.57,1.17-d*7/15,z-d,1.68,2.446,-PI/2)
  }
  for(let x0 of [-3.47,-1.21,1.196]){
    b.box(steel,x0,-3.59,-7.54,.25,2.26,distance+.38,angle)
    b.box(iron,x0,-2.879,-7.47,.291,.45,distance+.19,angle)
    b.box(black,x0,-2.54,-7.5,.33,.143,distance+.12,angle)
    b.box(light,x0,-2.8,-7.45,.31,.043,distance+.12,angle)
    for(let end of [0,1]){
      let d=end?-15.7:.72,y=end?-7:0
      b.box(steel,x0,y+.37,d,.28,1.13,1.59)
      b.box(black,x0,y+.964,d,.34,.143,1.63)
      b.cyl(black,x0,y+.71,d+(end?-.78:.78),.165,.57)
      b.ball(lamp,x0,y+.73,d+(end?-.955:.955),.08,.122,.05)
    }
  }
  b.box(black,-1.09,-4.12,-7.59,5,.56,distance+1,angle)
  for(let v of [0,1]){
    const y=-v*7+.017,d=-v*16+.5
    b.box(steel,-1.103,y,d,4.7,.047,1.01)
    b.box(gold,-1.103,y+.03,d+(v?.42:-.42),4.7,.046,.14)
  }
  studio.put(b)
  const tread=new Batch()
  for(let x0 of [0,-2.34]){
    tread.box(0x50596a,x0,-.127,0,2.14,.253,.431)
    for(let j=-25;j<=25;j++)tread.box(0x889097,x0+j*.04,.004,0,.017,.021,.415)
    tread.box(gold,x0,.011,-.191,2.168,.026,.041)
    for(let s of [-1,1])tread.box(gold,x0+s*1.04,.009,0,.04,.023,.414)
  }
  const steps=new T.InstancedMesh(tread.build(),studio.material,38)
  const matrix=new T.Matrix4()
  steps.frustumCulled=false;studio.scene.add(steps)
  return (s,t)=>{
    steps.visible=s>89&&s<129
    if(!steps.visible)return
    const slide=(t*2.43)%.41667
    for(let i=0;i<38;i++){
      const d=i*15/36+slide-.4
      matrix.makeTranslation(x,-7*clamp(d/15),z-d)
      steps.setMatrixAt(i,matrix)
    }
    steps.instanceMatrix.needsUpdate=true
  }
}
function underground(studio,g,banner){
  const b=new Batch(),z=road(LOWER).z
  b.box(0x414254,-70,-2.67,z,65,.84,22)
  b.box(iron,-45,-2.707,z+9.2,18,.85,5)
  b.box(steel,-39,-5,z,1,6,23)
  b.box(0xb5ac96,-70,-5,z-11,65,5,.95)
  b.box(0xb3aba5,-78,-5,z+9.71,51,5.3,.44)
  b.box(0xddd2b8,-99,-5,z,1,5,20)
  b.box(0x182c54,-70,-4,z-10.45,62,.46,.116)
  for(let i=0;i<17;i++){
    const x=-40-i*3.62
    b.box(black,x,-3.28,z,.28,.36,20)
    for(let r of [-8.5,-6.78,-2.55,1.4,4.41,7.87]){
      b.box(0x838380,x,-3.31,z+r,1.57,.169,.37)
      b.box(light,x,-3.411,z+r,1.48,.073,.3)
    }
    if(i%2===1)g.halo(x,-3.56,z-.27,3.14,.2)
    if(i>3)for(let k=0;k<3;k++)b.box(0x848387,x+k*1.2,-5,z+9.4,.026,4,.026)
    if(i>=4){
      b.box(steel,x,-5,z-7,.7,4,.72)
      b.box(iron,x,-6.67,z-7,.82,.64,.87)
      b.box(iron,x,-5.1,z-10,.183,4.1,.241)
      b.box(0x587a99,x+1.78,-5.1,z-10.35,3.52,4,.16)
      b.box(0x8ca0aa,x+1.77,-4.7,z-10.17,3.3,2.96,.096)
      if(i%2===0)g.panel(g.sign('Waterloo',undefined,undefined,3.6),x,-4.56,z-9.75,2.91,.78)
    }
    if(i>5){
      b.box(0x2d5b8b,x,-5.86,z+7.87,2.7,2.19,.92)
      b.box(0x647e9b,x,-5.57,z+7.32,2.32,1.41,.3)
      for(let dx of [-.58,.58]){
        b.box(0x182c58,x+dx,-5.68,z+7.124,.91,1.24,.21)
        b.box(glow(0x98c4e4),x+dx,-5.53,z+6.99,.69,.62,.042)
        b.box(lamp,x+dx,-6.09,z+6.99,.64,.082,.05)
      }
      g.panel(g.sign('Tickets',undefined,undefined,5),x,-4.28,z+7.4,2.68,.51,PI)
    }
  }
  for(let j=0;j<7;j++)b.bar(0x485060,-97,-3.32,z+5.2+j*.212,-42,-3.32,z+5.2+j*.212,.063)
  for(let i=0;i<4;i++){
    const xp=-43-i*3.45
    b.box(black,xp,-5.1,z-9.86,2.46,3.41,.17)
    g.panel(g.advert(4-i),xp,-5.11,z-9.7,2.34,3.25)
  }
  for(let i=0;i<3;i++)g.panel(g.advert(i+1),-52.71,-5.29,-83.4-i*2.67,1.75,2.56,PI/2)
  for(let i=0;i<5;i++){
    if(i===3||i===4)continue
    const x=-39.8-i*2.87
    b.box(0xb9afa0,x,-5.38,-82,.78,3.9,.82)
  }
  const bin=road(144,-3.4)
  b.box(0x197bb0,bin.x,-6.23,bin.z,.83,1.52,.76)
  b.box(0x134a7a,bin.x,-5.55,bin.z,.88,.244,.78)
  b.box(black,bin.x+.44,-5.87,bin.z,.046,.29,.51)
  const p=road(FORK)
  b.at(p.x,-7,p.z,PI/2)
  b.box(0xc3b9ae,0,2,0,2.33,4.1,2.57)
  b.box(iron,0,.22,0,2.4,.44,2.64)
  b.box(black,0,3.18,0,2.41,.22,2.66)
  b.box(steel,0,1.65,1.31,2.383,2.91,.147)
  for(let side of [-1,1]){
    b.box(navy,side*1.11,1.65,1.42,.04,2.84,.04)
    const x=side*(side<0?3.06:2.92)
    for(let dz of [-1.28,1.28]){
      b.cyl(gold,x,.516,dz,.038,1.03)
      b.cyl(black,x,.973,dz,.065,.177)
      b.cyl(iron,x,.051,dz,.193,.1)
    }
    b.box(gold,x,.98,0,.027,.134,2.49)
    for(let j=-8;j<=8;j++)b.box(black,x,.98,j*.149,.029,.138,.077,.29)
  }
  g.panel(g.lift(),p.x+1.399,-5.42,p.z+.56,.98,1.774,PI/2)
  g.panel(g.services(),p.x+1.399,-5.42,p.z-.54,.989,1.767,PI/2)
  b.free()
  banner(-49,-4.21,-94.27,0,'←   Jubilee line',4.5,.73,2)
  banner(-60.7,-4.227,z,PI/2,'Jubilee line   ↑',5.21,.756,2)
  banner(-83.31,-4.26,z,PI/2,'↑   Ticket gates',5.88,.739,2)
  g.panel(g.roundel('WATERLOO','transparent'),-98.47,-5.21,z,3.767,2.816,PI/2)
  for(let r of [-1,1])g.panel(g.sign('↑   To the trains'),-98.47,-5.01,z+r*5.5,4.441,.91,PI/2)
  studio.put(b)
}
function enclose(b,g){
  // End screens and the platforms beyond the main route.
  for(const [x,z,a] of [[-63.73,-52,PI/2],[18.7,-52,-PI/2]]){
    b.at(x,0,z,a)
    b.box(0x5e869c,0,5.21,-.32,25,10.46,.24)
    for(let j=-5;j<=5;j++){
      b.box(iron,j*2.25,4.9,.02,.113,10,.175)
      b.box(0x365264,j*2.25+1.11,1.66,-.08,2.04,3.33,.19)
      b.box(0x93acb9,j*2.25+1.11,2.28,.025,1.86,1.49,.065)
      b.box(gold,j*2.25+1.11,1.22,.03,1.69,.054,.066)
      for(let k=0;k<4;k++)b.box(glow(0xffdb94-k*0x060004),j*2.25+1.11,4.38+k*1.63,-.132,2.11,1.52,.087)
    }
    for(let k=0;k<5;k++)b.box(iron,0,k*1.63+3.53,.07,25,.11,.16)
    for(let j of [-1,1]){
      b.box(black,j*7,2.22,1.76,3.2,4.49,.36)
      g.panel(g.advert(j===1?3:1),x+Math.sin(a)*1.97,2.24,z-j*7*Math.sin(a),2.94,4.25,a)
    }
    b.free()
  }
  for(let j of [-1,1]){
    b.box(iron,j*15.94,2.55,-40,21,5.1,.36)
    for(let k=0;k<10;k++){
      const x=j*(6.5+k*2.32)
      b.box(steel,x,2.19,-40.26,1.9,3.73,.14)
      b.box(0x6d91a9,x,2.39,-40.45,1.72,2.96,.27)
      b.box(navy,x,1.51,-40.68,2.03,.2,.36)
    }
  }
  b.box(iron,-45,2.6,-40,39,5.26,.86)
  b.box(0x426078,-43,5.6,-40,41,3,.73)
  for(let j=0;j<14;j++){
    const x=-59+j*3.32
    b.box(0x7896a7,x,2.52,-40.5,3.13,4.61,.33)
    b.box(lamp,x,3.91,-40.73,3.02,.137,.123)
    b.box(black,x,1.11,-40.7,3.14,1.86,.43)
    if(j%3===1)g.panel(g.sign('Platform '+(16-j),undefined,undefined,4),x,3.18,-40.83,2.9,.74,PI)
  }
  for(let j=0;j<6;j++)b.box(0x955747,17+j*1.1,3,-64,1.18,6,.82)
  b.box(0xba7a5b,-44.45,1.61,-65,5.33,4.09,3.64)
  b.box(0xba7a5b,-54.98,1.61,-65,4.06,4.09,3.59)
}
