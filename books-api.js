/* ============================================================
   NAYZXY — Books API (books-api.js)
   Sumber legal yang dipisahkan:
   1. Open Library     (TANPA KEY — langsung jalan)
   2. Gutendex         (TANPA KEY — domain publik lengkap bisa dibaca)
   3. MangaDex         (TANPA KEY — metadata komik/manga)
   4. Internet Archive (TANPA KEY — arsip buku domain publik)
   5. Google Books API (Key opsional — jalan juga dengan kuota terbatas)
   ============================================================ */

import { NAYZXY_CONFIG } from "./config.js";
import { fetchJSON } from "./api-core.js";

export const DEMO_BOOKS = [
  {
    id: "demo-b1",
    source: "demo",
    title: "Laut Bercerita (Demo Pratinjau)",
    author: "Contoh Novel",
    cover: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&q=80",
    year: "2026",
    genre: "Fiksi",
    synopsis: "Halaman pratinjau reader NAYZXY. Buku berhak cipta tidak disediakan penuh tanpa izin; gunakan Gutendex atau Internet Archive untuk buku domain publik penuh.",
    pages: [
      {
        chapter: "Bab 12",
        heading: "Laut yang Tak Pernah Tenang",
        paragraphs: [
          "Laut bercerita, tentang segala yang tak pernah benar-benar selesai. Tentang laut yang selalu menyimpan rahasia, tentang manusia yang terus mencari arti di tengah kehilangan.",
          "Angin malam itu masih sama, membawa suara ombak yang seolah tidak pernah lelah menutupi jejak langkah kami. Di antara gelapnya langit, hanya ada satu hal yang pasti — bahwa pencarian ini belum berakhir.",
          "“Suatu hari nanti, kita akan kembali,” ucapnya lirih, seakan meyakinkan dirinya sendiri."
        ]
      },
      {
        chapter: "Bab 13",
        heading: "Jejak di Ujung Cakrawala",
        paragraphs: [
          "Pagi turun perlahan di pelabuhan kecil. Warna biru muda menyatu dengan kabut tipis di atas permukaan air yang mulai tenang.",
          "Kami menyimpan setiap catatan dalam buku saku, berharap suara yang tertulis di atas kertas tidak akan hilang ditelan waktu."
        ]
      }
    ]
  },
  {
    id: "demo-b2",
    source: "demo",
    title: "Atomic Habits (Ringkasan Demo)",
    author: "Contoh Edukasi",
    cover: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&q=80",
    year: "2018",
    genre: "Edukasi",
    synopsis: "Contoh kartu buku kategori pengembangan diri (Demo)."
  }
];

export async function searchOpenLibrary(query, limit = 12) {
  const data = await fetchJSON(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=${limit}`
  );
  return (data.docs || []).map((b) => ({
    id: `ol:${b.key?.replace("/works/", "")}`,
    source: "openlibrary",
    title: b.title || "Tanpa Judul",
    author: (b.author_name || []).join(", ") || "Penulis tidak diketahui",
    year: b.first_publish_year ? String(b.first_publish_year) : "",
    cover: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : "",
    genre: (b.subject || [])[0] || "Buku",
    synopsis: b.first_sentence?.[0] || "Lihat detail lengkap di Open Library.",
    readUrl: b.key ? `https://openlibrary.org${b.key}` : ""
  }));
}

export async function searchGutendex(query = "", limit = 12) {
  const q = query ? `?search=${encodeURIComponent(query)}` : "";
  const data = await fetchJSON(`https://gutendex.com/books/${q}`);
  return (data.results || []).slice(0, limit).map((b) => ({
    id: `gd:${b.id}`,
    source: "gutendex",
    title: b.title || "Tanpa Judul",
    author: (b.authors || []).map((a) => a.name).join(", ") || "Anonim",
    year: "",
    cover: b.formats?.["image/jpeg"] || "",
    genre: (b.subjects || [])[0] || "Klasik Publik",
    synopsis: "Buku domain publik legal dari Project Gutenberg (Gutendex).",
    readUrl: b.formats?.["text/html"] || b.formats?.["text/plain; charset=utf-8"] || ""
  }));
}

