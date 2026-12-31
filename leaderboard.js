/* ============================================================
   NAYZXY — Leaderboard Controller (leaderboard.js)
   Podium Top 3 (mahkota emas #1, lencana #2 & #3) + list #4+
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
      if (snap.exists()) return Object.values(snap.val());
    }
  } catch (_) {}
  return [];
}

export async function initLeaderboardPage() {
  await bootstrapPage("home");
  renderStreakWidget("lb-streak-hero");

  const podiumBox = document.getElementById("lb-podium");
  const listBox = document.getElementById("lb-list");
  const tabs = document.querySelectorAll("[data-lb-tab]");
  const periodBtns = document.querySelectorAll("[data-lb-period]");
  let activeTab = "games";

  async function loadTab(tab) {
    activeTab = tab;
    const user = getCurrentUser();
    const myName = user ? (user.displayName || user.email?.split("@")[0] || "Kamu") : "Kamu (Tamu)";
    const myStreak = getStreakState();
    const myScore = readLocal("game_score", 0);

    let rows = await fetchLeaderboard(tab);
    if (!rows.length) {
      rows = tab === "streak"
        ? [
            { name: myName, streak: myStreak.count, activeToday: myStreak.activeToday },
            { name: "Pemain Aurora", streak: 21, activeToday: true },
            { name: "Pemain Langit", streak: 17, activeToday: true },
            { name: "Pemain Senja", streak: 12, activeToday: false }
          ]
        : [
            { name: myName, score: myScore, streak: myStreak.count },
            { name: "Aryaaa17", score: 3648, streak: 21 },
            { name: "Champion", score: 3654, streak: 17 },
            { name: "Bintang", score: 3602, streak: 12 },
            { name: "Ethan", score: 3599, streak: 9 }
          ];
    }

    rows.sort((a, b) => (tab === "streak" ? (b.streak || 0) - (a.streak || 0) : (b.score || 0) - (a.score || 0)));

    // Render Top 3 Podium (#2, #1, #3)
    const order = [1, 0, 2];
    const maxVal = Math.max(1, ...rows.map((r) => (tab === "streak" ? (r.streak || 0) : (r.score || 0))));
    podiumBox.innerHTML = order.map((idx) => {
      const r = rows[idx];
      if (!r) return `<div></div>`;
      const rank = idx + 1;
      const val = tab === "streak" ? (r.streak || 0) : (r.score || 0);
      const initial = escapeHTML((r.name || "U").slice(0, 1).toUpperCase());
      return `
        <div class="lb-pod rank-${rank}">
          ${rank === 1 ? `<i class="fa-solid fa-crown lb-crown"></i>` : ""}
          <div class="lb-avatar">${initial}<span class="lb-pos">${rank}</span></div>
          <div class="lb-pod-name">${escapeHTML(r.name)}</div>
          <div class="lb-pod-card">
            <i class="fa-solid ${rank === 1 ? "fa-award" : "fa-shield-halved"}" style="color:${rank === 1 ? "#facc15" : rank === 2 ? "#60a5fa" : "#4ade80"};font-size:1.3rem;"></i>
            <div class="lb-pod-val">${val.toLocaleString("id-ID")}</div>
            <small>${tab === "streak" ? "hari" : "poin"}</small>
          </div>
        </div>
      `;
    }).join("");

    // Render #4+
    const rest = rows.slice(3);
    listBox.innerHTML = rest.map((r, i) => {
      const val = tab === "streak" ? (r.streak || 0) : (r.score || 0);
      const pct = Math.max(8, Math.round((val / maxVal) * 100));
      return `
        <div class="list-row">
          <div class="lb-rank">${i + 4}</div>
          <div class="list-meta">
            <div class="title">${escapeHTML(r.name)} ${r.streak ? `<span class="muted" style="font-size:0.72rem;"><i class="fa-solid fa-fire streak-flame sm is-lit"></i> ${r.streak}</span>` : ""}</div>
            <div class="streak-track mt-1"><div class="streak-fill" style="width:${pct}%;background:rgba(255,255,255,0.75);"></div></div>
          </div>
          <div class="lb-score">${val.toLocaleString("id-ID")}</div>
        </div>
      `;
    }).join("");
  }

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabs.forEach((b) => b.classList.toggle("active", b === btn));
      loadTab(btn.dataset.lbTab);
    });
  });

  periodBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      periodBtns.forEach((b) => b.classList.toggle("active", b === btn));
      loadTab(activeTab);
    });
  });

  loadTab("games");
}
