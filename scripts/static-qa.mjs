// Read-only static fixture server: emulate Pages extensionless documents,
// explicit 404s and declared response headers, without a public route.
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
const types = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.txt':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2' }
export async function staticQA(root, { gzip = false } = {}) {
  const compressed = new Map()
  root = resolve(root)
  const rules = []
  for (const line of readFileSync(resolve(root,'_headers'),'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue
    if (!/^\s/.test(line)) rules.push({ path: line.trim(), headers: [] })
    else if (rules.length && line.includes(':')) {
      const i = line.indexOf(':')
      rules.at(-1).headers.push([line.slice(0,i).trim(),line.slice(i+1).trim()])
    }
  }
  const server = createServer((req,res) => {
    if (!['GET','HEAD'].includes(req.method ?? '')) {
      res.writeHead(405).end(); return
    }
    try {
      const path = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
      if (path.includes('\\') || path.includes('\0')) throw Error('path')
      for (const rule of rules) if (rule.path === '/*' || rule.path === path.replace(/\/$/,''))
        for (const [name,value] of rule.headers) res.setHeader(name,value)
      const rel = path.replace(/^\/+/, '')
      const choices = path.endsWith('/') ? [rel+'index.html'] : [rel,rel+'.html',rel+'/index.html']
      const file = choices.map(x=>resolve(root,x)).find(x=>x.startsWith(root+sep)&&existsSync(x)&&statSync(x).isFile())
      const body = file ?? resolve(root,'404.html')
      res.statusCode = file ? 200 : 404
      res.setHeader('Content-Type',types[extname(body)] ?? 'application/octet-stream')
      // Optional lab profile emulates negotiated HTTP compression, not
      // a claim about the current production cache/encoding. PNG/WebP/etc
      // are not recompressed. Default functional profile remains identity.
      const canGzip = gzip && /\.(js|css|html|txt|json|svg)$/.test(body)
      const acceptsGzip = String(req.headers['accept-encoding'] ?? '').split(',').some(token => {
        const [encoding, ...params] = token.trim().toLowerCase().split(';')
        return encoding === 'gzip' && !params.some(p => /^\s*q\s*=\s*0(?:\.0*)?\s*$/.test(p))
      })
      if (canGzip) res.setHeader('Vary','Accept-Encoding')
      if (canGzip && acceptsGzip) {
        if (!compressed.has(body)) compressed.set(body,gzipSync(readFileSync(body)))
        res.setHeader('Content-Encoding','gzip')
        res.setHeader('Content-Length',compressed.get(body).length)
        res.end(req.method === 'HEAD' ? undefined : compressed.get(body))
      } else res.end(req.method === 'HEAD' ? undefined : readFileSync(body))
    } catch { res.writeHead(404).end() }
  })
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)})
  return { url:'http://127.0.0.1:'+server.address().port, close:()=>new Promise(resolve=>server.close(resolve)) }
}
