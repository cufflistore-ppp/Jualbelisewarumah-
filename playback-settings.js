import { bootstrapPage, showToast } from "./app.js";

const KEY = "nayzxy_playback_prefs_v1";
const QUALITY_INFO = {
  hemat: { label: "Hemat", desc: "Rendah & hemat kuota (96 kbps)" },
  seimbang: { label: "Seimbang", desc: "Standar nyaman (160 kbps)" },
  jernih: { label: "Jernih", desc: "Tinggi di Wi-Fi dan data seluler (256 kbps)" },
  hifi: { label: "Hi-Fi", desc: "Maksimal & detail penuh (FLAC / Lossless)" }
};
const EQ_PRESETS = {
  Normal: [0, 0, 0, 0, 0],
  Bass: [7, 5, 0, -1, 0],
  Vokal: [-2, 1, 5, 4, 1],
  Rock: [5, 3, -1, 3, 6]
};
const DEFAULTS = {
  quality: "jernih",
  gap: "langsung",
  queueMode: "move",
  shuffle: "smart",
  loudness: "orig",
  bit: "16",
  dac: false,
  onOpen: "resume",
  onBt: "wait",
  onEnd: "radio",
  onDuck: "pause",
  onFs: "off",
  onClose: "keep",
  sleep: "0",
  eqPreset: "Normal",
  eqBands: [0, 0, 0, 0, 0]
};

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { return { ...DEFAULTS }; }
}
function save(p) { localStorage.setItem(KEY, JSON.stringify(p)); }

(async () => {
  await bootstrapPage("settings");
  const p = load();

  const qLabel = document.getElementById("pb-quality-label");
  const qDesc = document.getElementById("pb-quality-desc");
  function renderQuality() {
    const info = QUALITY_INFO[p.quality] || QUALITY_INFO.jernih;
    qLabel.textContent = info.label;
    qDesc.textContent = info.desc;
    document.querySelectorAll("[data-quality]").forEach((c) => c.classList.toggle("active", c.dataset.quality === p.quality));
  }
  document.querySelectorAll("[data-quality]").forEach((c) => {
    c.addEventListener("click", () => {
      p.quality = c.dataset.quality;
      save(p);
      renderQuality();
      showToast(`Kualitas diatur ke ${QUALITY_INFO[p.quality].label}`);
    });
  });

  const bindSel = (id, key, onMsg) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = String(p[key]);
    el.addEventListener("change", () => {
      p[key] = el.value;
      save(p);
      if (key === "sleep" && Number(el.value) > 0) {
        localStorage.setItem("nayzxy_sleep_until", String(Date.now() + Number(el.value) * 60000));
        showToast(`Timer tidur disetel ${el.value} menit`);
      } else {
        showToast(onMsg || "Pengaturan pemutaran disimpan");
      }
    });
  };
  const bindChk = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.checked = !!p[key];
    el.addEventListener("change", () => { p[key] = el.checked; save(p); showToast("Disimpan"); });
  };

  bindSel("pb-gap", "gap");
  bindSel("pb-queue-mode", "queueMode");
  bindSel("pb-shuffle", "shuffle");
  bindSel("pb-loudness", "loudness");
  bindSel("pb-bit", "bit");
  bindChk("pb-dac", "dac");
  bindSel("pb-on-open", "onOpen");
  bindSel("pb-on-bt", "onBt");
  bindSel("pb-on-end", "onEnd");
  bindSel("pb-on-duck", "onDuck");
  bindSel("pb-on-fs", "onFs");
  bindSel("pb-on-close", "onClose");
  bindSel("pb-sleep", "sleep");

  // Equalizer modal
  const eqModal = document.getElementById("eq-modal");
  const eqLabel = document.getElementById("pb-eq-label");
  const bandInputs = Array.from(document.querySelectorAll("[data-band]"));
  function renderEq() {
    eqLabel.textContent = p.eqPreset;
    bandInputs.forEach((inp, i) => { inp.value = String(p.eqBands[i] ?? 0); });
    document.querySelectorAll("[data-eq]").forEach((b) => b.classList.toggle("active", b.dataset.eq === p.eqPreset));
  }
  document.getElementById("btn-open-eq")?.addEventListener("click", () => { eqModal.classList.remove("hidden"); renderEq(); });
  document.getElementById("btn-close-eq")?.addEventListener("click", () => eqModal.classList.add("hidden"));
  eqModal?.addEventListener("click", (e) => { if (e.target === eqModal) eqModal.classList.add("hidden"); });
  document.querySelectorAll("[data-eq]").forEach((btn) => {
    btn.addEventListener("click", () => {
      p.eqPreset = btn.dataset.eq;
      p.eqBands = [...(EQ_PRESETS[p.eqPreset] || EQ_PRESETS.Normal)];
      save(p);
      renderEq();
    });
  });
  bandInputs.forEach((inp, i) => {
    inp.addEventListener("input", () => {
      p.eqPreset = "Kustom";
      p.eqBands[i] = Number(inp.value);
      save(p);
      eqLabel.textContent = "Kustom";
      document.querySelectorAll("[data-eq]").forEach((b) => b.classList.remove("active"));
    });
  });

  document.getElementById("btn-pb-custom")?.addEventListener("click", () => {
    showToast("Atur kualitas Wi-Fi & data seluler lewat menu di atas.");
  });
  document.getElementById("btn-morning")?.addEventListener("click", () => {
    showToast("Musik pagi akan tersedia penuh di versi APK.");
  });
  document.getElementById("btn-routine")?.addEventListener("click", () => {
    showToast("Rutinitas jadwal musik tersedia di versi APK.");
  });
  document.getElementById("btn-battery-opt")?.addEventListener("click", () => {
    showToast("Saat di APK: Pengaturan HP > Baterai > Jangan optimalkan NAYZXY.");
  });

  renderQuality();
  renderEq();
})();
