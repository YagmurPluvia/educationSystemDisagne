const KEY = 'microlearn-participant-v1'

export function loadParticipant() {
  try {
    return localStorage.getItem(KEY) || null
  } catch {
    return null
  }
}

export function saveParticipant(code) {
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // Depolama kapalıysa yoksay
  }
}

export function clearParticipant() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Yoksay
  }
}