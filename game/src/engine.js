import * as T from 'three'
import {PI,randomSequence} from './course.js'
export {T}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const q=new T.Quaternion(),matrix=new T.Matrix4(),euler=new T.Euler(),nm=new T.Matrix3()
const up=V(0,1,0),v=V(),n=V(),one=V(1,1,1),unitBox=new T.BoxGeometry(),shapes=new Map()
function cached(key,f){if(!shapes.has(key))shapes.set(key,f());return shapes.get(key)}
const cylinder=N=>cached('c'+N,()=>new T.CylinderGeometry(1,1,1,N))
const orb=N=>cached('s'+N,()=>new T.SphereGeometry(1,N,Math.ceil(N*.68)))
export function rgb(c){if(typeof c==='string')c=parseInt(c.replace('#',''),16);return [(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]}
export function shade(c,m){
  const [r,g,b]=rgb(c).map(x=>Math.min(255,Math.round(x*255*m)))
  return r*65536+g*256+b
}
export function noiseTexture(){
  const seed=randomSequence(),data=new Uint8Array(256*256)
  for(let i=0;i<data.length;i++)data[i]=seed()*255
  const tex=new T.DataTexture(data,256,256,T.RedFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
}
// Interleaved building blocks with one index buffer per scenery chunk / person.
export class Batch{
  constructor(){this.p=[];this.n=[];this.c=[];this.i=[];this.b=[];this.joint=0;this.frame=null}
  at(x,y,z,angle=0){this.frame=new T.Matrix4().makeRotationY(angle).setPosition(x,y,z);return this}
  free(){this.frame=null;return this}
  add(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const a=geo.attributes.position,normal=geo.attributes.normal,off=this.p.length/3
    const [r,g,b]=rgb(c),lit=c>=16777216?1:0
    if(rx?.isQuaternion)q.copy(rx)
    else q.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
    matrix.compose(v.set(x,y,z),q,n.set(w,h,d))
    if(this.frame)matrix.premultiply(this.frame)
    nm.getNormalMatrix(matrix)
    for(let k=0;k<a.count;k++){
      v.fromBufferAttribute(a,k).applyMatrix4(matrix)
      n.fromBufferAttribute(normal,k).applyNormalMatrix(nm)
      this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z)
      this.c.push(r,g,b,lit);this.b.push(this.joint)
    }
    const ids=geo.index?.array
    for(let k=0;k<(ids?.length??a.count);k++)this.i.push(off+(ids?ids[k]:k))
    return this
  }
  box(c,...a){return this.add(unitBox,c,...a)}
  cyl(c,x,y,z,r,h,N=12){return this.add(cylinder(N),c,x,y,z,r,h,r)}
  ball(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,N=10){return this.add(orb(N),c,x,y,z,w,h,d,rx,ry,rz)}
  bar(c,ax,ay,az,bx,by,bz,w,d=0){
    const l=n.set(bx-ax,by-ay,bz-az).length()
    if(l<.0001)return this
    q.setFromUnitVectors(up,n.normalize())
    return this.add(d?unitBox:cylinder(7),c,(ax+bx)*.5,(ay+by)*.5,(az+bz)*.5,w,l,d||w,q)
  }
  // A tailored stack of elliptical cross-sections, from hem to collar.
  loft(c,x,z,rings,N=10,square=1){
    const p=[],ind=[]
    for(let j=0;j<rings.length;j++){
      const [y,rx,rz,dz=0,dx=0]=rings[j]
      for(let k=0;k<N;k++){
        const t=2*PI*(k+.5)/N,exp=a=>Math.sign(a)*Math.abs(a)**square
        p.push(x+dx+rx*exp(Math.sin(t)),y,z+dz+rz*exp(Math.cos(t)))
        let i=j*N+k,l=j*N+(k+1)%N
        if(j)ind.push(i-N,l-N,i,i,l-N,l)
      }
    }
    const top=(rings.length-1)*N
    for(let k=1;k<N-1;k++)ind.push(0,k+1,k,top,top+k,top+k+1)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(ind);geo.computeVertexNormals()
    return this.add(geo,c,0,0,0,1,1,1)
  }
  build(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    g.setAttribute('paint',new T.Float32BufferAttribute(this.c,4))
    g.setAttribute('joint',new T.Uint8BufferAttribute(this.b,1))
    g.setIndex(this.i);g.computeBoundingSphere()
    return g
  }
}
export const glow=c=>c+16777216
const sky=V(.49,.73,.92)
const vertex=`
  attribute vec4 paint;
  attribute float joint;
  varying vec4 tint;
  varying vec3 wp,N;
  #ifdef ACTOR
  uniform mat4 bones[15];
  #endif
  void main(){
    vec4 p=vec4(position,1.); vec3 norm=normal;
    #ifdef ACTOR
      mat4 bone=bones[int(joint)];
      p=bone*p;norm=mat3(bone)*norm;
    #endif
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
    #endif
    wp=(modelMatrix*p).xyz;
    N=normalize(mat3(modelMatrix)*norm);
    tint=paint;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`
const worldLight=`
  uniform sampler2D grain;
  uniform float clipY;
  uniform vec3 sun;
  float sat(float v){return clamp(v,0.,1.);}
  float openAir(vec3 p){
    return smoothstep(-67.,-60.,p.z)*smoothstep(-6.,-.4,p.y)*(1.-smoothstep(-40.,-38.,p.z)*smoothstep(30.,32.,-p.z));
  }
  float sunlight(vec3 p){
    vec2 uv=vec2(p.z+p.x*.64-p.y*1.37,p.x+p.y*.81);
    float windows=smoothstep(.10,.19,fract(uv.x/4.6))*(.45+.55*smoothstep(.03,.12,fract(uv.y/7.7)));
    float beams=.57+.43*smoothstep(.04,.13,fract(uv.x/1.15));
    return windows*beams*openAir(p);
  }
  vec3 haze(vec3 color,vec3 p){
    float d=distance(cameraPosition,p);
    vec3 dir=normalize(p-cameraPosition);
    float outside=openAir(p);
    float light=sat(dot(dir,sun));
    float halo=light*light; halo*=halo;halo*=halo;
    vec3 fog=mix(vec3(.24,.30,.41),vec3(.88,.81,.74)+vec3(.13,.085,.055)*halo,outside);
    float amount=1.-exp(-max(d-4.,0.)*(.009+outside*.004));
    return mix(color,fog,amount)+vec3(.15,.102,.047)*halo*outside*smoothstep(2.,23.,d);
  }
`
const fragment=worldLight+`
  varying vec4 tint;
  varying vec3 wp,N;
  void main(){
    if(wp.y<clipY)discard;
    vec3 norm=normalize(N);
    vec3 view=normalize(cameraPosition-wp);
    float a=openAir(wp);
    float lit=sunlight(wp);
    float nl=dot(norm,sun);
    float rim=pow(1.-abs(dot(norm,view)),3.);
    float sky=norm.y*.5+.5;
    float pool=sin(wp.x*1.35+wp.z*.7)*.5+.5;
    vec3 bounce=vec3(.71,.73,.8)+vec3(.18,.14,.08)*pool*(1.-a);
    vec3 key=mix(bounce,vec3(.57,.68,.85),a)+vec3(.28,.27,.24)*sky;
    key+=vec3(.65,.41,.13)*lit*(.35+.65*max(0.,nl));
    float contour=smoothstep(-.24,.11,nl);
    vec3 col=tint.rgb*key*(.79+.19*contour+.11*sky);
    #ifdef ACTOR
      col*=.86+.21*smoothstep(-.13,.08,norm.y+.45*nl);
      col+=vec3(.16,.16,.18)*max(0.,norm.y)*(.25+.38*contour);
      col+=vec3(1.,.74,.41)*pow(max(0.,dot(reflect(-view,norm),sun)),12.)*.14;
      col+=rim*mix(vec3(.14,.2,.28),vec3(.96,.63,.25),contour)*(.44+.56*a);
      col*=.68+.32*smoothstep(0.,.26,wp.y-(wp.y< -3.?-7.:0.));
    #else
      col+=vec3(.13,.105,.075)*lit*max(0.,nl);
      col+=rim*vec3(.095,.088,.079);
      col*=.78+.22*smoothstep(0.,.41,wp.y-(wp.y< -3.?-7.:0.));
    #endif
    col+=vec3(.032,.043,.068)*(1.-col);
    col=mix(col,tint.rgb,tint.a);
    col=haze(col,wp);
    col+=(texture2D(grain,gl_FragCoord.xy/256.).r-.5)*.018;
    gl_FragColor=vec4(col,1.);
  }`
const groundShader=worldLight+`
  varying vec3 wp;
  uniform sampler2D mirror;
  uniform sampler2D silhouettes;
  uniform vec2 focus;
  uniform mat4 reflectedVP;
  uniform float style;
  void main(){
    vec2 p=wp.xz;
    float d=distance(cameraPosition,wp);
    float dirt=texture2D(grain,p*.029).r;
    float smudge=texture2D(grain,p*.10).r;
    float rock=texture2D(grain,p*.34).r;
    vec2 uv=p*(style==0.?vec2(.64,1.28):vec2(.89,1.1));
    uv.x+=mod(floor(uv.y),2.)*.5;
    vec2 line=abs(fract(uv+.5)-.5);
    float div=min(line.x,line.y);
    float edge=1.-smoothstep(.001,.005+min(.028,fwidth(div)),div);
    vec3 tile=style==0.?vec3(.43,.432,.445):style==1.?vec3(.776,.737,.675):vec3(.62,.6,.56);
    float variation=texture2D(grain,(floor(uv)+.5)/256.).r;
    tile*=.91+.15*variation;
    float lit=sunlight(wp);
    float a=openAir(wp);
    vec3 color=tile*mix(vec3(.76,.806,.91),vec3(.67,.73,.84),a);
    color+=vec3(.435,.321,.165)*lit;
    if(style==0.){
      color*=.73+.27*smoothstep(-4.7,-2.,p.x);
      if(p.x< -3.91&&p.x> -4.34){
        color=vec3(1.,.764,.085)*(.78+.31*lit);
        float dotty=length(fract(p*19.)-.5);
        color+=vec3(.07)*smoothstep(.23,.3,dotty)*max(0.,1.-d/9.);
      }
    }
    color+=((rock-.5)*.075+(smudge-.5)*.067+(dirt-.5)*.084);
    color*=1.-.34*edge*(1.-smoothstep(5.,23.,d));
    vec4 proj=reflectedVP*vec4(wp,1.);
    vec2 st=proj.xy/proj.w*.5+.5;
    vec2 off=vec2(dirt-.5,smudge-.5)*.015;
    vec2 blur=vec2(.002,.013);
    vec3 ref=texture2D(mirror,st+off).rgb*.4;
    ref+=.22*texture2D(mirror,st+off+blur).rgb+.22*texture2D(mirror,st+off-blur).rgb;
    ref+=.16*texture2D(mirror,st+off+blur*2.).rgb;
    float f=1.-abs(normalize(cameraPosition-wp).y);
    float power=smoothstep(.03,.16,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
    color=mix(color,ref,power*(.12+.22*f*f));
    color+=power*max(vec3(0.),ref-.58)*.22;
    if(style<1.5){
      vec2 sh=(wp.xz-focus)/27.+.5;
      const vec2 texel=vec2(.00117,.0);
      float falloff=1.-smoothstep(.39,.496,max(abs(sh.x-.5),abs(sh.y-.5)));
      float shadow=texture2D(silhouettes,sh).r*.24;
      shadow+=.19*(texture2D(silhouettes,sh+texel).r+texture2D(silhouettes,sh-texel).r);
      shadow+=.19*(texture2D(silhouettes,sh+texel.yx).r+texture2D(silhouettes,sh-texel.yx).r);
      color=mix(color,color*vec3(.60,.67,.786),shadow*falloff*(.43+.57*lit));
    }
    gl_FragColor=vec4(haze(color,wp),1.);
  }`
export class Studio{
  constructor(canvas){
    const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(68,1,.037,117)
    this.scene.add(this.camera)
    this.scene.background=new T.Color(0xffe8ba)
    this.sun=V(-.48,.59,-.78).normalize()
    const light={grain:{value:noiseTexture()},clipY:{value:-99},sun:{value:this.sun}}
    this.uniforms=light
    this.material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:light})
    this.mirror=new T.WebGLRenderTarget(512,256,{depthBuffer:true})
    this.occluders=new T.Scene()
    this.occluders.background=new T.Color(0)
    this.silhouettes=new T.WebGLRenderTarget(768,768,{depthBuffer:false})
    this.focus=new T.Vector2()
    this.reflCamera=new T.PerspectiveCamera()
    this.reflectedVP=new T.Matrix4()
    this.floors=new T.Group();this.scene.add(this.floors)
    this.frames=[];this.shadows=[];this.details=[]
    const heavens=new T.Mesh(new T.SphereGeometry(95,32,18),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,
      uniforms:light,
      vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 v;uniform vec3 sun;void main(){
        vec3 dir=normalize(v);float disk=max(0.,dot(dir,sun));
        vec3 col=mix(vec3(1.,.905,.706),vec3(.31,.67,.91),smoothstep(.04,.82,dir.y));
        col+=vec3(1.,.66,.29)*pow(disk,10.)*.76+vec3(1.,.88,.55)*pow(disk,150.);
        gl_FragColor=vec4(col,1.);}`
    }))
    heavens.renderOrder=-5;this.heavens=heavens;this.scene.add(heavens)
    this.scene.fog=new T.FogExp2(0xc4bbaf,.021)
    this.ratio=1;this.resize()
  }
  resize(){
    const w=innerWidth,h=innerHeight
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
    const scale=Math.min(1.65,devicePixelRatio,Math.sqrt(2120000/w/h))*this.ratio
    this.renderer.setPixelRatio(scale);this.renderer.setSize(w,h,false)
    this.mirror.setSize(Math.ceil(w*scale*.32),Math.ceil(h*scale*.32))
  }
  put(batch,parent=this.scene){
    const mesh=new T.Mesh(batch.build(),this.material)
    parent.add(mesh)
    return mesh
  }
  silhouette(geo,bones){
    // Projection of the posed commuter onto the station floor. One mask
    // prevents arms, clothes and bags from stacking translucent shadows.
    const mesh=new T.Mesh(geo,new T.ShaderMaterial({
      uniforms:{bones:{value:bones},focus:{value:this.focus},sun:{value:this.sun}},
      depthTest:false,depthWrite:false,side:T.DoubleSide,
      vertexShader:`uniform mat4 bones[15];attribute float joint;
        uniform vec2 focus;uniform vec3 sun;
        void main(){
          vec3 p=(modelMatrix*bones[int(joint)]*vec4(position,1.)).xyz;
          gl_Position=vec4((p.xz-focus-sun.xz*p.y*1.09)/13.5,0.,1.);
        }`,
      fragmentShader:`void main(){gl_FragColor=vec4(1.);}`
    }))
    mesh.frustumCulled=false;this.occluders.add(mesh)
    return mesh
  }
  actorMaterial(bones){
    return new T.ShaderMaterial({uniforms:{...this.uniforms,bones:{value:bones}},defines:{ACTOR:1},vertexShader:vertex,fragmentShader:fragment})
  }
  floor(style,x,y,z,w,d){
    const mat=new T.ShaderMaterial({uniforms:{...this.uniforms,mirror:{value:this.mirror.texture},silhouettes:{value:this.silhouettes.texture},focus:{value:this.focus},reflectedVP:{value:this.reflectedVP},style:{value:style}},
      vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:groundShader})
    const p=new T.Mesh(new T.PlaneGeometry(w,d),mat)
    p.rotation.x=-PI/2;p.position.set(x,y,z);this.floors.add(p)
  }
  render(s){
    const {camera:c,reflCamera:r,scene,renderer}=this
    c.updateMatrixWorld()
    this.heavens.position.copy(c.position)
    const angle=c.rotation.y
    this.sun.set(-.48*Math.cos(angle)-.78*Math.sin(angle),.59,.48*Math.sin(angle)-.78*Math.cos(angle)).normalize()
    if(s<109){
      this.focus.set(c.position.x-7*Math.sin(angle),c.position.z-7*Math.cos(angle))
      renderer.setRenderTarget(this.silhouettes);renderer.render(this.occluders,c);renderer.setRenderTarget(null)
    }
    if(s<110||s>117){
      const ground=s<113?0:-7
      r.position.copy(c.position);r.position.y=2*ground-c.position.y
      r.rotation.set(-c.rotation.x,c.rotation.y,-c.rotation.z,'YXZ')
      r.projectionMatrix.copy(c.projectionMatrix)
      r.updateMatrixWorld()
      this.reflectedVP.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse)
      this.floors.visible=false
      this.uniforms.clipY.value=ground+.014
      renderer.setRenderTarget(this.mirror);renderer.render(scene,r);renderer.setRenderTarget(null)
      this.floors.visible=true;this.uniforms.clipY.value=-99
    }
    renderer.render(scene,c)
  }
}