export async function searchMangaDex(query, limit = 12) {
  const data = await fetchJSON(
    `https://api.mangadex.org/manga?title=${encodeURIComponent(query)}&limit=${limit}&includes[]=cover_art`
  );
  return (data.data || []).map((m) => {
    const titleObj = m.attributes?.title || {};
    const title = titleObj.id || titleObj.en || Object.values(titleObj)[0] || "Tanpa Judul";
    const coverRel = (m.relationships || []).find((r) => r.type === "cover_art");
    const fileName = coverRel?.attributes?.fileName;
    return {
      id: `md:${m.id}`,
      source: "mangadex",
      title,
      author: "MangaDex",
      year: m.attributes?.year ? String(m.attributes.year) : "",
      cover: fileName ? `https://uploads.mangadex.org/covers/${m.id}/${fileName}.256.jpg` : "",
      genre: "Komik / Manga",
      synopsis: m.attributes?.description?.en || m.attributes?.description?.id || "Deskripsi tidak tersedia.",
      readUrl: `https://mangadex.org/title/${m.id}`
    };
  });
}

export async function searchGoogleBooks(query, limit = 12) {
  const key = NAYZXY_CONFIG.PUBLIC_KEYS.GOOGLE_BOOKS_KEY
    ? `&key=${encodeURIComponent(NAYZXY_CONFIG.PUBLIC_KEYS.GOOGLE_BOOKS_KEY)}`
    : "";
  const data = await fetchJSON(
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=${limit}${key}`
  );
  return (data.items || []).map((it) => {
    const v = it.volumeInfo || {};
    return {
      id: `gb:${it.id}`,
      source: "googlebooks",
      title: v.title || "Tanpa Judul",
      author: (v.authors || []).join(", ") || "Penulis tidak diketahui",
      year: (v.publishedDate || "").slice(0, 4),
      cover: (v.imageLinks?.thumbnail || "").replace(/^http:/, "https:"),
      genre: (v.categories || [])[0] || "Buku",
      synopsis: v.description || "Tidak ada sinopsis.",
      readUrl: v.previewLink || ""
    };
  });
}

export async function searchInternetArchiveBooks(query, limit = 12) {
  const q = encodeURIComponent(`(${query}) AND mediatype:texts`);
  const data = await fetchJSON(
    `https://archive.org/advancedsearch.php?q=${q}&fl[]=identifier,title,creator,year&rows=${limit}&output=json`
  );
  return (data.response?.docs || []).map((d) => ({
    id: `ia:${d.identifier}`,
    source: "archive",
    title: Array.isArray(d.title) ? d.title[0] : (d.title || d.identifier),
    author: Array.isArray(d.creator) ? d.creator.join(", ") : (d.creator || "Arsip"),
    year: d.year ? String(d.year) : "",
    cover: `https://archive.org/services/img/${d.identifier}`,
    genre: "Internet Archive",
    synopsis: "Tersedia di arsip publik Internet Archive.",
    readUrl: `https://archive.org/details/${d.identifier}`
  }));
}

export async function getBooksFeed(source = "gutendex") {
  try {
    if (source === "openlibrary") return { items: await searchOpenLibrary("indonesia novel", 10), source };
    if (source === "mangadex") return { items: await searchMangaDex("one", 10), source };
    if (source === "archive") return { items: await searchInternetArchiveBooks("classic literature", 10), source };
    if (source === "googlebooks") return { items: await searchGoogleBooks("novel indonesia", 10), source };
    return { items: await searchGutendex("", 10), source: "gutendex" };
  } catch (err) {
    return { items: DEMO_BOOKS, source: "demo", message: err.message };
  }
}

export async function searchBooks(query, source = "all") {
  if (!query?.trim()) return { items: [], source: "none" };
  try {
    if (source === "openlibrary") return { items: await searchOpenLibrary(query), source };
    if (source === "gutendex") return { items: await searchGutendex(query), source };
    if (source === "mangadex") return { items: await searchMangaDex(query), source };
    if (source === "googlebooks") return { items: await searchGoogleBooks(query), source };
    if (source === "archive") return { items: await searchInternetArchiveBooks(query), source };
    const settled = await Promise.allSettled([
      searchOpenLibrary(query, 6),
      searchGutendex(query, 6),
      searchMangaDex(query, 6)
    ]);
    const items = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
    return { items: items.length ? items : DEMO_BOOKS, source: items.length ? "multi" : "demo" };
  } catch (err) {
    return { items: [], source: "error", message: err.message };
  }
}
