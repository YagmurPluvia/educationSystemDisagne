import { useState } from 'react'
import Quiz from './Quiz'

function TopicLibrary({
  lessons,
  events,
  onOpenTopic,
  onBack,
  backLabel,
  onRetake,
}) {
  const [selectedId, setSelectedId] = useState(null)
  const [tryKey, setTryKey] = useState(0)

  const wrong = {}
  events.forEach((e) => {
    if (!e.correct) wrong[e.id] = (wrong[e.id] || 0) + 1
  })

  const selected = lessons.find((l) => l.id === selectedId)

  function open(id) {
    setSelectedId(id)
    setTryKey(tryKey + 1)
    onOpenTopic(id)
  }

  return (
    <div className="card">
      <span className="tag">Konu kütüphanesi</span>
      <h2>Konulara göz at</h2>
      <p className="intro">
        Anlamadığın konuyu seç, kısa bilgiyi tekrar oku ve istersen kendini
        dene. Turuncu işaretli konular, çalışma sırasında en çok zorlandığın
        konulardır.
      </p>

      <div className="library">
        <div className="topics">
          {lessons.map((l) => {
            const w = wrong[l.id] || 0
            let cls = 'topic'
            if (l.id === selectedId) cls += ' active'
            if (w > 0) cls += ' hard'
            return (
              <button key={l.id} className={cls} onClick={() => open(l.id)}>
                <span>{l.title}</span>
                {w > 0 && <small>{w} yanlış</small>}
              </button>
            )
          })}
        </div>

        <div className="topic-view">
          {selected ? (
            <>
              <h3>{selected.title}</h3>
              <p>{selected.text}</p>
              <pre className="code">{selected.code}</pre>
              <Quiz
                key={tryKey}
                question={selected.question}
                onAnswer={() => {}}
              />
              <button className="try" onClick={() => setTryKey(tryKey + 1)}>
                Soruyu yeniden dene
              </button>
            </>
          ) : (
            <p className="intro">Soldan bir konu seç.</p>
          )}
        </div>
      </div>

      <div className="actions">
        <button className="next" onClick={onBack}>
          {backLabel}
        </button>
        {onRetake && (
          <button className="next secondary" onClick={onRetake}>
            Son testi yeniden çöz
          </button>
        )}
      </div>
    </div>
  )
}

export default TopicLibrary