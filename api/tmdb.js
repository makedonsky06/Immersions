export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
  const query = String(req.query.query || '').trim().slice(0, 120);
  const type = req.query.type === 'TV' ? 'tv' : 'movie';
  const wantsDetails = req.query.details === '1';
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'TMDB_API_KEY is not configured yet.' });
  if (!query) return res.status(400).json({ error: 'A title query is required.' });
  try {
    const searchUrl = new URL('https://api.themoviedb.org/3/search/' + type);
    searchUrl.searchParams.set('api_key', apiKey);
    searchUrl.searchParams.set('query', query);
    searchUrl.searchParams.set('include_adult', 'false');
    searchUrl.searchParams.set('language', 'en-US');
    const searchResponse = await fetch(searchUrl);
    if (!searchResponse.ok) return res.status(502).json({ error: 'TMDB lookup failed.' });
    const searchData = await searchResponse.json();
    const item = searchData.results && searchData.results[0];
    if (!item) return res.status(200).json(wantsDetails ? { found: false } : { poster: null });

    const imageBase = 'https://image.tmdb.org/t/p/';
    const basic = {
      poster: item.poster_path ? imageBase + 'w500' + item.poster_path : null,
      backdrop: item.backdrop_path ? imageBase + 'w1280' + item.backdrop_path : null
    };
    if (!wantsDetails) return res.status(200).json(basic);

    const detailsUrl = new URL('https://api.themoviedb.org/3/' + type + '/' + item.id);
    detailsUrl.searchParams.set('api_key', apiKey);
    detailsUrl.searchParams.set('language', 'en-US');
    detailsUrl.searchParams.set('append_to_response', 'credits,videos');
    const detailsResponse = await fetch(detailsUrl);
    if (!detailsResponse.ok) return res.status(502).json({ error: 'TMDB details lookup failed.' });
    const details = await detailsResponse.json();
    const crew = details.credits?.crew || [];
    const director = type === 'movie'
      ? crew.find(person => person.job === 'Director')?.name
      : (details.created_by || []).map(person => person.name).filter(Boolean).slice(0, 3).join(', ');
    const cast = (details.credits?.cast || []).slice(0, 5).map(person => person.name).filter(Boolean);
    const videos = details.videos?.results || [];
    const trailer = videos.find(video => video.site === 'YouTube' && video.type === 'Trailer' && video.official)
      || videos.find(video => video.site === 'YouTube' && video.type === 'Trailer')
      || videos.find(video => video.site === 'YouTube' && video.type === 'Teaser');
    return res.status(200).json({
      found: true,
      title: type === 'movie' ? details.title : details.name,
      poster: details.poster_path ? imageBase + 'w500' + details.poster_path : basic.poster,
      backdrop: details.backdrop_path ? imageBase + 'w1280' + details.backdrop_path : basic.backdrop,
      date: type === 'movie' ? details.release_date : details.first_air_date,
      runtime: type === 'movie' ? details.runtime : null,
      seasons: type === 'tv' ? details.number_of_seasons : null,
      genres: (details.genres || []).map(genre => genre.name).filter(Boolean).slice(0, 4),
      overview: details.overview || '',
      credits: [director ? (type === 'movie' ? 'Directed by ' : 'Created by ') + director : '', cast.length ? 'Starring ' + cast.join(', ') : ''].filter(Boolean).join(' · '),
      trailer: trailer ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(trailer.key) : null
    });
  } catch (_) {
    return res.status(500).json({ error: 'Unable to reach TMDB.' });
  }
}