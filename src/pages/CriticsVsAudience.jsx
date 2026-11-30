import { useEffect, useState } from 'react'
import { Newspaper, Popcorn } from 'lucide-react'
import { IMG_THUMB } from '../lib/tmdb'
import { POOLS, loadCriticsVsAudience } from '../lib/critics'
import './CriticsVsAudience.css'

const fmt = (v, digits = 0) => (v == null ? null : Number(v).toFixed(digits))

function open(f) {
  window.__cinemetrics_openfilm?.({
    id: f.id, tmdb_id: f.id, title: f.title, poster_path: f.poster_path,
    backdrop_path: f.backdrop_path, media_type: 'movie', overview: f.overview,
  })
}

// Balken = wie weit vorne diese Seite den Film in der Liste sieht; darunter die echten Werte
function Bar({ label, standing, place, total, detail, strong }) {
  return (
    <div className={`cva-bar${strong ? ' strong' : ''}`} title={`${label}: place ${place} of ${total}`}>
      <span className="cva-bar-label">{label}</span>
      <span className="cva-bar-track"><span className="cva-bar-fill" style={{ width: `${Math.max(3, Math.round(standing))}%` }} /></span>
      <span className="cva-bar-value">#{place}</span>
      {detail && <span className="cva-bar-detail">{detail}</span>}
    </div>
  )
}

function Row({ film, index, side }) {
  const critics = [film.rt != null && `RT ${film.rt}%`, film.mc != null && `MC ${fmt(film.mc)}`].filter(Boolean).join(' · ')
  const audience = [film.imdb != null && `IMDb ${fmt(film.imdb, 1)}`, film.vote_average > 0 && `TMDB ${fmt(film.vote_average, 1)}`].filter(Boolean).join(' · ')
  return (
    <button className="cva-row" onClick={() => open(film)}>
      <span className="cva-rank">{index + 1}</span>
      {film.poster_path
        ? <img className="cva-poster" src={`${IMG_THUMB}${film.poster_path}`} alt="" loading="lazy" />
        : <span className="cva-poster cva-poster-empty">{film.title?.charAt(0)}</span>}
      <span className="cva-main">
        <span className="cva-title">{film.title}<span className="cva-year">{film.year}</span></span>
        <Bar label="Critics" standing={film.criticsStanding} place={film.criticsRank} total={film.total} detail={critics} strong={side === 'critics'} />
        <Bar label="Audience" standing={film.audienceStanding} place={film.audienceRank} total={film.total} detail={audience} strong={side === 'audience'} />
      </span>
    </button>
  )
}

function Section({ side, icon: Icon, title, sub, films, loading }) {
  return (
    <section className="cva-section">
      <div className="cva-section-head">
        <span className="cva-section-icon"><Icon size={17} strokeWidth={1.9} /></span>
        <div>
          <div className="cva-section-title">{title}</div>
          <div className="cva-section-sub">{sub}</div>
        </div>
      </div>
      {loading ? (
        <div className="cva-list">{Array.from({ length: 5 }, (_, i) => <div key={i} className="cva-row cva-skeleton" />)}</div>
      ) : films.length === 0 ? (
        <div className="cva-empty">No big disagreements in this list.</div>
      ) : (
        <div className="cva-list">{films.map((f, i) => <Row key={f.id} film={f} index={i} side={side} />)}</div>
      )}
    </section>
  )
}

/** Filme, bei denen Kritiker und Publikum am weitesten auseinanderliegen. */
export default function CriticsVsAudience() {
  const [pool, setPool] = useState(POOLS[0].key)
  const [state, setState] = useState({ status: 'loading', data: null })
  const [progress, setProgress] = useState({ done: 0, total: 0 })

  useEffect(() => {
    let alive = true
    setState({ status: 'loading', data: null })
    setProgress({ done: 0, total: 0 })
    loadCriticsVsAudience(pool, { onProgress: (done, total) => alive && setProgress({ done, total }) })
      .then(data => { if (alive) setState({ status: 'done', data }) })
      .catch(() => { if (alive) setState({ status: 'error', data: null }) })
    return () => { alive = false }
  }, [pool])

  const { status, data } = state
  const loading = status === 'loading'
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0

  return (
    <div className="cva-page">
      <div className="cva-header">
        <div>
          <div className="page-title">Critics vs. Audience</div>
          <div className="page-sub">
            Where critics and audiences disagree the most{data ? ` — among ${data.describe}` : ''}.
          </div>
        </div>
        <div className="cva-seg" role="group" aria-label="Which films">
          {POOLS.map(p => (
            <button key={p.key} className={pool === p.key ? 'active' : ''} aria-pressed={pool === p.key} onClick={() => setPool(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="cva-progress" aria-live="polite">
          <span className="cva-progress-track"><span style={{ width: `${pct}%` }} /></span>
          <span>Comparing ratings{progress.total ? ` · ${progress.done} / ${progress.total}` : '…'}</span>
        </div>
      )}

      {status === 'error' && <div className="cva-note">Couldn't load films right now. Try again in a moment.</div>}
      {data?.limited && (
        <div className="cva-note">Some ratings couldn't be loaded (the rating service hit its daily limit), so this list is incomplete. Try again later.</div>
      )}

      {status !== 'error' && (
        <div className="cva-grid">
          <Section
            side="critics" icon={Newspaper} loading={loading} films={data?.criticsFavs || []}
            title="Critics loved it" sub="Ranked much higher by critics than by audiences"
          />
          <Section
            side="audience" icon={Popcorn} loading={loading} films={data?.audienceFavs || []}
            title="Audiences loved it" sub="Ranked much higher by audiences than by critics"
          />
        </div>
      )}

      <div className="cva-footnote">
        Critics = Rotten Tomatoes + Metacritic · Audience = IMDb + TMDB. The bars and places (#) show how high
        each side ranks a film within this list ({data?.compared ?? '…'} films) — that keeps the comparison fair,
        because critic scores spread much wider than audience scores. The real ratings are listed under each bar.
      </div>
    </div>
  )
}
