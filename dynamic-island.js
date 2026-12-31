import { bootstrapPage, showToast } from "./app.js";

const KEY = "nayzxy_di_prefs_v1";
const DEFAULTS = { enabled: true, style: "bening" };

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { return { ...DEFAULTS }; }
}
function save(p) { localStorage.setItem(KEY, JSON.stringify(p)); }

(async () => {
  await bootstrapPage("settings");
  const p = load();
  const capsule = document.getElementById("di-preview-capsule");
  const toggle = document.getElementById("di-enabled");

  function render() {
    capsule.className = `nx-di-capsule style-${p.style}` + (capsule.classList.contains("expanded") ? " expanded" : "");
    capsule.style.opacity = p.enabled ? "1" : "0.4";
    document.querySelectorAll("[data-di-style]").forEach((b) => {
      b.classList.toggle("active", b.dataset.diStyle === p.style);
    });
  }

  toggle.checked = !!p.enabled;
  toggle.addEventListener("change", () => {
    p.enabled = toggle.checked;
    save(p);
    render();
    showToast(p.enabled ? "Dynamic Island aktif" : "Dynamic Island dimatikan");
  });

  capsule.addEventListener("click", () => {
    capsule.classList.toggle("expanded");
  });

  document.querySelectorAll("[data-di-style]").forEach((btn) => {
    btn.addEventListener("click", () => {
      p.style = btn.dataset.diStyle;
      save(p);
      render();
      showToast(`Gaya kapsul: ${btn.textContent.trim()}`);
    });
  });

  document.querySelectorAll("[data-di-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const map = { malam: "hitam", siang: "putih", embun: "buram" };
      p.style = map[btn.dataset.diPreset] || "bening";
      save(p);
      render();
      showToast(`Preset diterapkan: ${btn.textContent.trim()}`);
    });
  });

  document.getElementById("btn-di-perm")?.addEventListener("click", () => {
    showToast("Pada mode web izin otomatis aktif. Di APK, aktifkan Tampil di atas aplikasi lain.");
  });

  render();
})();

// === Extended v5 controls: Atur & Ukuran Widget ===
document.addEventListener("DOMContentLoaded", () => {
  const sheet = document.getElementById("sheet-widget-size");
  const chosen = document.getElementById("di-widget-chosen");
  const savedW = localStorage.getItem("nayzxy_widget_size");
  if (savedW && chosen) chosen.textContent = `Ukuran dipilih: ${savedW}`;

  document.getElementById("btn-add-widget")?.addEventListener("click", () => sheet?.classList.remove("hidden"));
  document.getElementById("btn-close-wsheet")?.addEventListener("click", () => sheet?.classList.add("hidden"));
  sheet?.addEventListener("click", (e) => { if (e.target === sheet) sheet.classList.add("hidden"); });

  sheet?.querySelectorAll("[data-wsize]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sz = btn.dataset.wsize;
      localStorage.setItem("nayzxy_widget_size", sz);
      if (chosen) chosen.textContent = `Ukuran dipilih: ${sz}`;
      sheet.classList.add("hidden");
    });
  });

  document.getElementById("btn-di-reset")?.addEventListener("click", () => {
    localStorage.removeItem("nayzxy_di_prefs_v1");
    localStorage.removeItem("nayzxy_widget_size");
    location.reload();
  });

  document.getElementById("di-size")?.addEventListener("change", (e) => {
    const cap = document.getElementById("di-preview-capsule");
    if (!cap) return;
    const scale = e.target.value === "kecil" ? "0.9" : e.target.value === "besar" ? "1.12" : "1";
    cap.style.transform = `scale(${scale})`;
  });
});
