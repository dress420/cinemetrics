// TMDB-Genres (Filme + Serien). Der Letterboxd-Import hat früher nur die IDs als Text
// gespeichert ("28" statt "Action") — genreName() macht daraus wieder lesbare Namen.
export const GENRE_NAMES = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime',
  99: 'Documentary', 18: 'Drama', 10751: 'Family', 14: 'Fantasy', 36: 'History',
  27: 'Horror', 10402: 'Music', 9648: 'Mystery', 10749: 'Romance', 878: 'Science Fiction',
  10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western',
  10759: 'Action & Adventure', 10762: 'Kids', 10763: 'News', 10764: 'Reality',
  10765: 'Sci-Fi & Fantasy', 10766: 'Soap', 10767: 'Talk', 10768: 'War & Politics',
}

export const genreName = (g) => GENRE_NAMES[g] || g
export const genreNames = (list) => [...new Set((list || []).map(genreName))]

// Name → Film-Genre-ID für /discover/movie; Serien-Genres auf das passende Film-Genre
const MOVIE_GENRE_ID = {
  ...Object.fromEntries(Object.entries(GENRE_NAMES).filter(([id]) => id < 10759).map(([id, n]) => [n, Number(id)])),
  'Action & Adventure': 28, 'Sci-Fi & Fantasy': 878, 'War & Politics': 10752, 'Kids': 10751,
}
export const movieGenreId = (g) => MOVIE_GENRE_ID[genreName(g)]
