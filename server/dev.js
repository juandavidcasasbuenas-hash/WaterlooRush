import {leaderboard,memoryStore} from './leaderboard.js'

// Serves /api/scores from `npm run dev`, with scores held in memory.
export function devLeaderboard(){
  return {
    name:'dev-leaderboard',
    configureServer(server){
      const api=leaderboard(memoryStore())
      server.middlewares.use('/api/scores',async(req,res)=>{
        const chunks=[]
        for await(const chunk of req)chunks.push(chunk)
        const handler=api[req.method]
        const out=handler?await handler(new Request('http://localhost/api/scores',{method:req.method,headers:{'x-real-ip':'local'},body:req.method==='POST'?Buffer.concat(chunks):undefined})):new Response(null,{status:405})
        res.writeHead(out.status,Object.fromEntries(out.headers));res.end(await out.text())
      })
    }
  }
}
