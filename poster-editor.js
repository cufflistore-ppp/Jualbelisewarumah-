/* ============================================================
   NAYZXY — Poster Creator Studio v2 (poster-editor.js)
   3 mode visual berbeda:
   - Musik : Sampul lagu + piringan vinyl glow + judul & artis
   - Buku  : Sampul buku vertikal + efek tulang buku + penulis
   - Film  : Poster bioskop + lubang pita film + rating & tahun
   Mendukung upload foto sampul dari galeri & branding wajib NAYZXY.
   ============================================================ */

import { bootstrapPage } from "./app.js";
import { getPreferences } from "./storage.js";
import { getActiveLogoSrc } from "./themes.js";
import { showToast } from "./notifications.js";

const MAX_ITEMS = 6;

const PRESETS = [
  { id: "konser", name: "Konser", bg1: "#3b0764", bg2: "#0f172a" },
  { id: "kamar",  name: "Kamar",  bg1: "#451a03", bg2: "#1c1917" },
  { id: "hujan",  name: "Hujan",  bg1: "#164e63", bg2: "#0f172a" },
  { id: "kota",   name: "Kota",   bg1: "#1e3a8a", bg2: "#090d16" },
  { id: "senja",  name: "Senja",  bg1: "#9a3412", bg2: "#31102f" },
  { id: "galeri", name: "Galeri", bg1: "#334155", bg2: "#09090b" }
];

const LAYOUTS = ["kisi", "rak", "menara", "utama", "lingkar", "korsel", "tumpuk", "tangga", "pita"];

const DEFAULT_ITEMS = {
  Musik: [
    { label: "Musik", title: "Kenangan Manis", sub: "Pamungkas", c1: "#ec4899", c2: "#6366f1", cover: "" },
    { label: "Musik", title: "Takut", sub: "Idgitaf", c1: "#f59e0b", c2: "#dc2626", cover: "" },
    { label: "Musik", title: "Sedia Aku", sub: "Idgitaf", c1: "#14b8a6", c2: "#1d4ed8", cover: "" },
    { label: "Musik", title: "Nina", sub: ".Feast", c1: "#8b5cf6", c2: "#0f172a", cover: "" }
  ],
  Buku: [
    { label: "Buku", title: "Laut Bercerita", sub: "Leila S. Chudori", c1: "#0284c7", c2: "#0c4a6e", cover: "" },
    { label: "Buku", title: "Atomic Habits", sub: "James Clear", c1: "#d97706", c2: "#78350f", cover: "" },
    { label: "Buku", title: "Dilan 1990", sub: "Pidi Baiq", c1: "#059669", c2: "#064e3b", cover: "" },
    { label: "Buku", title: "Laskar Pelangi", sub: "Andrea Hirata", c1: "#e11d48", c2: "#4c0519", cover: "" }
  ],
  Film: [
    { label: "Film", title: "Interstellar", sub: "2014 · Sci-Fi", c1: "#1e3a8a", c2: "#020617", rate: "8.7", cover: "" },
    { label: "Film", title: "Demon Slayer", sub: "Anime · Action", c1: "#dc2626", c2: "#18181b", rate: "8.6", cover: "" },
    { label: "Film", title: "Endgame", sub: "2019 · Action", c1: "#7c3aed", c2: "#1e1b4b", rate: "8.4", cover: "" },
    { label: "Film", title: "Spirited Away", sub: "2001 · Fantasy", c1: "#0f766e", c2: "#042f2e", rate: "8.6", cover: "" }
  ]
};

function mergeUserCovers(cat) {
  const base = DEFAULT_ITEMS[cat].map((x) => ({ ...x }));
  try {
    const hist = JSON.parse(localStorage.getItem("nayzxy_guest_history") || "{}");
    const key = cat === "Musik" ? "music" : cat === "Buku" ? "book" : "film";
    const list = hist[key] || [];
    list.slice(0, 4).forEach((it, idx) => {
      if (it?.title && base[idx]) {
        base[idx].title = it.title;
        base[idx].sub = it.artist || it.author || it.genre || base[idx].sub;
        if (it.cover) base[idx].cover = it.cover;
      }
    });
  } catch (_) {}
  return base;
}

