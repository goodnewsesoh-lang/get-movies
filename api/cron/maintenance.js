import { createClient } from '@supabase/supabase-js';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMG_BASE = 'https://image.tmdb.org/t/p';
const TIME_BUDGET_MS = 45000;

function tmdbHeaders() {
  return {
    Authorization: `Bearer ${process.env.TMDB_TOKEN}`,
    accept: 'application/json',
  };
}

function backdropUrl(path, size = 'original') {
  return path ? `${IMG_BASE}/${size}${path}` : null;
}

async function tmdbSearch(title, type, year) {
  const endpoint = type === 'tv' ? 'search/tv' : 'search/movie';
  const res = await fetch(`${TMDB_BASE}/${endpoint}?query=${encodeURIComponent(title)}`, { headers: tmdbHeaders() });
  if (!res.ok) return null;
  const data = await res.json();
  const results = data.results ?? [];
  if (results.length === 0) return null;
  if (year) {
    const withYear = results.find((r) => {
      const ry = (type === 'tv' ? r.first_air_date : r.release_date)?.slice(0, 4);
      return ry && Math.abs(Number(ry) - Number(year)) <= 1;
    });
    if (withYear) return withYear;
  }
  return results[0];
}

async function tmdbImdbId(tmdbId, type) {
  const endpoint = type === 'tv' ? 'tv' : 'movie';
  const res = await fetch(`${TMDB_BASE}/${endpoint}/${tmdbId}/external_ids`, { headers: tmdbHeaders() });
  if (!res.ok) return null;
  const data = await res.json();
  return data.imdb_id || null;
}

async function tmdbExtras(tmdbId, type) {
  const endpoint = type === 'tv' ? 'tv' : 'movie';
  const [detailsRes, creditsRes, imagesRes, videosRes, externalRes] = await Promise.all([
    fetch(`${TMDB_BASE}/${endpoint}/${tmdbId}`, { headers: tmdbHeaders() }),
    fetch(`${TMDB_BASE}/${endpoint}/${tmdbId}/credits`, { headers: tmdbHeaders() }),
    fetch(`${TMDB_BASE}/${endpoint}/${tmdbId}/images`, { headers: tmdbHeaders() }),
    fetch(`${TMDB_BASE}/${endpoint}/${tmdbId}/videos`, { headers: tmdbHeaders() }),
    fetch(`${TMDB_BASE}/${endpoint}/${tmdbId}/external_ids`, { headers: tmdbHeaders() }),
  ]);
  const details = detailsRes.ok ? await detailsRes.json() : {};
  const credits = creditsRes.ok ? await creditsRes.json() : { crew: [], cast: [] };
  const images = imagesRes.ok ? await imagesRes.json() : { backdrops: [] };
  const videos = videosRes.ok ? await videosRes.json() : { results: [] };
  const external = externalRes.ok ? await externalRes.json() : {};

  const imdbId = external?.imdb_id || details.imdb_id || null;

  const crew = credits.crew ?? [];
  const director = crew.find((c) => c.job === 'Director')?.name ?? null;
  const writers = crew.filter((c) => c.department === 'Writing').map((c) => c.name);
  const producers = crew.filter((c) => c.job === 'Producer').map((c) => c.name);
  const cast = (credits.cast ?? []).slice(0, 12).map((c) => ({
    tmdb_person_id: c.id,
    name: c.name,
    character: c.character,
    profile_url: c.profile_path ? `${IMG_BASE}/w300${c.profile_path}` : null,
  }));
  const results = videos.results ?? [];
  const trailer =
    results.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ??
    results.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ??
    results.find((v) => v.site === 'YouTube');

  return {
    runtime: details.runtime ?? details.episode_run_time?.[0] ?? null,
    country: details.production_countries?.[0]?.name ?? null,
    languages: details.spoken_languages?.map((l) => l.english_name).filter(Boolean) ?? [],
    director,
    writers,
    producers,
    galleryImages: (images.backdrops ?? []).slice(0, 8).map((b) => backdropUrl(b.file_path)),
    trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
    cast,
    imdbId,
  };
}

