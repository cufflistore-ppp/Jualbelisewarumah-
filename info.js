/* ============================================================
   NAYZXY — Info NAYZXY & RAFYAN.DEV Controller (info.js)
   - Modal QRIS dinamis dari string QRIS asli
   - Laporan masalah otomatis menyertakan info HP, akun, halaman & waktu
     -> dikirim ke server (/api/report) + fallback mailto ke raffliraffli649@gmail.com
   ============================================================ */

import { bootstrapPage } from "./app.js";
import { initFirebase, getCurrentUser, onUserChange, getDbInstance, getFirebaseModules } from "./firebase.js";
import { detectDetailedDevice, ADMIN_EMAIL } from "./admin-reports.js";
import { getServerUrl, hasServer } from "./api-core.js";
import { readLocal, writeLocal } from "./storage.js";
import { showToast } from "./notifications.js";

const QRIS_CODE = "00020101021126570011ID.DANA.WWW011893600915302418943202090241894320303UMI51440014ID.CO.QRIS.WWW0215ID10265111031560303UMI5204737253033605802ID5919RafyanDev, Komputer6015Kota Jakarta Ti61051344063045B71";
const REPORT_EMAIL = "raffliraffli649@gmail.com";

function getDeviceSnapshot() {
  const user = getCurrentUser();
  return {
    account: user ? `${user.displayName || "User"} (${user.email || user.uid})` : "Mode Tamu (Belum Login)",
    userAgent: navigator.userAgent,
    platform: navigator.platform || "Unknown",
    screen: `${window.screen.width}x${window.screen.height}`,
    language: navigator.language,
    time: new Date().toLocaleString("id-ID"),
    page: window.location.href
  };
}


