import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { saveResult, loadLeaderboard, safeCode } from './results.js'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'results-'))

// 1) Kod doğrulama
assert.equal(safeCode('ece01'), 'ece01')
assert.equal(safeCode('../x'), null)
assert.equal(safeCode('a'), null)
assert.equal(safeCode(5), null)

const mk = (p, points, pre, post, at) => ({
  participant: p,
  exportedAt: at,
  totals: { points },
  preTest: { correct: pre },
  postTest: { correct: post },
  comparison: { gain: post - pre },
})

// 2) Sıralama: puan, eşitlikte fark
saveResult(dir, mk('ece01', 80, 1, 4, '2026-12-01T10:00:00Z'))
saveResult(dir, mk('Ali', 90, 2, 3, '2026-12-01T11:00:00Z'))
saveResult(dir, mk('Can', 90, 0, 4, '2026-12-01T12:00:00Z'))
let board = loadLeaderboard(dir)
assert.equal(board.length, 3)
assert.equal(board[0].participant, 'Can')
assert.equal(board[1].participant, 'Ali')
assert.equal(board[2].participant, 'ece01')
assert.equal(board[0].rank, 1)

// 3) Aynı kod (büyük/küçük harf fark etmez) üzerine yazar
saveResult(dir, mk('ECE01', 100, 1, 5, '2026-12-02T10:00:00Z'))
board = loadLeaderboard(dir)
assert.equal(board.length, 3)
assert.equal(board[0].participant, 'ECE01')

// 4) Geçersiz kayıt reddedilir
assert.throws(() => saveResult(dir, { participant: '../hack' }))
assert.throws(() => saveResult(dir, {}))
assert.ok(fs.readdirSync(dir).every((f) => f.endsWith('.json')))

// 5) Bozuk dosya atlanır, olmayan klasör boş liste verir
fs.writeFileSync(path.join(dir, 'bozuk.json'), '{not json')
assert.equal(loadLeaderboard(dir).length, 3)
assert.deepEqual(loadLeaderboard(path.join(dir, 'yok')), [])

fs.rmSync(dir, { recursive: true, force: true })
console.log('Tüm testler geçti')