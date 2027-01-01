/* ============================================================
   NAYZXY — Account, 8-Logo Switcher, 13-Theme Engine & Settings
   (account.js) — Guest mode & optional Firebase Account sync.
   ============================================================ */

import { NAYZXY_CONFIG } from "./config.js";
import { bootstrapPage } from "./app.js";
import { getCurrentUser, getAuthInstance, getFirebaseModules, onUserChange } from "./firebase.js";
import { getPreferences, savePreferences, DEFAULT_PREFS } from "./storage.js";
import { setTheme, setLogo, applyPreferences } from "./themes.js";
import { saveBgMedia, clearBgMedia } from "./bg-media.js";
import { showToast, requestNotificationPermission } from "./notifications.js";
import { hasServer, getServerUrl } from "./api-core.js";

export async function initAccountPage() {
  await bootstrapPage("account");
  const prefs = await getPreferences();

  const profileBox = document.getElementById("profile-status");
  const logoGrid = document.getElementById("logo-grid");
  const themeGrid = document.getElementById("theme-grid");
  const serverStatus = document.getElementById("server-status");
  const brightnessSlider = document.getElementById("set-brightness");
  const bgUpload = document.getElementById("bg-upload");
  const reducedMotionToggle = document.getElementById("set-reduced-motion");

  const renderProfile = (user) => {
    if (!profileBox) return;
    if (user) {
      profileBox.innerHTML = `
        <div class="flex-between">
          <div>
            <strong>${user.displayName || "Pengguna NAYZXY"}</strong>
            <div class="muted" style="font-size:0.78rem;">${user.email || ""}</div>
            <span class="status-badge ok mt-1"><i class="fa-solid fa-cloud"></i> Cloud Sync Aktif</span>
          </div>
          <button id="btn-logout" class="btn-danger"><i class="fa-solid fa-right-from-bracket"></i> Keluar</button>
        </div>
      `;
      document.getElementById("btn-logout")?.addEventListener("click", async () => {
        const mods = getFirebaseModules();
        const auth = getAuthInstance();
        if (mods && auth) await mods.signOut(auth);
        showToast("Keluar ke Mode Tamu");
      });
    } else {
      profileBox.innerHTML = `
        <div class="flex-between" style="flex-wrap:wrap;gap:10px;">
          <div>
            <strong>Mode Tamu (Aktif)</strong>
            <div class="muted" style="font-size:0.78rem;">Login tidak wajib. Preferensi tersimpan di perangkat ini.</div>
          </div>
          <a href="login.html" class="btn-primary"><i class="fa-solid fa-right-to-bracket"></i> Masuk (Opsional)</a>
        </div>
      `;
    }
  };
  renderProfile(getCurrentUser());
  onUserChange(renderProfile);

  // Server Pterodactyl status
  if (serverStatus) {
    serverStatus.innerHTML = hasServer()
      ? `<span class="status-badge ok">Terhubung: ${getServerUrl()}</span>`
      : `<span class="status-badge warn">Belum diisi — atur SERVER_URL di config.js</span>`;
  }

  // 8 Logo Switcher
  if (logoGrid) {
    logoGrid.innerHTML = NAYZXY_CONFIG.LOGOS.map((l) => `
      <div class="logo-choice ${!prefs.customLogoUrl && prefs.logoId === l.id ? "active" : ""}" data-logo-id="${l.id}">
        <img src="${l.file}" alt="${l.name}">
        <span>${l.name}</span>
      </div>
    `).join("");
    logoGrid.querySelectorAll("[data-logo-id]").forEach((card) => {
      card.addEventListener("click", async () => {
        await setLogo(card.dataset.logoId, "");
        logoGrid.querySelectorAll(".logo-choice").forEach((c) => c.classList.toggle("active", c === card));
        showToast("Logo berhasil diganti!");
      });
    });
  }

  // 13 Theme Switcher
  if (themeGrid) {
    themeGrid.innerHTML = NAYZXY_CONFIG.THEMES.map((t) => `
      <button class="theme-card ${prefs.theme === t.id ? "active" : ""}" data-theme-id="${t.id}">
        <div class="theme-swatch" style="background:${t.swatch};"></div>
        <strong>${t.name}</strong>
        <small>${t.desc}</small>
      </button>
    `).join("");
    themeGrid.querySelectorAll("[data-theme-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await setTheme(btn.dataset.themeId);
        themeGrid.querySelectorAll(".theme-card").forEach((c) => c.classList.toggle("active", c === btn));
        showToast(`Tema diubah: ${btn.querySelector("strong").textContent}`);
      });
    });
  }

  // Custom Media Background (Photo / GIF / Video) — Permanen via IndexedDB
  bgUpload?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rec = await saveBgMedia(file);
      const p = await savePreferences({
        theme: "liquid-glass-media",
        backgroundType: rec.type,
        backgroundUrl: ""
      });
      await applyPreferences(p);
      showToast(`Background ${rec.type === "video" ? "video" : "foto/GIF"} disimpan permanen!`);
    } catch (err) {
      showToast("Gagal menyimpan media background.");
    }
  });


  // Custom per-account theme color editor
  const pickAccent = document.getElementById("pick-accent");
  const pickText = document.getElementById("pick-text");
  const pickBgStart = document.getElementById("pick-bg-start");
  const pickBgEnd = document.getElementById("pick-bg-end");
  if (pickAccent && prefs.accentColor) pickAccent.value = prefs.accentColor;
  if (pickText && prefs.customTextColor) pickText.value = prefs.customTextColor;
  if (pickBgStart && prefs.customBgStart) pickBgStart.value = prefs.customBgStart;
  if (pickBgEnd && prefs.customBgEnd) pickBgEnd.value = prefs.customBgEnd;

  const bindColor = (el, key) => {
    el?.addEventListener("input", async () => {
      const p = await savePreferences({ [key]: el.value });
      await applyPreferences(p);
    });
  };
  bindColor(pickAccent, "accentColor");
  bindColor(pickText, "customTextColor");
  bindColor(pickBgStart, "customBgStart");
  bindColor(pickBgEnd, "customBgEnd");

  document.getElementById("btn-reset-colors")?.addEventListener("click", async () => {
    const p = await savePreferences({
      accentColor: DEFAULT_PREFS.accentColor,
      customTextColor: "",
      customBgStart: "",
      customBgEnd: ""
    });
    await applyPreferences(p);
    showToast("Warna dikembalikan ke bawaan tema");
  });


  document.getElementById("btn-clear-bg")?.addEventListener("click", async () => {
    await clearBgMedia();
    const p = await savePreferences({ theme: "liquid-glass", backgroundType: "default", backgroundUrl: "" });
    await applyPreferences(p);
    showToast("Background dikembalikan ke bawaan");
  });

  if (brightnessSlider) {
    brightnessSlider.value = String(prefs.brightness ?? 0.85);
    brightnessSlider.addEventListener("input", async () => {
      const p = await savePreferences({ brightness: Number(brightnessSlider.value) });
      applyPreferences(p);
    });
  }

  if (reducedMotionToggle) {
    reducedMotionToggle.checked = Boolean(prefs.reducedMotion);
    reducedMotionToggle.addEventListener("change", async () => {
      const p = await savePreferences({ reducedMotion: reducedMotionToggle.checked });
      applyPreferences(p);
    });
  }

  document.getElementById("btn-reset-appearance")?.addEventListener("click", async () => {
    const p = await savePreferences(DEFAULT_PREFS);
    applyPreferences(p);
    showToast("Tampilan dikembalikan ke default");
    setTimeout(() => location.reload(), 400);
  });

  document.getElementById("btn-notif-perm")?.addEventListener("click", async () => {
    const status = await requestNotificationPermission();
    showToast(`Status notifikasi: ${status}`);
  });
}