// Returns an object (possibly with empty fields) when OMDb answered,
// null when the lookup could not be done, and throws when the daily limit is hit.
async function fetchOmdb(imdbId) {
  if (!imdbId || !process.env.OMDB_API_KEY) return null;
  const res = await fetch(`https://www.omdbapi.com/?i=${imdbId}&apikey=${process.env.OMDB_API_KEY}`);
  if (!res.ok) return null;
  const data = await res.json();
  if (data.Response === 'False') {
    if (String(data.Error || '').toLowerCase().includes('limit')) {
      throw new Error('OMDb daily limit reached');
    }
    return {};
  }
  const ratings = data.Ratings || [];
  const find = (source) => ratings.find((r) => r.Source === source)?.Value ?? null;
  return {
    imdb_rating: data.imdbRating && data.imdbRating !== 'N/A' ? data.imdbRating : find('Internet Movie Database'),
    rotten_tomatoes_rating: find('Rotten Tomatoes'),
    metacritic_rating: find('Metacritic'),
  };
}

async function safeOmdb(imdbId) {
  try {
    return await fetchOmdb(imdbId);
  } catch {
    return null;
  }
}

async function saveExtras(supabase, movieId, extras, omdb) {
  const nowIso = new Date().toISOString();

  const { data: current } = await supabase.from('movies').select('trailer_url').eq('id', movieId).single();

  const update = {
    runtime: extras.runtime ?? undefined,
    director: extras.director ?? undefined,
    country: extras.country ?? undefined,
    languages: extras.languages.length ? extras.languages : undefined,
    writers: extras.writers.length ? extras.writers : undefined,
    producers: extras.producers.length ? extras.producers : undefined,
    imdb_id: extras.imdbId || undefined,
    extras_checked_at: nowIso,
  };
  if (!current?.trailer_url && extras.trailerUrl) update.trailer_url = extras.trailerUrl;
  if (omdb) {
    update.imdb_rating = omdb.imdb_rating || undefined;
    update.rotten_tomatoes_rating = omdb.rotten_tomatoes_rating || undefined;
    update.metacritic_rating = omdb.metacritic_rating || undefined;
    update.omdb_checked_at = nowIso;
  }
  await supabase.from('movies').update(update).eq('id', movieId);

  if (extras.cast.length > 0) {
    await supabase.from('cast_members').delete().eq('movie_id', movieId);
    await supabase.from('cast_members').insert(
      extras.cast.map((c, i) => ({
        movie_id: movieId,
        tmdb_person_id: c.tmdb_person_id,
        name: c.name,
        character_name: c.character,
        profile_url: c.profile_url,
        position: i,
      }))
    );
  }

  const { data: existing } = await supabase.from('screenshots').select('image_url').eq('movie_id', movieId);
  const have = new Set((existing ?? []).map((r) => r.image_url));
  const fresh = extras.galleryImages.filter((u) => u && !have.has(u));
  if (fresh.length > 0) {
    await supabase.from('screenshots').insert(
      fresh.map((u, i) => ({ movie_id: movieId, image_url: u, position: have.size + i }))
    );
  }
}

// ---- Similar-title suggestions (bot pass 4) ----
const DAILY_IMPORT_CAP = 10; // most NEW draft titles the bot may add per day (UTC)
const SIMILAR_TARGET = 5; // aim for this many similar titles per title
const MAX_SOURCES_PER_RUN = 40;
const RECENT_YEARS = 15; // new TMDB suggestions must be from the last 15 years

function releaseYear(r) {
  const d = r.release_date || r.first_air_date || '';
  return d ? Number(d.slice(0, 4)) : null;
}

async function tmdbSimilar(tmdbId, type) {
  const endpoint = type === 'tv' ? 'tv' : 'movie';
  const res = await fetch(`${TMDB_BASE}/${endpoint}/${tmdbId}/similar`, { headers: tmdbHeaders() });
  if (!res.ok) return [];
  const data = await res.json();
  return data.results ?? [];
}

