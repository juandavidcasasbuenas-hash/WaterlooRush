import {randomSequence} from './course.js'
// Draw at print resolution so nicks, slashes and type stay crisp at any size.
export async function wordmark(){
  const canvas=document.querySelector('#wordmark'),g=canvas.getContext('2d'),rand=randomSequence()
  await document.fonts.load('400 220px Anton')
  const yellow='#ffcb22'
  const poly=(...numbers)=>{
    g.beginPath();g.moveTo(numbers[0],numbers[1])
    for(let k=2;k<numbers.length;k+=2)g.lineTo(numbers[k],numbers[k+1])
    g.closePath();g.fill()
  }
  g.translate(220,93);g.transform(1,-.041,-.198,1,0,0)
  function line(text,y,width,height,col){
    g.save()
    g.font='400 400px Anton';g.textBaseline='alphabetic';g.fillStyle=col
    const box=g.measureText(text),sx=width/(box.actualBoundingBoxRight+box.actualBoundingBoxLeft)
    const sy=height/(box.actualBoundingBoxAscent+box.actualBoundingBoxDescent)
    g.translate(0,y+height);g.scale(sx,sy);g.fillText(text,box.actualBoundingBoxLeft,-box.actualBoundingBoxDescent)
    g.restore()
  }
  line('WATERLOO',0,1190,326,'#fffaf0')
  line('RUSH',349,913,471,yellow)
  g.fillStyle=yellow
  for(let i=0;i<3;i++){
    const x=951+i*87
    poly(x,417,x+62,417,x+123,588,x+62,759,x,759,x+62,588)
  }
  for(let [x,y,l,w] of [[49,37,151,6],[48,56,97,3],[52,278,114,5],[52,697,96,6],[76,731,183,12],[36,781,113,4],[94,400,140,6]]){
    g.fillStyle=y>330?yellow:'#fffaf0'
    poly(x,y,x,y+w,x-l,y+w*.78)
  }
  g.globalCompositeOperation='destination-out'
  for(let j=0;j<4200;j++){
    const x=rand()*1240,y=rand()*851,l=rand()**6*8+1
    g.fillStyle='rgba(0,0,0,'+(.12+.7*rand())+')'
    poly(x,y,x+l,y-.4,x+l*.5,y+rand()*2.9+.75,x-.78,y+1.56)
  }
  for(let j=0;j<44;j++){
    const x=rand()*1194,y=rand()*820
    poly(x,y,x+20+rand()*123,y-rand()*3,x,y+rand()*2.7)
  }
  g.fillStyle='black'
  for(let [x,y,l,w] of [[-26,79,174,6],[-19,241,74,5],[-2,265,109,8],[-19,420,252,8],[-10,455,133,4],[-16,699,103,17],[-26,755,257,7],[1259,532,-203,8],[1259,666,-197,5],[1241,253,-221,6]])poly(x,y,x+l,y+w*.1,x,y+w)
}
