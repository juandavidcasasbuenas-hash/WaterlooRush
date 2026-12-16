import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

// The licences of everything bundled into the build.
const libs=['three','@fontsource/anton','@fontsource/barlow','@fontsource/barlow-condensed']
writeFileSync('dist/NOTICE.txt',libs.map(n=>n+'\n'+readFileSync(join('node_modules',n,'LICENSE'),'utf8')).join('\n\n'))
