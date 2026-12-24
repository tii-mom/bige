import { staticQA } from './static-qa.mjs'
import { fileURLToPath } from 'node:url'
import { resolve, dirname } from 'node:path'
const dir=dirname(fileURLToPath(import.meta.url))
const live=await staticQA(resolve(dir,'../dist'))
console.log('BIGE AI Portraits local-only preview: '+live.url)
console.log('Only 127.0.0.1. No deployment, wallet, remote unlock or tracking. Ctrl+C to stop.')
for(const signal of ['SIGINT','SIGTERM']) process.once(signal,async()=>{await live.close();process.exit(0)})
