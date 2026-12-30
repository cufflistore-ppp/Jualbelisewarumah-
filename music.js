/* ============================================================
   NAYZXY — Music Page Module (music.js)
   ============================================================ */

import { bootstrapPage, saveTempItem } from "./app.js";
import { getMusicHome, searchMusic } from "./music-api.js";
import { escapeHTML } from "./api-core.js";
import { toggleFavorite, isFavorite } from "./storage.js";
import { showToast } from "./notifications.js";

function renderTrackRow(track) {
  const fav = isFavorite("music", track.id);
  const row = document.createElement("div");
  row.className = "list-row";
  row.innerHTML = `
    <div class="list-thumb">
      <img src="${escapeHTML(track.cover || "nayzxy-blue.png")}" alt="" loading="lazy">
    </div>
    <div class="list-meta">
      <div class="title">${escapeHTML(track.title)}</div>
      <div class="sub">${escapeHTML(track.artist)}${track.isDemo ? " • DEMO" : ""}</div>
    </div>
    <div class="list-actions">
      <button class="row-action-btn fav ${fav ? "active" : ""}" aria-label="Favorit">
        <i class="fa-${fav ? "solid" : "regular"} fa-heart"></i>
      </button>
      <button class="row-action-btn more" aria-label="Putar">
        <i class="fa-solid fa-ellipsis"></i>
      </button>
    </div>
  `;
  row.querySelector(".fav").addEventListener("click", (e) => {
    e.stopPropagation();
    const added = toggleFavorite("music", track);
    e.currentTarget.classList.toggle("active", added);
    e.currentTarget.innerHTML = `<i class="fa-${added ? "solid" : "regular"} fa-heart"></i>`;
    showToast(added ? "Ditambahkan ke Lagu Favorit" : "Dihapus dari Favorit");
  });
  row.addEventListener("click", () => {
    saveTempItem("music", track);
    window.location.href = "player.html";
  });
  return row;
}

export async function initMusicPage() {
  await bootstrapPage("music");
  const statusEl = document.getElementById("music-status");
  const mixBox = document.getElementById("music-mix");
  const listBox = document.getElementById("music-list");
  const form = document.getElementById("music-search-form");

  const renderAll = (items, source, msg) => {
    if (statusEl) {
      statusEl.innerHTML = source === "ytmusicapi"
        ? `<span class="status-badge ok"><i class="fa-solid fa-circle-check"></i> Live: ytmusicapi</span>`
        : `<span class="status-badge warn"><i class="fa-solid fa-flask"></i> Mode Demo — ${escapeHTML(msg || "Server belum disambungkan")}</span>`;
    }
    if (mixBox) {
      mixBox.innerHTML = "";
      items.slice(0, 6).forEach((t) => {
        const card = document.createElement("div");
        card.className = "media-card";
        card.innerHTML = `
          <div class="media-thumb">
            <img src="${escapeHTML(t.cover || "nayzxy-blue.png")}" alt="" loading="lazy">
            ${t.isDemo ? `<span class="thumb-badge demo">DEMO</span>` : ""}
          </div>
          <div class="media-title">${escapeHTML(t.title)}</div>
          <div class="media-sub">${escapeHTML(t.artist)}</div>
        `;
        card.addEventListener("click", () => {
          saveTempItem("music", t);
          window.location.href = "player.html";
        });
        mixBox.appendChild(card);
      });
    }
    if (listBox) {
      listBox.innerHTML = "";
      items.forEach((t) => listBox.appendChild(renderTrackRow(t)));
    }
  };

  const home = await getMusicHome();
  renderAll(home.items, home.source, home.message);

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = form.querySelector("input").value.trim();
      if (!q) return;
      const res = await searchMusic(q);
      renderAll(res.items, res.source, res.message);
    });
  }
}
