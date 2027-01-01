
function hexToLum(hex) {
  const clean = (hex || "").replace("#", "");
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
function rgbToLum(rgb) {
  const m = (rgb || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return null;
  return 0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3]);
}
function applyAutoContrast(prefs) {
  let lum = prefs.customBgStart ? hexToLum(prefs.customBgStart) : null;
  if (lum === null) {
    const lightThemes = ["minimal-flat", "neumorphism", "swiss-grid", "claymorphism", "glass-light", "apple-light", "paper-sepia"];
    if (lightThemes.includes(prefs.theme)) lum = 220;
    else lum = rgbToLum(getComputedStyle(document.body).backgroundColor) ?? 30;
  }
  const mode = lum >= 140 ? "light" : "dark";
  document.documentElement.setAttribute("data-contrast", mode);
  document.body.setAttribute("data-contrast", mode);
}
/* ============================================================
   NAYZXY — Appearance & Logo Engine (themes.js)
   - 13 tema tampilan
   - Background permanen Foto / GIF / Video via IndexedDB
   - 8 varian logo bawaan (ikut mengganti favicon, apple-touch-icon,
     & dynamic PWA manifest icon)
   ============================================================ */

import { NAYZXY_CONFIG, resolvePath } from "./config.js";
import { getPreferences, savePreferences } from "./storage.js";
import { loadBgMedia } from "./bg-media.js";

let activeBlobUrl = null;
let lastManifestUrl = null;

export function getActiveLogoSrc(prefs) {
  const found = NAYZXY_CONFIG.LOGOS.find((l) => l.id === prefs?.logoId) || NAYZXY_CONFIG.LOGOS[0];
  return resolvePath(found.file);
}

function updateAppIcons(logoSrc) {
  try {
    const absLogo = new URL(logoSrc, location.href).href;

    // Update favicon
    let fav = document.querySelector('link[rel="icon"]');
    if (!fav) {
      fav = document.createElement("link");
      fav.rel = "icon";
      document.head.appendChild(fav);
    }
    fav.href = absLogo;

    // Update apple-touch-icon
    let apple = document.querySelector('link[rel="apple-touch-icon"]');
    if (!apple) {
      apple = document.createElement("link");
      apple.rel = "apple-touch-icon";
      document.head.appendChild(apple);
    }
    apple.href = absLogo;

    // Dynamic PWA manifest icon (for Add to Home Screen)
    const manifestObj = {
      name: "NAYZXY\u2013RAFYAN.DEV",
      short_name: "NAYZXY\u2013RAFYAN.DEV",
      start_url: new URL("index.html", location.href).href,
      display: "standalone",
      background_color: "#000000",
      theme_color: "#000000",
      icons: [
        { src: absLogo, sizes: "192x192", type: "image/png", purpose: "any maskable" },
        { src: absLogo, sizes: "512x512", type: "image/png", purpose: "any maskable" }
      ]
    };
    const mUrl = URL.createObjectURL(new Blob([JSON.stringify(manifestObj)], { type: "application/manifest+json" }));
    let mLink = document.querySelector('link[rel="manifest"]');
    if (mLink) {
      if (lastManifestUrl) URL.revokeObjectURL(lastManifestUrl);
      mLink.href = mUrl;
      lastManifestUrl = mUrl;
    }
  } catch (_) {}
}

export function ensureBgLayer() {
  if (!document.getElementById("nayzxy-bg-layer")) {
    const layer = document.createElement("div");
    layer.id = "nayzxy-bg-layer";
    const overlay = document.createElement("div");
    overlay.id = "nayzxy-bg-overlay";
    document.body.prepend(overlay);
    document.body.prepend(layer);
  }
  return document.getElementById("nayzxy-bg-layer");
}

function renderBgElement(type, src) {
  const bgLayer = ensureBgLayer();
  bgLayer.innerHTML = "";
  if (!src) return;
  if (type === "video") {
    const v = document.createElement("video");
    v.src = src;
    v.autoplay = true;
    v.loop = true;
    v.muted = true;
    v.playsInline = true;
    v.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;";
    bgLayer.appendChild(v);
    v.play().catch(() => {});
  } else {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "Background";
    img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;";
    bgLayer.appendChild(img);
  }
}

export async function applyPreferences(prefs) {
  const theme = prefs.theme || "liquid-glass";
  document.documentElement.setAttribute("data-theme", theme);
  document.body.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-reduced-motion", String(!!prefs.reducedMotion));

  const root = document.documentElement.style;
  root.setProperty("--media-brightness", String(prefs.brightness ?? 0.85));
  root.setProperty("--glass-opacity", String(prefs.glassOpacity ?? 0.16));
  root.setProperty("--lyric-size", `${prefs.lyricSize ?? 1.3}rem`);
  root.setProperty("--reader-size", `${prefs.readerSize ?? 17}px`);
  root.setProperty("--reader-line", String(prefs.readerLine ?? 1.75));
  if (prefs.accentColor) {
    root.setProperty("--accent", prefs.accentColor);
  }
  if (prefs.customBgStart || prefs.customBgEnd) {
    const s = prefs.customBgStart || "#0b1020";
    const e = prefs.customBgEnd || s;
    document.body.style.background = `linear-gradient(160deg, ${s} 0%, ${e} 100%) fixed`;
    document.documentElement.style.background = s;
  } else {
    document.body.style.background = "";
    document.documentElement.style.background = "";
  }
  if (prefs.customTextColor) {
    root.setProperty("--text-color", prefs.customTextColor);
    root.setProperty("--text", prefs.customTextColor);
  } else {
    root.removeProperty("--text-color");
    root.removeProperty("--text");
  }
  // Sync browser/status bar theme-color dynamically (no stuck dark-blue bar!)
  let metaTc = document.querySelector('meta[name="theme-color"]');
  if (!metaTc) {
    metaTc = document.createElement("meta");
    metaTc.name = "theme-color";
    document.head.appendChild(metaTc);
  }
  const computedBg = prefs.customBgStart || getComputedStyle(document.body).backgroundColor || "transparent";
  metaTc.content = (computedBg && computedBg !== "rgba(0, 0, 0, 0)") ? computedBg : "#000000";

  // Persistent custom background (Foto / GIF / Video) from IndexedDB
  if (prefs.backgroundType && prefs.backgroundType !== "default") {
    const rec = await loadBgMedia();
    if (rec?.blob) {
      if (activeBlobUrl) URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = URL.createObjectURL(rec.blob);
      renderBgElement(rec.type || prefs.backgroundType, activeBlobUrl);
    } else if (prefs.backgroundUrl && !prefs.backgroundUrl.startsWith("blob:")) {
      renderBgElement(prefs.backgroundType, prefs.backgroundUrl);
    } else {
      ensureBgLayer().innerHTML = "";
    }
  } else {
    ensureBgLayer().innerHTML = "";
  }

  // Update in-app logo images + tab favicon + apple-touch-icon + dynamic manifest
  const logoSrc = getActiveLogoSrc(prefs);
  document.querySelectorAll("[data-nayzxy-logo]").forEach((img) => {
    img.src = logoSrc;
  });
  updateAppIcons(logoSrc);
  applyAutoContrast(prefs);
}

export async function bootTheme() {
  const prefs = await getPreferences();
  await applyPreferences(prefs);
  return prefs;
}

export async function setTheme(themeId) {
  const prefs = await savePreferences({ theme: themeId });
  await applyPreferences(prefs);
  return prefs;
}

export async function setLogo(logoId) {
  const prefs = await savePreferences({ logoId, customLogoUrl: "" });
  await applyPreferences(prefs);
  return prefs;
}
