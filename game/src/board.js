// Posting a time and showing the top ten. The server side lives in /api/scores.
const API='./api/scores'
const OFFLINE='The leaderboard is unavailable right now.'
// The standalone file runs without a server, so it has no leaderboard.
export const online=location.protocol.startsWith('http')

const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')
function newPlayer(){
  const hex=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/,'$1-$2-$3-$4-')
}
async function call(init){
  let res,data
  try{
    res=await fetch(API,{...init,signal:AbortSignal.timeout(12000)})
    data=await res.json()
  }catch{throw new Error(OFFLINE)}
  if(!res.ok||!Array.isArray(data?.scores))throw new Error(data?.error||OFFLINE)
  return data
}
export function createBoard({$,read,write,clock}){
  const form=$('post'),field=$('initials'),send=$('post-send'),note=$('post-note')
  let run=null,requests=0
  function render(scores){
    const mine=read('posted')
    $('board-list').replaceChildren(...scores.map(({initials,time},i)=>{
      const li=document.createElement('li')
      for(const text of [i+1,initials,clock(time)]){const cell=document.createElement('span');cell.textContent=text;li.append(cell)}
      if(mine&&mine.initials===initials&&mine.time===time)li.className='mine'
      return li
    }))
    $('board-note').textContent=scores.length?'':'No times yet. Yours could be the first.'
  }
  async function load(){
    const id=++requests
    $('board-list').replaceChildren();$('board-note').textContent='Loading…'
    try{const {scores}=await call();if(id===requests)render(scores)}
    catch(e){if(id===requests)$('board-note').textContent=e.message}
  }
  // Offer the finished race for posting.
  function offer(moves){
    run={moves}
    form.hidden=!online;$('posted').hidden=true;send.disabled=false
    field.value=read('initials','');note.textContent=''
  }
  field.oninput=()=>{field.value=field.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,3);note.textContent=''}
  form.onsubmit=async e=>{
    e.preventDefault()
    const initials=field.value,current=run
    if(!initials){note.textContent='Enter one to three letters.';field.focus();return}
    let player=read('player')
    if(!player){player=newPlayer();write('player',player)}
    send.disabled=true;note.textContent='Posting…'
    try{
      const {best,place,improved}=await call({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initials,player,moves:current.moves})})
      write('initials',initials);write('posted',{initials,time:best})
      if(run!==current)return
      $('posted-text').textContent=improved?initials+' is '+nth(place)+' on the leaderboard':'Your best is still '+clock(best)+', in '+nth(place)
      form.hidden=true;$('posted').hidden=false
      $('again').focus({preventScroll:true})
    }catch(err){
      if(run===current){note.textContent=err.message;send.disabled=false}
    }
  }
  return {load,offer}
}
