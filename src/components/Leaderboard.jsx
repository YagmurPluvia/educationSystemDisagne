function Leaderboard({ rows, me }) {
  if (!rows) return null
  if (rows.length === 0) return <p>Henüz kayıt yok.</p>

  const mine = (me || '').toLowerCase()

  return (
    <table className="concepts board">
      <thead>
        <tr>
          <th>#</th>
          <th>Katılımcı</th>
          <th>Puan</th>
          <th>Ön test</th>
          <th>Son test</th>
          <th>Fark</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr
            key={r.participant}
            className={r.participant.toLowerCase() === mine ? 'me' : ''}
          >
            <td>{r.rank}</td>
            <td>{r.participant}</td>
            <td>{r.points}</td>
            <td>{r.preCorrect ?? '–'}</td>
            <td>{r.postCorrect ?? '–'}</td>
            <td>
              {r.gain === null ? '–' : `${r.gain > 0 ? '+' : ''}${r.gain}`}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default Leaderboard