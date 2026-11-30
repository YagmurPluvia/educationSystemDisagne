import assert from 'node:assert/strict'
import { buildReport, reportFileName } from './exportResults.js'

const lessons = [{ id: 'a' }]
const tests = {
  A: [{ concept: 'x', answer: 1 }],
  B: [{ concept: 'x', answer: 2 }],
}
const events = [{ id: 'a', stage: 'new', correct: true, ms: 1000 }]

// 1) Tam veriyle rapor
let r = buildReport({
  participant: 'ece01',
  state: {
    phase: 'done',
    points: 10,
    bestStreak: 1,
    correct: 1,
    firstTry: 1,
    preAnswers: [0],
    postAnswers: [2],
    retakes: [],
    libraryViews: { a: 2 },
  },
  events,
  lessons,
  tests,
})
assert.equal(r.participant, 'ece01')
assert.equal(r.preTest.correct, 0)
assert.equal(r.postTest.correct, 1)
assert.equal(r.comparison.gain, 1)
assert.equal(r.comparison.normalizedGain, 1)
assert.equal(r.summary.total, 1)
assert.equal(r.events.length, 1)
assert.equal(r.libraryViews.a, 2)

// 2) Test cevapları yokken rapor
r = buildReport({
  participant: null,
  state: { phase: 'pre', points: 0, bestStreak: 0, correct: 0, firstTry: 0 },
  events: [],
  lessons,
  tests,
})
assert.equal(r.participant, null)
assert.equal(r.preTest, null)
assert.equal(r.postTest, null)
assert.equal(r.comparison, null)
assert.deepEqual(r.retakes, [])

// 3) Dosya adı
const d = new Date('2026-12-02T10:00:00Z')
assert.equal(reportFileName('Ece 01!', d), 'sonuc_Ece01_20261202.json')
assert.equal(reportFileName(null, d), 'sonuc_anonim_20261202.json')

console.log('Tüm testler geçti')