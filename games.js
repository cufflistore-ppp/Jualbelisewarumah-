import { getCurrentUser, getDbInstance, getFirebaseModules, initFirebase } from "./firebase.js";
/* ============================================================
   NAYZXY — Interactive Games Hub (games.js)
   - Musik: Lanjutin Lagu (Suara/Nyanyi), Lanjutin Lagu (Tulis), Tebak Artis
   - Buku : Lanjutan / Tebak Penulis & Kutipan
   - Film : Tebak Film dari Sinopsis / Quote / Tahun
   ============================================================ */

import { bootstrapPage } from "./app.js";
import { showToast } from "./notifications.js";
import { readLocal, writeLocal } from "./storage.js";

const MUSIC_LYRICS_Q = [
  { title: "Die With A Smile", artist: "Lady Gaga & Bruno Mars", prompt: "If the world was ending, I'd wanna be next...", answer: "to you" },
  { title: "Birds of a Feather", artist: "Billie Eilish", prompt: "Birds of a feather, we should stick...", answer: "together" },
  { title: "APT.", artist: "ROSE & Bruno Mars", prompt: "Don't you want me like I want you...", answer: "baby" },
  { title: "Beautiful Things", artist: "Benson Boone", prompt: "Please stay, I want you, I need you...", answer: "oh God" },
  { title: "Midnight Aurora", artist: "NAYZXY Studio", prompt: "Di bawah langit aurora yang...", answer: "tenang" },
  { title: "Nina", artist: ".Feast", prompt: "Tumbuh lebih baik, cari panggilan...", answer: "mu" }
];

const MUSIC_ARTIST_Q = [
  { clue: "Lagu populer berjudul 'Die With A Smile' (2024)", options: ["Lady Gaga & Bruno Mars", "Billie Eilish", "The Weeknd", "SZA"], answer: "Lady Gaga & Bruno Mars" },
  { clue: "Lagu 'Birds of a Feather' dinyanyikan oleh siapa?", options: ["Olivia Rodrigo", "Billie Eilish", "Dua Lipa", "Ariana Grande"], answer: "Billie Eilish" },
  { clue: "Penyanyi lagu 'Nina' dari Indonesia adalah...", options: ["Hindia", ".Feast", "Tulus", "Nadin Amizah"], answer: ".Feast" },
  { clue: "Lagu 'APT.' dibawakan oleh ROSE bersama...", options: ["Justin Bieber", "Bruno Mars", "Charlie Puth", "Ed Sheeran"], answer: "Bruno Mars" }
];

const BOOK_Q = [
  { clue: "Lanjutkan judul novel Indonesia terkenal: 'Laut ...'", answer: "Bercerita", options: ["Bercerita", "Biru", "Malam", "Sunyi"] },
  { clue: "Siapa penulis novel 'Dilan 1990'?", answer: "Pidi Baiq", options: ["Tere Liye", "Pidi Baiq", "Andrea Hirata", "Dee Lestari"] },
  { clue: "Lanjutkan judul buku pengembangan diri: 'Atomic ...'", answer: "Habits", options: ["Rules", "Habits", "Mind", "Focus"] },
  { clue: "Novel 'Laskar Pelangi' ditulis oleh...", answer: "Andrea Hirata", options: ["Pramoedya", "Andrea Hirata", "Eka Kurniawan", "Leila Chudori"] }
];

const FILM_Q = [
  { clue: "Film fiksi ilmiah tentang perjalanan antariksa melewati wormhole untuk mencari planet baru (2014)", answer: "Interstellar", options: ["Gravity", "Interstellar", "Arrival", "The Martian"] },
  { clue: "Anime tentang Tanjiro yang membasmi iblis untuk menyelamatkan adiknya Nezuko", answer: "Demon Slayer", options: ["Jujutsu Kaisen", "Demon Slayer", "Attack on Titan", "Bleach"] },
  { clue: "Film puncak Infinity Saga dari Marvel Studios (2019)", answer: "Avengers: Endgame", options: ["Avengers: Infinity War", "Avengers: Endgame", "Iron Man", "No Way Home"] },
  { clue: "Lanjutkan judul film: 'Spirited ...'", answer: "Away", options: ["Home", "Away", "World", "Dream"] }
];

function normalize(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
}

function isSimilar(input, target) {
  const a = normalize(input);
  const b = normalize(target);
  if (!a) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const words = b.split(/\s+/).filter(Boolean);
  const matched = words.filter((w) => a.includes(w)).length;
  return matched >= Math.max(1, Math.ceil(words.length * 0.6));
}

