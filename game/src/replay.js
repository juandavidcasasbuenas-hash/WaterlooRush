// A race is fully decided by its inputs, so the server can re-run one to check the time.
import {Race} from './course.js'

export const STEP=1/120
const MAX_TICKS=120/STEP, MAX_MOVES=3000

// Moves are [tick, steer, push], stored only when an input changes.
export class Recorder{
  constructor(){this.tick=0;this.moves=[]}
  add({steer,push}){
    const last=this.moves[this.moves.length-1]
    if(!last||last[1]!==steer||last[2]!==push)this.moves.push([this.tick,steer,push])
    this.tick++
  }
}
function valid(moves){
  if(!Array.isArray(moves)||!moves.length||moves.length>MAX_MOVES)return false
  let previous=-1
  for(const move of moves){
    if(!Array.isArray(move)||move.length!==3)return false
    const [tick,steer,push]=move
    if(!Number.isInteger(tick)||tick<=previous||tick>=MAX_TICKS)return false
    if(![-1,0,1].includes(steer)||typeof push!=='boolean')return false
    previous=tick
  }
  return moves[0][0]===0
}
export function replay(moves){
  if(!valid(moves))return null
  const race=new Race()
  for(let tick=0,i=0;tick<MAX_TICKS&&!race.finished;tick++){
    if(moves[i+1]?.[0]===tick)i++
    race.update(STEP,{steer:moves[i][1],push:moves[i][2]})
  }
  return race.finished?{time:race.t,rank:race.rank}:null
}
