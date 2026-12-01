import path from 'node:path'
import { saveResult, loadLeaderboard } from './results.js'

const DIR = path.resolve(process.cwd(), 'data', 'results')
const MAX_BYTES = 1_000_000

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (c) => {
      size += c.length
      if (size > MAX_BYTES) {
        reject(new Error('İstek çok büyük'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function send(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}

export default function resultsPlugin() {
  return {
    name: 'results-api',
    configureServer(server) {
      server.middlewares.use('/api/results', async (req, res) => {
        if (req.method !== 'POST') return send(res, 405, { error: 'Yalnızca POST' })
        try {
          const report = JSON.parse(await readBody(req))
          const saved = saveResult(DIR, report)
          send(res, 200, { ok: true, participant: saved.participant })
        } catch (e) {
          send(res, 400, { error: e.message })
        }
      })
      server.middlewares.use('/api/leaderboard', (req, res) => {
        if (req.method !== 'GET') return send(res, 405, { error: 'Yalnızca GET' })
        send(res, 200, loadLeaderboard(DIR))
      })
    },
  }
}