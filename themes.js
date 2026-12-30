/* ============================================================
   NAYZXY — Appearance & Logo Engine (themes.js)
   13 tema, custom background foto/video/GIF, dan 8 logo + upload.
   ============================================================ */

import { NAYZXY_CONFIG, resolvePath } from "./config.js";
import { getPreferences, savePreferences } from "./storage.js";

export function getActiveLogoSrc(prefs) {
  if (prefs?.customLogoUrl) return prefs.customLogoUrl;
  const found = NAYZXY_CONFIG.LOGOS.find((l) => l.id === prefs?.logoId) || NAYZXY_CONFIG.LOGOS[0];
  return resolvePath(found.file);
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

export function applyPreferences(prefs) {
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
  if (prefs.accentColor) root.setProperty("--accent", prefs.accentColor);

  // Render custom media background if selected
  const bgLayer = ensureBgLayer();
  bgLayer.innerHTML = "";
  if (prefs.backgroundUrl && prefs.backgroundType !== "default") {
    if (prefs.backgroundType === "video") {
      const v = document.createElement("video");
      v.src = prefs.backgroundUrl;
      v.autoplay = true;
      v.loop = true;
      v.muted = true;
      v.playsInline = true;
      bgLayer.appendChild(v);
    } else {
      const img = document.createElement("img");
      img.src = prefs.backgroundUrl;
      img.alt = "Background";
      bgLayer.appendChild(img);
    }
  }

  // Update any dynamic logo elements in UI
  const logoSrc = getActiveLogoSrc(prefs);
  document.querySelectorAll("[data-nayzxy-logo]").forEach((img) => {
    img.src = logoSrc;
  });
}

export async function bootTheme() {
  const prefs = await getPreferences();
  applyPreferences(prefs);
  return prefs;
}

export async function setTheme(themeId) {
  const prefs = await savePreferences({ theme: themeId });
  applyPreferences(prefs);
  return prefs;
}

export async function setLogo(logoId, customLogoUrl = "") {
  const prefs = await savePreferences({ logoId, customLogoUrl });
  applyPreferences(prefs);
  return prefs;
}
