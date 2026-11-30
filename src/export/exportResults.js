import { summarize } from '../analytics/summary.js'
import { compare, scoreTest } from '../assessment/score.js'

export const APP_VERSION = 'phase2-v1'

export function buildReport({ participant, state, events, lessons, tests }) {
  const { preAnswers, postAnswers } = state

  const preScore = preAnswers ? scoreTest(tests.A, preAnswers) : null
  const postScore = postAnswers ? scoreTest(tests.B, postAnswers) : null
  const comparison =
    preAnswers && postAnswers
      ? compare(tests.A, preAnswers, tests.B, postAnswers)
      : null

  return {
    app: 'microlearn-python',
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    participant: participant || null,
    phase: state.phase,
    totals: {
      cards: lessons.length,
      points: state.points,
      bestStreak: state.bestStreak,
      correct: state.correct,
      firstTry: state.firstTry,
    },
    preTest: preScore ? { answers: preAnswers, ...preScore } : null,
    postTest: postScore ? { answers: postAnswers, ...postScore } : null,
    comparison: comparison
      ? {
          gain: comparison.gain,
          normalizedGain: comparison.normalizedGain,
          byConcept: comparison.byConcept,
        }
      : null,
    retakes: state.retakes || [],
    libraryViews: state.libraryViews || {},
    summary: summarize(events),
    events,
  }
}

export function reportFileName(participant, date = new Date()) {
  const safe = (participant || 'anonim').replace(/[^\p{L}\p{N}_-]/gu, '')
  const day = date.toISOString().slice(0, 10).replace(/-/g, '')
  return `sonuc_${safe || 'anonim'}_${day}.json`
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}