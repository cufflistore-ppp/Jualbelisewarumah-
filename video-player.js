import { startStreakTracker } from "./streak.js";
/* ============================================================
   NAYZXY — Video Player Helper (video-player.js)
   Memutar hanya embed resmi/legal (Internet Archive / YouTube / Vimeo).
   ============================================================ */

import { bootstrapPage, loadTempItem } from "./app.js";
import { DEMO_FILMS } from "./films-api.js";
import { pushHistory } from "./storage.js";

export async function initWatchPage() {
  await bootstrapPage("film");
  startStreakTracker("film");
  const film = loadTempItem("film") || DEMO_FILMS[0];
  pushHistory("film", film);

  const titleEl = document.getElementById("watch-title");
  const wrap = document.getElementById("watch-embed");
  const metaEl = document.getElementById("watch-meta");

  if (titleEl) titleEl.textContent = film.title;
  if (metaEl) metaEl.textContent = film.synopsis || "";

  if (wrap) {
    if (film.embedUrl) {
      wrap.innerHTML = `<iframe src="${film.embedUrl}" allowfullscreen allow="autoplay; fullscreen"></iframe>`;
    } else if (film.watchUrl) {
      wrap.innerHTML = `<div class="state-box" style="height:100%;display:flex;flex-direction:column;justify-content:center;border:none;border-radius:0;padding:24px;"><i class="fa-solid fa-up-right-from-square"></i><p>Konten ini tidak menyediakan embed langsung. Buka di penyedia resmi:</p><a class="btn-primary mt-2" href="${film.watchUrl}" target="_blank" rel="noopener">Buka Sumber Resmi</a></div>`;
    } else {
      wrap.innerHTML = `<div class="state-box" style="height:100%;display:flex;flex-direction:column;justify-content:center;border:none;border-radius:0;"><i class="fa-solid fa-film"></i><p>Pilih film dari Internet Archive untuk pemutar embed legal langsung di sini.</p></div>`;
    }
  }
}
