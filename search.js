/* ============================================================
   NAYZXY — Tanya NAYZXY & Pencarian Pintar (search.js)
   - Gaya obrolan + grid cepat COBA TANYA
   - Menjawab letak semua fitur NAYZXY + tombol langsung
   - Mencari Musik, Buku, dan Film & Anime secara real-time
   ============================================================ */

import { bootstrapPage, saveTempItem } from "./app.js";
import { searchMusic } from "./music-api.js";
import { searchBooks } from "./books-api.js";
import { searchFilms } from "./films-api.js";
import { escapeHTML } from "./api-core.js";
import { pushHistory } from "./storage.js";

const NAYZXY_GUIDE = [
  { keys: ["dynamic island", "kapsul", "widget"], answer: "Pengaturan Dynamic Island dan pratinjau widget layar utama ada di Akun > ikon Gerigi > Dynamic Island dan widget.", label: "Buka Dynamic Island", href: "dynamic-island.html" },
  { keys: ["lirik", "layar kunci", "duet", "chat"], answer: "Pengaturan gaya lirik (Baris/Chat, Duet, ukuran teks, dan Lirik di layar kunci) ada di Akun > Gerigi > Lirik.", label: "Buka Pengaturan Lirik", href: "lyrics-settings.html" },
  { keys: ["pemutaran", "kualitas", "equalizer", "eq", "timer", "tidur", "crossfade", "dac", "hi-fi"], answer: "Pengaturan Kualitas audio, Equalizer, Crossfade, DAC USB, dan Jam tidur ada di Akun > Gerigi > Pemutaran.", label: "Buka Pemutaran", href: "playback-settings.html" },
  { keys: ["performa", "fps", "lag", "berat", "tes ponsel", "refresh rate"], answer: "Pengaturan mode performa, meter 9 efek, dan Tes ponsel (FPS) ada di Akun > Gerigi > Performa.", label: "Buka Performa", href: "performance.html" },
  { keys: ["umum", "bahasa", "eksplisit", "rilis baru"], answer: "Pengaturan Bahasa, lagu eksplisit, tampilan video, kabar rilis, dan posisi playlist ada di Akun > Gerigi > Umum.", label: "Buka Umum", href: "general-settings.html" },
  { keys: ["statistik", "stats", "paling sering", "menit"], answer: "Statistik waktu dengar/baca/tonton dan Top 3 paling sering ada di Akun > Statistik.", label: "Buka Statistik", href: "stats.html" },
  { keys: ["kilas balik", "recap", "cerita", "momen"], answer: "Kilas Balik bulanan, kuartalan, dan tahunan lengkap dengan Putar ceritanya ada di Akun > Kilas Balik.", label: "Buka Kilas Balik", href: "recap.html" },
  { keys: ["leaderboard", "peringkat", "skor", "streak", "podium"], answer: "Leaderboard game dan streak harian (3 x 8 menit) ada di Akun > Leaderboard.", label: "Buka Leaderboard", href: "leaderboard.html" },
  { keys: ["logo", "ganti logo", "icon", "ikon"], answer: "Pilihan 8 varian logo bawaan NAYZXY ada di Akun > ikon Gerigi > Pilih Logo NAYZXY.", label: "Buka Pengaturan Logo", href: "settings.html" },
  { keys: ["tema", "theme", "background", "wallpaper", "liquid glass", "gelap", "dark", "brutalism"], answer: "Semua 13 tema tampilan dan upload background foto/GIF/video khusus layar belakang ada di Akun > ikon Gerigi > Tema Tampilan.", label: "Atur Tema", href: "settings.html" },
  { keys: ["poster", "creator", "buat poster", "edit poster"], answer: "Poster Creator 3 mode (Musik, Buku, Film) dengan 9 layout & branding wajib NAYZXY ada di Akun > Poster.", label: "Buka Poster Creator", href: "poster-editor.html" },
  { keys: ["game", "kuis", "quiz", "lanjutin lagu", "tebak artis", "tebak film", "nyanyi", "main"], answer: "Semua mini-game Musik, Buku, dan Film ada di halaman Game!", label: "Mainkan Game", href: "games.html" },
  { keys: ["suka", "favorit", "like", "playlist"], answer: "Kamu bisa menandai lagu favorit lewat tombol hati di pemutar musik dan mengelola playlist di menu Musik.", label: "Buka Musik", href: "music.html" },
  { keys: ["baca", "reader", "novel", "komik", "manga", "buku"], answer: "Katalog buku & komik lengkap dengan Digital Reader ada di menu Buku.", label: "Buka Buku", href: "book.html" },
  { keys: ["film", "anime", "nonton", "drama", "tv", "streaming"], answer: "Katalog film, serial TV & anime ada di menu Film.", label: "Buka Film", href: "film.html" },
  { keys: ["info", "developer", "rafyan", "pembuat", "telegram", "tiktok", "whatsapp", "wa"], answer: "Info NAYZXY, profil RAFYAN.DEV (Pembuat NAYZXY), link Telegram, TikTok, dan WhatsApp ada di halaman Info NAYZXY.", label: "Buka Info NAYZXY", href: "info.html" },
  { keys: ["dukung", "donasi", "qris", "dana", "bayar", "support"], answer: "QRIS dukungan untuk RAFYAN.DEV (RafyanDev, Komputer) bisa langsung discan & diunduh di Info NAYZXY > Dukung.", label: "Buka QRIS Dukungan", href: "info.html" },
  { keys: ["lapor", "bug", "masalah", "error", "crash", "email", "raffli"], answer: "Laporan masalah (bisa lampirkan foto) terkirim ke raffliraffli649@gmail.com lewat Info NAYZXY > Laporkan masalah.", label: "Laporkan Masalah", href: "info.html" },
  { keys: ["login", "daftar", "akun", "logout", "firebase"], answer: "Login di NAYZXY bersifat opsional! Kalau ingin sinkronisasi cloud antar HP, buka Akun > Gerigi > Masuk (Opsional).", label: "Buka Pengaturan", href: "settings.html" }
];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

