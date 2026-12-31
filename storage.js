/* ============================================================
   NAYZXY — Dual Storage Engine (storage.js)
   - Guest Mode  : localStorage (prefix nayzxy_guest_)
   - Logged In   : Firebase Realtime Database per UID + cache lokal
   Data antar akun terpisah 100%.
   ============================================================ */

import { initFirebase, getCurrentUser, getFirebaseModules, getDbInstance } from "./firebase.js";

export const DEFAULT_PREFS = {
  theme: "liquid-glass",
  logoId: "blue",
  customLogoUrl: "",
  backgroundType: "default", // default | image | video | gif
  backgroundUrl: "",
  brightness: 0.85,
  glassOpacity: 0.16,
  reducedMotion: false,
  dataSaver: false,
  accentColor: "#58a6ff",
  customBgStart: "",
  customBgEnd: "",
  customCardColor: "",
  customTextColor: "",
  lyricSize: 1.3,
  lyricSync: true,
  readerSize: 17,
  readerLine: 1.75,
  readerTheme: "light", // light | dark | sepia
  updatedAt: 0
};

function keyFor(section) {
  const user = getCurrentUser();
  return user ? `nayzxy_u_${user.uid}_${section}` : `nayzxy_guest_${section}`;
}

export function readLocal(section, fallback) {
  try {
    const raw = localStorage.getItem(keyFor(section));
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal(section, value) {
  try {
    localStorage.setItem(keyFor(section), JSON.stringify(value));
  } catch (err) {
    console.warn("[NAYZXY Storage] localStorage penuh:", err);
  }
}

export async function getPreferences() {
  const local = { ...DEFAULT_PREFS, ...readLocal("preferences", {}) };
  const user = getCurrentUser();
  if (!user) return local;
  try {
    await initFirebase();
    const mods = getFirebaseModules();
    const db = getDbInstance();
    if (!mods || !db) return local;
    const snap = await mods.get(mods.ref(db, `users/${user.uid}/preferences`));
    if (snap.exists()) {
      const merged = { ...DEFAULT_PREFS, ...snap.val() };
      writeLocal("preferences", merged);
      return merged;
    }
  } catch (err) {
    console.warn("[NAYZXY Storage] Gagal ambil RTDB:", err);
  }
  return local;
}

export async function savePreferences(partial) {
  const current = { ...DEFAULT_PREFS, ...readLocal("preferences", {}), ...partial, updatedAt: Date.now() };
  writeLocal("preferences", current);
  const user = getCurrentUser();
  if (!user) return current;
  try {
    await initFirebase();
    const mods = getFirebaseModules();
    const db = getDbInstance();
    if (mods && db) {
      await mods.update(mods.ref(db, `users/${user.uid}/preferences`), current);
    }
  } catch (err) {
    console.warn("[NAYZXY Storage] Gagal simpan RTDB:", err);
  }
  return current;
}

// Generic per-account collections (favorites, playlists, history, bookmarks, posters)
export async function getUserCollection(name, fallback = []) {
  const local = readLocal(name, fallback);
  const user = getCurrentUser();
  if (!user) return local;
  try {
    await initFirebase();
    const mods = getFirebaseModules();
    const db = getDbInstance();
    if (!mods || !db) return local;
    const snap = await mods.get(mods.ref(db, `users/${user.uid}/${name}`));
    if (snap.exists()) {
      const val = snap.val();
      writeLocal(name, val);
      return val;
    }
  } catch (_) {}
  return local;
}

export async function setUserCollection(name, value) {
  writeLocal(name, value);
  const user = getCurrentUser();
  if (!user) return value;
  try {
    await initFirebase();
    const mods = getFirebaseModules();
    const db = getDbInstance();
    if (mods && db) {
      await mods.set(mods.ref(db, `users/${user.uid}/${name}`), value);
    }
  } catch (_) {}
  return value;
}

// Helpers for Favorites
export function toggleFavorite(type, item) {
  const favs = readLocal("favorites", { music: [], book: [], film: [] });
  favs[type] = favs[type] || [];
  const idx = favs[type].findIndex((x) => x.id === item.id);
  let added = false;
  if (idx >= 0) {
    favs[type].splice(idx, 1);
  } else {
    favs[type].unshift({ ...item, savedAt: Date.now() });
    added = true;
  }
  setUserCollection("favorites", favs);
  return added;
}

export function isFavorite(type, id) {
  const favs = readLocal("favorites", { music: [], book: [], film: [] });
  return (favs[type] || []).some((x) => x.id === id);
}

export function pushHistory(type, item) {
  const hist = readLocal("history", { music: [], book: [], film: [], search: [] });
  hist[type] = (hist[type] || []).filter((x) => x.id !== item.id);
  hist[type].unshift({ ...item, at: Date.now() });
  hist[type] = hist[type].slice(0, 30);
  setUserCollection("history", hist);
  return hist[type];
}

export function getHistory(type) {
  const hist = readLocal("history", { music: [], book: [], film: [], search: [] });
  return hist[type] || [];
}
