import { useState, useEffect } from 'react'
import { Check, Star, Plus, Layers } from 'lucide-react'
import { supabase, FILM_CONFLICT } from '../lib/supabase'
import { IMG_THUMB } from '../lib/tmdb'
import './Franchise.css'

const API_KEY = import.meta.env.VITE_TMDB_API_KEY

// canEdit: eingeloggt → Fortschritt aus deiner Library + Filme zur Watchlist hinzufügen
export default function Franchise({ canEdit = false, onRequireLogin }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [collection, setCollection] = useState(null)
  // tmdb_id → Status in deiner Library (nur Filme; Collections enthalten keine Serien)
  const [myStatus, setMyStatus] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!canEdit) { setMyStatus({}); return }
    supabase.from('films').select('tmdb_id, status, media_type').then(({ data }) => {
      setMyStatus(Object.fromEntries((data || []).filter(f => f.media_type !== 'tv').map(f => [f.tmdb_id, f.status])))
    })
  }, [canEdit])

  const search = async (e) => {
    const q = e.target.value
    setQuery(q)
    if (q.length < 2) { setResults([]); return }
    const res = await fetch(`https://api.themoviedb.org/3/search/collection?api_key=${API_KEY}&query=${encodeURIComponent(q)}`)
    const data = await res.json()
    setResults((data.results || []).slice(0, 6))
  }

  const selectCollection = async (col) => {
    setResults([])
    setQuery(col.name)
    setLoading(true)
    try {
      const res = await fetch(`https://api.themoviedb.org/3/collection/${col.id}?api_key=${API_KEY}`)
      const data = await res.json()
      const sorted = (data.parts || []).sort((a, b) => {
        const da = a.release_date || '9999'
        const db = b.release_date || '9999'
        return da.localeCompare(db)
      })
      setCollection({ ...data, parts: sorted })
    } catch { setCollection(null) }
    setLoading(false)
  }

  // Nur „Seen“/„Rewatch“ zählt als gesehen — Watchlist-Einträge nicht
  const isSeen = (filmId) => myStatus[filmId] === 'seen' || myStatus[filmId] === 'rewatch'
  const seen = collection ? collection.parts.filter(p => isSeen(p.id)).length : 0
  const total = collection ? collection.parts.length : 0
  const pct = total ? Math.round((seen / total) * 100) : 0

  const addToWatchlist = async (film) => {
    const { error } = await supabase.from('films').upsert({
      tmdb_id: film.id,
      title: film.title,
      poster_path: film.poster_path,
      backdrop_path: film.backdrop_path,
      overview: film.overview,
      release_year: film.release_date ? parseInt(film.release_date.split('-')[0]) : null,
      genres: [],
      vote_average: film.vote_average,
      media_type: 'movie',
      status: 'watchlist',
    }, { onConflict: FILM_CONFLICT })
    if (!error) setMyStatus(prev => ({ ...prev, [film.id]: 'watchlist' }))
  }

  return (
    <div className="fr-page">
      <div className="fr-header">
        <div className="page-title">Franchise Tracker</div>
        <div className="page-sub">Track your progress through film franchises.</div>
      </div>

      <div className="fr-search">
        <input value={query} onChange={search} placeholder="Search franchises (Marvel, Star Wars, Bond...)" autoComplete="off" />
        {results.length > 0 && (
          <div className="fr-results">
            {results.map(r => (
              <div key={r.id} className="fr-result" onClick={() => selectCollection(r)}>
                {r.poster_path
                  ? <img src={`${IMG_THUMB}${r.poster_path}`} alt={r.name} className="fr-result-img" />
                  : <div className="fr-result-placeholder">{r.name?.charAt(0)}</div>
                }
                <div className="fr-result-name">{r.name}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {loading && <div className="fr-loading mono">Loading franchise...</div>}

      {!loading && collection && (
        <>
          <div className="fr-progress-card">
            <div className="fr-progress-top">
              <div className="fr-progress-title">{collection.name}</div>
              <div className="fr-progress-count mono">{seen}/{total} seen</div>
            </div>
            <div className="fr-progress-bar">
              <div className="fr-progress-fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="fr-progress-pct mono">{pct}% complete</div>
          </div>

          <div className="fr-timeline">
            {collection.parts.map((p, i) => {
              const filmSeen = isSeen(p.id)
              const status = myStatus[p.id]
              return (
                <div key={p.id} className={`fr-film${filmSeen ? ' seen' : ''}`}>
                  <div className="fr-film-num mono">#{i + 1}</div>
                  <div className="fr-film-poster">
                    {p.poster_path
                      ? <img src={`${IMG_THUMB}${p.poster_path}`} alt={p.title} />
                      : <div className="fr-film-no-poster">{p.title?.charAt(0)}</div>
                    }
                    {filmSeen && <div className="fr-seen-badge"><Check size={18} strokeWidth={2.5} /></div>}
                  </div>
                  <div className="fr-film-info">
                    <div className="fr-film-title">{p.title}</div>
                    <div className="fr-film-year mono">{p.release_date?.split('-')[0] || '—'}</div>
                    {p.vote_average > 0 && <div className="fr-film-score mono"><Star size={11} fill="currentColor" strokeWidth={0} /> {p.vote_average.toFixed(1)}</div>}
                  </div>
                  {/* Schon in der Library (Watchlist, Watching, Dropped) → Status zeigen statt überschreiben */}
                  {!filmSeen && status && <div className="fr-status mono">{status}</div>}
                  {!status && (
                    <button className="fr-add-btn" onClick={() => canEdit ? addToWatchlist(p) : onRequireLogin?.('Sign in to save films')} title="Add to watchlist" aria-label="Add to watchlist"><Plus size={16} /></button>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