const genreCache = {};
async function tmdbGenreMap(type) {
  if (genreCache[type]) return genreCache[type];
  const endpoint = type === 'tv' ? 'genre/tv/list' : 'genre/movie/list';
  const res = await fetch(`${TMDB_BASE}/${endpoint}`, { headers: tmdbHeaders() });
  const map = {};
  if (res.ok) {
    const data = await res.json();
    (data.genres ?? []).forEach((g) => (map[g.id] = g.name));
  }
  genreCache[type] = map;
  return map;
}

// Saves one TMDB suggestion as a DRAFT (never published by the bot). Returns the new movie id.
async function importSuggestionAsDraft(supabase, result, type) {
  const genres = await tmdbGenreMap(type);
  const date = type === 'tv' ? result.first_air_date : result.release_date;
  const { data: created, error } = await supabase
    .from('movies')
    .insert({
      type,
      title: type === 'tv' ? result.name : result.title,
      year: date ? Number(date.slice(0, 4)) : null,
      release_date: date || null,
      overview: result.overview || null,
      rating: result.vote_average ? Number(result.vote_average.toFixed(1)) : null,
      genres: (result.genre_ids ?? []).map((id) => genres[id]).filter(Boolean),
      poster_url: result.poster_path ? `${IMG_BASE}/w500${result.poster_path}` : null,
      backdrop_url: backdropUrl(result.backdrop_path),
      tmdb_id: result.id,
      featured: false,
      published: false,
      auto_suggested: true,
    })
    .select('id')
    .single();
  if (error) throw error;

  // Cast, gallery, trailer, critic scores. If this fails, pass 2 fills it in on a later run.
  try {
    const extras = await tmdbExtras(result.id, type);
    const omdb = await safeOmdb(extras.imdbId);
    await saveExtras(supabase, created.id, extras, omdb);
  } catch {
    // keep the draft with its basic details
  }
  return created.id;
}

