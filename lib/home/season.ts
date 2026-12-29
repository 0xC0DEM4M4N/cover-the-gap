export type Season = 'summer' | 'winter'

/** Coats and snow from November to the end of February, summer clothes the rest of the year. */
export function seasonFor(date: Date): Season {
  const m = date.getMonth()
  return m >= 10 || m <= 1 ? 'winter' : 'summer'
}

/**
 * Runs before the scene is painted, because the page is built ahead of time
 * and may be opened months later. `?season=summer` or `?season=winter` shows
 * the other one, for checking.
 */
export const seasonScript = `(function(){var r=document.currentScript.parentElement,q=/[?&]season=(summer|winter)/.exec(location.search),m=new Date().getMonth();r.dataset.season=q?q[1]:m>=10||m<=1?'winter':'summer'})()`

/** The same choice, for when the page is reached by a link inside the site. */
export function currentSeason(): Season {
  const q = /[?&]season=(summer|winter)/.exec(window.location.search)
  return q ? (q[1] as Season) : seasonFor(new Date())
}
