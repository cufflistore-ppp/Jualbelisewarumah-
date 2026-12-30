/* ============================================================
   NAYZXY — Global Search + Asisten Navigasi Fitur (search.js)
   - Mencari Musik, Buku, Film & Anime
   - Menjawab letak fitur di NAYZXY + tombol langsung
   - Menjawab ramah bila pertanyaan di luar fitur NAYZXY
   ============================================================ */

import { bootstrapPage, saveTempItem } from "./app.js";
import { searchMusic } from "./music-api.js";
import { searchBooks } from "./books-api.js";
import { searchFilms } from "./films-api.js";
import { escapeHTML } from "./api-core.js";
import { getHistory, pushHistory, writeLocal } from "./storage.js";

const NAYZXY_GUIDE = [
  { keys: ["logo", "ganti logo", "icon", "ikon"], answer: "Pengaturan ganti 8 logo NAYZXY (atau upload logo sendiri) ada di halaman Akun → bagian Pilih Logo NAYZXY.", label: "Buka Akun & Logo", href: "account.html" },
  { keys: ["tema", "theme", "background", "wallpaper", "liquid glass", "gelap", "dark", "brutalism"], answer: "Semua 13 tema tampilan dan upload background foto/GIF/video ada di halaman Akun → bagian Tema Tampilan.", label: "Atur Tema", href: "account.html" },
  { keys: ["poster", "creator", "buat poster", "edit poster"], answer: "Poster Creator (maksimal 6 item + branding wajib NAYZXY & export PNG/JPG/WebP) ada di halaman Akun → ikon bintang atau menu Poster Creator.", label: "Buka Poster Creator", href: "poster-editor.html" },
  { keys: ["game", "kuis", "quiz", "lanjutin lagu", "tebak artis", "tebak film", "nyanyi", "main"], answer: "Semua mini-game (Lanjutin Lagu Suara/Tulis, Tebak Artis, Game Buku, dan Game Film) ada di halaman Game!", label: "Mainkan Game", href: "games.html" },
  { keys: ["lirik", "lyrics", "player", "musik", "lagu", "putar"], answer: "Pemutar musik 3 mode (Cover, Lirik murni, Video) bisa dibuka lewat menu Musik lalu klik salah satu lagu.", label: "Buka Musik", href: "music.html" },
  { keys: ["baca", "reader", "novel", "komik", "manga", "buku"], answer: "Katalog buku & komik (Gutendex, Open Library, MangaDex, Internet Archive, Google Books) ada di menu Buku, lengkap dengan Digital Reader.", label: "Buka Buku", href: "book.html" },
  { keys: ["film", "anime", "nonton", "drama", "tv", "streaming"], answer: "Katalog film, serial TV & anime (AniList, TVmaze, Internet Archive, TMDB) ada di menu Film.", label: "Buka Film", href: "film.html" },
  { keys: ["info", "developer", "rafyan", "pembuat", "siapa buat", "telegram", "tiktok", "whatsapp", "wa"], answer: "Info NAYZXY, profil RAFYAN.DEV (Pembuat NAYZXY), link Telegram, TikTok, dan WhatsApp ada di halaman Info NAYZXY.", label: "Buka Info NAYZXY", href: "info.html" },
  { keys: ["dukung", "donasi", "qris", "dana", "bayar", "support", "traktir"], answer: "QRIS dukungan untuk RAFYAN.DEV (RafyanDev, Komputer) bisa dibuka lewat halaman Info NAYZXY → tombol Dukung.", label: "Buka Dukungan QRIS", href: "info.html" },
  { keys: ["lapor", "bug", "masalah", "error", "crash", "email", "raffli"], answer: "Laporan masalah & crash bisa dikirim langsung ke raffliraffli649@gmail.com lewat halaman Info NAYZXY → Laporkan masalah.", label: "Laporkan Masalah", href: "info.html" },
  { keys: ["login", "daftar", "akun", "logout", "password", "firebase"], answer: "Login di NAYZXY tidak wajib! Kalau tetap mau sinkronisasi cloud antar HP, buka Akun → Masuk (Opsional).", label: "Buka Halaman Akun", href: "account.html" }
];

function findGuideAnswer(q) {
  const lower = q.toLowerCase();
  const isQuestion = /(dimana|di mana|gimana|bagaimana|cara|letak|lokasi|apa|siapa|kenapa|bisa|ada|info|help|bantuan|lapor|dukung|donasi|game|logo|tema)/.test(lower);
  const hit = NAYZXY_GUIDE.find((g) => g.keys.some((k) => lower.includes(k)));
  if (hit) return { found: true, ...hit };
  if (isQuestion) {
    return {
      found: false,
      answer: "Pertanyaan itu di luar panduan fitur NAYZXY, jadi aku belum bisa menjawabnya langsung — tapi aku tetap bantu carikan konten Musik, Buku, dan Film yang cocok di bawah ya! Kalau butuh bantuan fitur aplikasi, coba tanya letak Logo, Tema, Poster Creator, Game, Dukungan QRIS, atau Laporan.",
      label: "Buka Info NAYZXY",
      href: "info.html"
    };
  }
  return null;
}

