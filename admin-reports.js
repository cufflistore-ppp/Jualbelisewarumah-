/* ============================================================
   NAYZXY — Admin Reports Inbox (admin-reports.js)
   Hanya bisa dibuka oleh email admin: raffliraffli649@gmail.com
   Menampilkan semua laporan masalah & crash lengkap dengan:
   merek/model HP, OS/browser, akun pengirim, halaman, waktu & status.
   ============================================================ */

import { bootstrapPage } from "./app.js";
import { initFirebase, getCurrentUser, onUserChange, getDbInstance, getFirebaseModules } from "./firebase.js";
import { escapeHTML } from "./api-core.js";
import { showToast } from "./notifications.js";

export const ADMIN_EMAIL = "raffliraffli649@gmail.com";

export async function detectDetailedDevice() {
  const ua = navigator.userAgent || "";
  let brand = "Tidak terdeteksi";
  let model = "Web Browser";
  let osInfo = navigator.platform || "Unknown";

  // High-entropy Client Hints (Android Chrome / Edge modern)
  try {
    if (navigator.userAgentData?.getHighEntropyValues) {
      const hints = await navigator.userAgentData.getHighEntropyValues([
        "model", "platform", "platformVersion", "architecture"
      ]);
      if (hints.model) model = hints.model;
      if (hints.platform) {
        osInfo = `${hints.platform} ${hints.platformVersion || ""}`.trim();
      }
    }
  } catch (_) {}

  // Smart phone brand parser from UA + model
  const probe = `${ua} ${model}`.toLowerCase();
  if (/samsung|sm-|gt-/.test(probe)) brand = "Samsung";
  else if (/xiaomi|redmi|poco|mi /.test(probe)) brand = "Xiaomi / Redmi / POCO";
  else if (/oppo|cph/.test(probe)) brand = "OPPO";
  else if (/vivo|v20|v21|v22|v23/.test(probe)) brand = "Vivo";
  else if (/realme|rmx/.test(probe)) brand = "Realme";
  else if (/infinix|x6/.test(probe)) brand = "Infinix";
  else if (/tecno/.test(probe)) brand = "Tecno";
  else if (/asus|zenfone|rog/.test(probe)) brand = "ASUS";
  else if (/iphone/.test(probe)) { brand = "Apple"; model = "iPhone"; }
  else if (/ipad/.test(probe)) { brand = "Apple"; model = "iPad"; }
  else if (/pixel/.test(probe)) brand = "Google Pixel";
  else if (/huawei/.test(probe)) brand = "Huawei";
  else if (/windows/.test(probe)) { brand = "PC / Laptop"; osInfo = "Windows"; }
  else if (/macintosh/.test(probe)) { brand = "Apple"; model = "Mac"; }

  const user = getCurrentUser();
  return {
    account: user ? `${user.displayName || "Pengguna"} (${user.email || user.uid})` : "Mode Tamu (Belum Login)",
    uid: user?.uid || "guest",
    brand,
    model,
    osInfo,
    screen: `${window.screen.width}x${window.screen.height}`,
    language: navigator.language || "id-ID",
    userAgent: ua,
    page: window.location.href,
    time: new Date().toLocaleString("id-ID"),
    timestamp: Date.now()
  };
}

