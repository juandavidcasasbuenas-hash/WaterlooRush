import {T,V,Batch,shade} from './engine.js'
import {softDisc} from './graphics.js'
import {road,DOWN,UP,smooth,clamp,lerp,randomSequence,PI} from './course.js'
const suit=0x273344,black=0x192133,shoe=0x332931,jean=0x3a516b,navy=0x17233a,white=0xf4ecdc,
  leather=0x603b29,pack=0x202637,zip=0x7f8b90,gold=0xe3aa4a
const look={
  shaved:{hair:0x8a684f,top:0x1b2a3e,pants:0x213042,bag:0x1b2431,skin:0xd09571,tall:1.055,buzz:true},
  blue:{top:0x2e598c,pants:jean,puff:true,hood:true,tall:1.045,shoe:0x353542},
  suit:{top:0x353741,pants:0x292b35,bag:0x21202b,hair:0x332820,smart:true,skin:0xb47952,tall:1.022},
  orange:{woman:true,top:0xbb875a,hair:0xffce77,pants:0x253049,tote:0xfa510f,coat:true,tall:.959},
  burgundy:{woman:true,top:0x6d3940,hair:0x773e29,puff:true,tote:0x9a2145,hood:true,tall:.961},
  ruck:{top:0x222b3f,bag:0x1474ca,pants:0x517192,shoe:white,tall:.975},
  pack:{top:0x44474a,bag:0x354456,pants:0x313340,hair:0x553328,skin:0xb7744a},
  case:{top:0x1c3447,pants:suit,scarf:0xf6ae2e,case:true,tall:.981},
  coat:{top:0x293342,pants:0x21202b,coat:true,scarf:0xc7351c,hair:0xf3b974,woman:true,tall:.974},
  hat:{top:0x292834,pants:0x282739,skin:0x77412c,hair:0x1a1924,hat:0xe57b23,smart:true,tall:1.11},
  bag:{top:0x426453,hair:0x352320,skin:0xb47a5a,woman:true,tote:0x342b30,pants:jean,tall:.944},
  camel:{top:0xc99862,coat:true,smart:true,pants:suit,shoe:leather,hair:0x76513e},
  tote:{top:0x59657b,woman:true,tote:0xc49857,hair:0x422523,pants:0x2a232c,coat:true,tall:.984},
  business:{top:0x1d3242,hair:0x292121,phone:true,pants:0x25313a,tall:1.015,smart:true},
  phone:{top:0x262333,woman:true,coat:true,phone:true,hair:0x9c4c27,pants:0x212333,tall:.97},
  scarf:{top:0x313d53,scarf:0xb63f4e,puff:true,pants:jean,hat:0x424c5a,skin:0x895339},
  red:{top:0x1e2830,coat:true,hair:0xf1b961,woman:true,pants:black,bag:pack,shoe:0xe12725,tall:.974},
  cut:{top:0x202533,hair:0x433021,hood:true,pants:0x416383,tall:1.058},
  jeans:{top:0x655a46,pants:0x426381,puff:true,hood:true,bag:0x562d23,skin:0xa26846},
}
const skin=0xe2a178
function make(style,low=false){
  const o=look[style],b=new Batch()
  const face=o.skin||skin,hair=o.hair||0x4c3227,c=o.top,p=o.pants||jean
  const W=o.woman?.91:1,N=low?6:12,w=o.puff?.221*W:.208*W
  const loft=(color,x,z,l,n=N,t=.77)=>b.loft(color,x,z,l,n,t)
  b.joint=0
  loft(p,0,0,[[.795,.159,.114],[.91,.19,.118],[1.01,.169,.106]])
  b.joint=1
  if(o.coat)loft(c,0,0,[[.581,.244,.184,.026],[.615,.242,.183,.025],[.93,.203,.143],[1.132,.182,.133]],N,.76)
  loft(c,0,0,[[.882,w*.963,.128],[.92,w,.14],[1.115,w*.89,.124],[1.334,w,.145],[1.406,w*1.011,.125],[1.453,.15,.092],[1.466,.086,.081]],N,.72)
  if(o.puff&&!low)for(let j=0;j<6;j++){
    let y=.907+j*.085,r=w*(1.03-.07*Math.sin(j*.84))
    loft(shade(c,1.034),0,0,[[y-.023,r*.94,.13],[y-.002,r,.153],[y+.055,r,.153],[y+.07,r*.932,.14]],12,.72)
  }
  b.cyl(face,0,1.494,.006,.074,.165,N)
  loft(shade(c,.81),0,0,[[1.382,.155,.118],[1.456,.121,.112],[1.518,.11,.099]])
  if(!low){
    b.box(shade(c,.72),0,1.177,-.144,.02,.502,.014)
    for(let side of [-1,1]){
      if(o.smart)b.bar(shade(c,1.3),side*.125,1.456,-.106,0,1.2,-.152,.046,.018)
      b.bar(shade(c,.726),side*.128,1.12,-.118,side*.171,.981,-.104,.013,.012)
    }
    if(o.smart){
      b.box(white,0,1.403,-.133,.12,.122,.028)
      b.box(0x9e412e,0,1.341,-.15,.035,.171,.014)
    }
    if(o.coat)b.box(shade(c,.718),0,1.082,.125,.341,.054,.017)
  }
  if(o.hood)loft(shade(c,.836),0,.088,[[1.19,.074,.061,.052],[1.284,.189,.137,.034],[1.426,.221,.145],[1.478,.187,.125]],N,.84)
  if(o.scarf){
    loft(o.scarf,0,0,[[1.374,.151,.151],[1.459,.167,.142],[1.523,.145,.118]])
    b.box(o.scarf,.086,1.28,-.16,.098,.376,.046,0,0,-.12)
  }
  // Head. Cheek, ear, temple, fringe and nape are separate volumes.
  b.joint=2
  loft(face,0,0,[[1.51,.054,.061,-.051],[1.55,.08,.099,-.024],[1.625,.099,.119,-.008],[1.703,.1,.115],[1.762,.082,.083,.004],[1.779,.054,.055,.006]],N,.84)
  b.ball(shade(face,.97),0,1.618,-.126,.019,.027,.024,-.22,0,0,7)
  for(let s of [-1,1]){
    b.ball(face,s*.099,1.622,.004,.019,.036,.023,0,0,0,7)
    if(!low){
      b.ball(shade(face,.757),s*.102,1.623,-.007,.017,.019,.014,0,0,0,6)
      b.box(0x332327,s*.043,1.647,-.121,.028,.009,.009,0,-s*.285)
      b.box(hair,s*.043,1.669,-.121,.042,.009,.007,0,-s*.29,s*.096)
      if(o.woman)b.ball(gold,s*.106,1.593,.004,.009,.012,.008)
    }
  }
  if(!low)b.box(0x955346,0,1.562,-.128,.04,.005,.005)
  if(o.buzz){
    loft(hair,0,.014,[[1.557,.063,.047,.051],[1.593,.085,.07,.041],[1.642,.103,.086,.032],[1.688,.106,.111,.004],[1.72,.106,.12,-.012],[1.76,.089,.101,-.01],[1.788,.057,.062],[1.797,.023,.028]],N,.92)
    b.bar(hair,-.073,1.565,-.061,.073,1.565,-.061,.031)
  }else{
    loft(hair,0,.01,[[1.656,.102,.116,.029],[1.718,.116,.135],[1.781,.098,.111],[1.806,.064,.072,-.012],[1.815,.026,.045,-.022]],N,.78)
    loft(hair,0,.058,[[1.546,.063,.044],[1.597,.091,.065],[1.69,.111,.084]],N,.83)
    if(o.woman){
      if(o.phone)b.ball(hair,0,1.808,.05,.084,.079,.085)
      else{
        loft(hair,0,.091,[[1.406,.119,.055,.014],[1.443,.15,.077,.009],[1.51,.132,.081],[1.59,.126,.082,-.008],[1.672,.118,.083,-.019],[1.743,.104,.067,-.026],[1.794,.058,.043,-.047]],N,.79)
        for(let side of [-1,1])b.ball(hair,side*.096,1.572,.027,.047,.177,.094,.194,0,side*.087,N)
        if(!low)for(let k=-3;k<=3;k++){
          b.bar(shade(hair,k%2?1.06:.91),k*.024,1.666,.142-Math.abs(k)*.008,k*.036,1.445,.178-Math.abs(k)*.009,.013)
        }
      }
    }else if(!low)for(let i=-2;i<=2;i++)b.ball(shade(hair,1.06),i*.032,1.77,-.049,.043,.051,.087,-.1,-.39,.08,N)
  }
  if(o.hat){
    loft(o.hat,0,0,[[1.643,.12,.15],[1.74,.136,.162],[1.804,.124,.146],[1.86,.092,.11],[1.881,.042,.069]])
    loft(shade(o.hat,.78),0,0,[[1.649,.129,.149],[1.713,.128,.152]])
  }
  b.joint=1
  if(o.bag){
    const bag=o.bag,trim=style==='ruck'?0xffcb54:shade(bag,1.5)
    loft(bag,0,.205,[[.891,.126,.071],[.924,.185,.106],[1.061,.184,.107],[1.308,.177,.096],[1.416,.136,.077],[1.439,.066,.054]],N,.59)
    loft(shade(bag,1.18),0,.307,[[.957,.139,.016],[1.021,.15,.04],[1.185,.128,.031],[1.224,.107,.016]],N,.57)
    if(!low){
      for(let s of [-1,1]){
        b.bar(bag,s*.126,1.387,.196,s*.147,1.435,.022,.051,.028)
        b.bar(bag,s*.147,1.435,.022,s*.147,1.411,-.085,.047,.025)
        b.bar(bag,s*.147,1.444,-.064,s*.171,1.139,-.127,.041,.031)
        b.bar(trim,s*.161,1.002,.284,s*.143,1.312,.269,.009)
        b.bar(trim,s*.143,1.312,.269,s*.084,1.399,.237,.009)
        b.bar(black,s*.044,1.422,.18,s*.052,1.486,.172,.016)
        b.box(0x9da0a0,s*.144,1.257,.287,.013,.052,.018)
        b.box(black,s*.172,1.028,.218,.053,.161,.086)
      }
      b.bar(black,-.052,1.482,.172,.052,1.482,.172,.016)
      b.box(trim,0,1.123,.344,.281,.012,.008)
      b.box(zip,.094,1.092,.352,.011,.056,.009,.071,0,-.18)
      b.box(style==='ruck'?white:0x9ba2a9,0,1.302,.306,.054,.019,.007)
      if(o.buzz)for(let k=0;k<5;k++)b.box(white,.11,.986+k*.022,.338,.032,.013,.008,0,.05,.147)
    }
  }
  if(o.tote){
    const s=style==='orange'?-1:1
    for(let j=0;j<2;j++)b.bar(shade(o.tote,.87),.191*s,1.434,.008,.35*s,.997,.051+.208*j,.014)
    loft(o.tote,.345*s,.147,[[.681,.061,.118],[.697,.091,.144],[.973,.101,.177],[1.002,.091,.169]],N,.56)
    b.box(leather,s*.345,.975,.322,.165,.019,.016)
    b.box(gold,s*.345,.942,.322,.037,.044,.019)
  }
  for(let s of [-1,1]){
    const a=s*w*1.035,l=s*.099
    b.joint=s===1?5:3
    loft(c,a,0,[[1.073,.073,.071,.009,s*.036],[1.227,.078,.086,0,s*.018],[1.352,.082,.098],[1.405,.062,.077],[1.42,.033,.051]],N,.93)
    b.joint++
    loft(c,a+s*.035,0,[[.788,.055,.054,-.028],[.834,.064,.063,-.025],[1.066,.074,.076,.011],[1.125,.065,.063,.006]],N)
    b.ball(face,a+s*.035,.745,-.037,.046,.081,.054,.18,0,0,8)
    if(!low){
      b.ball(shade(face,.92),a+s*.022,.747,-.086,.022,.052,.024,.49)
      b.cyl(shade(c,.734),a+s*.035,.814,-.025,.062,.033,10)
      if(o.puff)for(let i=0;i<3;i++)b.cyl(shade(c,.86),a+s*.035,.916+i*.072,-.017+i*.009,.072,.008,10)
    }
    if(s===1&&o.phone)b.box(0x111621,.259,.68,-.089,.081,.148,.022,.42)
    b.joint=s===1?9:7
    loft(p,l,0,[[.461,.073,.078,-.002],[.614,.086,.089],[.828,.104,.114,.016],[.938,.094,.092]],N,.85)
    b.joint++
    loft(p,l,0,[[.076,.071,.076,.019],[.137,.074,.081,.017],[.174,.061,.066,.016],[.337,.075,.09,.023],[.484,.074,.08],[.522,.071,.075]],N,.791)
    b.joint=s===1?13:12
    const feet=o.shoe||shoe
    loft(o.shoe?0xe7e4d6:0x171f2e,l,-.054,[[.003,.071,.137],[.034,.072,.144]],N,.62)
    loft(feet,l,-.054,[[.033,.076,.145],[.064,.072,.134],[.109,.068,.081,.049],[.13,.061,.068,.055]],N,.67)
    if(!low)b.box(shade(feet,1.24),l,.052,.085,.092,.027,.012)
  }
  if(o.case){
    b.joint=14
    loft(0xb82926,.456,.23,[[.051,.178,.109],[.097,.199,.128],[.54,.198,.128],[.572,.171,.104]],N,.42)
    for(let s of [-1,1]){
      b.cyl(zip,.456+s*.068,.704,.213,.011,.339)
      b.ball(black,.456+s*.151,.047,.29,.044,.044,.037)
    }
    b.box(black,.456,.881,.213,.174,.043,.046)
    for(let i=-2;i<=2;i++)b.box(0x821920,.456+i*.067,.301,.36,.014,.438,.011)
  }
  return b.build()
}
const M=new T.Matrix4(),P=new T.Matrix4(),A=new T.Matrix4(),R=new T.Euler()
function rot(m,parent,x,y,z,rx=0,ry=0,rz=0){
  m.makeTranslation(x,y,z).multiply(M.makeRotationFromEuler(R.set(rx,ry,rz,'YXZ'))).multiply(P.makeTranslation(-x,-y,-z))
  if(parent)m.premultiply(parent)
}
function pose(p,m,clock){
  const o=look[p.style],f=p.step,walking=clamp(p.moving*.82),fast=clamp((p.moving-1.5)*.48)
  const swing=Math.sin(f)*walking,shift=Math.cos(f)*walking,breath=.005*Math.sin(clock*2.04+p.init)
  // Plant one foot while the other swings through. The planted leg sets
  // pelvis height, then a two-link IK solve aims each ankle at its footprint.
  const stride=.335+.063*fast
  const plant=stride*Math.asin(Math.sin(f))/(PI*.5)
  const rise=walking*(Math.sqrt(.795**2-plant*plant)-.803+.018*Math.pow(Math.abs(swing),4))
  m[0].makeTranslation(.018*shift,rise,0)
  rot(m[1],m[0],0,.9,0,-.052-.095*fast+breath,.134*swing,.04*shift)
  rot(m[2],m[1],0,1.49,0,.059+fast*.08-(o.phone?.49:0),-.094*swing+.149*Math.sin(clock*1.55+p.init),-.036*shift)
  for(let s of [-1,1]){
    const i=s===1?5:3,k=s===1?9:7
    const busy=o.phone&&s===1||o.tote&&s===(p.style==='orange'?-1:1)||o.case&&s===1
    const arm=-s*swing*(.405+.176*fast)*(busy?.139:1)
    rot(m[i],m[1],s*.215,1.361,0,arm-.138-fast*.123,0,s*(busy?.186:.071))
    rot(m[i+1],m[i],s*.244,1.086,0,o.phone&&s===1?1.95:busy?.276:.312+fast*.544+arm*.35,0,-s*(busy?.32:.102))
    const swingPhase=Math.max(0,s*shift)
    const extension=s*shift<=0?plant*s*walking:s*swing*stride
    const lift=(.12+.073*fast)*swingPhase**1.32+.023*Math.pow(Math.abs(swing),4)
    const angle=.134*s*swing**5-.402*swingPhase
    const vertical=.803+rise-lift
    const reach=clamp(Math.hypot(extension,vertical),.15,.803)
    const thigh=Math.atan2(extension,vertical)+Math.acos(clamp((.419**2+reach**2-.384**2)/(.838*reach),-1,1))
    const knee=Math.acos(clamp((reach**2-.419**2-.384**2)/(2*.419*.384),-1,1))
    rot(m[k],m[0],s*.1,.904,0,thigh,0,s*.024)
    rot(m[k+1],m[k],s*.1,.485,0,-knee)
    rot(m[s===1?13:12],m[k+1],s*.1,.101,0,-thigh+knee+angle)
  }
  
  m[14].identity()
}
export function crowd(studio,race){
  const seed=randomSequence(36),cache=new Map(),items=[]
  const shadowM=new T.MeshBasicMaterial({map:softDisc('#121420'),transparent:true,depthWrite:false,opacity:.68,fog:false})
  const shadowG=new T.PlaneGeometry(1,1);shadowG.rotateX(-PI/2)
  const makeGeo=(style,far)=>{
    const tag=style+far
    if(!cache.has(tag))cache.set(tag,make(style,far))
    return cache.get(tag)
  }
  function person(p,extra=false){
    const m=Array.from({length:15},()=>new T.Matrix4())
    const model=new T.Mesh(makeGeo(p.style,true),studio.actorMaterial(m))
    model.frustumCulled=false
    const scale=look[p.style].tall||1
    model.scale.setScalar(scale)
    const shadow=new T.Mesh(shadowG,shadowM);shadow.scale.set(.94,1,1.26)
    studio.scene.add(model);studio.floors.add(shadow)
    const cast=studio.silhouette(model.geometry,m)
    items.push({model,m,shadow,p,extra,cast})
    p.model=model
  }
  for(const p of race.people)person(p)
  // Moving passers-by outside the playable line fill the wider station.
  const styles=Object.keys(look).slice(5)
  for(let i=0;i<74;i++){
    let section=i<40,sign=seed()>.5?1:-1
    const x=section?-46+seed()*51:-93+seed()*45,z=section?-(seed()>.5?48.3-seed()*4.6:58.79+seed()*2.67):-(seed()>.5?86+seed()*2.69:98.08+seed()*2.87)
    if(!section&&x>-55&&z> -90)continue
    if(section&&x<-42&&z< -58||!section&&x< -87.3)continue
    person({style:styles[Math.floor(seed()*styles.length)],moving:seed()+.65,step:seed()*5,init:i,
      origin:x,x,y:section?0:-7,z,sign,face:sign*PI/2},true)
  }
  const dir=V(),vec=V()
  return (r,time)=>{
    const eye=studio.camera.position
    studio.camera.getWorldDirection(dir)
    for(const [index,item] of items.entries()){
      let {model,m,shadow,p,extra,cast}=item
      if(!extra)p=r.people[index]
      cast.visible=model.visible=shadow.visible=false
      if(extra){
        if(p.y===0&&r.s>113||p.y===-7&&r.s<111)continue
        p.x=p.origin-Math.sin(.35*time)*p.sign*3.2
        p.face=Math.cos(.35*time)>0?PI/2*p.sign:-PI/2*p.sign
        p.step=Math.sin(time*.35)*15+p.init
      }else if(p.done||p.s-r.s>54||p.s-r.s< -6||p.s>180)continue
      const pos=extra?p:road(p.s,p.u)
      model.position.set(pos.x,pos.y,pos.z)
      vec.subVectors(model.position,eye)
      let depth=vec.dot(dir),d=vec.lengthSq()
      if(depth<-.5||d>48*48)continue
      if(!extra&&depth<.8&&d<4.7){
        // Ease shoulders past the lens during close overtakes.
        const dx=p.u-r.u
        const avoid=Math.max(0,.545-Math.abs(dx))*smooth(.975,.128,depth)*Math.sign(dx||1)
        model.position.x+=Math.cos(pos.a)*avoid;model.position.z-=Math.sin(pos.a)*avoid
        if(p.s<r.s-.27&&Math.abs(dx)<.31)continue
      }
      model.visible=true;model.geometry=makeGeo(p.style,extra||d>157)
      model.rotation.y=(pos.a||0)+p.face
      shadow.visible=extra||p.s<DOWN||p.s>UP
      shadow.position.copy(model.position);shadow.position.y+=.026
      if(d<440&&shadow.visible&&p.y!==-7&&r.s<108){
        cast.visible=true;cast.position.copy(model.position);cast.rotation.copy(model.rotation)
        cast.scale.copy(model.scale)
      }
      pose(p,m,time)
    }
  }
}
// Arms attached to the camera. A dark cuff, shirt, wristwatch and curled fingers.
export function hands(studio){
  const both=[]
  for(let s of [-1,1]){
    const b=new Batch(),c=0x243653
    b.loft(c,0,0,[[-.61,.123,.114],[-.47,.106,.105],[-.24,.089,.088],[-.166,.094,.084],[-.14,.086,.081],[-.043,.074,.074]],12,.82)
    b.cyl(0xe7e1ce,0,-.04,0,.069,.036)
    b.cyl(0xc9845b,0,.008,0,.049,.102)
    for(let j=0;j<3;j++)b.ball(0x0e1b37,s*.086,-.116-j*.031,.015,.011,.013,.014)
    if(s===-1){
      b.cyl(0x372930,0,-.005,0,.063,.044)
      b.ball(0xcab18a,.05,-.006,-.016,.02,.037,.04)
      b.ball(0x162638,.059,-.006,-.016,.015,.034,.034)
      b.box(0xacead8,.074,-.005,-.016,.003,.009,.032)
    }
    b.loft(0xe5a075,0,0,[[.032,.05,.046],[.071,.062,.057],[.137,.052,.056],[.15,.031,.041]],12,.74)
    for(let j=0;j<4;j++){
      const z=-.048+j*.031,h=.141+Math.sin(j*.98)*.009
      b.ball(0xd88a5c,-s*.042,h,z,.03,.026,.018,0,.15*s,-s*.23)
      b.ball(0xb96649,-s*.06,h-.023,z,.018,.029,.017)
    }
    b.ball(0xefa777,-s*.058,.103,-.048,.025,.049,.024,.48,0,s*.38)
    const hand=studio.put(b,studio.camera)
    hand.layers.set(1);studio.camera.layers.enable(1);both.push(hand)
  }
  return (r,tap)=>{
    let thin=clamp(studio.camera.aspect,.42,1.6),a=clamp(1-Math.abs(r.s-116.5)/8)
    for(let i=0;i<2;i++){
      const s=i===1?1:-1,h=both[i],f=Math.sin(r.walk+.45)*s
      const m=clamp((r.v-1)/4)*smooth(.005,0,a)
      const action=i===1?tap:0
      const w=clamp(thin,.56,1.23)
      h.position.set(s*(.348*w-.041*f*m)+action*.025,-.446+.172*f*m-.073*(1-m)+action*.16,-.442-.173*f*m-action*.34)
      h.rotation.set(-1.06+.38*f*m,-.25*s,-.21*s,'YXZ')
      h.scale.setScalar(.87)
    }
  }
}