function loadImg(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function truncText(ctx, text, maxW) {
  let s = String(text || "");
  if (ctx.measureText(s).width <= maxW) return s;
  while (s.length > 2 && ctx.measureText(s + "...").width > maxW) s = s.slice(0, -1);
  return s + "...";
}

export async function initPosterEditor() {
  await bootstrapPage("account");
  const canvas = document.getElementById("poster-canvas");
  const ctx = canvas.getContext("2d");

  let category = "Musik";
  let items = mergeUserCovers("Musik");
  let ratio = "9:16";
  let preset = PRESETS[0];
  let layout = "kisi";
  let bgImg = null;
  let bgDim = 0.35;
  let bgBlur = 0;
  let glassStyle = "kristal";
  let stickerLabel = "";
  let stickerImg = null;
  let pendingItemCover = "";
  const coverCache = new Map();

  const prefs = await getPreferences();
  const logoImg = new Image();
  logoImg.crossOrigin = "anonymous";
  logoImg.src = getActiveLogoSrc(prefs);
  logoImg.onload = () => draw();

  async function ensureCovers() {
    for (const it of items) {
      if (it.cover && !coverCache.has(it.cover)) {
        const loaded = await loadImg(it.cover);
        if (loaded) coverCache.set(it.cover, loaded);
      }
    }
  }

  function applyRatio() {
    if (ratio === "9:16") { canvas.width = 720; canvas.height = 1280; }
    else if (ratio === "4:5") { canvas.width = 720; canvas.height = 900; }
    else { canvas.width = 720; canvas.height = 720; }
    draw();
  }

  function drawItemCard(it, i, total, w, h) {
    const startY = ratio === "1:1" ? 150 : 185;
    const areaH = h - startY - 125;
    const cols = layout === "menara" || layout === "pita" ? 1 : (layout === "korsel" ? Math.min(3, total) : 2);
    const rows = Math.ceil(total / cols);
    const gap = 22;

    const maxCardW = (w - 96 - gap * (cols - 1)) / cols;
    const maxCardH = (areaH - gap * (rows - 1)) / rows;

    let cw = Math.min(maxCardW, category === "Musik" ? 270 : 230);
    let ch = Math.min(maxCardH, category === "Musik" ? 260 : 310);

    const col = i % cols;
    const row = Math.floor(i / cols);
    const gridW = cols * cw + (cols - 1) * gap;
    const gridH = rows * ch + (rows - 1) * gap;
    let x = (w - gridW) / 2 + col * (cw + gap);
    let y = startY + (areaH - gridH) / 2 + row * (ch + gap);
    let rot = 0;

    if (layout === "rak") rot = i % 2 === 0 ? -0.04 : 0.04;
    if (layout === "tumpuk") { x = w / 2 - cw / 2 + (i - 1.5) * 30; y = startY + areaH / 2 - ch / 2 + (i - 1.5) * 20; rot = (i - 1.5) * 0.06; }
    if (layout === "tangga") { y += col * 24; }
    if (layout === "lingkar") {
      const ang = (Math.PI * 2 * i) / total - Math.PI / 2;
      const rx = Math.min(w * 0.24, 155);
      const ry = Math.min(areaH * 0.26, 155);
      cw = Math.min(cw, 200);
      ch = Math.min(ch, category === "Musik" ? 200 : 250);
      x = w / 2 + Math.cos(ang) * rx - cw / 2;
      y = startY + areaH / 2 + Math.sin(ang) * ry - ch / 2;
    }

    ctx.save();
    ctx.translate(x + cw / 2, y + ch / 2);
    ctx.rotate(rot);

    // Shadow
    ctx.shadowColor = "rgba(0,0,0,0.48)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;

    // Base card
    const bgGrad = ctx.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
    if (glassStyle === "es") {
      bgGrad.addColorStop(0, "rgba(255,255,255,0.30)");
      bgGrad.addColorStop(1, "rgba(255,255,255,0.14)");
    } else {
      bgGrad.addColorStop(0, it.c1 || "#334155");
      bgGrad.addColorStop(1, it.c2 || "#0f172a");
    }
    roundRect(ctx, -cw / 2, -ch / 2, cw, ch, category === "Buku" ? 12 : 20);
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Draw real image cover if available
    const covImg = it.cover ? coverCache.get(it.cover) : null;
    ctx.save();
    roundRect(ctx, -cw / 2, -ch / 2, cw, ch, category === "Buku" ? 12 : 20);
    ctx.clip();

    if (covImg) {
      const ir = covImg.width / covImg.height;
      const cr = cw / ch;
      let dw = cw, dh = ch, dx = -cw / 2, dy = -ch / 2;
      if (ir > cr) { dw = ch * ir; dx = -dw / 2; }
      else { dh = cw / ir; dy = -dh / 2; }
      ctx.drawImage(covImg, dx, dy, dw, dh);
    } else {
      // Rich procedural cover artwork per category
      const artGrad = ctx.createRadialGradient(0, -ch * 0.15, 10, 0, 0, cw * 0.85);
      artGrad.addColorStop(0, it.c1 || "#6366f1");
      artGrad.addColorStop(1, it.c2 || "#090d16");
      ctx.fillStyle = artGrad;
      ctx.fillRect(-cw / 2, -ch / 2, cw, ch);

      if (category === "Musik") {
        // Subtle vinyl disc behind cover text
        ctx.beginPath();
        ctx.arc(cw * 0.18, -ch * 0.12, cw * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.42)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cw * 0.18, -ch * 0.12, cw * 0.08, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fill();
      } else if (category === "Buku") {
        // Decorative gold geometric ornament on book cover
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 2;
        ctx.strokeRect(-cw / 2 + 22, -ch / 2 + 18, cw - 36, ch - 36);
      } else if (category === "Film") {
        // Subtle cinema spotlight circle
        const sp = ctx.createRadialGradient(0, -ch * 0.2, 6, 0, -ch * 0.2, cw * 0.45);
        sp.addColorStop(0, "rgba(255,255,255,0.32)");
        sp.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = sp;
        ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
      }
    }

    // Bottom dark gradient scrim for crisp text legibility
    const scrim = ctx.createLinearGradient(0, -ch * 0.05, 0, ch / 2);
    scrim.addColorStop(0, "rgba(0,0,0,0)");
    scrim.addColorStop(1, "rgba(0,0,0,0.82)");
    ctx.fillStyle = scrim;
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);

    // Category-specific physical details
    if (category === "Buku") {
      // Realistic vertical book spine shadow & crease on left side
      const sp = ctx.createLinearGradient(-cw / 2, 0, -cw / 2 + 22, 0);
      sp.addColorStop(0, "rgba(0,0,0,0.52)");
      sp.addColorStop(0.6, "rgba(255,255,255,0.22)");
      sp.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sp;
      ctx.fillRect(-cw / 2, -ch / 2, 24, ch);
    }
    if (category === "Film") {
      // Cinema filmstrip perforations on left & right edges
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(-cw / 2, -ch / 2, 12, ch);
      ctx.fillRect(cw / 2 - 12, -ch / 2, 12, ch);
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      for (let py = -ch / 2 + 12; py < ch / 2 - 10; py += 20) {
        ctx.fillRect(-cw / 2 + 3, py, 6, 10);
        ctx.fillRect(cw / 2 - 9, py, 6, 10);
      }
      // Rating badge top-right
      roundRect(ctx, cw / 2 - 64, -ch / 2 + 10, 46, 22, 8);
      ctx.fillStyle = "rgba(0,0,0,0.68)";
      ctx.fill();
      ctx.fillStyle = "#facc15";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${it.rate || "8.5"}/10`, cw / 2 - 41, -ch / 2 + 25);
    }

    ctx.restore();

    // Card border
    roundRect(ctx, -cw / 2, -ch / 2, cw, ch, category === "Buku" ? 12 : 20);
    ctx.strokeStyle = "rgba(255,255,255,0.30)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Text labels
    ctx.textAlign = "left";
    const padX = category === "Film" ? -cw / 2 + 20 : (category === "Buku" ? -cw / 2 + 24 : -cw / 2 + 16);
    const maxW = cw - (category === "Film" ? 40 : 34);
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = "700 11px sans-serif";
    ctx.fillText(category.toUpperCase(), padX, ch / 2 - 52);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 18px sans-serif";
    ctx.fillText(truncText(ctx, it.title, maxW), padX, ch / 2 - 30);

    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.font = "500 12px sans-serif";
    ctx.fillText(truncText(ctx, it.sub || "", maxW), padX, ch / 2 - 12);

    ctx.restore();
  }

  async function draw() {
    await ensureCovers();
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, preset.bg1);
    g.addColorStop(1, preset.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (bgImg) {
      ctx.save();
      ctx.filter = `blur(${bgBlur}px)`;
      const ir = bgImg.width / bgImg.height;
      const cr = w / h;
      let dw = w, dh = h, dx = 0, dy = 0;
      if (ir > cr) { dw = h * ir; dx = -(dw - w) / 2; }
      else { dh = w / ir; dy = -(dh - h) / 2; }
      ctx.drawImage(bgImg, dx, dy, dw, dh);
      ctx.restore();
    }

    ctx.fillStyle = `rgba(0,0,0,${bgDim})`;
    ctx.fillRect(0, 0, w, h);

    // Header Title
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 40px sans-serif";
    const defTitle = category === "Musik" ? "Koleksi Musikku" : category === "Buku" ? "Rak Buku Favorit" : "Koleksi Bioskopku";
    ctx.fillText(document.getElementById("poster-title-input")?.value || defTitle, w / 2, 92);

    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.font = "600 18px sans-serif";
    ctx.fillText(document.getElementById("poster-sub-input")?.value || `${category} · ${preset.name}`, w / 2, 126);

    // Cards
    const n = items.length;
    items.forEach((it, i) => drawItemCard(it, i, n, w, h));

    // Sticker
    if (stickerImg) {
      ctx.save();
      ctx.drawImage(stickerImg, w - 160, h - 220, 110, 110);
      ctx.restore();
    } else if (stickerLabel) {
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,0.20)";
      roundRect(ctx, 40, h - 185, 170, 42, 21);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "700 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(stickerLabel, 125, h - 158);
      ctx.restore();
    }

    // Mandatory NAYZXY Footer Branding
    ctx.fillStyle = "rgba(255,255,255,0.20)";
    ctx.fillRect(60, h - 86, w - 120, 1);
    if (logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.save();
      roundRect(ctx, w / 2 - 74, h - 66, 36, 36, 10);
      ctx.clip();
      ctx.drawImage(logoImg, w / 2 - 74, h - 66, 36, 36);
      ctx.restore();
    }
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 22px sans-serif";
    ctx.fillText("NAYZXY", w / 2 - 28, h - 41);
  }

  function renderItemsList() {
    const list = document.getElementById("poster-items-list");
    if (!list) return;
    list.innerHTML = items.map((it, i) => `
      <div class="list-row">
        <div class="list-thumb" style="background:linear-gradient(135deg,${it.c1 || "#6366f1"},${it.c2 || "#0f172a"});display:flex;align-items:center;justify-content:center;overflow:hidden;">
          ${it.cover ? `<img src="${it.cover}" alt="" style="width:100%;height:100%;object-fit:cover;">` : `<i class="fa-solid ${category === "Musik" ? "fa-music" : category === "Buku" ? "fa-book" : "fa-film"}"></i>`}
        </div>
        <div class="list-meta"><div class="title">${it.title}</div><div class="sub">${it.sub || category}</div></div>
        <button class="icon-btn" data-rm="${i}" style="width:32px;height:32px;"><i class="fa-solid fa-trash"></i></button>
      </div>
    `).join("");
    list.querySelectorAll("[data-rm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (items.length <= 1) return showToast("Minimal 1 item di poster");
        items.splice(Number(btn.dataset.rm), 1);
        renderItemsList();
        draw();
      });
    });
  }

  // Category switcher
  document.querySelectorAll("[data-poster-cat]").forEach((b) => {
    b.addEventListener("click", () => {
      category = b.dataset.posterCat;
      items = mergeUserCovers(category);
      document.querySelectorAll("[data-poster-cat]").forEach((x) => x.classList.toggle("active", x === b));
      renderItemsList();
      draw();
    });
  });

  // Ratio switcher
  document.querySelectorAll("[data-ratio]").forEach((b) => {
    b.addEventListener("click", () => {
      ratio = b.dataset.ratio;
      document.querySelectorAll("[data-ratio]").forEach((x) => x.classList.toggle("active", x === b));
      applyRatio();
    });
  });

  // Tool tabs
  document.querySelectorAll("[data-tool]").forEach((b) => {
    b.addEventListener("click", () => {
      const t = b.dataset.tool;
      document.querySelectorAll("[data-tool]").forEach((x) => x.classList.toggle("active", x === b));
      ["gaya", "latar", "kaca", "teks", "stiker", "konten"].forEach((id) => {
        document.getElementById(`tool-${id}`)?.classList.toggle("hidden", id !== t);
      });
    });
  });

  // Presets & layouts
  const pRow = document.getElementById("preset-row");
  if (pRow) {
    pRow.innerHTML = PRESETS.map((p) => `<button class="chip ${p.id === preset.id ? "active" : ""}" data-preset="${p.id}">${p.name}</button>`).join("");
    pRow.querySelectorAll("[data-preset]").forEach((b) => {
      b.addEventListener("click", () => {
        preset = PRESETS.find((x) => x.id === b.dataset.preset) || PRESETS[0];
        pRow.querySelectorAll("[data-preset]").forEach((x) => x.classList.toggle("active", x === b));
        draw();
      });
    });
  }
  const lRow = document.getElementById("layout-row");
  if (lRow) {
    lRow.innerHTML = LAYOUTS.map((l) => `<button class="chip ${l === layout ? "active" : ""}" data-layout="${l}">${l[0].toUpperCase() + l.slice(1)}</button>`).join("");
    lRow.querySelectorAll("[data-layout]").forEach((b) => {
      b.addEventListener("click", () => {
        layout = b.dataset.layout;
        lRow.querySelectorAll("[data-layout]").forEach((x) => x.classList.toggle("active", x === b));
        draw();
      });
    });
  }

  // Gallery upload for background & stickers & item covers
  document.getElementById("poster-bg-file")?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => { bgImg = im; draw(); showToast("Foto latar diterapkan"); };
      im.src = String(rd.result);
    };
    rd.readAsDataURL(f);
  });
  document.getElementById("poster-dim")?.addEventListener("input", (e) => { bgDim = Number(e.target.value); draw(); });
  document.getElementById("poster-blur")?.addEventListener("input", (e) => { bgBlur = Number(e.target.value); draw(); });
  document.getElementById("poster-title-input")?.addEventListener("input", draw);
  document.getElementById("poster-sub-input")?.addEventListener("input", draw);

  document.querySelectorAll("[data-glass]").forEach((b) => {
    b.addEventListener("click", () => {
      glassStyle = b.dataset.glass;
      document.querySelectorAll("[data-glass]").forEach((x) => x.classList.toggle("active", x === b));
      draw();
    });
  });

  document.querySelectorAll("[data-sticker]").forEach((b) => {
    b.addEventListener("click", () => {
      stickerImg = null;
      const s = b.dataset.sticker;
      stickerLabel = s === "none" ? "" : b.textContent.trim();
      draw();
    });
  });
  document.getElementById("poster-sticker-file")?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => { stickerImg = im; draw(); showToast("Stiker ditambahkan"); };
      im.src = String(rd.result);
    };
    rd.readAsDataURL(f);
  });

  // Gallery photo for new poster item
  document.getElementById("new-item-cover")?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      pendingItemCover = String(rd.result);
      const st = document.getElementById("new-item-cover-status");
      if (st) st.textContent = "Foto sampul siap ditambahkan!";
    };
    rd.readAsDataURL(f);
  });

  document.getElementById("btn-add-item")?.addEventListener("click", () => {
    if (items.length >= MAX_ITEMS) return showToast(`Maksimal ${MAX_ITEMS} item di poster`);
    const inp = document.getElementById("new-item-title");
    const t = inp.value.trim();
    if (!t) return showToast("Tulis judul dulu");
    items.push({
      label: category,
      title: t,
      sub: category === "Musik" ? "Pilihan Favorit" : category === "Buku" ? "Buku Pilihan" : "Film Pilihan",
      c1: "#6366f1",
      c2: "#0f172a",
      rate: "9.0",
      cover: pendingItemCover
    });
    inp.value = "";
    pendingItemCover = "";
    const st = document.getElementById("new-item-cover-status");
    if (st) st.textContent = "";
    renderItemsList();
    draw();
  });

  // Export
  document.querySelectorAll("[data-export]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const fmt = btn.dataset.export;
      const mime = fmt === "jpg" ? "image/jpeg" : fmt === "webp" ? "image/webp" : "image/png";
      const a = document.createElement("a");
      a.href = canvas.toDataURL(mime, 0.94);
      a.download = `NAYZXY_Poster_${category}.${fmt}`;
      a.click();
      showToast(`Poster diekspor ke ${fmt.toUpperCase()}!`);
    });
  });

  renderItemsList();
  applyRatio();
}
