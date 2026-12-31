import { bootstrapPage, showToast } from "./app.js";

const KEY = "nayzxy_lyrics_prefs_v1";
const DEFAULTS = {
  style: "baris",
  align: "left",
  duet: true,
  size: 25,
  spacing: "sedang",
  follow: true,
  dim: true,
  dots: true,
  tapSeek: true,
  fullscreen: true,
  coverMode: "now",
  lockscreen: true,
  lockStyle: "poster",
  lang: "auto"
};

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { return { ...DEFAULTS }; }
}

function save(p) {
  localStorage.setItem(KEY, JSON.stringify(p));
}

(async () => {
  await bootstrapPage("settings");
  const p = load();
  const preview = document.getElementById("lyrics-preview-card");

  function applyPreview() {
    preview.className = `nx-lyrics-preview mode-${p.style} align-${p.align} spacing-${p.spacing}` +
      (p.duet ? " duet-on" : "") + (p.dim ? " dim-on" : "");
    preview.style.setProperty("--lp-size", `${p.size}px`);
    document.querySelectorAll("[data-style]").forEach((b) => b.classList.toggle("active", b.dataset.style === p.style));
    document.querySelectorAll("[data-align]").forEach((b) => b.classList.toggle("active", b.dataset.align === p.align));
    document.querySelectorAll("[data-spacing]").forEach((b) => b.classList.toggle("active", b.dataset.spacing === p.spacing));
  }

  document.querySelectorAll("[data-style]").forEach((btn) => {
    btn.addEventListener("click", () => { p.style = btn.dataset.style; save(p); applyPreview(); });
  });
  document.querySelectorAll("[data-align]").forEach((btn) => {
    btn.addEventListener("click", () => { p.align = btn.dataset.align; save(p); applyPreview(); });
  });
  document.querySelectorAll("[data-spacing]").forEach((btn) => {
    btn.addEventListener("click", () => { p.spacing = btn.dataset.spacing; save(p); applyPreview(); });
  });

  const bindCheck = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.checked = !!p[key];
    el.addEventListener("change", () => { p[key] = el.checked; save(p); applyPreview(); showToast("Pengaturan lirik disimpan"); });
  };
  const bindVal = (id, key, isNum = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = String(p[key]);
    el.addEventListener("input", () => { p[key] = isNum ? Number(el.value) : el.value; save(p); applyPreview(); });
    el.addEventListener("change", () => { p[key] = isNum ? Number(el.value) : el.value; save(p); applyPreview(); showToast("Pengaturan lirik disimpan"); });
  };

  bindCheck("lyr-duet", "duet");
  bindCheck("lyr-follow", "follow");
  bindCheck("lyr-dim", "dim");
  bindCheck("lyr-dots", "dots");
  bindCheck("lyr-tap-seek", "tapSeek");
  bindCheck("lyr-fullscreen", "fullscreen");
  bindCheck("lyr-lockscreen", "lockscreen");
  bindVal("lyr-size", "size", true);
  bindVal("lyr-cover-mode", "coverMode");
  bindVal("lyr-lock-style", "lockStyle");
  bindVal("lyr-lang", "lang");

  document.getElementById("btn-overlay-info")?.addEventListener("click", () => {
    showToast("Saat di-build ke APK: buka Info Aplikasi > Tampil di atas aplikasi lain.");
  });

  applyPreview();
})();
