/* ============================================================
   NAYZXY — Films API (films-api.js)
   Sumber legal yang dipisahkan:
   1. TVmaze           (TANPA KEY — langsung jalan)
   2. AniList GraphQL  (TANPA KEY — anime & kartun live)
   3. Internet Archive (TANPA KEY — film domain publik bisa diputar)
   4. TMDB             (Perlu API Key / lewat server Pterodactyl)
   5. OMDb             (Perlu API Key / lewat server Pterodactyl)
   6. YouTube Data API (Perlu API Key / lewat server Pterodactyl)
   7. Vimeo            (Perlu Token / embed resmi)
   8. Watchmode        (Perlu API Key / lewat server Pterodactyl)
   ============================================================ */

import { NAYZXY_CONFIG } from "./config.js";
import { fetchJSON, getServerUrl, hasServer } from "./api-core.js";

export const DEMO_FILMS = [
  {
    id: "demo-f1",
    source: "demo",
    title: "Public Domain Sci-Fi (Demo)",
    year: "2026",
    genre: "Film",
    rating: "8.4",
    cover: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400&q=80",
    synopsis: "Contoh kartu film. Aktifkan TVmaze, AniList, atau Internet Archive untuk katalog live tanpa login, atau tambahkan TMDB key di server Pterodactyl.",
    embedUrl: ""
  }
];

function stripTags(html = "") {
  return html.replace(/<[^>]+>/g, "").trim();
}

export async function searchTVmaze(query = "star") {
  const data = await fetchJSON(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`);
  return (data || []).map(({ show }) => ({
    id: `tvmaze:${show.id}`,
    source: "tvmaze",
    title: show.name,
    year: (show.premiered || "").slice(0, 4),
    genre: (show.genres || []).join(", ") || "Serial TV",
    rating: show.rating?.average ? String(show.rating.average) : "",
    cover: show.image?.medium || show.image?.original || "",
    synopsis: stripTags(show.summary || "Tidak ada sinopsis."),
    watchUrl: show.url || "",
    embedUrl: ""
  }));
}

export async function getAniListTrending(limit = 12) {
  const query = `
    query ($perPage: Int) {
      Page(perPage: $perPage) {
        media(type: ANIME, sort: TRENDING_DESC) {
          id title { romaji english } coverImage { large } averageScore seasonYear genres description(asHtml: false)
        }
      }
    }
  `;
  const data = await fetchJSON("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { perPage: limit } })
  });
  return (data.data?.Page?.media || []).map((a) => ({
    id: `anilist:${a.id}`,
    source: "anilist",
    title: a.title?.english || a.title?.romaji || "Anime",
    year: a.seasonYear ? String(a.seasonYear) : "",
    genre: (a.genres || []).slice(0, 2).join(", ") || "Anime",
    rating: a.averageScore ? (a.averageScore / 10).toFixed(1) : "",
    cover: a.coverImage?.large || "",
    synopsis: stripTags(a.description || "Sinopsis belum tersedia."),
    watchUrl: `https://anilist.co/anime/${a.id}`,
    embedUrl: ""
  }));
}

export async function searchAniList(searchTerm, limit = 12) {
  const query = `
    query ($search: String, $perPage: Int) {
      Page(perPage: $perPage) {
        media(type: ANIME, search: $search) {
          id title { romaji english } coverImage { large } averageScore seasonYear genres description(asHtml: false)
        }
      }
    }
  `;
  const data = await fetchJSON("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { search: searchTerm, perPage: limit } })
  });
  return (data.data?.Page?.media || []).map((a) => ({
    id: `anilist:${a.id}`,
    source: "anilist",
    title: a.title?.english || a.title?.romaji || "Anime",
    year: a.seasonYear ? String(a.seasonYear) : "",
    genre: (a.genres || []).slice(0, 2).join(", ") || "Anime",
    rating: a.averageScore ? (a.averageScore / 10).toFixed(1) : "",
    cover: a.coverImage?.large || "",
    synopsis: stripTags(a.description || "Sinopsis belum tersedia."),
    watchUrl: `https://anilist.co/anime/${a.id}`,
    embedUrl: ""
  }));
}