export default async function handler(req, res) {
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  const authHeader = req.headers['authorization'];
  const isCron = Boolean(process.env.CRON_SECRET) && authHeader === `Bearer ${process.env.CRON_SECRET}`;

  // A signed-in visitor is not enough: the account must be on the admins list.
  let isAdmin = false;
  if (!isCron && authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const { data } = await supabase.auth.getUser(token);
    if (data?.user) {
      const { data: row } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle();
      isAdmin = Boolean(row);
    }
  }

  if (!isCron && !isAdmin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { data: job } = await supabase
    .from('jobs')
    .insert({ job_type: 'maintenance', status: 'running' })
    .select()
    .single();

  const startedAt = Date.now();
  const timeLeft = () => Date.now() - startedAt < TIME_BUDGET_MS;

  let processed = 0;
  let scoresFound = 0;
  let newDrafts = 0;
  let linksAdded = 0;
  let total = 0;
  const errors = [];

  try {
    const nowIso = new Date().toISOString();
    await supabase.from('movies').update({ published: true }).eq('published', false).lte('scheduled_at', nowIso).not('scheduled_at', 'is', null);
    // Visit statistics are kept for about 2 months only
    await supabase.from('analytics_events').delete().lt('created_at', new Date(Date.now() - 60 * 86400000).toISOString());
    // Movie Finder searches are kept for about 3 months only
    await supabase.from('finder_searches').delete().lt('created_at', new Date(Date.now() - 90 * 86400000).toISOString());
    await supabase.from('announcements').update({ published: true }).eq('published', false).lte('scheduled_at', nowIso).not('scheduled_at', 'is', null);

    // Season entries are skipped in every pass below: they keep their own season data.

    // Pass 1: titles with no TMDB match saved yet
    const { data: noTmdb } = await supabase
      .from('movies')
      .select('id, title, type, year')
      .is('tmdb_id', null)
      .is('season_number', null)
      .is('extras_checked_at', null)
      .limit(5);
    total += noTmdb?.length ?? 0;

    for (const movie of noTmdb ?? []) {
      if (!timeLeft()) break;
      try {
        const match = await tmdbSearch(movie.title, movie.type, movie.year);
        if (!match) {
          errors.push(`No TMDB match for "${movie.title}"`);
          await supabase.from('movies').update({ extras_checked_at: new Date().toISOString() }).eq('id', movie.id);
          continue;
        }
        const extras = await tmdbExtras(match.id, movie.type);
        const omdb = await safeOmdb(extras.imdbId);
        await supabase.from('movies').update({ tmdb_id: match.id }).eq('id', movie.id);
        await saveExtras(supabase, movie.id, extras, omdb);
        if (omdb && (omdb.imdb_rating || omdb.rotten_tomatoes_rating || omdb.metacritic_rating)) scoresFound++;
        processed++;
      } catch (e) {
        errors.push(`${movie.title}: ${e.message}`);
      }
    }

    // Pass 2: titles with a TMDB id but no details yet
    const { data: missingExtras } = await supabase
      .from('movies')
      .select('id, tmdb_id, type')
      .not('tmdb_id', 'is', null)
      .is('season_number', null)
      .is('director', null)
      .is('extras_checked_at', null)
      .limit(5);
    total += missingExtras?.length ?? 0;

    for (const movie of missingExtras ?? []) {
      if (!timeLeft()) break;
      try {
        const extras = await tmdbExtras(movie.tmdb_id, movie.type);
        const omdb = await safeOmdb(extras.imdbId);
        await saveExtras(supabase, movie.id, extras, omdb);
        if (omdb && (omdb.imdb_rating || omdb.rotten_tomatoes_rating || omdb.metacritic_rating)) scoresFound++;
        processed++;
      } catch (e) {
        errors.push(`Movie #${movie.id}: ${e.message}`);
      }
    }

    // Pass 3: older titles that still have no critic scores
    if (!process.env.OMDB_API_KEY) {
      errors.push('OMDB_API_KEY is not set in Vercel, so critic scores were skipped');
    } else {
      const { data: needScores } = await supabase
        .from('movies')
        .select('id, tmdb_id, type, imdb_id')
        .not('tmdb_id', 'is', null)
        .is('season_number', null)
        .is('omdb_checked_at', null)
        .is('imdb_rating', null)
        .is('rotten_tomatoes_rating', null)
        .is('metacritic_rating', null)
        .limit(25);
      total += needScores?.length ?? 0;

      for (const movie of needScores ?? []) {
        if (!timeLeft()) break;
        try {
          const imdbId = movie.imdb_id || (await tmdbImdbId(movie.tmdb_id, movie.type));
          const omdb = await fetchOmdb(imdbId);
          const update = { omdb_checked_at: new Date().toISOString() };
          if (imdbId) update.imdb_id = imdbId;
          if (omdb) {
            update.imdb_rating = omdb.imdb_rating || undefined;
            update.rotten_tomatoes_rating = omdb.rotten_tomatoes_rating || undefined;
            update.metacritic_rating = omdb.metacritic_rating || undefined;
            if (omdb.imdb_rating || omdb.rotten_tomatoes_rating || omdb.metacritic_rating) scoresFound++;
          }
          await supabase.from('movies').update(update).eq('id', movie.id);
          processed++;
        } catch (e) {
          errors.push(`Scores for movie #${movie.id}: ${e.message}`);
          if (String(e.message).includes('limit')) break;
        }
      }
    }

    // Pass 4: suggest about 5 similar titles for each published title.
    // Uses titles already in your library first, then TMDB suggestions saved as DRAFTS.
    // Stops for the day once DAILY_IMPORT_CAP new drafts have been added.
    if (timeLeft()) {
      const startOfDay = new Date();
      startOfDay.setUTCHours(0, 0, 0, 0);
      const { count: importedToday } = await supabase
        .from('movies')
        .select('*', { count: 'exact', head: true })
        .eq('auto_suggested', true)
        .gte('created_at', startOfDay.toISOString());
      let importsLeft = Math.max(0, DAILY_IMPORT_CAP - (importedToday ?? 0));

      const { data: sources } = await supabase
        .from('movies')
        .select('id, tmdb_id, type')
        .eq('published', true)
        .not('tmdb_id', 'is', null)
        .is('season_number', null)
        .is('similar_checked_at', null)
        .order('id', { ascending: true })
        .limit(MAX_SOURCES_PER_RUN);
      total += sources?.length ?? 0;

      for (const src of sources ?? []) {
        if (!timeLeft()) break;
        try {
          const markChecked = () =>
            supabase.from('movies').update({ similar_checked_at: new Date().toISOString() }).eq('id', src.id);

          const { data: links } = await supabase.from('similar_titles').select('similar_movie_id').eq('movie_id', src.id);
          const linked = new Set((links ?? []).map((l) => l.similar_movie_id));
          let need = SIMILAR_TARGET - linked.size;
          if (need <= 0) {
            await markChecked();
            continue;
          }

          const results = (await tmdbSimilar(src.tmdb_id, src.type)).filter(
            (r) => r.poster_path && r.id !== src.tmdb_id
          );
          const ids = results.map((r) => r.id);
          let ownedByTmdb = new Map();
          if (ids.length > 0) {
            const { data: owned } = await supabase
              .from('movies')
              .select('id, tmdb_id')
              .in('tmdb_id', ids)
              .eq('type', src.type)
              .is('season_number', null);
            ownedByTmdb = new Map((owned ?? []).map((m) => [m.tmdb_id, m.id]));
          }

          const newLinks = [];
          let position = linked.size;

          // 1) titles you already have
          for (const r of results) {
            if (need <= 0) break;
            const ownId = ownedByTmdb.get(r.id);
            if (ownId && ownId !== src.id && !linked.has(ownId)) {
              newLinks.push({ movie_id: src.id, similar_movie_id: ownId, position: position++ });
              linked.add(ownId);
              need--;
            }
          }

          // 2) new drafts from TMDB, newest first, only recent titles, within the daily cap
          const minYear = new Date().getUTCFullYear() - RECENT_YEARS;
          const importable = results
            .filter((r) => !ownedByTmdb.has(r.id) && (releaseYear(r) ?? 0) >= minYear)
            .sort((a, b) => (b.release_date || b.first_air_date || '').localeCompare(a.release_date || a.first_air_date || ''));
          const imported = new Set();
          for (const r of importable) {
            if (need <= 0 || importsLeft <= 0 || !timeLeft()) break;
            try {
              const newId = await importSuggestionAsDraft(supabase, r, src.type);
              newLinks.push({ movie_id: src.id, similar_movie_id: newId, position: position++ });
              imported.add(r.id);
              importsLeft--;
              newDrafts++;
              need--;
            } catch (e) {
              errors.push(`Suggestion "${r.title || r.name}": ${e.message}`);
            }
          }

          if (newLinks.length > 0) {
            const { error: linkError } = await supabase.from('similar_titles').insert(newLinks);
            if (linkError) throw linkError;
            linksAdded += newLinks.length;
          }

          const leftover = importable.some((r) => !imported.has(r.id));
          if (need > 0 && leftover && (importsLeft <= 0 || !timeLeft())) {
            // Not finished: leave unmarked so it continues on the next run.
            if (importsLeft <= 0) break;
          } else {
            await markChecked();
          }
          processed++;
        } catch (e) {
          errors.push(`Similar titles for movie #${src.id}: ${e.message}`);
        }
      }
    }

    await supabase.from('jobs').update({
      status: errors.length > 0 ? 'done_with_errors' : 'done',
      processed_count: processed,
      total_count: total,
      error_message: errors.length > 0 ? errors.join(' | ') : null,
      finished_at: new Date().toISOString(),
    }).eq('id', job.id);

    await supabase.from('bot_status').update({
      last_run_at: new Date().toISOString(),
      last_status: errors.length > 0 ? 'warning' : 'ok',
      last_message: `Processed ${processed} of ${total} title(s). Critic scores found for ${scoresFound}. Suggested ${newDrafts} new draft(s), linked ${linksAdded} similar title(s).`,
    }).eq('id', 1);

    return res.status(200).json({ processed, total, scoresFound, newDrafts, linksAdded, errors });
  } catch (e) {
    await supabase.from('jobs').update({
      status: 'failed',
      error_message: e.message,
      finished_at: new Date().toISOString(),
    }).eq('id', job.id);
    await supabase.from('bot_status').update({
      last_run_at: new Date().toISOString(),
      last_status: 'error',
      last_message: e.message,
    }).eq('id', 1);
    return res.status(500).json({ error: e.message });
  }
}
