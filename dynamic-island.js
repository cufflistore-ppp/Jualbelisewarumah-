import { initAppShell, toast } from "./app.js";

const KEY = "nayzxy_di_settings_v2";
const DEFAULTS = {
  enabled: true,
  style: "bening",
  preset: "kristal",
  cardMode: "kartu",
  coverAnim: "spin",
  tap: "open",
  hold: "pindah",
  autoClose: 5,
  haptic: true,
  landscape: true,
  fullscreen: false,
  accentMode: "sampul",
  textColor: "auto",
  eqColorMode: "teks",
  gloss: 125,
  blur: 75,
  border: "oto",
  glow: 0,
  glowColor: "aksen",
  alpha: 0,
  showArt: true,
  textMode: "tanpa",
  showEq: true,
  eqShape: "batang",
  width: 188,
  height: 32,
  radius: 100,
  mergeTop: false,
  lyricGap: "otomatis",
  posX: 0,
  posY: 10,
  widgetSize: "",
};

function loadState() {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) || "{}")) };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveState(s) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

function initSeg(id, currentVal, onChange) {
  const wrap = document.getElementById(id);
  if (!wrap) return;
  wrap.querySelectorAll(".nx-seg-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.val === String(currentVal));
    btn.addEventListener("click", () => {
      wrap.querySelectorAll(".nx-seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      onChange(btn.dataset.val);
    });
  });
}

initAppShell({ page: "dynamic-island" });
const st = loadState();
let expanded = false;
let pendingWidget = "";

const capsule = document.getElementById("di-preview-capsule");
const subColorPrev = document.getElementById("di-sub-preview-color");
const subCapPrev = document.getElementById("di-sub-preview-capsule");
const dragCap = document.getElementById("di-drag-capsule");
const posPhone = document.getElementById("di-pos-phone");

function applyPreview() {
  [capsule, subColorPrev, subCapPrev].forEach((el) => {
    if (!el) return;
    el.className = `nx-di-capsule style-${st.style}` + (el === capsule && expanded ? " expanded" : "");
    el.style.opacity = String(1 - st.alpha / 100);
    el.style.borderWidth = st.border === "0" ? "0px" : st.border === "oto" ? "1px" : `${st.border}px`;
    if (st.glow > 0) {
      const gc = st.glowColor === "putih" ? "255,255,255" : st.glowColor === "aplikasi" ? "125,95,255" : "88,166,255";
      el.style.boxShadow = `0 0 ${Math.round(st.glow * 0.28)}px rgba(${gc},${(st.glow / 120).toFixed(2)})`;
    } else {
      el.style.boxShadow = "";
    }
    if (!expanded || el !== capsule) {
      el.style.width = `${st.width}px`;
      el.style.height = `${st.height}px`;
    } else {
      el.style.width = "";
      el.style.height = "";
    }
    el.style.borderRadius = st.radius >= 95 ? "999px" : `${Math.round((st.radius / 100) * 24)}px`;
    const art = el.querySelector(".nx-di-art");
    if (art) {
      art.style.display = st.showArt ? "" : "none";
      art.classList.toggle("spin-slow", st.coverAnim === "spin");
    }
    const wv = el.querySelector(".nx-di-wave");
    if (wv) {
      wv.style.display = st.showEq ? "" : "none";
      wv.dataset.shape = st.eqShape;
    }
    if (st.textColor && st.textColor !== "auto") {
      el.style.color = st.textColor;
    } else {
      el.style.color = "";
    }
  });

  if (capsule) {
    capsule.dataset.cardMode = st.cardMode;
  }

  document.querySelectorAll("[data-di-style]").forEach((b) => b.classList.toggle("active", b.dataset.diStyle === st.style));
  document.querySelectorAll("[data-di-preset]").forEach((b) => b.classList.toggle("active", b.dataset.diPreset === st.preset));

  const setVal = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  setVal("di-gloss-val", `${st.gloss}%`);
  setVal("di-blur-val", `${st.blur}%`);
  setVal("di-glow-val", st.glow === 0 ? "Mati" : `${st.glow}%`);
  setVal("di-alpha-val", `${st.alpha}%`);
  setVal("di-width-val", `${st.width} dp`);
  setVal("di-height-val", `${st.height} dp`);
  setVal("di-radius-val", st.radius >= 95 ? "Kapsul" : `${st.radius}%`);
  setVal("di-autoclose-val", `${st.autoClose} dtk`);
  setVal("di-text-color-label", st.textColor === "auto" ? "Otomatis" : st.textColor);
  setVal("di-touch-label", st.tap === "play" ? "Putar / Jeda" : "Buka kartu");
  setVal("di-pos-label", st.width < 160 ? "Kecil" : st.width > 220 ? "Besar" : "Sedang");
  setVal("di-widget-chosen", st.widgetSize ? `Dipilih: ${st.widgetSize}` : "Pilih ukuran widget layar utama");

  if (dragCap) {
    dragCap.style.transform = `translate(calc(-50% + ${st.posX}px), ${st.posY}px)`;
    setVal("di-pos-coords", `Posisi: X ${st.posX} px, Y ${st.posY} px`);
  }
}

