import { initAppShell, toast } from "./app.js";

const KEY = "nayzxy_lockscreen_v1";
const STYLES = ["poster", "klasik", "raksasa", "minim", "sinema", "piringan"];
const LABELS = { poster: "POSTER", klasik: "KLASIK", raksasa: "RAKSASA", minim: "MINIM", sinema: "SINEMA", piringan: "PIRINGAN" };
const DEFAULTS = {
  activeStyle: "poster",
  clockFmt: "auto",
  clockZero: "auto",
  showDate: true,
  dateFmt: "auto",
  dateCase: "auto",
  miniDisc: true,
  bgType: "gradasi",
  dim: 0,
  bgTint: "",
  lyricTint: "#9dd6ff",
  bigWord: true,
  lyricSize: "sedang",
  nextLyric: true,
  showPlayer: true,
  wave: true,
  wordFx: "kabur",
  bgMotion: "auto",
};

function load() {
  try { return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) || "{}")) }; } catch { return { ...DEFAULTS }; }
}
function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }

initAppShell({ page: "lockscreen-settings" });
const st = load();

const carousel = document.getElementById("ls-carousel");
const dotsWrap = document.getElementById("ls-dots");
const activeLbl = document.getElementById("ls-active-label");
const sheetTitle = document.getElementById("ls-sheet-title");
const sheet = document.getElementById("ls-sheet");

// Render dots
STYLES.forEach((s, idx) => {
  const d = document.createElement("span");
  d.className = "nx-ls-dot" + (s === st.activeStyle ? " active" : "");
  d.addEventListener("click", () => {
    const slide = carousel.children[idx];
    slide?.scrollIntoView({ behavior: "smooth", inline: "center" });
  });
  dotsWrap.appendChild(d);
});

function updateDots(styleName) {
  st.activeStyle = styleName;
  activeLbl.textContent = LABELS[styleName] || styleName.toUpperCase();
  sheetTitle.textContent = (LABELS[styleName] || styleName).charAt(0) + (LABELS[styleName] || styleName).slice(1).toLowerCase();
  Array.from(dotsWrap.children).forEach((d, i) => d.classList.toggle("active", STYLES[i] === styleName));
}

// Detect active slide on scroll
let scrollT = null;
carousel.addEventListener("scroll", () => {
  clearTimeout(scrollT);
  scrollT = setTimeout(() => {
    const center = carousel.scrollLeft + carousel.clientWidth / 2;
    let best = 0, minDist = Infinity;
    Array.from(carousel.children).forEach((el, i) => {
      const c = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(c - center);
      if (dist < minDist) { minDist = dist; best = i; }
    });
    updateDots(STYLES[best]);
  }, 60);
});

// Apply visual state to cards
function applyVisuals() {
  document.querySelectorAll(".nx-ls-card").forEach((card) => {
    const dim = card.querySelector(".nx-ls-dim-layer");
    if (dim) dim.style.background = `rgba(0,0,0,${st.dim / 100})`;
    if (st.bgTint) card.style.background = `linear-gradient(160deg, ${st.bgTint}66, #06090f 80%)`;
    else card.style.background = "";
    card.querySelectorAll(".nx-ls-date").forEach((el) => {
      el.style.display = st.showDate ? "" : "none";
      el.style.textTransform = st.dateCase === "upper" ? "uppercase" : st.dateCase === "lower" ? "lowercase" : st.dateCase === "cap" ? "capitalize" : "";
    });
    card.querySelectorAll(".nx-ls-disc").forEach((el) => el.style.display = st.miniDisc ? "" : "none");
    card.querySelectorAll(".nx-ls-mini-player").forEach((el) => el.style.display = st.showPlayer ? "" : "none");
    card.querySelectorAll(".nx-ls-lyric").forEach((el) => {
      el.style.color = st.lyricTint || "";
      el.style.fontSize = st.lyricSize === "kecil" ? "0.86rem" : st.lyricSize === "besar" ? "1.18rem" : "1rem";
    });
  });
  document.getElementById("ls-dim-val").textContent = `${st.dim}%`;
}

