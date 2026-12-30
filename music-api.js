/* ============================================================
   NAYZXY — Music API (music-api.js)
   Sumber utama: ytmusicapi (Python microservice di Pterodactyl)
   via Node.js Gateway: {SERVER_URL}/api/music/*
   Jika SERVER_URL kosong / offline -> tampilkan DEMO berlabel jelas.
   ============================================================ */

import { fetchJSON, getServerUrl, hasServer } from "./api-core.js";

export const DEMO_TRACKS = [
  {
    id: "demo-m1",
    title: "Midnight Aurora (Demo)",
    artist: "NAYZXY Studio",
    album: "Liquid Glass Sessions",
    duration: "3:28",
    cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80",
    audioUrl: "",
    videoId: "",
    isDemo: true,
    lyrics: [
      { t: 0, text: "Di bawah langit aurora yang tenang" },
      { t: 4, text: "Suara malam perlahan berdetak" },
      { t: 8, text: "Kaca bening memantulkan cahaya" },
      { t: 12, text: "Membawa mimpi jauh melayang" },
      { t: 16, text: "Ini adalah lirik demo untuk pratinjau Mode Lirik" },
      { t: 20, text: "Hubungkan server ytmusicapi untuk lagu & lirik live" }
    ]
  },
  {
    id: "demo-m2",
    title: "Night Vibes (Demo)",
    artist: "Lofi Collective",
    album: "Chill Beats",
    duration: "2:54",
    cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&q=80",
    audioUrl: "",
    isDemo: true,
    lyrics: [{ t: 0, text: "Instrumental chill vibes (Demo)." }]
  },
  {
    id: "demo-m3",
    title: "Ocean Reflections (Demo)",
    artist: "Aurora Wave",
    album: "Calm Horizon",
    duration: "4:02",
    cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&q=80",
    audioUrl: "",
    isDemo: true,
    lyrics: [{ t: 0, text: "Gelombang laut tenang di tepi senja (Demo)." }]
  },
  {
    id: "demo-m4",
    title: "Skyline Echo (Demo)",
    artist: "City Lights",
    album: "Top Mix",
    duration: "3:15",
    cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&q=80",
    audioUrl: "",
    isDemo: true,
    lyrics: [{ t: 0, text: "Lampu kota berkelip di kejauhan (Demo)." }]
  }
];

function normalizeTrack(item) {
  const thumb = Array.isArray(item.thumbnails) && item.thumbnails.length
    ? item.thumbnails[item.thumbnails.length - 1].url
    : (item.cover || "");
  const artist = Array.isArray(item.artists)
    ? item.artists.map((a) => a.name).join(", ")
    : (item.artist || "Artis tidak diketahui");
  return {
    id: item.videoId || item.id || `m-${Math.random().toString(36).slice(2)}`,
    videoId: item.videoId || "",
    title: item.title || "Tanpa Judul",
    artist,
    album: item.album?.name || item.album || "",
    duration: item.duration || "",
    cover: thumb,
    isDemo: Boolean(item.isDemo),
    source: item.isDemo ? "demo" : "ytmusicapi"
  };
}

export async function getMusicHome() {
  if (!hasServer()) {
    return { items: DEMO_TRACKS, source: "demo", message: "Server ytmusicapi belum dikonfigurasi di config.js" };
  }
  try {
    const data = await fetchJSON(`${getServerUrl()}/api/music/charts?country=ID`);
    const list = (data.songs || data.items || []).map(normalizeTrack);
    return { items: list.length ? list : DEMO_TRACKS, source: list.length ? "ytmusicapi" : "demo" };
  } catch (err) {
    return { items: DEMO_TRACKS, source: "demo", message: `Server musik tidak terjangkau (${err.message})` };
  }
}

export async function searchMusic(query, filter = "songs") {
  if (!query?.trim()) return { items: [], source: "none" };
  if (!hasServer()) {
    const q = query.toLowerCase();
    const filtered = DEMO_TRACKS.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
    return { items: filtered.length ? filtered : DEMO_TRACKS, source: "demo", message: "Mode Demo — pasang server Pterodactyl untuk pencarian live ytmusicapi" };
  }
  try {
    const data = await fetchJSON(
      `${getServerUrl()}/api/music/search?q=${encodeURIComponent(query)}&filter=${encodeURIComponent(filter)}`
    );
    return { items: (data.results || []).map(normalizeTrack), source: "ytmusicapi" };
  } catch (err) {
    return { items: [], source: "error", message: err.message };
  }
}

export async function getMusicLyrics(videoId) {
  if (!videoId || videoId.startsWith("demo-")) {
    const found = DEMO_TRACKS.find((t) => t.id === videoId);
    return { synced: true, lines: found?.lyrics || [{ t: 0, text: "Lirik demo belum tersedia." }], source: "demo" };
  }
  if (!hasServer()) return { synced: false, lines: [], source: "no-server" };
  try {
    const data = await fetchJSON(`${getServerUrl()}/api/music/lyrics/${encodeURIComponent(videoId)}`);
    const raw = data.lyrics || "";
    const lines = raw
      ? raw.split(/\r?\n/).filter(Boolean).map((text, idx) => ({ t: idx * 4, text }))
      : [];
    return { synced: false, lines, source: "ytmusicapi" };
  } catch {
    return { synced: false, lines: [], source: "error" };
  }
}