export async function searchInternetArchiveFilms(query = "classic movie", limit = 10) {
  const q = encodeURIComponent(`(${query}) AND mediatype:movies`);
  const data = await fetchJSON(
    `https://archive.org/advancedsearch.php?q=${q}&fl[]=identifier,title,year,description&rows=${limit}&output=json`
  );
  return (data.response?.docs || []).map((d) => ({
    id: `iafilm:${d.identifier}`,
    source: "archive",
    title: Array.isArray(d.title) ? d.title[0] : (d.title || d.identifier),
    year: d.year ? String(d.year) : "",
    genre: "Arsip Publik",
    rating: "",
    cover: `https://archive.org/services/img/${d.identifier}`,
    synopsis: Array.isArray(d.description) ? d.description[0] : (d.description || "Film domain publik di Internet Archive."),
    watchUrl: `https://archive.org/details/${d.identifier}`,
    embedUrl: `https://archive.org/embed/${d.identifier}`
  }));
}

export async function searchTMDB(query) {
  if (hasServer()) {
    const data = await fetchJSON(`${getServerUrl()}/api/films/tmdb/search?q=${encodeURIComponent(query)}`);
    return (data.results || []).map((m) => ({
      id: `tmdb:${m.id}`,
      source: "tmdb",
      title: m.title || m.name,
      year: (m.release_date || m.first_air_date || "").slice(0, 4),
      genre: "TMDB",
      rating: m.vote_average ? m.vote_average.toFixed(1) : "",
      cover: m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : "",
      synopsis: m.overview || "Tidak ada sinopsis.",
      watchUrl: `https://www.themoviedb.org/${m.media_type === "tv" ? "tv" : "movie"}/${m.id}`,
      embedUrl: ""
    }));
  }
  const key = NAYZXY_CONFIG.PUBLIC_KEYS.TMDB_KEY;
  if (!key) throw new Error("TMDB API Key belum diisi (disarankan di server-pterodactyl/.env)");
  const data = await fetchJSON(
    `https://api.themoviedb.org/3/search/multi?api_key=${encodeURIComponent(key)}&language=id-ID&query=${encodeURIComponent(query)}`
  );
  return (data.results || []).slice(0, 12).map((m) => ({
    id: `tmdb:${m.id}`,
    source: "tmdb",
    title: m.title || m.name,
    year: (m.release_date || m.first_air_date || "").slice(0, 4),
    genre: m.media_type === "tv" ? "Serial" : "Film",
    rating: m.vote_average ? m.vote_average.toFixed(1) : "",
    cover: m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : "",
    synopsis: m.overview || "",
    watchUrl: `https://www.themoviedb.org/${m.media_type === "tv" ? "tv" : "movie"}/${m.id}`,
    embedUrl: ""
  }));
}

export async function getFilmsFeed(source = "anilist") {
  try {
    if (source === "tvmaze") return { items: await searchTVmaze("drama"), source };
    if (source === "archive") return { items: await searchInternetArchiveFilms("sci fi classic", 10), source };
    return { items: await getAniListTrending(12), source: "anilist" };
  } catch (err) {
    return { items: DEMO_FILMS, source: "demo", message: err.message };
  }
}

export async function searchFilms(query, source = "all") {
  if (!query?.trim()) return { items: [], source: "none" };
  try {
    if (source === "tvmaze") return { items: await searchTVmaze(query), source };
    if (source === "anilist") return { items: await searchAniList(query), source };
    if (source === "archive") return { items: await searchInternetArchiveFilms(query), source };
    if (source === "tmdb") return { items: await searchTMDB(query), source };
    const settled = await Promise.allSettled([
      searchAniList(query, 6),
      searchTVmaze(query),
      searchInternetArchiveFilms(query, 6)
    ]);
    const items = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
    return { items: items.length ? items : DEMO_FILMS, source: items.length ? "multi" : "demo" };
  } catch (err) {
    return { items: [], source: "error", message: err.message };
  }
}
