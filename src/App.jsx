import { useState, useRef, useEffect } from 'react'
import lessons from './content/lessons.json'
import tests from './content/tests.json'
import LessonCard from './components/LessonCard'
import BadgeList from './components/BadgeList'
import Summary from './components/Summary'
import TestForm from './components/TestForm'
import TopicLibrary from './components/TopicLibrary'
import { getEarnedIds } from './gamification/badges'
import { createQueue, answerCurrent } from './adaptive/scheduler'
import { compare, scoreTest } from './assessment/score'
import { loadLog, appendEvent, clearLog } from './analytics/log'
import { loadParticipant, clearParticipant } from './storage/participant'
import { buildReport } from './export/exportResults'
import { saveResults, fetchLeaderboard } from './export/api'
import { loadProgress, saveProgress, clearProgress } from './storage/progress'
import './App.css'

const POINTS_NEW = 10
const POINTS_REPEAT = 2
const POINTS_PER_LEVEL = 30
const MAX_MS = 120000

const STAGE_LABELS = {
  new: 'Yeni kart',
  retry: 'Tekrar',
  confirm: 'Pekiştirme',
}

const PHASE_LABELS = {
  pre: 'Ön test',
  learn: 'Öğrenme',
  post: 'Son test',
  done: 'Özet',
}

const allIds = lessons.map((l) => l.id)

function isValidQueue(q) {
  return (
    Array.isArray(q) &&
    q.every((e) => e && allIds.includes(e.id) && STAGE_LABELS[e.stage])
  )
}

const saved = loadProgress()
const initial = {
  ...saved,
  queue: isValidQueue(saved.queue) ? saved.queue : createQueue(allIds),
  phase: PHASE_LABELS[saved.phase] ? saved.phase : 'pre',
  retakes: Array.isArray(saved.retakes) ? saved.retakes : [],
  libraryViews:
    saved.libraryViews && typeof saved.libraryViews === 'object'
      ? saved.libraryViews
      : {},
}

