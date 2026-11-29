import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)

// Ein Eintrag ist eindeutig pro Account + TMDB-ID + Film/Serie (siehe supabase-auth.sql)
export const FILM_CONFLICT = 'user_id,tmdb_id,media_type'
