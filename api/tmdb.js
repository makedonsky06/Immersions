export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
  const query = String(req.query.query || '').trim().slice(0, 120);
  const type = req.query.type === 'TV' ? 'tv' : 'movie';
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'TMDB_API_KEY is not configured yet.' });
  if (!query) return res.status(400).json({ error: 'A title query is required.' });
  try {
    const url = new URL('https://api.themoviedb.org/3/search/' + type);
    url.searchParams.set('api_key', apiKey);
    url.searchParams.set('query', query);
    url.searchParams.set('include_adult', 'false');
    url.searchParams.set('language', 'en-US');
    const response = await fetch(url);
    if (!response.ok) return res.status(502).json({ error: 'TMDB lookup failed.' });
    const data = await response.json();
    const item = data.results && data.results[0];
    if (!item) return res.status(200).json({ poster: null });
    return res.status(200).json({ poster: item.poster_path ? 'https://image.tmdb.org/t/p/w500' + item.poster_path : null });
  } catch (_) { return res.status(500).json({ error: 'Unable to reach TMDB.' }); }
}