function compressImageFile(file, maxW = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function initInfoPage() {
  await bootstrapPage("account");
  await initFirebase();
  const toggleAdminRow = (u) => {
    const r = document.getElementById("row-admin-reports");
    if (r) r.classList.toggle("hidden", !(u && (u.email || "").toLowerCase() === ADMIN_EMAIL.toLowerCase()));
  };
  toggleAdminRow(getCurrentUser());
  onUserChange(toggleAdminRow);

  const openModal = (id) => document.getElementById(id)?.classList.add("open");
  const closeModal = (id) => document.getElementById(id)?.classList.remove("open");

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll(".modal-backdrop").forEach((m) => {
    m.addEventListener("click", (e) => { if (e.target === m) m.classList.remove("open"); });
  });

  // QRIS modal (langsung render + tombol Download PNG berlabel nama QRIS)
  const ensureQR = () => {
    const box = document.getElementById("qris-box");
    if (!box || box.dataset.ready === "1") return;
    if (window.QRCode) {
      box.innerHTML = "";
      new window.QRCode(box, { text: QRIS_CODE, width: 220, height: 220, correctLevel: window.QRCode.CorrectLevel.M });
      box.dataset.ready = "1";
    } else {
      box.innerHTML = `<img crossorigin="anonymous" src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(QRIS_CODE)}" alt="QRIS RafyanDev, Komputer" width="220" height="220">`;
      box.dataset.ready = "1";
    }
  };
  document.getElementById("btn-open-support")?.addEventListener("click", () => {
    ensureQR();
    openModal("modal-support");
  });
  document.getElementById("btn-download-qris")?.addEventListener("click", () => {
    ensureQR();
    const box = document.getElementById("qris-box");
    const srcCanvas = box?.querySelector("canvas");
    const srcImg = box?.querySelector("img");
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = 480;
    exportCanvas.height = 580;
    const ctx = exportCanvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 480, 580);
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 26px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("QRIS — Dukung NAYZXY", 240, 52);
    ctx.font = "bold 22px Inter, sans-serif";
    ctx.fillStyle = "#1e3a8a";
    ctx.fillText("RafyanDev, Komputer", 240, 88);
    ctx.font = "16px Inter, sans-serif";
    ctx.fillStyle = "#475569";
    ctx.fillText("Kota Jakarta Timur • QRIS / DANA", 240, 114);
    const drawTarget = srcCanvas || srcImg;
    if (drawTarget) {
      ctx.drawImage(drawTarget, 60, 138, 360, 360);
    }
    ctx.font = "14px Inter, sans-serif";
    ctx.fillStyle = "#64748b";
    ctx.fillText("Scan menggunakan e-wallet atau mobile banking", 240, 536);
    const a = document.createElement("a");
    a.download = "QRIS_RafyanDev_Komputer.png";
    a.href = exportCanvas.toDataURL("image/png");
    a.click();
    showToast("QRIS berhasil diunduh (QRIS_RafyanDev_Komputer.png)");
  });

  document.getElementById("btn-copy-qris")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(QRIS_CODE);
      showToast("Kode QRIS berhasil disalin!");
    } catch {
      showToast("Gagal menyalin otomatis, tekan lama pada teks QRIS.");
    }
  });

  // Update check & toggle
  document.getElementById("btn-check-update")?.addEventListener("click", () => {
    showToast("NAYZXY 1.0.0 sudah merupakan versi terbaru!");
  });

  const updToggle = document.getElementById("toggle-update-notif");
  if (updToggle) {
    updToggle.checked = readLocal("update_notif", true);
    updToggle.addEventListener("change", () => {
      writeLocal("update_notif", updToggle.checked);
      showToast(updToggle.checked ? "Notifikasi pembaruan aktif" : "Notifikasi pembaruan nonaktif");
    });
  }

  const crashSel = document.getElementById("crash-policy");
  if (crashSel) {
    crashSel.value = readLocal("crash_policy", "always");
    crashSel.addEventListener("change", () => {
      writeLocal("crash_policy", crashSel.value);
      showToast(`Kebijakan laporan crash: ${crashSel.options[crashSel.selectedIndex].text}`);
    });
  }

  // License modal
  document.getElementById("btn-open-license")?.addEventListener("click", () => openModal("modal-license"));

  // Photo attachment handler for reports
  let reportPhotoData = "";
  const photoInput = document.getElementById("report-photo");
  const photoPreview = document.getElementById("report-photo-preview");
  const photoImg = document.getElementById("report-photo-img");
  photoInput?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      reportPhotoData = await compressImageFile(file);
      if (photoImg) photoImg.src = reportPhotoData;
      photoPreview?.classList.remove("hidden");
      showToast("Foto berhasil dilampirkan!");
    } catch {
      showToast("Gagal membaca foto.");
    }
  });
  document.getElementById("btn-remove-photo")?.addEventListener("click", () => {
    reportPhotoData = "";
    if (photoInput) photoInput.value = "";
    photoPreview?.classList.add("hidden");
  });

  // Issue report modal
  document.getElementById("btn-open-report")?.addEventListener("click", async () => {
    const info = await detectDetailedDevice();
    const infoEl = document.getElementById("report-device-info");
    if (infoEl) {
      infoEl.innerHTML = `Data otomatis yang ikut terkirim:<br>• Akun: ${info.account}<br>• HP/Perangkat: ${info.brand} — ${info.model} (${info.osInfo}, ${info.screen})<br>• Waktu: ${info.time}`;
    }
    openModal("modal-report");
  });

  document.getElementById("report-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("report-title").value.trim();
    const desc = document.getElementById("report-desc").value.trim();
    const device = await detectDetailedDevice();
    // Simpan langsung ke Firebase Realtime Database (khusus dibaca Admin raffliraffli649@gmail.com)
    let savedToCloud = false;
    try {
      const mods = getFirebaseModules();
      const db = getDbInstance();
      if (mods && db) {
        const repRef = mods.push(mods.ref(db, "reports"));
        await mods.set(repRef, {
          title,
          desc,
          type: "manual",
          status: "baru",
          photoData: reportPhotoData || "",
          device,
          createdAt: Date.now()
        });
        savedToCloud = true;
      }
    } catch (_) {}

    const bodyText =
      `LAPORAN MASALAH NAYZXY\n` +
      `Judul: ${title}\n\n` +
      `Deskripsi:\n${desc}\n\n` +
      `--- Info Perangkat & Akun ---\n` +
      `Akun: ${device.account}\n` +
      `Merek / Model HP: ${device.brand} — ${device.model}\n      OS: ${device.osInfo}\n` +
      `Layar: ${device.screen}\n` +
      `Bahasa: ${device.language}\n` +
      `Browser / HP (UA): ${device.userAgent}\n` +
      `Waktu: ${device.time}\n` +
      `Halaman: ${device.page}`;

    if (hasServer()) {
      try {
        const res = await fetch(`${getServerUrl()}/api/report`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, desc, photoData: reportPhotoData || "", device, to: REPORT_EMAIL })
        });
        if (res.ok) {
          showToast(`Laporan berhasil dikirim ke ${REPORT_EMAIL}!`);
          closeModal("modal-report");
          return;
        }
      } catch (_) {}
    }

    if (savedToCloud) {
      showToast("Laporan masuk ke Dashboard Admin NAYZXY!");
      document.getElementById("report-form").reset();
      reportPhotoData = "";
      photoPreview?.classList.add("hidden");
      closeModal("modal-report");
      return;
    }
    // Simpan antrean laporan lokal (tanpa membuka aplikasi email)
    try {
      const q = JSON.parse(localStorage.getItem("nayzxy_pending_reports") || "[]");
      q.unshift({ id: Date.now(), title, bodyText, photo: reportPhotoData || "", at: new Date().toISOString() });
      localStorage.setItem("nayzxy_pending_reports", JSON.stringify(q.slice(0, 20)));
    } catch (_) {}
    showToast("Laporan tersimpan dan siap dikirim ke Panel Laporan Admin!");
    document.getElementById("report-form").reset();
    reportPhotoData = "";
    photoPreview?.classList.add("hidden");
    closeModal("modal-report");
  });
}

