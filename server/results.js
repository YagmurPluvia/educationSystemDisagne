import fs from 'node:fs'
import path from 'node:path'

const CODE = /^[\p{L}\p{N}_-]{2,20}$/u

export function safeCode(code) {
  return typeof code === 'string' && CODE.test(code) ? code : null
}

// Aynı kod ikinci kez kaydedilirse dosyanın üzerine yazılır.
// Dosya adı küçük harfe çevrilir (Windows büyük/küçük harf ayırmaz).
export function saveResult(dir, report) {
  const code = safeCode(report && report.participant)
  if (!code) throw new Error('Geçersiz katılımcı kodu')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `${code.toLowerCase()}.json`)
  fs.writeFileSync(file, JSON.stringify(report, null, 2), 'utf8')
  return { file, participant: code }
}

export function loadLeaderboard(dir) {
  if (!fs.existsSync(dir)) return []
  const rows = []
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue
    try {
      const r = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'))
      const code = safeCode(r.participant)
      if (!code) continue
      rows.push({
        participant: code,
        points: r.totals?.points ?? 0,
        preCorrect: r.preTest?.correct ?? null,
        postCorrect: r.postTest?.correct ?? null,
        gain: r.comparison?.gain ?? null,
        exportedAt: r.exportedAt ?? '',
      })
    } catch {
      // Bozuk dosyayı atla
    }
  }
  rows.sort(
    (a, b) =>
      b.points - a.points ||
      (b.gain ?? -99) - (a.gain ?? -99) ||
      a.exportedAt.localeCompare(b.exportedAt)
  )
  return rows.map((r, i) => ({ rank: i + 1, ...r }))
}