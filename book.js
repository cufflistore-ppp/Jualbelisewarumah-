/* ============================================================
   NAYZXY — Books Page Module (book.js)
   ============================================================ */

import { bootstrapPage, saveTempItem } from "./app.js";
import { getBooksFeed, searchBooks } from "./books-api.js";
import { escapeHTML } from "./api-core.js";

export async function initBooksPage() {
  await bootstrapPage("book");
  const grid = document.getElementById("book-grid");
  const statusEl = document.getElementById("book-status");
  const chips = document.querySelectorAll("[data-book-source]");
  const form = document.getElementById("book-search-form");

  let activeSource = "gutendex";

  const render = (items, source) => {
    if (statusEl) {
      statusEl.innerHTML = `<span class="status-badge ok"><i class="fa-solid fa-book"></i> Sumber: ${escapeHTML(source)}</span>`;
    }
    if (!grid) return;
    if (!items.length) {
      grid.innerHTML = `<div class="state-box" style="grid-column:1/-1;"><i class="fa-solid fa-book-open"></i><p>Tidak ada buku ditemukan.</p></div>`;
      return;
    }
    grid.innerHTML = "";
    items.forEach((b) => {
      const card = document.createElement("div");
      card.className = "media-card";
      card.innerHTML = `
        <div class="media-thumb poster">
          <img src="${escapeHTML(b.cover || "nayzxy-champagne.png")}" alt="" loading="lazy" onerror="this.src='nayzxy-champagne.png'">
          <span class="thumb-badge">${escapeHTML(b.source)}</span>
        </div>
        <div class="media-title">${escapeHTML(b.title)}</div>
        <div class="media-sub">${escapeHTML(b.author || "")}</div>
      `;
      card.addEventListener("click", () => {
        saveTempItem("book", b);
        window.location.href = "book-detail.html";
      });
      grid.appendChild(card);
    });
  };

  const load = async (src) => {
    activeSource = src;
    if (grid) grid.innerHTML = `<div class="skeleton" style="height:180px;"></div><div class="skeleton" style="height:180px;"></div>`;
    const res = await getBooksFeed(src);
    render(res.items, res.source);
  };

  chips.forEach((c) => {
    c.addEventListener("click", () => {
      chips.forEach((x) => x.classList.toggle("active", x === c));
      load(c.dataset.bookSource);
    });
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = form.querySelector("input").value.trim();
    if (!q) return;
    const res = await searchBooks(q, activeSource);
    render(res.items, res.source);
  });

  await load("gutendex");
}
