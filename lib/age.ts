/**
 * Minimum-age check for accounts (see /terms). Covered is for parents and
 * carers, so accounts need the holder to be 18 or over. Only a pass flag (or a
 * short-lived block) is kept on this device; the year itself is never stored
 * or sent anywhere.
 */
export const MIN_AGE = 18
const OK_KEY = 'covered.age.ok'
const BLOCK_KEY = 'covered.age.blockedUntil'
const BLOCK_MS = 24 * 60 * 60 * 1000

export function ageConfirmed(): boolean {
  try { return localStorage.getItem(OK_KEY) === String(MIN_AGE) } catch { return false }
}

export function ageBlocked(now = Date.now()): boolean {
  try {
    const until = Number(localStorage.getItem(BLOCK_KEY) || 0)
    if (until && until > now) return true
    if (until) localStorage.removeItem(BLOCK_KEY)
  } catch { /* storage blocked */ }
  return false
}

/** Year only: anyone whose birth year makes them MIN_AGE this calendar year or older passes. */
export function checkBirthYear(year: number, now = new Date()): 'ok' | 'under' | 'invalid' {
  const current = now.getFullYear()
  if (!Number.isInteger(year) || year < current - 120 || year > current) return 'invalid'
  return current - year >= MIN_AGE ? 'ok' : 'under'
}

export function recordAge(result: 'ok' | 'under', now = Date.now()) {
  try {
    if (result === 'ok') { localStorage.setItem(OK_KEY, String(MIN_AGE)); localStorage.removeItem(BLOCK_KEY) }
    else localStorage.setItem(BLOCK_KEY, String(now + BLOCK_MS))
  } catch { /* storage blocked: the check simply runs again next time */ }
}
