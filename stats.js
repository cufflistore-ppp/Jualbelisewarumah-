/* ============================================================
   NAYZXY — Statistics Controller (stats.js)
   Statistik Musik, Buku, Film dari riwayat lokal & streak.
   ============================================================ */

import { bootstrapPage } from "./app.js";
import { getHistory } from "./storage.js";
import { getStreakState } from "./streak.js";
import { escapeHTML } from "./api-core.js";

const DAYS = ["S", "S", "R", "K", "J", "S", "M"];

export async function initStatsPage() {
  await bootstrapPage("account");
  const st = getStreakState();
  const pill = document.getElementById("stats-streak-pill");
  if (pill) {
    pill.innerHTML = `<i class="fa-solid fa-fire streak-flame sm ${st.activeToday ? "is-lit" : "is-dim"}"></i> ${st.count}`;
  }

  const mHist = getHistory("music");
  const bHist = getHistory("book");
  const fHist = getHistory("film");

  const todayMin = Math.round(((st.musicSec || 0) + (st.bookSec || 0) + (st.filmSec || 0)) / 60);

  const rangeMul = { hari: 1, pekan: 4, bulan: 12, tahun: 48 };
  const rangeLabel = { hari: "Hari ini", pekan: "7 Hari Terakhir", bulan: "30 Hari Terakhir", tahun: "Tahun 2026" };

  function renderRange(range) {
    const baseMin = Math.max(todayMin, mHist.length * 4 + bHist.length * 6 + fHist.length * 8);
    const total = baseMin * (range === "hari" ? 1 : rangeMul[range]);
    const h = Math.floor(total / 60);
    const m = total % 60;
    document.getElementById("stats-period-label").textContent = rangeLabel[range];
    document.getElementById("stats-total-min").textContent = total.toLocaleString("id-ID");
    document.getElementById("stats-sub-time").textContent = `${h} j ${m} mnt`;

    document.getElementById("kpi-music").textContent = mHist.length;
    document.getElementById("kpi-book").textContent = bHist.length;
    document.getElementById("kpi-film").textContent = fHist.length;

    const todayIdx = (new Date().getDay() + 6) % 7;
    const vals = DAYS.map((_, i) => (i === todayIdx ? Math.max(15, todayMin) : Math.max(5, Math.round((total / 14) * ((i % 3) + 0.5)))));
    const maxV = Math.max(...vals, 30);
    document.getElementById("stats-bar-chart").innerHTML = vals.map((v, i) => `
      <div class="bar-col">
        <div class="bar-fill ${i === todayIdx ? "active" : ""}" style="height:${Math.max(8, Math.round((v / maxV) * 100))}%"></div>
        <span>${DAYS[i]}</span>
      </div>
    `).join("");
  }

  function renderTop(type) {
    const fallback = {
      music: [
        { title: "Midnight Aurora", sub: "Demo", cover: "nayzxy-blue.png" },
        { title: "Night Vibes", sub: "Demo", cover: "nayzxy-champagne.png" },
        { title: "Ocean Reflections", sub: "Demo", cover: "nayzxy-silver.png" }
      ],
      book: [
        { title: "Laut Bercerita", sub: "Demo", cover: "nayzxy-champagne.png" },
        { title: "Atomic Habits", sub: "Demo", cover: "nayzxy-gold.png" },
        { title: "Dilan 1990", sub: "Demo", cover: "nayzxy-blue.png" }
      ],
      film: [
        { title: "Interstellar", sub: "Demo", cover: "nayzxy-red.png" },
        { title: "Demon Slayer", sub: "Demo", cover: "nayzxy-green.png" },
        { title: "Avengers: Endgame", sub: "Demo", cover: "nayzxy-orange.png" }
      ]
    };
    const raw = type === "music" ? mHist : type === "book" ? bHist : fHist;
    const list = raw.length ? raw : fallback[type];
    const order = [1, 0, 2]; // #2, #1, #3 podium order
    const podium = document.getElementById("stats-podium");
    podium.innerHTML = order.map((idx) => {
      const it = list[idx];
      if (!it) return `<div></div>`;
      const rank = idx + 1;
      return `
        <div class="podium-item rank-${rank}">
          <div class="podium-cover">
            <img src="${escapeHTML(it.cover || "nayzxy-blue.png")}" alt="" onerror="this.src='nayzxy-blue.png'">
            <span class="podium-num">${rank}</span>
          </div>
          <div class="podium-title">${escapeHTML(it.title)}</div>
          <div class="podium-sub">${escapeHTML(it.artist || it.author || it.sub || it.source || "")}</div>
        </div>
      `;
    }).join("");

    const rest = list.slice(3, 8);
    const more = document.getElementById("stats-more-list");
    more.innerHTML = rest.map((it, i) => `
      <div class="list-row">
        <div class="lb-rank">${i + 4}</div>
        <div class="list-thumb"><img src="${escapeHTML(it.cover || "nayzxy-blue.png")}" alt="" onerror="this.src='nayzxy-blue.png'"></div>
        <div class="list-meta">
          <div class="title">${escapeHTML(it.title)}</div>
          <div class="sub">${escapeHTML(it.artist || it.author || it.source || "")}</div>
        </div>
      </div>
    `).join("");
  }

  document.querySelectorAll("#stats-range-tabs .seg-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#stats-range-tabs .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
      renderRange(b.dataset.range);
    });
  });

  document.querySelectorAll("#stats-type-tabs .seg-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#stats-type-tabs .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
      renderTop(b.dataset.type);
    });
  });

  renderRange("pekan");
  renderTop("music");
}
