/* ============================================================
   NAYZXY — Leaderboard Controller (leaderboard.js)
   Tab 1: Streak Terbanyak (api menyala bergoyang vs abu-abu)
   Tab 2: Skor Game (sering main & skor tertinggi)
   ============================================================ */

import { bootstrapPage } from "./app.js";
import { getStreakState, renderStreakWidget } from "./streak.js";
import { readLocal } from "./storage.js";
import { getCurrentUser, getDbInstance, getFirebaseModules, initFirebase } from "./firebase.js";
import { escapeHTML } from "./api-core.js";

async function fetchLeaderboard(kind) {
  try {
    await initFirebase();
    const mods = getFirebaseModules();
    const db = getDbInstance();
    if (mods && db) {
      const snap = await mods.get(mods.ref(db, `public/leaderboard/${kind}`));
      if (snap.exists()) {
        return Object.values(snap.val());
      }
    }
  } catch (_) {}
  return [];
}

export async function initLeaderboardPage() {
  await bootstrapPage("home");
  renderStreakWidget("lb-streak-hero");

  const listBox = document.getElementById("lb-list");
  const tabs = document.querySelectorAll("[data-lb-tab]");

  async function loadTab(tab) {
    listBox.innerHTML = `<div class="state-box"><i class="fa-solid fa-spinner fa-spin"></i><p>Memuat leaderboard...</p></div>`;
    const user = getCurrentUser();
    const myName = user ? (user.displayName || user.email?.split("@")[0] || "Kamu") : "Kamu (Mode Tamu)";
    const myStreak = getStreakState();
    const myScore = readLocal("game_score", 0);

    let rows = await fetchLeaderboard(tab);
    if (!rows.length) {
      rows = tab === "streak"
        ? [
            { name: myName, streak: myStreak.count, activeToday: myStreak.activeToday, isMe: true },
            { name: "Contoh Pemain 1 (Demo)", streak: 14, activeToday: true },
            { name: "Contoh Pemain 2 (Demo)", streak: 7, activeToday: false }
          ]
        : [
            { name: myName, score: myScore, isMe: true },
            { name: "Contoh Pemain 1 (Demo)", score: 120 },
            { name: "Contoh Pemain 2 (Demo)", score: 85 }
          ];
    }

    rows.sort((a, b) => (tab === "streak" ? (b.streak || 0) - (a.streak || 0) : (b.score || 0) - (a.score || 0)));

    listBox.innerHTML = rows.map((r, i) => `
      <div class="list-row">
        <div class="lb-rank">${i + 1}</div>
        <div class="list-meta">
          <div class="title">${escapeHTML(r.name || "Pengguna")}</div>
          <div class="sub">${tab === "streak"
            ? (r.activeToday ? "Api menyala hari ini" : "Api padam — belum selesai 3x8 menit")
            : "Total skor mini-game NAYZXY"}</div>
        </div>
        <div class="lb-score">
          ${tab === "streak"
            ? `<i class="fa-solid fa-fire streak-flame sm ${r.activeToday ? "is-lit" : "is-dim"}"></i> ${r.streak || 0}`
            : `<i class="fa-solid fa-trophy" style="color:#fbbf24;"></i> ${r.score || 0}`}
        </div>
      </div>
    `).join("");
  }

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabs.forEach((b) => b.classList.toggle("active", b === btn));
      loadTab(btn.dataset.lbTab);
    });
  });

  loadTab("streak");
}
