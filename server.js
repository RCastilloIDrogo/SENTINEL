import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseCache } from './src/inventory.js'
import {enrich} from './src/identity.js'
import {monitor} from './src/history.js'

async function readWindows() {
  if (process.platform !== 'win32') throw Error('Windows requerido')
  const {stdout} = await promisify(execFile)(join(process.env.SystemRoot,'System32','arp.exe'), ['-a'], {
    windowsHide: true, timeout: 5000
  })
  return parseCache(stdout)
}

const files = new Map()
for (const [name,type] of Object.entries({'index.html':'text/html','network.js':'text/javascript','classify.js':'text/javascript','app.js':'text/javascript','style.css':'text/css'})) {
  files.set(name === 'index.html' ? '/' : '/' + name, [type, readFileSync(new URL('./public/'+name, import.meta.url))])
}

export function server(read = readWindows, live) {
  return createServer(async (req,res) => {
    const host = '127.0.0.1:' + req.socket.localPort
    function send(code, body = '', type = 'text/plain') {
      res.writeHead(code, {'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
        'X-Content-Type-Options':'nosniff'})
      res.end(body)
    }
    if (req.headers.host !== host) return send(403)
    const page=req.url==='/?demo'?'/':req.url
    if (req.method === 'GET' && files.has(page)) {
      const [type,body] = files.get(page)
      return send(200,body,type)
    }
    if (!['/api/cache','/api/state','/api/refresh'].includes(req.url) || req.method !== 'POST') return send(404)
    if (req.headers.origin !== 'http://' + host || req.headers['x-sentinel'] !== 'local') return send(403)
    try {
      const data=req.url==='/api/cache'?await read():req.url==='/api/refresh'?await live.refresh():live.view()
      send(200,JSON.stringify(data),'application/json')
    }
    catch { send(503,'No se pudo consultar la caché de Windows.') }
  })
}

if (import.meta.main) {
  const live=monitor(async()=>enrich(await readWindows()))
  server(readWindows,live).on('error', e => {
    console.error(e.code === 'EADDRINUSE' ? 'Puerto 4317 ocupado. Revisa si SENTINEL ya está abierto.' : e.message)
    process.exitCode = 1
  }).listen(4317,'127.0.0.1',() => {
    live.refresh()
    console.log('SENTINEL · http://127.0.0.1:4317 · Ctrl+C para detener')
    if (process.argv.includes('--open') && process.platform === 'win32')
      execFile('explorer.exe',['http://127.0.0.1:4317'])
  })
}
