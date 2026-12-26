import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const SEO_FILES = {
  '/sitemap.xml': { file: 'sitemap.xml', type: 'application/xml; charset=utf-8' },
  '/robots.txt': { file: 'robots.txt', type: 'text/plain; charset=utf-8' },
  '/llms.txt': { file: 'llms.txt', type: 'text/plain; charset=utf-8' },
}

function resolveSeoSite(req) {
  const url = new URL(req.url || '/', 'http://localhost')
  const siteParam = url.searchParams.get('site')
  if (siteParam && ['dlfgroup', 'dlps', 'dlws'].includes(siteParam)) {
    return siteParam
  }
  const host = String(req.headers.host || '').split(':')[0].toLowerCase()
  if (host === 'dlps.co.in' || host === 'www.dlps.co.in') return 'dlps'
  if (host === 'dlws.edu.in' || host === 'www.dlws.edu.in') return 'dlws'
  return 'dlfgroup'
}

function dlfSeoFilesPlugin() {
  const handler = (req, res, next) => {
    const reqUrl = new URL(req.url || '/', 'http://localhost')
    const spec = SEO_FILES[reqUrl.pathname]
    if (!spec) return next()
    const site = resolveSeoSite(req)
    const filePath = path.join(__dirname, 'public', 'seo', site, spec.file)
    if (!fs.existsSync(filePath)) return next()
    res.setHeader('Content-Type', spec.type)
    res.setHeader('Cache-Control', 'public, max-age=3600')
    res.setHeader('Vary', 'Host')
    res.end(fs.readFileSync(filePath))
  }
  return {
    name: 'dlf-seo-files',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), dlfSeoFilesPlugin()],
  server: {
    proxy: {
      '/media': {
        target: 'http://148.135.136.129:3012',
        changeOrigin: true,
      },
      '/api/media': {
        target: 'http://148.135.136.129:3012',
        changeOrigin: true,
      },
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/api/upload' && req.method === 'POST') {
          let body = ''
          req.on('data', chunk => {
            body += chunk
          })
          req.on('end', () => {
            try {
              const { filename, base64 } = JSON.parse(body)
              const base64Data = base64.split(';base64,').pop()
              
              const uploadsDir = path.join(__dirname, 'public/uploads')
              if (!fs.existsSync(uploadsDir)) {
                fs.mkdirSync(uploadsDir, { recursive: true })
              }
              
              const ext = path.extname(filename)
              const baseName = path.basename(filename, ext).replace(/[^a-zA-Z0-9_-]/g, '_')
              const timestamp = Date.now()
              const safeFilename = `${baseName}_${timestamp}${ext}`
              
              const filePath = path.join(uploadsDir, safeFilename)
              fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'))
              
              res.writeHead(200, { 'Content-Type': 'application/json' })
              res.end(JSON.stringify({ url: `/uploads/${safeFilename}` }))
            } catch (err) {
              res.writeHead(500, { 'Content-Type': 'application/json' })
              res.end(JSON.stringify({ error: err.message }))
            }
          })
        } else {
          next()
        }
      })
    }
  }
})
