import { renderStreakWidget } from "./streak.js";
/* ============================================================
   NAYZXY — App Bootstrap & Home Renderer (app.js)
   ============================================================ */

import { initFirebase, onUserChange } from "./firebase.js";
import { bootTheme } from "./themes.js";
import { renderBottomNav } from "./navigation.js";
import { initOfflineWatcher, showToast } from "./notifications.js";
import { escapeHTML } from "./api-core.js";
import { getMusicHome } from "./music-api.js";
import { getBooksFeed } from "./books-api.js";
import { getFilmsFeed } from "./films-api.js";

export async function bootstrapPage(activeNav = "home") {
  initOfflineWatcher();
  renderBottomNav(activeNav);
  await bootTheme();
  initFirebase().then(() => {
    onUserChange(() => { bootTheme(); });
  });
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}

export function saveTempItem(key, item) {
  try { sessionStorage.setItem(`nayzxy_item_${key}`, JSON.stringify(item)); } catch (_) {}
}

export function loadTempItem(key) {
  try {
    const raw = sessionStorage.getItem(`nayzxy_item_${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function renderCard(item, type, onClickUrl) {
  const isPoster = type === "film" || type === "book";
  const badge = item.isDemo || item.source === "demo"
    ? `<span class="thumb-badge demo">DEMO</span>`
    : `<span class="thumb-badge">${escapeHTML(item.source || type)}</span>`;
  const cover = item.cover || "nayzxy-blue.png";

  const el = document.createElement("div");
  el.className = "media-card";
  el.innerHTML = `
    <div class="media-thumb ${isPoster ? "poster" : ""}">
      <img src="${escapeHTML(cover)}" alt="${escapeHTML(item.title)}" loading="lazy" onerror="this.src='nayzxy-blue.png'">
      ${badge}
      <div class="thumb-overlay">
        <span style="font-size:0.66rem;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          ${escapeHTML(item.year || item.duration || "")}
        </span>
        <span class="thumb-play"><i class="fa-solid ${type === "book" ? "fa-book-open" : "fa-play"}"></i></span>
      </div>
    </div>
    <div class="media-title">${escapeHTML(item.title)}</div>
    <div class="media-sub">${escapeHTML(item.artist || item.author || item.genre || "")}</div>
  `;
  el.addEventListener("click", () => {
    saveTempItem(type, item);
    window.location.href = onClickUrl;
  });
  return el;
}

export async function initHomePage() {
  await bootstrapPage("home");
  renderStreakWidget("home-streak");

  const musicBox = document.getElementById("home-music");
  const filmBox = document.getElementById("home-films");
  const bookBox = document.getElementById("home-books");
  const bellBtn = document.getElementById("btn-bell");

  if (bellBtn) {
    bellBtn.addEventListener("click", () => {
      showToast("Login tidak wajib! Semua fitur langsung bisa dipakai.");
    });
  }

  const [musicRes, filmRes, bookRes] = await Promise.allSettled([
    getMusicHome(),
    getFilmsFeed("anilist"),
    getBooksFeed("gutendex")
  ]);

  if (musicBox) {
    musicBox.innerHTML = "";
    const list = musicRes.status === "fulfilled" ? musicRes.value.items : [];
    list.slice(0, 8).forEach((m) => musicBox.appendChild(renderCard(m, "music", "player.html")));
  }

  if (filmBox) {
    filmBox.innerHTML = "";
    const list = filmRes.status === "fulfilled" ? filmRes.value.items : [];
    list.slice(0, 8).forEach((f) => filmBox.appendChild(renderCard(f, "film", "film-detail.html")));
  }

  if (bookBox) {
    bookBox.innerHTML = "";
    const list = bookRes.status === "fulfilled" ? bookRes.value.items : [];
    list.slice(0, 8).forEach((b) => bookBox.appendChild(renderCard(b, "book", "book-detail.html")));
  }
}
