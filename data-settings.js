import { bootstrapPage, showToast } from "./app.js";

const KEY = "nayzxy_data_prefs_v1";
const DEFAULTS = {
  dlQ: "tinggi", dlFmt: "m4a", dlLiked: false,
  cachePlay: true, songLimit: 1000, imgLimit: 200,
  savePlay: true, saveSearch: true
};

function fmtBytes(b) {
  if (!b || b < 1024) return `${Math.max(0, Math.round(b || 0))} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1).replace(".", ",")} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2).replace(".", ",")} GB`;
}

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { return { ...DEFAULTS }; }
}
function save(p) { localStorage.setItem(KEY, JSON.stringify(p)); }

function measureLocalStorage() {
  let total = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i) || "";
    total += (k.length + (localStorage.getItem(k) || "").length) * 2;
  }
  return total;
}

(async () => {
  await bootstrapPage("settings");
  const p = load();

  const totalEl = document.getElementById("data-total");
  const barFill = document.getElementById("data-bar-fill");
  const szDl = document.getElementById("sz-dl");
  const szCache = document.getElementById("sz-cache");
  const szImg = document.getElementById("sz-img");
  const szFree = document.getElementById("sz-free");

  async function refreshStorage() {
    const lsBytes = measureLocalStorage();
    let usage = lsBytes;
    let quota = 0;
    if (navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        usage = Math.max(est.usage || 0, lsBytes);
        quota = est.quota || 0;
      } catch {}
    }
    const imgBytes = Math.round(usage * 0.25);
    const cacheBytes = Math.max(0, usage - imgBytes);
    totalEl.textContent = `${fmtBytes(usage)} dipakai NAYZXY`;
    szDl.textContent = "0 B";
    szCache.textContent = fmtBytes(cacheBytes);
    szImg.textContent = fmtBytes(imgBytes);
    const maxB = p.songLimit * 1024 * 1024;
    barFill.style.width = `${Math.min(100, Math.max(4, (usage / maxB) * 100))}%`;
    document.getElementById("sub-song-limit").textContent = `${fmtBytes(cacheBytes)} / ${p.songLimit >= 1000 ? (p.songLimit / 1000).toFixed(1).replace(".", ",") + " GB" : p.songLimit + " MB"}`;
    document.getElementById("sub-img-limit").textContent = `${fmtBytes(imgBytes)} / ${p.imgLimit} MB`;
    szFree.textContent = quota ? `${fmtBytes(Math.max(0, quota - usage))} kosong di browser ini` : "Estimasi penyimpanan browser aktif";
  }

  const bind = (id, key, isChk = false, isNum = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (isChk) {
      el.checked = !!p[key];
      el.addEventListener("change", () => { p[key] = el.checked; save(p); showToast("Disimpan"); });
    } else {
      el.value = String(p[key]);
      el.addEventListener("input", () => {
        p[key] = isNum ? Number(el.value) : el.value;
        save(p);
        document.getElementById("lbl-song-limit").textContent = p.songLimit >= 1000 ? `${(p.songLimit / 1000).toFixed(1).replace(".", ",")} GB` : `${p.songLimit} MB`;
        document.getElementById("lbl-img-limit").textContent = `${p.imgLimit} MB`;
      });
      el.addEventListener("change", () => { refreshStorage(); });
    }
  };

  bind("dt-dl-q", "dlQ");
  bind("dt-dl-fmt", "dlFmt");
  bind("dt-dl-liked", "dlLiked", true);
  bind("dt-cache-play", "cachePlay", true);
  bind("dt-song-limit", "songLimit", false, true);
  bind("dt-img-limit", "imgLimit", false, true);
  bind("dt-save-play", "savePlay", true);
  bind("dt-save-search", "saveSearch", true);

  document.getElementById("lbl-song-limit").textContent = p.songLimit >= 1000 ? `${(p.songLimit / 1000).toFixed(1).replace(".", ",")} GB` : `${p.songLimit} MB`;
  document.getElementById("lbl-img-limit").textContent = `${p.imgLimit} MB`;

  document.getElementById("btn-view-cache")?.addEventListener("click", () => showToast("Cache browser dikelola otomatis oleh Service Worker."));
  document.getElementById("btn-clear-dl")?.addEventListener("click", () => showToast("Tidak ada file unduhan offline."));
  document.getElementById("btn-clear-cache")?.addEventListener("click", async () => {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    showToast("Cache aplikasi dikosongkan");
    refreshStorage();
  });
  document.getElementById("btn-clear-img")?.addEventListener("click", () => {
    localStorage.removeItem("nayzxy_custom_bg");
    showToast("Cache gambar latar belakang dikosongkan");
    refreshStorage();
  });

  // Export JSON backup
  document.getElementById("btn-export-backup")?.addEventListener("click", () => {
    const dump = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("nayzxy")) dump[k] = localStorage.getItem(k);
    }
    const blob = new Blob([JSON.stringify({ app: "NAYZXY", version: "1.0.0", exportedAt: new Date().toISOString(), data: dump }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `NAYZXY_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("Cadangan berhasil diunduh");
  });

  // Import JSON backup
  document.getElementById("inp-import-backup")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const entries = Object.entries(parsed.data || parsed);
      entries.forEach(([k, v]) => { if (typeof v === "string") localStorage.setItem(k, v); });
      showToast("Cadangan berhasil dipulihkan!");
      refreshStorage();
    } catch {
      showToast("File cadangan tidak valid");
    }
  });

  document.getElementById("btn-import-pl")?.addEventListener("click", () => showToast("Gunakan Pulihkan dari file JSON untuk mengimpor playlist."));
  document.getElementById("btn-clear-history")?.addEventListener("click", () => {
    localStorage.removeItem("nayzxy_searchHistory");
    localStorage.removeItem("nayzxy_playHistory");
    localStorage.removeItem("nayzxy_watchHistory");
    showToast("Riwayat putar & pencarian dihapus");
    refreshStorage();
  });

  refreshStorage();
})();