// Swatches
const bgSwatches = ["", "#ff6b6b", "#ffb84d", "#39d98a", "#00d4ff", "#4f8eff", "#9d5cff", "#ff4fd8"];
const bgSwWrap = document.getElementById("ls-bg-swatches");
bgSwatches.forEach((hex) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "nx-ls-sw" + (st.bgTint === hex ? " active" : "");
  b.style.background = hex || "linear-gradient(135deg,#222,#555)";
  b.addEventListener("click", () => {
    st.bgTint = hex;
    bgSwWrap.querySelectorAll(".nx-ls-sw").forEach((x) => x.classList.toggle("active", x === b));
    applyVisuals();
  });
  bgSwWrap.appendChild(b);
});

const lyrSwatches = ["#9dd6ff", "#ffffff", "#ff6b6b", "#ffb84d", "#39d98a", "#e2b2ff", "#ffadd6"];
const lyrSwWrap = document.getElementById("ls-lyric-swatches");
lyrSwatches.forEach((hex) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "nx-ls-sw" + (st.lyricTint === hex ? " active" : "");
  b.style.background = hex;
  b.addEventListener("click", () => {
    st.lyricTint = hex;
    lyrSwWrap.querySelectorAll(".nx-ls-sw").forEach((x) => x.classList.toggle("active", x === b));
    applyVisuals();
  });
  lyrSwWrap.appendChild(b);
});

// Segmented helpers
function bindSeg(id, key) {
  const w = document.getElementById(id);
  if (!w) return;
  w.querySelectorAll(".nx-seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.val === st[key]);
    b.addEventListener("click", () => {
      st[key] = b.dataset.val;
      w.querySelectorAll(".nx-seg-btn").forEach((x) => x.classList.toggle("active", x === b));
      applyVisuals();
    });
  });
}
bindSeg("ls-clock-fmt", "clockFmt");
bindSeg("ls-clock-zero", "clockZero");
bindSeg("ls-date-case", "dateCase");
bindSeg("ls-lyric-size", "lyricSize");
bindSeg("ls-word-fx", "wordFx");
bindSeg("ls-bg-motion", "bgMotion");

const bindCheck = (id, key) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.checked = !!st[key];
  el.addEventListener("change", () => { st[key] = el.checked; applyVisuals(); });
};
bindCheck("ls-show-date", "showDate");
bindCheck("ls-mini-disc", "miniDisc");
bindCheck("ls-big-word", "bigWord");
bindCheck("ls-next-lyric", "nextLyric");
bindCheck("ls-show-player", "showPlayer");
bindCheck("ls-wave", "wave");

document.getElementById("ls-dim")?.addEventListener("input", (e) => {
  st.dim = Number(e.target.value);
  applyVisuals();
});

document.getElementById("btn-ls-customize")?.addEventListener("click", () => sheet.classList.remove("hidden"));
document.getElementById("btn-ls-cancel")?.addEventListener("click", () => sheet.classList.add("hidden"));
document.getElementById("btn-ls-done")?.addEventListener("click", () => {
  save(st);
  sheet.classList.add("hidden");
  toast(`Gaya layar kunci ${LABELS[st.activeStyle]} disimpan`);
});
document.getElementById("btn-ls-apply")?.addEventListener("click", () => {
  save(st);
  toast(`Gaya ${LABELS[st.activeStyle]} dipakai`);
});
document.getElementById("btn-ls-reset-quick")?.addEventListener("click", () => {
  Object.assign(st, DEFAULTS);
  save(st);
  applyVisuals();
  toast("Gaya layar kunci direset");
});
document.getElementById("btn-ls-reset-style")?.addEventListener("click", () => {
  Object.assign(st, DEFAULTS, { activeStyle: st.activeStyle });
  save(st);
  applyVisuals();
  toast("Gaya ini dikembalikan ke bawaan");
});

applyVisuals();
const startIdx = Math.max(0, STYLES.indexOf(st.activeStyle));
setTimeout(() => carousel.children[startIdx]?.scrollIntoView({ behavior: "instant", inline: "center" }), 30);
