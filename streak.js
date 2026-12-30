/* ============================================================
   NAYZXY — Daily Streak Engine (streak.js)
   1 Streak terpadu per hari. Padam (abu-abu) saat pergantian hari.
   Untuk menyalakan api streak (oranye menyala & bergoyang):
   - Dengerin Musik >= 8 menit (480 detik)
   - Baca Buku      >= 8 menit (480 detik)
   - Nonton Film    >= 8 menit (480 detik)
   ============================================================ */

import { readLocal, writeLocal } from "./storage.js";
import { getCurrentUser, getDbInstance, getFirebaseModules, initFirebase } from "./firebase.js";

export const STREAK_TARGET_SEC = 480; // 8 menit = 480 detik

function todayKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getStreakState() {
  const fallback = {
    count: 0,
    lastCompletedDate: "",
    todayDate: todayKey(0),
    musicSec: 0,
    bookSec: 0,
    filmSec: 0,
    activeToday: false
  };
  const state = { ...fallback, ...readLocal("streak_state", {}) };
  const today = todayKey(0);
  const yesterday = todayKey(-1);

  // Pergantian hari: reset progres harian
  if (state.todayDate !== today) {
    // Jika kemarin tidak selesai, streak padam (reset ke 0)
    if (state.lastCompletedDate !== yesterday && state.lastCompletedDate !== today) {
      state.count = 0;
    }
    state.todayDate = today;
    state.musicSec = 0;
    state.bookSec = 0;
    state.filmSec = 0;
    state.activeToday = false;
    writeLocal("streak_state", state);
  }
  return state;
}

export async function syncStreakLeaderboard(state) {
  const user = getCurrentUser();
  if (!user) return;
  try {
    await initFirebase();
    const mods = getFirebaseModules();
    const db = getDbInstance();
    if (!mods || !db) return;
    await mods.set(mods.ref(db, `public/leaderboard/streak/${user.uid}`), {
      name: user.displayName || (user.email ? user.email.split("@")[0] : "Pengguna"),
      streak: state.count,
      activeToday: state.activeToday,
      updatedAt: Date.now()
    });
  } catch (_) {}
}

export function addStreakSeconds(kind, seconds = 1) {
  if (!["music", "book", "film"].includes(kind)) return getStreakState();
  const state = getStreakState();
  const key = `${kind}Sec`;
  state[key] = Math.min(STREAK_TARGET_SEC, (state[key] || 0) + seconds);

  // Nyalakan streak saat ketiga aktivitas >= 8 menit!
  const allDone =
    state.musicSec >= STREAK_TARGET_SEC &&
    state.bookSec >= STREAK_TARGET_SEC &&
    state.filmSec >= STREAK_TARGET_SEC;

  if (allDone && !state.activeToday) {
    const yesterday = todayKey(-1);
    state.count = state.lastCompletedDate === yesterday ? (state.count || 0) + 1 : 1;
    state.lastCompletedDate = todayKey(0);
    state.activeToday = true;
    syncStreakLeaderboard(state);
  }

  writeLocal("streak_state", state);
  return state;
}

export function formatMinSec(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function renderStreakWidget(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const st = getStreakState();
  const isLit = st.activeToday;
  const pct = (v) => Math.min(100, Math.round(((v || 0) / STREAK_TARGET_SEC) * 100));

  el.innerHTML = `
    <a href="leaderboard.html" class="streak-card ${isLit ? "lit" : "dim"}">
      <div class="streak-head">
        <div class="streak-flame-wrap">
          <i class="fa-solid fa-fire streak-flame ${isLit ? "is-lit" : "is-dim"}"></i>
          <div>
            <div class="streak-count">${st.count} Hari</div>
            <div class="streak-sub">${isLit ? "Streak Menyala!" : "Padam — selesaikan 3 aktivitas 8 menit"}</div>
          </div>
        </div>
        <span class="see-all">Leaderboard <i class="fa-solid fa-chevron-right"></i></span>
      </div>
      <div class="streak-bars">
        <div class="streak-bar-item">
          <span><i class="fa-solid fa-music"></i> ${formatMinSec(st.musicSec)}/8:00</span>
          <div class="streak-track"><div class="streak-fill" style="width:${pct(st.musicSec)}%"></div></div>
        </div>
        <div class="streak-bar-item">
          <span><i class="fa-solid fa-book-open"></i> ${formatMinSec(st.bookSec)}/8:00</span>
          <div class="streak-track"><div class="streak-fill" style="width:${pct(st.bookSec)}%"></div></div>
        </div>
        <div class="streak-bar-item">
          <span><i class="fa-solid fa-clapperboard"></i> ${formatMinSec(st.filmSec)}/8:00</span>
          <div class="streak-track"><div class="streak-fill" style="width:${pct(st.filmSec)}%"></div></div>
        </div>
      </div>
    </a>
  `;
}

// Track active time every second while user stays on player / reader / watch page
export function startStreakTracker(kind) {
  let acc = 0;
  const timer = setInterval(() => {
    if (document.hidden) return;
    acc += 1;
    addStreakSeconds(kind, 1);
    if (acc % 15 === 0) {
      const st = getStreakState();
      syncStreakLeaderboard(st);
    }
  }, 1000);
  return () => clearInterval(timer);
}