export async function initGamesPage() {
  await bootstrapPage("home");
  const scoreBadge = document.getElementById("game-score-badge");
  const modeBar = document.getElementById("game-mode-bar");
  const stage = document.getElementById("game-stage");
  const catBtns = document.querySelectorAll("[data-game-cat]");

  let score = readLocal("game_score", 0);
  let activeCat = "music";
  let activeMode = "voice";
  let qIdx = 0;

  const addScore = (pts) => {
    score += pts;
    writeLocal("game_score", score);
    if (scoreBadge) scoreBadge.innerHTML = `<i class="fa-solid fa-trophy"></i> Skor: ${score}`;
    const u = getCurrentUser();
    if (u && pts > 0) {
      initFirebase().then(() => {
        const mods = getFirebaseModules(); const db = getDbInstance();
        if (mods && db) mods.set(mods.ref(db, `public/leaderboard/games/${u.uid}`), { name: u.displayName || (u.email ? u.email.split("@")[0] : "Pengguna"), score, updatedAt: Date.now() });
      }).catch(() => {});
    }
  };
  addScore(0);

  const modesByCat = {
    music: [
      { id: "voice", label: "Lanjutin Lagu (Suara)" },
      { id: "type", label: "Lanjutin Lagu (Tulis)" },
      { id: "artist", label: "Tebak Artis" }
    ],
    book: [
      { id: "quiz", label: "Tebak & Lanjutan Buku" },
      { id: "type", label: "Lanjutin Judul (Tulis)" }
    ],
    film: [
      { id: "quiz", label: "Tebak Film & Anime" },
      { id: "type", label: "Ketik Judul Film" }
    ]
  };

  function renderModes() {
    const list = modesByCat[activeCat];
    if (!list.some((m) => m.id === activeMode)) activeMode = list[0].id;
    modeBar.innerHTML = list.map((m) => `<button class="chip ${m.id === activeMode ? "active" : ""}" data-mode="${m.id}">${m.label}</button>`).join("");
    modeBar.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeMode = btn.dataset.mode;
        qIdx = 0;
        renderModes();
        renderStage();
      });
    });
  }

  function renderVoiceLyric() {
    const q = MUSIC_LYRICS_Q[qIdx % MUSIC_LYRICS_Q.length];
    stage.innerHTML = `
      <span class="status-badge"><i class="fa-solid fa-microphone"></i> Lanjutin Lagu (Suara / Nyanyi)</span>
      <h2 style="margin:12px 0 4px;">${q.title}</h2>
      <p class="muted" style="margin:0 0 12px;">${q.artist}</p>
      <div class="card mb-2" style="text-align:center;font-size:1.08rem;font-weight:700;">
        “${q.prompt} _____”
      </div>
      <div id="voice-result" class="muted mb-2" style="text-align:center;font-size:0.86rem;">Tekan tombol mic lalu nyanyikan / ucapkan lanjutannya.</div>
      <div class="flex-row" style="justify-content:center;">
        <button id="btn-mic" class="btn-primary"><i class="fa-solid fa-microphone"></i> Mulai Nyanyi / Bicara</button>
        <button id="btn-reveal" class="btn-ghost">Lihat Jawaban</button>
        <button id="btn-next-q" class="btn-ghost">Soal Berikutnya</button>
      </div>
    `;
    const resEl = document.getElementById("voice-result");
    document.getElementById("btn-mic").addEventListener("click", () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        resEl.innerHTML = `Browser ini belum mendukung deteksi suara. Coba mode <strong>Lanjutin Lagu (Tulis)</strong> ya!`;
        return;
      }
      const rec = new SR();
      rec.lang = "id-ID";
      rec.interimResults = false;
      resEl.textContent = "Mendengarkan... silakan lanjutkan liriknya!";
      rec.onresult = (ev) => {
        const heard = ev.results?.[0]?.[0]?.transcript || "";
        const ok = isSimilar(heard, q.answer);
        if (ok) {
          addScore(15);
          resEl.innerHTML = `<span class="status-badge ok">BENAR! +15 poin</span><br>Kamu nyanyi: "${heard}" (Jawaban: <b>${q.answer}</b>)`;
          showToast("Nyanyianmu tepat! +15 poin");
        } else {
          resEl.innerHTML = `<span class="status-badge err">Kurang pas</span><br>Terdeteksi: "${heard}" • Jawaban benar: <b>${q.answer}</b>`;
        }
      };
      rec.onerror = () => {
        resEl.textContent = "Izin mikrofon ditolak atau tidak ada suara terdeteksi.";
      };
      rec.start();
    });
    document.getElementById("btn-reveal").addEventListener("click", () => {
      resEl.innerHTML = `Jawaban lanjutan: <strong>${q.answer}</strong>`;
    });
    document.getElementById("btn-next-q").addEventListener("click", () => { qIdx++; renderStage(); });
  }

  function renderTypeGame(pool, label, fieldPrompt, fieldAnswer, subInfo) {
    const q = pool[qIdx % pool.length];
    stage.innerHTML = `
      <span class="status-badge"><i class="fa-solid fa-keyboard"></i> ${label}</span>
      <h2 style="margin:12px 0 6px;">${subInfo(q)}</h2>
      <div class="card mb-2" style="text-align:center;font-size:1.05rem;font-weight:700;">${fieldPrompt(q)}</div>
      <form id="type-form" class="flex-row mb-1">
        <input id="type-input" class="input-box" style="flex:1;" placeholder="Ketik jawabanmu di sini..." autocomplete="off">
        <button type="submit" class="btn-primary">Cek</button>
      </form>
      <div id="type-feedback" class="mb-2" style="font-size:0.86rem;"></div>
      <button id="btn-next-q" class="btn-ghost" style="width:100%;">Soal Berikutnya</button>
    `;
    document.getElementById("type-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = document.getElementById("type-input").value;
      const ans = fieldAnswer(q);
      const fb = document.getElementById("type-feedback");
      if (isSimilar(val, ans)) {
        addScore(10);
        fb.innerHTML = `<span class="status-badge ok">BENAR! +10 poin</span> Jawaban: <b>${ans}</b>`;
        showToast("Benar! +10 poin");
      } else {
        fb.innerHTML = `<span class="status-badge err">Belum tepat</span> Jawaban benar: <b>${ans}</b>`;
      }
    });
    document.getElementById("btn-next-q").addEventListener("click", () => { qIdx++; renderStage(); });
  }

  function renderQuizGame(pool, label) {
    const q = pool[qIdx % pool.length];
    stage.innerHTML = `
      <span class="status-badge"><i class="fa-solid fa-circle-question"></i> ${label}</span>
      <h2 style="margin:14px 0 14px;font-size:1.12rem;line-height:1.45;">${q.clue}</h2>
      <div class="list-stack mb-2">
        ${q.options.map((opt) => `<button class="list-row quiz-opt" data-opt="${opt}" style="width:100%;text-align:left;font-weight:600;">${opt}</button>`).join("")}
      </div>
      <div id="quiz-feedback" class="mb-2"></div>
      <button id="btn-next-q" class="btn-ghost" style="width:100%;">Soal Berikutnya</button>
    `;
    let answered = false;
    stage.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        const ok = btn.dataset.opt === q.answer;
        const fb = document.getElementById("quiz-feedback");
        if (ok) {
          addScore(10);
          fb.innerHTML = `<span class="status-badge ok">BENAR! +10 poin</span>`;
          btn.style.borderColor = "#4ade80";
          showToast("Jawaban tepat! +10 poin");
        } else {
          fb.innerHTML = `<span class="status-badge err">Salah</span> Jawaban benar: <b>${q.answer}</b>`;
          btn.style.borderColor = "#ff6b7a";
        }
      });
    });
    document.getElementById("btn-next-q").addEventListener("click", () => { qIdx++; renderStage(); });
  }

  function renderStage() {
    if (activeCat === "music") {
      if (activeMode === "voice") return renderVoiceLyric();
      if (activeMode === "type") return renderTypeGame(MUSIC_LYRICS_Q, "Lanjutin Lagu (Tulis)", (q) => `“${q.prompt} _____”`, (q) => q.answer, (q) => `${q.title} — ${q.artist}`);
      return renderQuizGame(MUSIC_ARTIST_Q, "Tebak Artis");
    }
    if (activeCat === "book") {
      if (activeMode === "type") return renderTypeGame(BOOK_Q, "Lanjutin Judul Buku", (q) => q.clue, (q) => q.answer, () => "Tantangan Buku");
      return renderQuizGame(BOOK_Q, "Game Buku & Novel");
    }
    if (activeMode === "type") return renderTypeGame(FILM_Q, "Ketik Judul Film", (q) => q.clue, (q) => q.answer, () => "Tantangan Film & Anime");
    return renderQuizGame(FILM_Q, "Game Film & Anime");
  }

  catBtns.forEach((b) => {
    b.addEventListener("click", () => {
      activeCat = b.dataset.gameCat;
      qIdx = 0;
      catBtns.forEach((x) => x.classList.toggle("active", x === b));
      renderModes();
      renderStage();
    });
  });

  renderModes();
  renderStage();
}
