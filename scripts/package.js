import {readFileSync,writeFileSync,readdirSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join,extname,dirname} from 'node:path'

const read=f=>readFileSync(f,'utf8')
const encoded=f=>readFileSync(f).toString('base64')
const types={'.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff'}
function uri(f){
  const type=types[extname(f)]
  if(!type)throw new Error(f)
  return 'data:'+type+';base64,'+encoded(f)
}
const libs=['three','@fontsource/anton','@fontsource/barlow','@fontsource/barlow-condensed']
const notices=libs.map(n=>n+'\n'+read(join('node_modules',n,'LICENSE'))).join('\n\n')
writeFileSync('dist/NOTICE.txt',notices)
let clips={}
for(const dir of ['sound','voice']){
  for(const name of readdirSync('dist/'+dir).filter(n=>n.endsWith('.mp3'))){
    const path=dir+'/'+name
    clips[path]=encoded('dist/'+path)
  }
}
const page=read('dist/index.html')
  .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,(_,file)=>{
    const path=join('dist',file)
    return '<style>'+read(path).replace(/url\(["']?([^"')]+)["']?\)/g,(all,res)=>res.startsWith('data:')?all:'url('+uri(join(dirname(path),res))+')')+'</style>'
  })
  .replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,(_,file)=>{
    const js=read(join('dist',file)).replace(/<\/script/gi,'<\\/script')
    return '<script type="application/json" id="audio-data">'+JSON.stringify(clips)+'</script>\n<script type="module">'+js+'</script>'
  })
  .replace('src="./station.webp"','src="'+uri('dist/station.webp')+'"')
  .replace('href="./icon.svg"','href="'+uri('dist/icon.svg')+'"')
  .replace('</body>',()=>'<!--\n'+notices.replaceAll('--','—')+'\n-->\n</body>')
if(!page.includes('id="audio-data"')||page.includes('rel="stylesheet"')||page.includes('src="./'))throw Error('Missing file in offline build')
writeFileSync('Waterloo Rush.html',page)
const zip='Waterloo Rush - Web.zip'
rmSync(zip,{force:true})
execFileSync('zip',['-q','-r','-X','../'+zip,'index.html','voice','sound','assets','station.webp','icon.svg','NOTICE.txt','-x','*.DS_Store'],{cwd:'dist'})
console.log('Built the standalone game and the static web package.')
