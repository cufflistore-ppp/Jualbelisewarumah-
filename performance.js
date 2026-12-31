import { bootstrapPage, showToast } from "./app.js";

const KEY = "nayzxy_perf_prefs_v1";
const PRESETS = {
  saver:    { flags: [false, false, false, false, false, false, true, false, false], imgQ: "eco", vidQ: "480p", label: "Hemat daya" },
  balanced: { flags: [false, false, false, true, true, false, true, true, true], imgQ: "normal", vidQ: "1080p", label: "Seimbang" },
  high:     { flags: [true, true, true, true, true, true, true, true, true], imgQ: "high", vidQ: "1080p", label: "Maksimal" }
};
const DEFAULTS = { mode: "balanced", ...PRESETS.balanced, lastBench: "" };

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { ...DEFAULTS, ...raw, flags: Array.isArray(raw.flags) && raw.flags.length === 9 ? raw.flags : [...PRESETS.balanced.flags] };
  } catch { return { ...DEFAULTS, flags: [...PRESETS.balanced.flags] }; }
}
function save(p) { localStorage.setItem(KEY, JSON.stringify(p)); }

(async () => {
  await bootstrapPage("settings");
  const p = load();
  const modeSel = document.getElementById("perf-mode-sel");
  const modeName = document.getElementById("perf-mode-name");
  const badge = document.getElementById("perf-badge");
  const activeNum = document.getElementById("perf-active-num");
  const activeTxt = document.getElementById("perf-active-txt");
  const imgQ = document.getElementById("pf-img-q");
  const vidQ = document.getElementById("pf-vid-q");
  const benchRes = document.getElementById("bench-res");
  const checkIds = [0, 1, 2, 3, 4, 5, 7];

  function render() {
    const count = p.flags.filter(Boolean).length;
    activeNum.textContent = String(count);
    activeTxt.textContent = `${count} dari 9 efek aktif`;
    modeSel.value = p.mode;
    badge.textContent = p.mode === "custom" ? "KUSTOM" : "OTOMATIS";
    modeName.textContent = p.mode === "custom" ? "Kustom" : (PRESETS[p.mode]?.label || "Seimbang");
    imgQ.value = p.imgQ;
    vidQ.value = p.vidQ;
    checkIds.forEach((idx) => {
      const el = document.getElementById(`pf-${idx}`);
      if (el) el.checked = !!p.flags[idx];
    });
    document.querySelectorAll("#perf-meter .nx-pm-col").forEach((col, i) => {
      col.classList.toggle("on", !!p.flags[i]);
    });
    document.documentElement.classList.toggle("reduced-motion", !p.flags[4]);
    if (p.lastBench) benchRes.textContent = p.lastBench;
  }

  modeSel.addEventListener("change", () => {
    p.mode = modeSel.value;
    if (PRESETS[p.mode]) {
      p.flags = [...PRESETS[p.mode].flags];
      p.imgQ = PRESETS[p.mode].imgQ;
      p.vidQ = PRESETS[p.mode].vidQ;
    }
    save(p);
    render();
    showToast(`Mode performa: ${modeName.textContent}`);
  });

  checkIds.forEach((idx) => {
    const el = document.getElementById(`pf-${idx}`);
    el?.addEventListener("change", () => {
      p.flags[idx] = el.checked;
      p.mode = "custom";
      save(p);
      render();
    });
  });

  imgQ.addEventListener("change", () => {
    p.imgQ = imgQ.value;
    p.flags[6] = p.imgQ !== "eco";
    p.mode = "custom";
    save(p);
    render();
  });

  vidQ.addEventListener("change", () => {
    p.vidQ = vidQ.value;
    p.flags[8] = p.vidQ === "1080p";
    p.mode = "custom";
    save(p);
    render();
  });

  document.getElementById("btn-bench")?.addEventListener("click", () => {
    benchRes.textContent = "Menguji frame rate...";
    let frames = 0;
    const start = performance.now();
    function tick(now) {
      frames++;
      if (now - start < 900) {
        requestAnimationFrame(tick);
      } else {
        const fps = Math.round((frames * 1000) / (now - start));
        const rec = fps >= 80 ? "Maksimal" : fps >= 48 ? "Seimbang" : "Hemat daya";
        p.lastBench = `Terakhir: cocok ${rec}, ${fps} fps`;
        save(p);
        render();
        showToast(`Hasil tes: ${fps} fps (${rec})`);
      }
    }
    requestAnimationFrame(tick);
  });

  render();
})();
