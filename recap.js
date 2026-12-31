/* ============================================================
   NAYZXY — Kilas Balik Controller (recap.js)
   ============================================================ */

import { bootstrapPage } from "./app.js";
import { getHistory } from "./storage.js";
import { getStreakState } from "./streak.js";
import { getCurrentUser } from "./firebase.js";
import { showToast } from "./notifications.js";
import { escapeHTML } from "./api-core.js";

export async function initRecapPage() {
  await bootstrapPage("account");
  const user = getCurrentUser();
  const name = user ? (user.displayName || user.email?.split("@")[0] || "Pengguna") : "Pengguna Tamu";
  const st = getStreakState();
  const m = getHistory("music");
  const b = getHistory("book");
  const f = getHistory("film");

  const mul = { bulan: 1, kuartal: 3, tahun: 12, semua: 16 };
  const label = { bulan: "Des 2026", kuartal: "Okt–Des 2026", tahun: "Tahun 2026", semua: "Sepanjang Masa" };

  document.getElementById("recap-streak-badge").innerHTML = `<i class="fa-solid fa-fire"></i> ${st.count}`;

  const renderPeriod = (p) => {
    const baseMin = Math.max(12, Math.round(((st.musicSec || 0) + (st.bookSec || 0) + (st.filmSec || 0)) / 60) + m.length * 4 + b.length * 6 + f.length * 8);
    document.getElementById("recap-user-label").textContent = `${name} • ${label[p]}`;
    document.getElementById("recap-total-min").textContent = (baseMin * mul[p]).toLocaleString("id-ID");
    document.getElementById("recap-music").textContent = m.length;
    document.getElementById("recap-book").textContent = b.length;
    document.getElementById("recap-film").textContent = f.length;
  };

  const moments = [
    { tag: "PEMBUKA", title: m[0]?.title || "Midnight Aurora", sub: "Lagu pertama yang menemani sesi kamu", cover: m[0]?.cover || "nayzxy-blue.png" },
    { tag: "BACAAN", title: b[0]?.title || "Laut Bercerita", sub: "Buku yang paling terakhir kamu buka", cover: b[0]?.cover || "nayzxy-champagne.png" },
    { tag: "TONTONAN", title: f[0]?.title || "Interstellar", sub: "Film / anime pilihan terakhir kamu", cover: f[0]?.cover || "nayzxy-red.png" }
  ];

  document.getElementById("recap-moments").innerHTML = moments.map((it) => `
    <div class="moment-item">
      <span class="moment-dot"></span>
      <div class="list-row" style="flex:1;">
        <div class="list-thumb"><img src="${escapeHTML(it.cover)}" alt="" onerror="this.src='nayzxy-blue.png'"></div>
        <div class="list-meta">
          <div style="font-size:0.65rem;font-weight:800;letter-spacing:0.06em;color:var(--accent);">${it.tag}</div>
          <div class="title">${escapeHTML(it.title)}</div>
          <div class="sub">${escapeHTML(it.sub)}</div>
        </div>
      </div>
    </div>
  `).join("");

  document.querySelectorAll("#recap-tabs .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#recap-tabs .seg-btn").forEach((x) => x.classList.toggle("active", x === btn));
      renderPeriod(btn.dataset.p);
    });
  });

  // Story slideshow
  const modal = document.getElementById("modal-story");
  const slide = document.getElementById("story-slide");
  let idx = 0;
  const showSlide = () => {
    const it = moments[idx % moments.length];
    slide.innerHTML = `
      <img src="${escapeHTML(it.cover)}" style="width:120px;height:120px;object-fit:cover;border-radius:20px;margin:0 auto 14px;" onerror="this.src='nayzxy-blue.png'">
      <div class="status-badge ok mb-1">${it.tag}</div>
      <h2 style="margin:6px 0;">${escapeHTML(it.title)}</h2>
      <p class="muted" style="margin:0;">${escapeHTML(it.sub)}</p>
    `;
  };
  document.getElementById("btn-play-story")?.addEventListener("click", () => { idx = 0; showSlide(); modal.classList.add("open"); });
  document.getElementById("btn-next-story")?.addEventListener("click", () => { idx++; showSlide(); });
  document.getElementById("btn-close-story")?.addEventListener("click", () => modal.classList.remove("open"));
  document.getElementById("btn-share-recap")?.addEventListener("click", () => showToast("Gunakan Poster Creator untuk membagikan Kilas Balik kamu!"));

  renderPeriod("kuartal");
}
