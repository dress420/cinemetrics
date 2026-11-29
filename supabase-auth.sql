-- CineMetrics: Login + jede Library gehört einem Account
-- Ausführen im Supabase SQL Editor, NACHDEM du dich in der App registriert hast.
-- ▼ Hier deine Login-E-Mail eintragen ▼
do $$
declare
  owner_email text := 'DEINE@EMAIL.DE';
  owner_id uuid;
begin
  select id into owner_id from auth.users where email = owner_email;
  if owner_id is null then
    raise exception 'Kein Account mit % gefunden — erst in der App registrieren und die E-Mail bestätigen.', owner_email;
  end if;

  -- 1) Jede Zeile bekommt einen Besitzer. Neue Einträge bekommen automatisch den eingeloggten Account.
  alter table films add column if not exists user_id uuid references auth.users(id) on delete cascade;
  alter table films alter column user_id set default auth.uid();

  -- 2) Deine bisherige Library gehört ab jetzt deinem Account
  update films set user_id = owner_id where user_id is null;
  alter table films alter column user_id set not null;

  -- 3) Eindeutig pro Account + Film/Serie (vorher konnten sich Film und Serie mit gleicher TMDB-ID überschreiben)
  update films set media_type = 'movie' where media_type is null;
  alter table films alter column media_type set not null;
  alter table films drop constraint if exists films_tmdb_id_key;
  if not exists (select 1 from pg_constraint where conname = 'films_user_tmdb_media_key') then
    alter table films add constraint films_user_tmdb_media_key unique (user_id, tmdb_id, media_type);
  end if;
end $$;

-- 4) Nur eingeloggte Nutzer sehen und ändern ihre eigenen Einträge
alter table films enable row level security;
drop policy if exists "Allow all" on films;
drop policy if exists "Own films" on films;
create policy "Own films" on films for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