function App() {
  const [queue, setQueue] = useState(initial.queue)
  const [pending, setPending] = useState(null)
  const [step, setStep] = useState(0)
  const [points, setPoints] = useState(initial.points)
  const [streak, setStreak] = useState(initial.streak)
  const [bestStreak, setBestStreak] = useState(initial.bestStreak)
  const [correct, setCorrect] = useState(initial.correct)
  const [firstTry, setFirstTry] = useState(initial.firstTry)
  const [phase, setPhase] = useState(initial.phase)
  const [preAnswers, setPreAnswers] = useState(initial.preAnswers)
  const [postAnswers, setPostAnswers] = useState(initial.postAnswers)
  const [retakes, setRetakes] = useState(initial.retakes)
  const [libraryViews, setLibraryViews] = useState(initial.libraryViews)
  const [view, setView] = useState('main')
  const [saveState, setSaveState] = useState('idle')
  const [leaderboard, setLeaderboard] = useState(null)
  const [events, setEvents] = useState(() => loadLog())
  const startRef = useRef(null)
  const participant = loadParticipant()

  useEffect(() => {
    startRef.current = Date.now()
  }, [step, phase, view])

  const total = lessons.length
  const finished = queue.length === 0
  const answered = pending !== null
  const completedCount = total - queue.length
  const progress = Math.round((completedCount / total) * 100)
  const level = Math.floor(points / POINTS_PER_LEVEL) + 1

  const current = finished ? null : queue[0]
  const lesson = current ? lessons.find((l) => l.id === current.id) : null

  const earnedIds = getEarnedIds({
    correct,
    bestStreak,
    finished,
    firstTry,
    total,
  })

  const comparison =
    preAnswers && postAnswers
      ? compare(tests.A, preAnswers, tests.B, postAnswers)
      : null

  function persist(partial = {}) {
    saveProgress({
      queue,
      points,
      streak,
      bestStreak,
      correct,
      firstTry,
      phase,
      preAnswers,
      postAnswers,
      retakes,
      libraryViews,
      ...partial,
    })
  }

  function handleAnswer(isCorrect) {
    const ms = Math.min(Date.now() - startRef.current, MAX_MS)
    const result = answerCurrent(queue, isCorrect)
    const event = {
      t: Date.now(),
      id: current.id,
      stage: result.stage,
      correct: isCorrect,
      ms,
    }
    setPending({ ...result, event })
    if (isCorrect) {
      const newStreak = streak + 1
      if (result.completed) {
        setPoints(points + (result.firstTry ? POINTS_NEW : POINTS_REPEAT))
      }
      setStreak(newStreak)
      setBestStreak(Math.max(bestStreak, newStreak))
      setCorrect(correct + 1)
      if (result.firstTry) setFirstTry(firstTry + 1)
    } else {
      setStreak(0)
    }
  }

  function next() {
    const newQueue = pending.queue
    setEvents(appendEvent(pending.event))
    setQueue(newQueue)
    setPending(null)
    setStep(step + 1)
    startRef.current = Date.now()
    persist({ queue: newQueue })
  }

  function finishPre(answers) {
    setPreAnswers(answers)
    setPhase('learn')
    startRef.current = Date.now()
    persist({ preAnswers: answers, phase: 'learn' })
  }

  function startPost() {
    setPhase('post')
    persist({ phase: 'post' })
  }

  function finishPost(answers) {
    setPostAnswers(answers)
    setPhase('done')
    persist({ postAnswers: answers, phase: 'done' })
  }

  function openTopic(id) {
    const updated = { ...libraryViews, [id]: (libraryViews[id] || 0) + 1 }
    setLibraryViews(updated)
    persist({ libraryViews: updated })
  }

  function finishRetake(answers) {
    const score = scoreTest(tests.B, answers)
    const updated = [
      ...retakes,
      { t: Date.now(), answers, correct: score.correct, total: score.total },
    ]
    setRetakes(updated)
    setView('main')
    persist({ retakes: updated })
  }

  async function saveToProject() {
    setSaveState('saving')
    try {
      const report = buildReport({
        participant,
        state: {
          phase,
          points,
          bestStreak,
          correct,
          firstTry,
          preAnswers,
          postAnswers,
          retakes,
          libraryViews,
        },
        events,
        lessons,
        tests,
      })
      await saveResults(report)
      setLeaderboard(await fetchLeaderboard())
      setSaveState('saved')
    } catch {
      setSaveState('error')
    }
  }


  function reset() {
    if (
      !window.confirm(
        'Tüm ilerleme, kayıtlar ve katılımcı kodu silinecek. Emin misin?'
      )
    ) {
      return
    }
    clearProgress()
    clearLog()
    clearParticipant()
    window.location.reload()
  }

  let content
  if (view === 'library') {
    content = (
      <TopicLibrary
        lessons={lessons}
        events={events}
        onOpenTopic={openTopic}
        onBack={() => setView('main')}
        backLabel={phase === 'done' ? 'Özete dön' : 'Geri dön'}
        onRetake={phase === 'done' ? () => setView('retake') : null}
      />
    )
  } else if (view === 'retake') {
    content = (
      <TestForm
        key="retake"
        title="Son test (yeniden deneme)"
        intro="Sorular son testle aynı. Bu deneme, ilk son test sonucunun yerini almaz."
        items={tests.B}
        onFinish={finishRetake}
      />
    )
  } else if (phase === 'pre') {
    content = (
      <TestForm
        key="pre"
        title="Ön test"
        intro="Başlamadan önce mevcut bilgini ölçüyoruz. Bu testte puan ve geri bildirim yok."
        items={tests.A}
        onFinish={finishPre}
      />
    )
  } else if (phase === 'post') {
    content = (
      <TestForm
        key="post"
        title="Son test"
        intro="Şimdi öğrendiklerini ölçüyoruz. Sorular ön testten farklı, aynı kavramları kapsıyor."
        items={tests.B}
        onFinish={finishPost}
      />
    )
  } else if (phase === 'done') {
    content = (
      <Summary
        events={events}
        lessons={lessons}
        points={points}
        level={level}
        firstTry={firstTry}
        total={total}
        comparison={comparison}
        onSave={saveToProject}
        saveState={saveState}
        leaderboard={leaderboard}
        participant={participant}
        retakes={retakes}
        onOpenLibrary={() => setView('library')}
        onRetake={() => setView('retake')}
      />
    )
  } else if (finished) {
    content = (
      <div className="card">
        <h2>Kartlar tamamlandı!</h2>
        <p>
          Puan: {points}, Seviye: {level}. Son teste geçmeden önce anlamadığın
          konulara bakabilirsin.
        </p>
        <div className="actions">
          <button className="next secondary" onClick={() => setView('library')}>
            Konu kütüphanesi
          </button>
          <button className="next" onClick={startPost}>
            Son teste geç
          </button>
        </div>
      </div>
    )
  } else {
    content = (
      <>
        <LessonCard
          key={step}
          lesson={lesson}
          stage={current.stage}
          stageLabel={STAGE_LABELS[current.stage]}
          onAnswer={handleAnswer}
        />
        {answered && (
          <button className="next" onClick={next}>
            {pending.queue.length === 0 ? 'Bitir' : 'Sonraki kart'}
          </button>
        )}
      </>
    )
  }

  return (
    <div className="layout">
      <aside className="side">
        <h1>Python Mikro Öğrenme</h1>
        <p className="phase">
          Aşama: {PHASE_LABELS[phase]}
          {participant ? ` · Kod: ${participant}` : ''}
        </p>

        <div className="stats">
          <div className="stat">
            <b>{points}</b>
            <small>Puan</small>
          </div>
          <div className="stat">
            <b>{level}</b>
            <small>Seviye</small>
          </div>
          <div className="stat">
            <b>{streak}</b>
            <small>Seri</small>
          </div>
        </div>

        <BadgeList earnedIds={earnedIds} />

        <div className="progress">
          <div className="progress-bar" style={{ width: `${progress}%` }} />
        </div>
        <p className="progress-text">
          Tamamlanan: {completedCount} / {total} · Kuyrukta: {queue.length}{' '}
          kart
        </p>

        <button className="reset" onClick={reset}>
          Baştan başla
        </button>
      </aside>

      <main className="main">{content}</main>
    </div>
  )
}

export default App