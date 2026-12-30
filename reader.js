import { startStreakTracker } from "./streak.js";
/* ============================================================
   NAYZXY — Digital Reader (reader.js)
   Desain mengikuti mockup Layar 3: kertas lembut transparan,
   kontrol A- / A+ / Terang / Gelap / Menu, dan slider halaman.
   ============================================================ */

import { bootstrapPage, loadTempItem } from "./app.js";
import { DEMO_BOOKS } from "./books-api.js";
import { escapeHTML } from "./api-core.js";
import { getPreferences, savePreferences, pushHistory, readLocal, writeLocal } from "./storage.js";
import { showToast } from "./notifications.js";

export async function initReaderPage() {
  await bootstrapPage("book");
  startStreakTracker("book");
  const book = loadTempItem("book") || DEMO_BOOKS[0];
  pushHistory("book", book);

  const titleEl = document.getElementById("reader-book-title");
  const sheet = document.getElementById("reader-sheet");
  const pageNumEl = document.getElementById("reader-page-num");
  const slider = document.getElementById("reader-slider");
  const btnBookmark = document.getElementById("reader-bookmark");

  if (titleEl) titleEl.textContent = book.title;

  const pages = book.pages?.length
    ? book.pages
    : [
        {
          chapter: book.genre || "Ringkasan",
          heading: book.title,
          paragraphs: [
            book.synopsis || "Ringkasan belum tersedia.",
            book.readUrl
              ? `Sumber bacaan lengkap tersedia secara legal melalui penyedia resmi: ${book.source}. Tekan tombol buka sumber di halaman detail buku.`
              : "Pratinjau ini memakai data demo agar kamu dapat menguji ukuran font, tema baca, dan bookmark."
          ]
        },
        ...DEMO_BOOKS[0].pages
      ];

  const prefs = await getPreferences();
  const savedPos = readLocal("reader_pos", {});
  let page = Math.min(savedPos[book.id] || 0, pages.length - 1);
  let fontSize = prefs.readerSize || 17;
  let readerTheme = prefs.readerTheme || "light";

  const applyReaderStyle = () => {
    sheet.style.fontSize = `${fontSize}px`;
    sheet.classList.remove("dark", "sepia");
    if (readerTheme === "dark") sheet.classList.add("dark");
    if (readerTheme === "sepia") sheet.classList.add("sepia");
  };

  const renderPage = () => {
    const p = pages[page];
    sheet.innerHTML = `
      <div class="chapter-label">${escapeHTML(p.chapter || "")}</div>
      <h2>${escapeHTML(p.heading || "")}</h2>
      <hr style="width:42px;border:0;border-top:2px solid currentColor;opacity:0.25;margin:10px auto 18px;">
      ${(p.paragraphs || []).map((t) => `<p>${escapeHTML(t)}</p>`).join("")}
    `;
    if (pageNumEl) pageNumEl.textContent = `${page + 1} / ${pages.length}`;
    if (slider) {
      slider.max = String(pages.length);
      slider.value = String(page + 1);
    }
    savedPos[book.id] = page;
    writeLocal("reader_pos", savedPos);
  };

  applyReaderStyle();
  renderPage();

  document.getElementById("btn-font-dec")?.addEventListener("click", () => {
    fontSize = Math.max(13, fontSize - 1);
    applyReaderStyle();
    savePreferences({ readerSize: fontSize });
  });
  document.getElementById("btn-font-inc")?.addEventListener("click", () => {
    fontSize = Math.min(26, fontSize + 1);
    applyReaderStyle();
    savePreferences({ readerSize: fontSize });
  });
  document.getElementById("btn-theme-light")?.addEventListener("click", () => {
    readerTheme = readerTheme === "light" ? "sepia" : "light";
    applyReaderStyle();
    savePreferences({ readerTheme });
  });
  document.getElementById("btn-theme-dark")?.addEventListener("click", () => {
    readerTheme = "dark";
    applyReaderStyle();
    savePreferences({ readerTheme });
  });
  document.getElementById("btn-prev-page")?.addEventListener("click", () => {
    if (page > 0) { page--; renderPage(); }
  });
  document.getElementById("btn-next-page")?.addEventListener("click", () => {
    if (page < pages.length - 1) { page++; renderPage(); }
  });
  slider?.addEventListener("input", () => {
    page = Math.max(0, Math.min(pages.length - 1, Number(slider.value) - 1));
    renderPage();
  });
  btnBookmark?.addEventListener("click", () => {
    const bms = readLocal("bookmarks", {});
    bms[book.id] = page;
    writeLocal("bookmarks", bms);
    showToast(`Bookmark disimpan di halaman ${page + 1}`);
  });
}