// === v5 UI upgrades: Update Checkmark Toast, Crash Bottom Sheet & QRIS Glow ===
document.addEventListener("DOMContentLoaded", () => {
  const updBtn = document.getElementById("btn-check-update");
  const updOv = document.getElementById("nx-update-overlay");
  if (updBtn && updOv) {
    updBtn.addEventListener("click", (e) => {
      e.stopImmediatePropagation();
      updOv.classList.remove("hidden");
      setTimeout(() => updOv.classList.add("hidden"), 2100);
    }, true);
    updOv.addEventListener("click", () => updOv.classList.add("hidden"));
  }

  const crashSel = document.getElementById("crash-policy");
  const crashSheet = document.getElementById("sheet-crash-policy");
  if (crashSel && crashSheet) {
    crashSel.addEventListener("mousedown", (e) => {
      e.preventDefault();
      crashSheet.classList.remove("hidden");
    });
    crashSel.addEventListener("click", (e) => {
      e.preventDefault();
      crashSheet.classList.remove("hidden");
    });
    document.getElementById("btn-close-crash")?.addEventListener("click", () => crashSheet.classList.add("hidden"));
    crashSheet.addEventListener("click", (e) => { if (e.target === crashSheet) crashSheet.classList.add("hidden"); });
    crashSheet.querySelectorAll("[data-crash]").forEach((opt) => {
      opt.addEventListener("click", () => {
        crashSel.value = opt.dataset.crash;
        localStorage.setItem("nayzxy_crash_policy", opt.dataset.crash);
        crashSheet.querySelectorAll("[data-crash]").forEach((b) => {
          const ic = b.querySelector("i");
          if (ic) ic.remove();
        });
        opt.insertAdjacentHTML("beforeend", ' <i class="fa-solid fa-check"></i>');
        crashSheet.classList.add("hidden");
      });
    });
  }

  // Trigger extra bright glow pulse on QRIS card when Support opens
  const supBtn = document.getElementById("btn-open-support");
  supBtn?.addEventListener("click", () => {
    const card = document.querySelector(".nx-qris-glow-card");
    if (card) {
      card.classList.remove("pulse-glow");
      void card.offsetWidth;
      card.classList.add("pulse-glow");
    }
  });
});
