import { startStreakTracker } from "./streak.js";
/* ============================================================
   NAYZXY — Music Player (3 Mode: Cover / Lyrics / Video)
   Lyrics Mode: HANYA menampilkan teks lirik (tanpa cover/judul/artis).
   ============================================================ */

import { bootstrapPage, loadTempItem } from "./app.js";
import { DEMO_TRACKS, getMusicLyrics } from "./music-api.js";
import { escapeHTML } from "./api-core.js";
import { pushHistory, toggleFavorite, isFavorite } from "./storage.js";
import { registerMediaSession } from "./navigation.js";
import { showToast } from "./notifications.js";

export async function initMusicPlayerPage() {
  await bootstrapPage("music");
  startStreakTracker("music");
  const track = loadTempItem("music") || DEMO_TRACKS[0];
  pushHistory("music", track);

  registerMediaSession({
    title: track.title,
    artist: track.artist,
    album: track.album,
    artwork: track.cover
  });

  const coverStage = document.getElementById("stage-cover");
  const lyricsStage = document.getElementById("stage-lyrics");
  const videoStage = document.getElementById("stage-video");
  const metaBox = document.getElementById("player-meta");
  const coverImg = document.getElementById("player-cover-img");
  const titleEl = document.getElementById("player-title");
  const artistEl = document.getElementById("player-artist");
  const lyricsContainer = document.getElementById("lyrics-lines");
  const videoWrap = document.getElementById("video-embed-box");
  const btnPlay = document.getElementById("ctrl-play");
  const btnFav = document.getElementById("ctrl-fav");
  const progress = document.getElementById("player-progress");
  const curTime = document.getElementById("time-cur");

  if (coverImg) coverImg.src = track.cover || "nayzxy-blue.png";
  if (titleEl) titleEl.textContent = track.title;
  if (artistEl) artistEl.textContent = track.artist;

  const updateFavBtn = () => {
    if (!btnFav) return;
    const fav = isFavorite("music", track.id);
    btnFav.innerHTML = `<i class="fa-${fav ? "solid" : "regular"} fa-heart"></i>`;
  };
  updateFavBtn();
  btnFav?.addEventListener("click", () => {
    const added = toggleFavorite("music", track);
    updateFavBtn();
    showToast(added ? "Masuk Favorit" : "Dihapus dari Favorit");
  });

  // Load lyrics
  const lyr = await getMusicLyrics(track.videoId || track.id);
  const lines = lyr.lines.length ? lyr.lines : [{ t: 0, text: "Lirik belum tersedia untuk lagu ini." }];
  if (lyricsContainer) {
    lyricsContainer.innerHTML = lines
      .map((l, i) => `<div class="lyric-line ${i === 0 ? "active" : ""}" data-t="${l.t}">${escapeHTML(l.text)}</div>`)
      .join("");
  }

  // Video embed (only when official videoId exists)
  if (videoWrap) {
    if (track.videoId && !track.videoId.startsWith("demo-")) {
      videoWrap.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(track.videoId)}?rel=0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    } else {
      videoWrap.innerHTML = `<div class="state-box" style="height:100%;display:flex;flex-direction:column;justify-content:center;border:none;border-radius:0;"><i class="fa-solid fa-video-slash"></i><p>Mode Video aktif saat server ytmusicapi menyediakan videoId resmi.</p></div>`;
    }
  }

  // Simulated playback timer (or real Audio element if audioUrl exists)
  let playing = false;
  let sec = 0;
  let timer = null;
  const maxSec = 208;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  const syncLyrics = () => {
    const nodes = [...document.querySelectorAll(".lyric-line")];
    let activeIdx = 0;
    nodes.forEach((n, i) => {
      if (Number(n.dataset.t) <= sec) activeIdx = i;
    });
    nodes.forEach((n, i) => n.classList.toggle("active", i === activeIdx));
  };

  const togglePlay = () => {
    playing = !playing;
    if (btnPlay) btnPlay.innerHTML = `<i class="fa-solid fa-${playing ? "pause" : "play"}"></i>`;
    if (playing) {
      timer = setInterval(() => {
        sec = (sec + 1) % maxSec;
        if (progress) progress.value = String(Math.round((sec / maxSec) * 100));
        if (curTime) curTime.textContent = fmt(sec);
        syncLyrics();
      }, 1000);
    } else {
      clearInterval(timer);
    }
  };
  btnPlay?.addEventListener("click", togglePlay);
  progress?.addEventListener("input", () => {
    sec = Math.round((Number(progress.value) / 100) * maxSec);
    if (curTime) curTime.textContent = fmt(sec);
    syncLyrics();
  });

  // 3 Mode Switcher (doesn't stop playback!)
  document.querySelectorAll(".mode-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      document.querySelectorAll(".mode-tab").forEach((b) => b.classList.toggle("active", b === btn));
      coverStage?.classList.toggle("hidden", mode !== "cover");
      metaBox?.classList.toggle("hidden", mode === "lyrics"); // Strict: hide title/artist in Lyrics Mode
      lyricsStage?.classList.toggle("hidden", mode !== "lyrics");
      videoStage?.classList.toggle("hidden", mode !== "video");
    });
  });
}