function findGuideAnswer(q) {
  const lower = q.toLowerCase();
  const isQuestion = /(dimana|di mana|gimana|bagaimana|cara|letak|lokasi|apa|siapa|kenapa|bisa|ada|info|help|bantuan|lapor|dukung|donasi|game|logo|tema|timer|lirik|dynamic|performa|equalizer|playlist|suka)/.test(lower);
  const hit = NAYZXY_GUIDE.find((g) => g.keys.some((k) => lower.includes(k)));
  if (hit) return { found: true, ...hit };
  if (isQuestion) {
    return {
      found: false,
      answer: "Pertanyaan itu di luar panduan fitur NAYZXY, tapi aku tetap carikan konten Musik, Buku, dan Film yang relevan di bawah. Untuk fitur aplikasi, coba tanya tentang Lirik, Pemutaran, Dynamic Island, Performa, Poster, Game, atau QRIS.",
      label: "Buka Info NAYZXY",
      href: "info.html"
    };
  }
  return null;
}

function addUserBubble(thread, text) {
  const div = document.createElement("div");
  div.className = "nx-msg user";
  div.textContent = text;
  thread.appendChild(div);
}

function addBotBubble(thread, guide) {
  const div = document.createElement("div");
  div.className = "nx-msg bot";
  div.innerHTML = `
    <div style="line-height:1.45;">${escapeHTML(guide.answer)}</div>
    <a href="${guide.href}" class="nx-msg-cta">${escapeHTML(guide.label)} <i class="fa-solid fa-arrow-right"></i></a>
  `;
  thread.appendChild(div);
}

function renderGroup(thread, title, items, type, href) {
  if (!items.length) return;
  const sec = document.createElement("div");
  sec.className = "nx-ask-group";
  sec.innerHTML = `<div class="nx-set-label">${escapeHTML(title)} (${items.length})</div><div class="list-stack"></div>`;
  const stack = sec.querySelector(".list-stack");
  items.slice(0, 6).forEach((it) => {
    const row = document.createElement("div");
    row.className = "list-row";
    row.innerHTML = `
      <div class="list-thumb"><img src="${escapeHTML(it.cover || "nayzxy-blue.png")}" alt=""></div>
      <div class="list-meta">
        <div class="title">${escapeHTML(it.title)}</div>
        <div class="sub">${escapeHTML(it.artist || it.author || it.genre || "")} &middot; ${escapeHTML(it.source || type)}</div>
      </div>
      <i class="fa-solid fa-chevron-right muted"></i>
    `;
    row.addEventListener("click", () => {
      saveTempItem(type, it);
      location.href = href;
    });
    stack.appendChild(row);
  });
  thread.appendChild(sec);
}

export async function initSearchPage() {
  await bootstrapPage("search");
  const greet = document.getElementById("ask-greeting");
  const hero = document.getElementById("ask-hero");
  const input = document.getElementById("search-input");
  const sendBtn = document.getElementById("btn-ask-send");
  const resetBtn = document.getElementById("btn-ask-reset");
  const thread = document.getElementById("search-results");

  if (greet) greet.textContent = `${getGreeting()}, Sobat NAYZXY.`;

  const runSearch = async (q) => {
    const query = q.trim();
    if (!query) return;
    hero?.classList.add("hidden");
    addUserBubble(thread, query);
    pushHistory("searchHistory", { title: query, query });

    const guide = findGuideAnswer(query);
    if (guide) addBotBubble(thread, guide);

    const loading = document.createElement("div");
    loading.className = "nx-msg bot";
    loading.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Mencari Musik, Buku &amp; Film...`;
    thread.appendChild(loading);
    thread.scrollTop = thread.scrollHeight;

    const [music, books, films] = await Promise.all([
      searchMusic(query).catch(() => []),
      searchBooks(query).catch(() => []),
      searchFilms(query).catch(() => [])
    ]);
    loading.remove();

    renderGroup(thread, "Musik", music, "music", "player.html");
    renderGroup(thread, "Buku & Komik", books, "book", "book-detail.html");
    renderGroup(thread, "Film & Anime", films, "film", "film-detail.html");

    if (!guide && !music.length && !books.length && !films.length) {
      const empty = document.createElement("div");
      empty.className = "nx-msg bot";
      empty.textContent = `Belum ketemu hasil untuk "${query}". Coba kata kunci lain atau tanyakan letak fitur NAYZXY.`;
      thread.appendChild(empty);
    }
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  };

  sendBtn?.addEventListener("click", () => {
    runSearch(input.value);
    input.value = "";
  });
  input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      runSearch(input.value);
      input.value = "";
    }
  });
  document.querySelectorAll("[data-ask]").forEach((btn) => {
    btn.addEventListener("click", () => runSearch(btn.dataset.ask));
  });
  resetBtn?.addEventListener("click", () => {
    thread.innerHTML = "";
    hero?.classList.remove("hidden");
  });
}
