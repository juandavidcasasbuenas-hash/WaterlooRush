import {T,V} from './engine.js'
import {PI,randomSequence} from './course.js'
const navy='#0b2444',white='#fffcf5',amber='#ffce32',dark='#101827'
const font=(g,w,h=700,f='Arial')=>{g.font=h+' '+w+'px '+f}
function base(g,w,h,c){g.fillStyle=c;g.fillRect(0,0,w,h)}
function word(g,txt,x,y,size,color=white,align='center',weight=700,f='Arial',limit=2000){
  font(g,size,weight,f);g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(txt,x,y,limit)
}
function ring(g,x,y,r,label){
  g.lineWidth=r*.34;g.strokeStyle='#ec3226'
  g.beginPath();g.arc(x,y,r*.84,0,PI*2);g.stroke()
  g.fillStyle='#12318b';g.fillRect(x-r*1.22,y-r*.25,r*2.44,r*.5)
  word(g,label,x,y+r*.018,r*.32,white,'center',700,'Arial',r*2.24)
}
export function texture(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h
  const g=c.getContext('2d');draw(g,w,h)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
export function softDisc(tint='#ffffff',soft=false){
  return texture(128,128,(g,w,h)=>{
    const grd=g.createRadialGradient(64,64,0,64,64,64)
    grd.addColorStop(0,tint);grd.addColorStop(soft?.09:.35,tint+(soft?'9d':'c8'))
    grd.addColorStop(soft?.38:.74,tint+(soft?'32':'45'));grd.addColorStop(1,tint+'00')
    base(g,w,h,grd)
  })
}
const plane=new T.PlaneGeometry(1,1)
export class Graphics{
  constructor(studio){this.studio=studio;this.cache=new Map();this.groups=[];this.disc=softDisc('#fff1cf',true)}
  material(key,w,h,draw,trans=false){
    if(!this.cache.has(key)){
      const mat=new T.MeshBasicMaterial({map:texture(w,h,draw),transparent:trans,alphaTest:trans?.015:0,depthWrite:!trans})
      this.cache.set(key,mat)
    }
    return this.cache.get(key)
  }
  panel(m,x,y,z,w,h,ry=0,rx=0,rz=0,parent=this.studio.scene){
    const s=new T.Mesh(plane,m);s.scale.set(w,h,1);s.rotation.set(rx,ry,rz,'YXZ')
    s.position.set(x,y,z);parent.add(s);return s
  }
  halo(x,y,z,size=2,alpha=.22,color=0xffe5b2){
    const s=new T.Sprite(new T.SpriteMaterial({map:this.disc,color,depthWrite:false,blending:T.AdditiveBlending,opacity:alpha,fog:false}))
    s.position.set(x,y,z);s.scale.setScalar(size);this.studio.scene.add(s)
    return s
  }
  sign(txt,bg=navy,fg=white,ratio=4){
    return this.material('sign'+txt+bg+fg,Math.round(156*ratio),156,(g,w,h)=>{
      base(g,w,h,bg)
      const f=txt.includes('→')||txt.includes('←')||txt.includes('↑')||txt.includes('↓')
      word(g,txt,w/2,h*.545,f?101:111,fg,'center',700,'Arial',w*.9)
      g.strokeStyle='#ffffff45';g.lineWidth=3;g.strokeRect(4,4,w-8,h-8)
    })
  }
  roundel(label='UNDERGROUND',back='#ffffff'){
    return this.material('tube'+label+back,480,384,(g,w,h)=>{base(g,w,h,back);ring(g,240,192,168,label)},back==='transparent')
  }
  departures(){
    return this.material('departures',1024,440,(g,w,h)=>{
      base(g,w,h,'#080e1b')
      g.fillStyle='#14284d';g.fillRect(0,0,w,67)
      word(g,'Departures',24,38,41,white,'left')
      word(g,'London Waterloo',505,38,30)
      word(g,'07:30:00',1003,38,37,white,'right',700,'monospace')
      const dest=['Woking','Portsmouth Harbour','Hampton Court','Weymouth','Guildford','Chessington South','Windsor & Eton','Shepperton']
      dest.forEach((d,i)=>{
        let y=94+45*i
        word(g,'07:'+(32+2*i),20,y,31,amber,'left',700,'monospace')
        word(g,d,197,y,30,amber,'left',700,'monospace')
        word(g,String([8,13,3,11,6,2,19,1][i]),705,y,30,amber,'right',700,'monospace')
        word(g,i===2?'Boarding':'On time',997,y,30,amber,'right',700,'monospace')
        g.fillStyle='#536080';g.fillRect(18,y+21,988,1)
      })
      g.fillStyle='#0004';for(let i=70;i<h;i+=4)g.fillRect(0,i,w,1)
    })
  }
  clock(){
    return this.material('clock',512,512,(g,w,h)=>{
      g.translate(256,256)
      function disc(r,c){g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,PI*2);g.fill()}
      disc(255,'#172438');disc(235,'#b89251');disc(226,'#fff4df')
      for(let i=0;i<60;i++){
        g.fillStyle=dark;g.fillRect(i%5?-2:-6,-219,i%5?4:12,i%5?14:31);g.rotate(PI/30)
      }
      for(let i=1;i<=12;i++)word(g,String(i),Math.sin(i*PI/6)*160,-Math.cos(i*PI/6)*160+3,43,dark)
      word(g,'WATERLOO',0,-65,18,dark)
      g.fillStyle=dark;g.fillRect(-7,-22,14,210);g.rotate(PI*.25);g.fillRect(-11,-30,22,158)
      disc(16,'#d14127')
    },true)
  }
  gate(open){
    return this.material('tap'+open,128,128,(g,w,h)=>{
      base(g,w,h,'#0a1720');g.strokeStyle=g.shadowColor=open?'#5dff96':'#ff3845';g.shadowBlur=9;g.lineWidth=12
      g.beginPath()
      if(open){g.moveTo(64,106);g.lineTo(64,21);g.moveTo(22,63);g.lineTo(64,21);g.lineTo(106,63)}
      else{g.moveTo(24,24);g.lineTo(104,104);g.moveTo(24,104);g.lineTo(104,24)}
      g.stroke()
    })
  }
  lift(){
    return this.material('lift',320,512,(g,w,h)=>{
      base(g,w,h,'#faf6e9')
      word(g,'↑   Lift',160,64,66,navy)
      word(g,'to Jubilee',160,153,40,navy);word(g,'line',160,206,40,navy)
      ring(g,160,362,94,'WATERLOO')
    })
  }
  services(){
    return this.material('service',384,640,(g,w,h)=>{
      base(g,w,h,'#0640a4');g.fillStyle='#f4f3ee';g.fillRect(0,0,w,146)
      word(g,'Service update',23,72,43,navy,'left')
      word(g,'Good service',25,237,43,white,'left')
      word(g,'on all other lines',25,291,36,white,'left',500)
      g.fillStyle=white;g.fillRect(24,381,333,3)
      word(g,'07:30',24,451,42,white,'left')
      ring(g,300,553,55,'UNDERGROUND')
    })
  }
  advert(i){
    return this.material('ad'+i,420,640,(g,w,h)=>{
      const [bg,ink,accent,title,sub,brand]=[
        ['#ee5827','#fff4d2','#9f2828','RUNNING','LATE?','Walk faster.'],
        ['#02696e','#fff6cd','#f6ab2a','COAST','IS CLEAR','South Coast  /  Rail'],
        ['#fec936','#221733','#f8502a','NEED','COFFEE?','BEAN  &  GONE'],
        ['#3934a0','#fff5e1','#e64172','ONE MORE','MINUTE','Snooze.'],
        ['#8b1936','#ffebcb','#f79946','QUICK','BITE?','Bun Run'],
      ][i%5]
      base(g,w,h,bg)
      if(i%5===1){
        g.fillStyle=accent;g.beginPath();g.arc(200,355,132,0,PI*2);g.fill()
        for(let j=0;j<12;j++){
          g.fillStyle=['#23969a','#77c7bb',ink,bg][j%4]
          g.fillRect(0,362+j*13,w,9)
        }
      }else{
        g.save();g.translate(200,359);g.rotate(-.21)
        for(let j=0;j<14;j++){g.fillStyle=accent;g.fillRect(0,-17,260,35);g.rotate(PI/7)}
        g.fillStyle=ink;g.fillRect(-88,-74,176,181)
        g.fillStyle=dark;g.fillRect(-101,-99,202,32)
        g.fillStyle=bg;g.fillRect(-88,-14,176,84)
        word(g,['GO','SEA','B&G','Zzz','BUN'][i%5],0,31,51,ink)
        g.restore()
      }
      g.save();g.translate(206,77);g.rotate(-.069)
      word(g,title,0,0,85,ink,'center',900,'Anton',356);word(g,sub,0,91,96,ink,'center',900,'Anton',350)
      g.restore();g.fillStyle=ink;g.fillRect(0,h-94,w,94)
      word(g,brand,210,594,39,bg,'center',800,'Barlow',368)
    })
  }
  brick(){
    return this.material('wall',1024,512,(g,w,h)=>{
      const rand=randomSequence()
      base(g,w,h,'#755449')
      for(let j=0;j<16;j++)for(let i=-1;i<13;i++){
        const v=rand()
        g.fillStyle='rgb('+[125+v*43,60+v*38,41+v*35].join(',')+')'
        const x=i*85+(j%2)*42
        g.fillRect(x,j*32,82,29);g.fillStyle='#ffffff20';g.fillRect(x,j*32,82,2)
      }
    })
  }
  ground(txt){
    return this.material('pave'+txt,768,100,(g,w,h)=>{word(g,txt,w*.5,51,84,'#ffda65','center',900,'Arial',w*.98)},true)
  }
  arrow(){
    return this.material('arrow',256,256,(g,w,h)=>{
      g.fillStyle=amber;g.beginPath();g.moveTo(10,205);g.lineTo(128,119);g.lineTo(246,205);g.lineTo(246,123)
      g.lineTo(128,36);g.lineTo(10,123);g.closePath();g.fill()
    },true)
  }
  // Combine repeated signs, glass highlights and posters into shared draws.
  pack(){
    const sets=new Map()
    for(const o of this.studio.scene.children){
      if(o.geometry!==plane)continue
      const key=o.material
      if(!sets.has(key))sets.set(key,[])
      sets.get(key).push(o)
    }
    for(const [m,objects] of sets)if(objects.length>=3){
      const mesh=new T.InstancedMesh(plane,m,objects.length)
      objects.forEach((o,i)=>{o.updateMatrix();mesh.setMatrixAt(i,o.matrix);o.removeFromParent()})
      mesh.computeBoundingSphere();this.studio.scene.add(mesh)
    }
  }
}
