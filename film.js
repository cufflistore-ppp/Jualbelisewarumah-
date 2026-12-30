/* ============================================================
   NAYZXY — Films Page Module (film.js)
   ============================================================ */

import { bootstrapPage, saveTempItem } from "./app.js";
import { getFilmsFeed, searchFilms } from "./films-api.js";
import { escapeHTML } from "./api-core.js";

export async function initFilmsPage() {
  await bootstrapPage("film");
  const grid = document.getElementById("film-grid");
  const statusEl = document.getElementById("film-status");
  const chips = document.querySelectorAll("[data-film-source]");
  const form = document.getElementById("film-search-form");

  let activeSource = "anilist";

  const render = (items, source) => {
    if (statusEl) {
      statusEl.innerHTML = `<span class="status-badge ok"><i class="fa-solid fa-film"></i> Sumber: ${escapeHTML(source)}</span>`;
    }
    if (!grid) return;
    if (!items.length) {
      grid.innerHTML = `<div class="state-box" style="grid-column:1/-1;"><i class="fa-solid fa-film"></i><p>Tidak ada film ditemukan.</p></div>`;
      return;
    }
    grid.innerHTML = "";
    items.forEach((f) => {
      const card = document.createElement("div");
      card.className = "media-card";
      card.innerHTML = `
        <div class="media-thumb poster">
          <img src="${escapeHTML(f.cover || "nayzxy-red.png")}" alt="" loading="lazy" onerror="this.src='nayzxy-red.png'">
          <span class="thumb-badge">${escapeHTML(f.rating ? `<i class="fa-solid fa-star"></i> ${f.rating}` : f.source)}</span>
        </div>
        <div class="media-title">${escapeHTML(f.title)}</div>
        <div class="media-sub">${escapeHTML([f.year, f.genre].filter(Boolean).join(" • "))}</div>
      `;
      card.addEventListener("click", () => {
        saveTempItem("film", f);
        window.location.href = "film-detail.html";
      });
      grid.appendChild(card);
    });
  };

  const load = async (src) => {
    activeSource = src;
    if (grid) grid.innerHTML = `<div class="skeleton" style="height:180px;"></div><div class="skeleton" style="height:180px;"></div>`;
    const res = await getFilmsFeed(src);
    render(res.items, res.source);
  };

  chips.forEach((c) => {
    c.addEventListener("click", () => {
      chips.forEach((x) => x.classList.toggle("active", x === c));
      load(c.dataset.filmSource);
    });
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = form.querySelector("input").value.trim();
    if (!q) return;
    const res = await searchFilms(q, activeSource);
    render(res.items, res.source);
  });

  await load("anilist");
}
