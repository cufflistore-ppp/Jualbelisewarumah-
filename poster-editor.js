/* ============================================================
   NAYZXY — Poster Creator Studio (poster-editor.js)
   Mendukung Poster Musik, Buku, dan Film!
   - Gaya siap (Konser, Kamar, Hujan, Kota, Senja, Galeri)
   - 9 Susunan kartu (Kisi, Rak, Menara, Utama, Lingkar, Korsel, Tumpuk, Tangga, Pita)
   - Latar foto + blur + gelapkan, Kaca (Kristal / Es), Stiker, Maks 6 item
   - Branding wajib NAYZXY di bagian bawah (tidak bisa dihapus)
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
    { label: "Musik", title: "Kenangan Manis" },
    { label: "Musik", title: "Takut" },
    { label: "Musik", title: "Sedia Aku Sebelum Hujan" },
    { label: "Musik", title: "Nina" }
  ],
  Buku: [
    { label: "Buku", title: "Laut Bercerita" },
    { label: "Buku", title: "Atomic Habits" },
    { label: "Buku", title: "Dilan 1990" },
    { label: "Buku", title: "Laskar Pelangi" }
  ],
  Film: [
    { label: "Film", title: "Interstellar" },
    { label: "Film", title: "Demon Slayer" },
    { label: "Film", title: "Avengers: Endgame" },
    { label: "Film", title: "Spirited Away" }
  ]
};

export async function initPosterEditor() {
  await bootstrapPage("account");
  const canvas = document.getElementById("poster-canvas");
  const ctx = canvas.getContext("2d");

  let category = "Musik";
  let items = [...DEFAULT_ITEMS.Musik];
  let preset = PRESETS[3];
  let layout = "lingkar";
  let glassType = "kristal";
  let glassAlpha = 0.18;
  let bgDarken = 0.35;
  let bgBlur = 0;
  let bgImg = null;
  let stickerImg = null;
  let stickerLabel = "";

  const prefs = await getPreferences();
  const logoImg = new Image();
  logoImg.crossOrigin = "anonymous";
  logoImg.src = getActiveLogoSrc(prefs);
  logoImg.onload = draw;

  const presetRow = document.getElementById("preset-row");
  const layoutRow = document.getElementById("layout-row");

  function renderChips() {
    presetRow.innerHTML = PRESETS.map((p) => `<button class="chip ${preset.id === p.id ? "active" : ""}" data-preset="${p.id}">${p.name}</button>`).join("");
    presetRow.querySelectorAll("[data-preset]").forEach((b) => {
      b.addEventListener("click", () => {
        preset = PRESETS.find((x) => x.id === b.dataset.preset) || PRESETS[0];
        renderChips();
        draw();
      });
    });

    layoutRow.innerHTML = LAYOUTS.map((l) => `<button class="chip ${layout === l ? "active" : ""}" data-layout="${l}">${l.charAt(0).toUpperCase() + l.slice(1)}</button>`).join("");
    layoutRow.querySelectorAll("[data-layout]").forEach((b) => {
      b.addEventListener("click", () => {
        layout = b.dataset.layout;
        renderChips();
        draw();
      });
    });
  }

  function cardPositions(w, h, n) {
    const cx = w / 2;
    const cy = h * 0.52;
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) - 0.5 : 0;
      if (layout === "kisi") {
        const col = i % 2;
        const row = Math.floor(i / 2);
        out.push({ x: cx + (col === 0 ? -160 : 160), y: h * 0.34 + row * 210, rot: 0, s: 1 });
      } else if (layout === "rak") {
        out.push({ x: cx + t * (w * 0.62), y: cy, rot: 0, s: 0.72 });
      } else if (layout === "menara") {
        out.push({ x: cx + Math.sin(i * 1.1) * 90, y: h * 0.28 + i * 115, rot: (i % 2 ? 0.05 : -0.05), s: 0.72 });
      } else if (layout === "utama") {
        out.push(i === 0
          ? { x: cx, y: cy - 30, rot: 0, s: 1.15 }
          : { x: cx + ((i % 2 ? 1 : -1) * 195), y: cy + (i - 2) * 130, rot: (i % 2 ? 0.08 : -0.08), s: 0.7 });
      } else if (layout === "korsel") {
        out.push({ x: cx + t * 260, y: cy + Math.abs(t) * 60, rot: t * 0.22, s: 1 - Math.abs(t) * 0.35 });
      } else if (layout === "tumpuk") {
        out.push({ x: cx + (i - n / 2) * 28, y: cy + (i - n / 2) * 20, rot: (i - n / 2) * 0.14, s: 0.92 });
      } else if (layout === "tangga") {
        out.push({ x: cx + t * (w * 0.55), y: cy + t * (h * 0.34), rot: -0.06, s: 0.74 });
      } else if (layout === "pita") {
        out.push({ x: cx + t * (w * 0.58), y: cy + Math.sin(t * 3) * 35, rot: -0.14, s: 0.68 });
      } else { // lingkar
        const ang = (i / Math.max(1, n)) * Math.PI * 2 - Math.PI / 2;
        out.push({ x: cx + Math.cos(ang) * 185, y: cy + Math.sin(ang) * 195, rot: Math.cos(ang) * 0.12, s: 0.8 });
      }
    }
    return out;
  }

  function draw() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background gradient or uploaded image
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, preset.bg1);
    grad.addColorStop(1, preset.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (bgImg) {
      ctx.save();
      if (bgBlur > 0) ctx.filter = `blur(${bgBlur}px)`;
      const sc = Math.max(w / bgImg.width, h / bgImg.height);
      const iw = bgImg.width * sc;
      const ih = bgImg.height * sc;
      ctx.drawImage(bgImg, (w - iw) / 2, (h - ih) / 2, iw, ih);
      ctx.restore();
    }
    if (bgDarken > 0) {
      ctx.fillStyle = `rgba(0,0,0,${bgDarken})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Header Title
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(document.getElementById("poster-title-input")?.value || "Koleksi Favoritku", w / 2, 98);
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.font = "600 22px Inter, sans-serif";
    ctx.fillText(document.getElementById("poster-sub-input")?.value || `${category} • ${preset.name}`, w / 2, 134);

    // Draw Glass Cards
    const pos = cardPositions(w, h, items.length);
    items.forEach((it, idx) => {
      const p = pos[idx];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(p.s, p.s);

      const cw = 260;
      const ch = 160;
      ctx.fillStyle = glassType === "es" ? `rgba(240,248,255,${Math.min(0.55, glassAlpha + 0.14)})` : `rgba(255,255,255,${glassAlpha})`;
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#93c5fd";
      ctx.font = "700 15px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(category.toUpperCase(), -cw / 2 + 20, -ch / 2 + 34);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 22px Inter, sans-serif";
      const t = it.title.length > 18 ? it.title.slice(0, 18) + "..." : it.title;
      ctx.fillText(t, -cw / 2 + 20, 8);

      // Subtle mini bar line (music/book/film accent)
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.fillRect(-cw / 2 + 20, ch / 2 - 28, cw - 40, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-cw / 2 + 20, ch / 2 - 28, (cw - 40) * 0.55, 4);
      ctx.restore();
    });

    // Optional uploaded sticker
    if (stickerImg) {
      ctx.save();
      ctx.drawImage(stickerImg, 36, h - 250, 130, 130);
      ctx.restore();
    } else if (stickerLabel) {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.roundRect(40, h - 200, 180, 44, 22);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "700 18px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(stickerLabel, 130, h - 172);
    }

    // Mandatory NAYZXY branding footer (cannot be removed)
    ctx.fillStyle = "rgba(8,14,32,0.52)";
    ctx.fillRect(0, h - 96, w, 96);
    if (logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(w / 2 - 96, h - 72, 48, 48, 12);
      ctx.clip();
      ctx.drawImage(logoImg, w / 2 - 96, h - 72, 48, 48);
      ctx.restore();
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 30px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("NAYZXY", w / 2 - 34, h - 38);
  }

  function renderItemsList() {
    document.getElementById("poster-counter").textContent = `${items.length} / ${MAX_ITEMS} item`;
    document.getElementById("btn-add-item").disabled = items.length >= MAX_ITEMS;
    const listEl = document.getElementById("poster-items-list");
    listEl.innerHTML = items.map((it, i) => `
      <div class="list-row">
        <div class="list-meta"><div class="title">${it.title}</div><div class="sub">${category}</div></div>
        <button class="row-action-btn" data-rm="${i}"><i class="fa-solid fa-trash"></i></button>
      </div>
    `).join("");
    listEl.querySelectorAll("[data-rm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (items.length <= 1) { showToast("Minimal 1 item di poster"); return; }
        items.splice(Number(btn.dataset.rm), 1);
        renderItemsList();
        draw();
      });
    });
  }

  // Category switch (Musik / Buku / Film)
  document.querySelectorAll("#poster-cat-tabs .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      category = btn.dataset.cat;
      document.getElementById("poster-mode-label").textContent = category;
      document.querySelectorAll("#poster-cat-tabs .seg-btn").forEach((x) => x.classList.toggle("active", x === btn));
      items = [...DEFAULT_ITEMS[category]];
      renderItemsList();
      draw();
    });
  });

  // Ratio switch
  document.getElementById("poster-ratio")?.addEventListener("change", (e) => {
    const v = e.target.value;
    canvas.width = 720;
    canvas.height = v === "square" ? 720 : v === "feed" ? 900 : 1280;
    draw();
  });

  // Bottom tool tabs
  document.querySelectorAll("#poster-tool-tabs .chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#poster-tool-tabs .chip").forEach((x) => x.classList.toggle("active", x === btn));
      ["susunan", "latar", "kaca", "teks", "stiker", "konten"].forEach((t) => {
        document.getElementById(`tool-${t}`)?.classList.toggle("hidden", t !== btn.dataset.tool);
      });
    });
  });

  // Controls
  document.getElementById("poster-bg-file")?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const im = new Image();
    im.onload = () => { bgImg = im; draw(); showToast("Foto latar diterapkan"); };
    im.src = URL.createObjectURL(f);
  });
  document.getElementById("poster-bg-darken")?.addEventListener("input", (e) => {
    bgDarken = Number(e.target.value);
    document.getElementById("val-darken").textContent = `${Math.round(bgDarken * 100)}%`;
    draw();
  });
  document.getElementById("poster-bg-blur")?.addEventListener("input", (e) => {
    bgBlur = Number(e.target.value);
    document.getElementById("val-blur").textContent = `${bgBlur}px`;
    draw();
  });
  document.querySelectorAll("#glass-type-row .chip").forEach((b) => {
    b.addEventListener("click", () => {
      glassType = b.dataset.glass;
      document.querySelectorAll("#glass-type-row .chip").forEach((x) => x.classList.toggle("active", x === b));
      draw();
    });
  });
  document.getElementById("poster-glass-alpha")?.addEventListener("input", (e) => { glassAlpha = Number(e.target.value); draw(); });
  document.getElementById("poster-title-input")?.addEventListener("input", draw);
  document.getElementById("poster-sub-input")?.addEventListener("input", draw);
  document.getElementById("poster-sticker-file")?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const im = new Image();
    im.onload = () => { stickerImg = im; stickerLabel = ""; draw(); showToast("Stiker ditambahkan"); };
    im.src = URL.createObjectURL(f);
  });
  document.querySelectorAll("#sticker-preset-row .chip").forEach((b) => {
    b.addEventListener("click", () => {
      stickerImg = null;
      stickerLabel = b.dataset.sticker === "none" ? "" : b.textContent;
      draw();
    });
  });
  document.getElementById("btn-add-item")?.addEventListener("click", () => {
    if (items.length >= MAX_ITEMS) return;
    const val = document.getElementById("new-item-title").value.trim() || `${category} Baru`;
    items.push({ label: category, title: val });
    document.getElementById("new-item-title").value = "";
    renderItemsList();
    draw();
  });
  document.getElementById("btn-shuffle-layout")?.addEventListener("click", () => {
    layout = LAYOUTS[Math.floor(Math.random() * LAYOUTS.length)];
    preset = PRESETS[Math.floor(Math.random() * PRESETS.length)];
    renderChips();
    draw();
    showToast(`Susunan: ${layout} • Gaya: ${preset.name}`);
  });

  const exportPoster = (fmt) => {
    const mime = fmt === "jpg" ? "image/jpeg" : fmt === "webp" ? "image/webp" : "image/png";
    const a = document.createElement("a");
    a.download = `nayzxy-poster-${category.toLowerCase()}.${fmt}`;
    a.href = canvas.toDataURL(mime, 0.92);
    a.click();
    showToast(`Poster disimpan sebagai ${fmt.toUpperCase()}`);
  };
  document.getElementById("btn-save-poster")?.addEventListener("click", () => exportPoster("png"));
  document.querySelectorAll("[data-export]").forEach((btn) => btn.addEventListener("click", () => exportPoster(btn.dataset.export)));

  renderChips();
  renderItemsList();
  draw();
}
