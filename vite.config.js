import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
function setup(server, built = false) {
  server.middlewares.use((req, res, next) => {
    if (!built && req.url.startsWith('/gen2/')) req.url = req.url.slice(5)
    const plain = req.url.split('?')[0].replace(/\/$/, '')
    if (['/ai/portrait-v1', '/ai/portrait-v1-en'].includes(plain)) req.url = plain + '.html'
    if (['/ai', '/ai/'].includes(req.url.split('?')[0]))
      req.url = built ? '/ai.html' : '/ai/index.html'
    next()
  })
}
export default defineConfig({
  plugins: [
    {
      name: 'static-protocol',
      configureServer: setup,
      configurePreviewServer(server) {
        server.middlewares.use((_req, res, next) => {
          for (const line of readFileSync('public/_headers', 'utf8')
            .trim()
            .split('\n')
            .slice(1)) {
            if (!line.startsWith(' ')) break
            const i = line.indexOf(':')
            res.setHeader(line.slice(0, i).trim(), line.slice(i + 1).trim())
          }
          next()
        })
        setup(server, true)
      },
    },
  ],
})