function renderGroup(box, title, items, type, href) {
  if (!items.length) return;
  const sec = document.createElement("section");
  sec.className = "section";
  sec.innerHTML = `<div class="section-header"><h2 class="section-title">${escapeHTML(title)} (${items.length})</h2></div><div class="list-stack"></div>`;
  const stack = sec.querySelector(".list-stack");
  items.slice(0, 8).forEach((it) => {
    const row = document.createElement("div");
    row.className = "list-row";
    row.innerHTML = `
      <div class="list-thumb"><img src="${escapeHTML(it.cover || "nayzxy-blue.png")}" alt=""></div>
      <div class="list-meta">
        <div class="title">${escapeHTML(it.title)}</div>
        <div class="sub">${escapeHTML(it.artist || it.author || it.genre || "")} • ${escapeHTML(it.source || type)}</div>
      </div>
      <i class="fa-solid fa-chevron-right muted"></i>
    `;
    row.addEventListener("click", () => {
      saveTempItem(type, it);
      window.location.href = href;
    });
    stack.appendChild(row);
  });
  box.appendChild(sec);
}

export async function initSearchPage() {
  await bootstrapPage("home");
  const form = document.getElementById("global-search-form");
  const input = document.getElementById("global-search-input");
  const results = document.getElementById("search-results");
  const histBox = document.getElementById("search-history");

  const renderHist = () => {
    if (!histBox) return;
    const h = getHistory("search");
    if (!h.length) { histBox.innerHTML = ""; return; }
    histBox.innerHTML = `<div class="flex-between mb-1"><small class="muted">Riwayat pencarian</small><button id="clear-hist" class="row-action-btn" style="width:auto;padding:0 8px;font-size:0.75rem;">Hapus</button></div><div class="chip-row wrap">${h.map((x) => `<button class="chip" data-q="${escapeHTML(x.id)}">${escapeHTML(x.id)}</button>`).join("")}</div>`;
    histBox.querySelector("#clear-hist")?.addEventListener("click", () => {
      writeLocal("history", { music: getHistory("music"), book: getHistory("book"), film: getHistory("film"), search: [] });
      renderHist();
    });
    histBox.querySelectorAll("[data-q]").forEach((btn) => {
      btn.addEventListener("click", () => { input.value = btn.dataset.q; runSearch(btn.dataset.q); });
    });
  };

  const runSearch = async (q) => {
    if (!q.trim()) return;
    pushHistory("search", { id: q.trim(), title: q.trim() });
    renderHist();
    results.innerHTML = `<div class="state-box"><i class="fa-solid fa-spinner fa-spin"></i><p>Mencari Musik, Buku, Film &amp; fitur NAYZXY...</p></div>`;

    const guide = findGuideAnswer(q);
    const [m, b, f] = await Promise.allSettled([searchMusic(q), searchBooks(q, "all"), searchFilms(q, "all")]);
    results.innerHTML = "";

    if (guide) {
      const card = document.createElement("div");
      card.className = "card mb-2";
      card.innerHTML = `
        <div class="status-badge ${guide.found ? "ok" : "warn"} mb-1">
          <i class="fa-solid fa-compass"></i> ${guide.found ? "Panduan Fitur NAYZXY" : "Asisten NAYZXY"}
        </div>
        <p style="margin:6px 0 12px;font-size:0.88rem;line-height:1.5;">${escapeHTML(guide.answer)}</p>
        <a href="${guide.href}" class="btn-primary">${escapeHTML(guide.label)} <i class="fa-solid fa-arrow-right"></i></a>
      `;
      results.appendChild(card);
    }

    const mi = m.status === "fulfilled" ? m.value.items : [];
    const bi = b.status === "fulfilled" ? b.value.items : [];
    const fi = f.status === "fulfilled" ? f.value.items : [];
    if (!mi.length && !bi.length && !fi.length && !guide) {
      results.innerHTML = `<div class="state-box"><i class="fa-solid fa-magnifying-glass"></i><p>Tidak ditemukan hasil untuk "${escapeHTML(q)}". Coba tanya letak fitur NAYZXY seperti "ganti logo", "tema", "game", atau "dukung".</p></div>`;
      return;
    }
    renderGroup(results, "Musik", mi, "music", "player.html");
    renderGroup(results, "Buku", bi, "book", "book-detail.html");
    renderGroup(results, "Film & Anime", fi, "film", "film-detail.html");
  };

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    runSearch(input.value);
  });
  renderHist();
}