export async function initAdminReportsPage() {
  await bootstrapPage("account");
  await initFirebase();

  const gate = document.getElementById("admin-gate");
  const panel = document.getElementById("admin-panel");
  const statsBox = document.getElementById("report-stats");
  const listBox = document.getElementById("reports-list");
  const filterBtns = document.querySelectorAll("[data-filter]");

  let allReports = [];
  let activeFilter = "all";

  function renderList() {
    const counts = {
      total: allReports.length,
      baru: allReports.filter((r) => (r.status || "baru") === "baru").length,
      diproses: allReports.filter((r) => r.status === "diproses").length,
      selesai: allReports.filter((r) => r.status === "selesai").length
    };
    statsBox.innerHTML = `
      <div class="shortcut-tile"><i class="fa-solid fa-inbox"></i><span>${counts.total} Total</span></div>
      <div class="shortcut-tile"><i class="fa-solid fa-circle-exclamation" style="color:#fbbf24;"></i><span>${counts.baru} Baru</span></div>
      <div class="shortcut-tile"><i class="fa-solid fa-circle-check" style="color:#4ade80;"></i><span>${counts.selesai} Selesai</span></div>
    `;

    const shown = activeFilter === "all"
      ? allReports
      : allReports.filter((r) => (r.status || "baru") === activeFilter);

    if (!shown.length) {
      listBox.innerHTML = `<div class="state-box"><i class="fa-regular fa-folder-open"></i><p>Belum ada laporan pada filter ini.</p></div>`;
      return;
    }

    listBox.innerHTML = shown.map((r) => {
      const d = r.device || {};
      const st = r.status || "baru";
      const badgeCls = st === "selesai" ? "ok" : st === "diproses" ? "warn" : "err";
      return `
        <div class="card mb-1">
          <div class="flex-between mb-1">
            <strong style="font-size:0.96rem;">${escapeHTML(r.title || "Tanpa Judul")}</strong>
            <span class="status-badge ${badgeCls}">${escapeHTML(st.toUpperCase())}</span>
          </div>
          <p style="margin:0 0 10px;font-size:0.86rem;line-height:1.5;color:var(--text-secondary);">${escapeHTML(r.desc || "")}</p>
          ${r.photoData ? `<div class="mb-1"><img src="${r.photoData}" alt="Lampiran Laporan" class="report-photo-thumb" style="width:100%;max-height:240px;object-fit:cover;border-radius:12px;border:1px solid var(--surface-border);cursor:pointer;"></div>` : ""}
          <div class="muted" style="font-size:0.74rem;line-height:1.55;padding:10px;border-radius:12px;background:rgba(0,0,0,0.22);margin-bottom:10px;">
            <div><i class="fa-solid fa-mobile-screen"></i> <b>HP / Perangkat:</b> ${escapeHTML(d.brand || "-")} — ${escapeHTML(d.model || "-")}</div>
            <div><i class="fa-solid fa-microchip"></i> <b>OS &amp; Layar:</b> ${escapeHTML(d.osInfo || "-")} (${escapeHTML(d.screen || "-")})</div>
            <div><i class="fa-solid fa-user"></i> <b>Akun:</b> ${escapeHTML(d.account || "Mode Tamu")}</div>
            <div><i class="fa-regular fa-clock"></i> <b>Waktu:</b> ${escapeHTML(d.time || "-")}</div>
            <div><i class="fa-solid fa-link"></i> <b>Halaman:</b> ${escapeHTML(d.page || "-")}</div>
            <div style="word-break:break-all;"><i class="fa-solid fa-globe"></i> <b>UA:</b> ${escapeHTML(d.userAgent || "-")}</div>
          </div>
          <div class="flex-between">
            <select class="input-box" data-status-id="${r.id}" style="width:auto;padding:7px 12px;font-size:0.8rem;">
              <option value="baru" ${st === "baru" ? "selected" : ""}>Baru</option>
              <option value="diproses" ${st === "diproses" ? "selected" : ""}>Diproses</option>
              <option value="selesai" ${st === "selesai" ? "selected" : ""}>Selesai</option>
            </select>
            <button class="btn-danger" data-del-id="${r.id}" style="padding:7px 12px;font-size:0.8rem;"><i class="fa-solid fa-trash"></i> Hapus</button>
          </div>
        </div>
      `;
    }).join("");

    listBox.querySelectorAll(".report-photo-thumb").forEach((img) => {
      img.addEventListener("click", () => {
        const w = window.open("", "_blank");
        if (w) w.document.write(`<title>Foto Laporan</title><body style="margin:0;background:#000;display:flex;align-items:center;justify-content:center;min-height:100vh;"><img src="${img.src}" style="max-width:100%;max-height:100vh;"></body>`);
      });
    });

    listBox.querySelectorAll("[data-status-id]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const mods = getFirebaseModules();
        const db = getDbInstance();
        if (!mods || !db) return;
        await mods.update(mods.ref(db, `reports/${sel.dataset.statusId}`), { status: sel.value });
        const item = allReports.find((x) => x.id === sel.dataset.statusId);
        if (item) item.status = sel.value;
        showToast("Status laporan diperbarui");
        renderList();
      });
    });

    listBox.querySelectorAll("[data-del-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const mods = getFirebaseModules();
        const db = getDbInstance();
        if (!mods || !db) return;
        await mods.remove(mods.ref(db, `reports/${btn.dataset.delId}`));
        allReports = allReports.filter((x) => x.id !== btn.dataset.delId);
        showToast("Laporan dihapus");
        renderList();
      });
    });
  }

  async function loadReports() {
    listBox.innerHTML = `<div class="state-box"><i class="fa-solid fa-spinner fa-spin"></i><p>Memuat laporan dari Firebase...</p></div>`;
    const mods = getFirebaseModules();
    const db = getDbInstance();
    if (!mods || !db) {
      listBox.innerHTML = `<div class="state-box"><i class="fa-solid fa-triangle-exclamation"></i><p>Firebase belum terhubung / offline.</p></div>`;
      return;
    }
    try {
      const snap = await mods.get(mods.ref(db, "reports"));
      if (snap.exists()) {
        const raw = snap.val();
        allReports = Object.entries(raw)
          .map(([id, val]) => ({ id, ...val }))
          .sort((a, b) => (b.device?.timestamp || b.createdAt || 0) - (a.device?.timestamp || a.createdAt || 0));
      } else {
        allReports = [];
      }
      renderList();
    } catch (err) {
      listBox.innerHTML = `<div class="state-box"><i class="fa-solid fa-lock"></i><p>Gagal membaca laporan: ${escapeHTML(err.message)}</p></div>`;
    }
  }

  function evaluateAccess(user) {
    if (user && (user.email || "").toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      gate.innerHTML = `<div class="status-badge ok mb-2"><i class="fa-solid fa-shield-halved"></i> Admin Aktif: ${escapeHTML(user.email)}</div>`;
      panel.classList.remove("hidden");
      loadReports();
    } else {
      panel.classList.add("hidden");
      gate.innerHTML = `
        <div class="state-box">
          <i class="fa-solid fa-lock"></i>
          <h3 style="margin:8px 0 4px;">Akses Khusus Admin</h3>
          <p>Halaman ini hanya bisa dibuka oleh akun email <strong>${ADMIN_EMAIL}</strong>.</p>
          <p class="muted" style="font-size:0.78rem;margin-top:6px;">Akun sekarang: ${escapeHTML(user?.email || "Mode Tamu (belum login)")}</p>
          <a href="login.html" class="btn-primary mt-2"><i class="fa-solid fa-right-to-bracket"></i> Masuk sebagai Admin</a>
        </div>
      `;
    }
  }

  filterBtns.forEach((b) => {
    b.addEventListener("click", () => {
      activeFilter = b.dataset.filter;
      filterBtns.forEach((x) => x.classList.toggle("active", x === b));
      renderList();
    });
  });

  document.getElementById("btn-refresh-reports")?.addEventListener("click", loadReports);

  evaluateAccess(getCurrentUser());
  onUserChange(evaluateAccess);
}

// === Hitung Total Akun Terdaftar dari Firebase RTDB users/ ===
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(async () => {
    try {
      const { getDbInstance, getFirebaseModules } = await import("./firebase.js");
      const db = getDbInstance();
      const mods = getFirebaseModules();
      const cntEl = document.getElementById("total-users-count");
      const listEl = document.getElementById("users-list-mini");
      if (!cntEl || !db || !mods) return;
      const snap = await mods.get(mods.ref(db, "users"));
      if (snap.exists()) {
        const vals = Object.keys(snap.val());
        cntEl.textContent = `${vals.length} akun`;
        if (listEl) listEl.textContent = `Data sinkronisasi aktif di Firebase Realtime Database.`;
      } else {
        cntEl.textContent = "0 akun";
      }
    } catch (_) {
      const cntEl = document.getElementById("total-users-count");
      if (cntEl) cntEl.textContent = "Perlu aturan baca admin";
    }
  }, 1500);
});