// Bind toggles & selects
const bindCheck = (id, key) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.checked = !!st[key];
  el.addEventListener("change", () => { st[key] = el.checked; saveState(st); applyPreview(); });
};
const bindSelect = (id, key) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.value = st[key];
  el.addEventListener("change", () => { st[key] = el.value; saveState(st); applyPreview(); });
};
const bindRange = (id, key) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.value = String(st[key]);
  el.addEventListener("input", () => { st[key] = Number(el.value); saveState(st); applyPreview(); });
};

bindCheck("di-enabled", "enabled");
bindCheck("di-show-art", "showArt");
bindCheck("di-show-eq", "showEq");
bindCheck("di-merge-top", "mergeTop");
bindCheck("di-haptic", "haptic");
bindCheck("di-landscape", "landscape");
bindCheck("di-fullscreen", "fullscreen");

bindSelect("di-card-mode", "cardMode");
bindSelect("di-cover-anim", "coverAnim");
bindSelect("di-tap", "tap");
bindSelect("di-accent-mode", "accentMode");

bindRange("di-gloss", "gloss");
bindRange("di-blur", "blur");
bindRange("di-glow", "glow");
bindRange("di-alpha", "alpha");
bindRange("di-width", "width");
bindRange("di-height", "height");
bindRange("di-radius", "radius");
bindRange("di-autoclose", "autoClose");

initSeg("di-eq-color-seg", st.eqColorMode, (v) => { st.eqColorMode = v; saveState(st); applyPreview(); });
initSeg("di-border-seg", st.border, (v) => { st.border = v; saveState(st); applyPreview(); });
initSeg("di-glow-color-seg", st.glowColor, (v) => { st.glowColor = v; saveState(st); applyPreview(); });
initSeg("di-text-mode-seg", st.textMode, (v) => { st.textMode = v; saveState(st); applyPreview(); });
initSeg("di-eq-shape-seg", st.eqShape, (v) => { st.eqShape = v; saveState(st); applyPreview(); });
initSeg("di-lyric-gap-seg", st.lyricGap, (v) => { st.lyricGap = v; saveState(st); applyPreview(); });
initSeg("di-hold-seg", st.hold, (v) => { st.hold = v; saveState(st); applyPreview(); });

capsule?.addEventListener("click", () => {
  expanded = !expanded;
  applyPreview();
});

document.querySelectorAll("[data-di-style]").forEach((btn) => {
  btn.addEventListener("click", () => {
    st.style = btn.dataset.diStyle;
    saveState(st);
    applyPreview();
  });
});

const presetMap = {
  malam: { style: "hitam", glow: 0, alpha: 0 },
  siang: { style: "putih", glow: 0, alpha: 0 },
  embun: { style: "buram", glow: 20, alpha: 10 },
  kristal: { style: "bening", glow: 0, alpha: 0 },
  senja: { style: "sampul", glow: 45, alpha: 5 },
};
document.querySelectorAll("[data-di-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const p = btn.dataset.diPreset;
    st.preset = p;
    Object.assign(st, presetMap[p] || {});
    saveState(st);
    applyPreview();
    toast(`Preset ${btn.textContent.trim()} dipakai`);
  });
});

// Subpanel openers / closers
const openPanel = (id) => document.getElementById(id)?.classList.remove("hidden");
document.getElementById("btn-di-color")?.addEventListener("click", () => openPanel("panel-di-color"));
document.getElementById("btn-di-capsule-opt")?.addEventListener("click", () => openPanel("panel-di-capsule"));
document.getElementById("btn-di-pos")?.addEventListener("click", () => openPanel("panel-di-pos"));
document.getElementById("btn-di-touch")?.addEventListener("click", () => openPanel("panel-di-touch"));
document.querySelectorAll("[data-close-panel]").forEach((btn) => {
  btn.addEventListener("click", () => document.getElementById(btn.dataset.closePanel)?.classList.add("hidden"));
});

document.getElementById("btn-di-perm")?.addEventListener("click", () => {
  toast("Izin overlay Android aktif untuk mode APK; mode web aktif otomatis");
});

document.getElementById("btn-di-reset")?.addEventListener("click", () => {
  Object.assign(st, DEFAULTS);
  saveState(st);
  location.reload();
});

