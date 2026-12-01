export async function saveResults(report) {
  const res = await fetch('/api/results', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(report),
  })
  if (!res.ok) {
    let msg = 'Kaydedilemedi'
    try {
      msg = (await res.json()).error || msg
    } catch {
      // Yoksay
    }
    throw new Error(msg)
  }
  return res.json()
}

export async function fetchLeaderboard() {
  const res = await fetch('/api/leaderboard')
  if (!res.ok) throw new Error('Sıralama alınamadı')
  return res.json()
}