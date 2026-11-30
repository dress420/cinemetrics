// „Critics vs. Audience“: Bei welchen Filmen liegen Kritiker und Zuschauer am weitesten auseinander?
//
// Kritiker = Rotten Tomatoes + Metacritic, Publikum = IMDb + TMDB (alles auf 0–100 normalisiert).
// Weil die Skalen unterschiedlich streuen (Kritiker-Werte schwanken viel stärker als IMDb),
// vergleichen wir Plätze statt Rohwerte: Wie weit vorne sehen Kritiker einen Film innerhalb der Liste,
// und wie weit vorne das Publikum? Je größer der Abstand, desto weiter oben steht der Film.

import { getOMDBData } from './omdb'
import { getImdbId, normalize } from './ratings'

const API_KEY = import.meta.env.VITE_TMDB_API_KEY
const BASE = 'https://api.themoviedb.org/3'

const iso = (d) => d.toISOString().slice(0, 10)
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d) }

export const POOLS = [
  {
    key: 'alltime', label: 'All time', pages: 4,
    describe: (n) => `the ${n} most-rated films of all time`,
    params: () => ({ sort_by: 'vote_count.desc', 'vote_count.gte': 3000 }),
  },
  {
    key: 'recent', label: 'Last 12 months', pages: 2,
    describe: (n) => `${n} popular films from the last 12 months`,
    params: () => ({
      sort_by: 'popularity.desc', 'vote_count.gte': 150,
      'primary_release_date.gte': daysAgo(365), 'primary_release_date.lte': iso(new Date()),
    }),
  },
]

const LIST_SIZE = 10
const MIN_SHIFT = 0.2   // mind. 20 % der Liste Abstand, sonst ist es kein echter Unterschied

const avg = (xs) => {
  const v = xs.filter(x => x != null)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length)
  let next = 0
  const worker = async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i) } }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}

async function getPool(pool) {
  const pages = await Promise.all(Array.from({ length: pool.pages }, (_, i) => {
    const q = new URLSearchParams({ api_key: API_KEY, language: 'en-US', include_adult: 'false', page: i + 1, ...pool.params() })
    return fetch(`${BASE}/discover/movie?${q}`).then(r => { if (!r.ok) throw new Error(`TMDB ${r.status}`); return r.json() })
  }))
  const seen = new Set()
  return pages.flatMap(p => p.results || []).filter(f => f.poster_path && !seen.has(f.id) && seen.add(f.id))
}

// Plätze 1…n nach Wert (höchster Wert = Platz 1)
const rankBy = (items, key) => {
  const sorted = [...items].sort((a, b) => b[key] - a[key])
  return new Map(sorted.map((f, i) => [f.id, i + 1]))
}

// Ergebnisse pro Liste für die Sitzung merken (Zurückwechseln ist dann sofort da)
const memo = new Map()

/**
 * Lädt die Liste und vergleicht Kritiker mit Publikum.
 * @returns { criticsFavs, audienceFavs, compared, poolSize, limited }
 */
export async function loadCriticsVsAudience(poolKey, { onProgress } = {}) {
  if (memo.has(poolKey)) return memo.get(poolKey)
  const pool = POOLS.find(p => p.key === poolKey) || POOLS[0]
  const films = await getPool(pool)

  let done = 0
  let limited = false
  onProgress?.(0, films.length)

  const rated = await mapLimit(films, 8, async (f) => {
    const year = (f.release_date || '').slice(0, 4)
    const imdbId = await getImdbId(f.id, 'movie')
    const o = await getOMDBData({ imdbId, title: f.title, year, type: 'movie' })
    if (o.error === 'limit' || o.error === 'invalid-key') limited = true
    onProgress?.(++done, films.length)
    const critics = avg([normalize('rt', o.rtRating), normalize('mc', o.metacritic)])
    const audience = avg([normalize('imdb', o.imdbRating), normalize('tmdb', f.vote_average)])
    return {
      ...f, media_type: 'movie', year, critics, audience,
      rt: o.rtRating ?? null, mc: o.metacritic ?? null, imdb: o.imdbRating ?? null,
    }
  })

  const compared = rated.filter(f => f.critics != null && f.audience != null)
  const n = compared.length
  const cRank = rankBy(compared, 'critics')
  const aRank = rankBy(compared, 'audience')
  const withGap = compared.map(f => {
    const criticsRank = cRank.get(f.id)
    const audienceRank = aRank.get(f.id)
    // Platz als 0–100 (Platz 1 = 100) — damit zeigen die Balken, wie weit vorne jede Seite den Film sieht
    const standing = (rank) => (n > 1 ? 100 * (1 - (rank - 1) / (n - 1)) : 100)
    return {
      ...f, criticsRank, audienceRank, total: n,
      criticsStanding: standing(criticsRank), audienceStanding: standing(audienceRank),
      shift: audienceRank - criticsRank, // > 0: Kritiker sehen ihn weiter vorne
    }
  })
  const minShift = Math.max(3, Math.round(n * MIN_SHIFT))

  const result = {
    criticsFavs: withGap.filter(f => f.shift >= minShift).sort((a, b) => b.shift - a.shift).slice(0, LIST_SIZE),
    audienceFavs: withGap.filter(f => -f.shift >= minShift).sort((a, b) => a.shift - b.shift).slice(0, LIST_SIZE),
    compared: n,
    poolSize: films.length,
    limited,
    describe: pool.describe(n),
  }
  // Nur vollständige Ergebnisse merken (bei Limit später nochmal versuchen)
  if (!limited) memo.set(poolKey, result)
  return result
}