// Drag & nudge capsule position
if (dragCap && posPhone) {
  let dragging = false;
  let startX = 0, startY = 0, origX = 0, origY = 0;
  dragCap.addEventListener("pointerdown", (e) => {
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    origX = st.posX;
    origY = st.posY;
    dragCap.setPointerCapture(e.pointerId);
  });
  dragCap.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    st.posX = Math.max(-70, Math.min(70, Math.round(origX + (e.clientX - startX))));
    st.posY = Math.max(4, Math.min(180, Math.round(origY + (e.clientY - startY))));
    applyPreview();
  });
  dragCap.addEventListener("pointerup", () => {
    dragging = false;
    saveState(st);
  });
}
document.querySelectorAll("[data-nudge]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const d = btn.dataset.nudge;
    if (d === "left") st.posX = Math.max(-70, st.posX - 6);
    if (d === "right") st.posX = Math.min(70, st.posX + 6);
    if (d === "up") st.posY = Math.max(4, st.posY - 6);
    if (d === "down") st.posY = Math.min(180, st.posY + 6);
    saveState(st);
    applyPreview();
  });
});

// HSL Text Color Modal
const swatches = ["#ffffff", "#d9d9d9", "#9dd6ff", "#88f7e2", "#e2b2ff", "#ffadd6", "#ff6b6b", "#ffb84d", "#ffea56", "#39d98a", "#00d4ff", "#4f8eff", "#9d5cff", "#ff4fd8"];
const swatchGrid = document.getElementById("di-swatches");
const swBar = document.getElementById("di-swatch-preview");
const hEl = document.getElementById("di-hsl-h");
const sEl = document.getElementById("di-hsl-s");
const lEl = document.getElementById("di-hsl-l");
const updateHslBar = () => {
  const c = `hsl(${hEl.value}, ${sEl.value}%, ${lEl.value}%)`;
  if (swBar) swBar.style.background = c;
  document.getElementById("di-h-val").textContent = hEl.value;
  document.getElementById("di-s-val").textContent = `${sEl.value}%`;
  document.getElementById("di-l-val").textContent = `${lEl.value}%`;
};
if (swatchGrid) {
  swatches.forEach((hex) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "nx-swatch-dot";
    b.style.background = hex;
    b.addEventListener("click", () => { if (swBar) swBar.style.background = hex; st.textColor = hex; });
    swatchGrid.appendChild(b);
  });
}
[hEl, sEl, lEl].forEach((el) => el?.addEventListener("input", () => {
  updateHslBar();
  st.textColor = `hsl(${hEl.value}, ${sEl.value}%, ${lEl.value}%)`;
}));
document.getElementById("btn-open-text-color")?.addEventListener("click", () => {
  updateHslBar();
  document.getElementById("modal-text-color")?.classList.remove("hidden");
});
document.getElementById("btn-apply-text-color")?.addEventListener("click", () => {
  saveState(st);
  applyPreview();
  document.getElementById("modal-text-color")?.classList.add("hidden");
  toast("Warna teks diterapkan");
});
document.getElementById("btn-auto-text-color")?.addEventListener("click", () => {
  st.textColor = "auto";
  saveState(st);
  applyPreview();
  document.getElementById("modal-text-color")?.classList.add("hidden");
});
document.getElementById("btn-cancel-text-color")?.addEventListener("click", () => {
  document.getElementById("modal-text-color")?.classList.add("hidden");
});

// Widget size + Tambahkan ke Desktop confirmation sheets
const wSheet = document.getElementById("sheet-widget-size");
const wConfirm = document.getElementById("sheet-widget-confirm");
document.getElementById("btn-add-widget")?.addEventListener("click", () => wSheet?.classList.remove("hidden"));
document.getElementById("btn-close-wsheet")?.addEventListener("click", () => wSheet?.classList.add("hidden"));
document.querySelectorAll("[data-wsize]").forEach((btn) => {
  btn.addEventListener("click", () => {
    pendingWidget = btn.dataset.wsize;
    wSheet?.classList.add("hidden");
    const label = pendingWidget === "Lirik 4x2" ? "Lirik" : `Kartu pemutar ${pendingWidget}`;
    document.getElementById("wconfirm-name").textContent = label;
    const prev = document.getElementById("wconfirm-preview");
    if (prev) {
      prev.className = "nx-wconfirm-prev " + (pendingWidget === "Lirik 4x2" ? "is-lyric" : "is-card");
      prev.innerHTML = pendingWidget === "Lirik 4x2"
        ? `<i></i><i class="w70"></i><i class="w85"></i><i class="w50"></i>`
        : `<img src="nayzxy-blue.png" alt=""><div><strong>NAYZXY</strong><span>${pendingWidget}</span></div>`;
    }
    wConfirm?.classList.remove("hidden");
  });
});
document.getElementById("btn-cancel-confirm-widget")?.addEventListener("click", () => wConfirm?.classList.add("hidden"));
document.getElementById("btn-confirm-add-widget")?.addEventListener("click", () => {
  st.widgetSize = pendingWidget;
  saveState(st);
  applyPreview();
  wConfirm?.classList.add("hidden");
  toast(`Widget ${pendingWidget} ditambahkan ke layar utama`);
});

applyPreview();
