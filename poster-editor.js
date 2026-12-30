/* ============================================================
   NAYZXY — Poster Creator Editor (poster-editor.js)
   Maksimal 6 item, branding NAYZXY wajib & tidak bisa dihapus,
   export PNG / JPG / WebP.
   ============================================================ */

import { bootstrapPage } from "./app.js";
import { getPreferences } from "./storage.js";
import { getActiveLogoSrc } from "./themes.js";
import { showToast } from "./notifications.js";

const MAX_ITEMS = 6;
let items = [
  { label: "Musik", title: "Midnight Aurora" },
  { label: "Buku", title: "Laut Bercerita" },
  { label: "Film", title: "Interstellar" }
];

export async function initPosterEditor() {
  await bootstrapPage("account");
  const canvas = document.getElementById("poster-canvas");
  const ctx = canvas.getContext("2d");
  const listEl = document.getElementById("poster-items-list");
  const counterEl = document.getElementById("poster-counter");
  const addBtn = document.getElementById("btn-add-item");
  const titleInput = document.getElementById("poster-title-input");
  const bgPicker = document.getElementById("poster-bg-color");

  const prefs = await getPreferences();
  const logoImg = new Image();
  logoImg.crossOrigin = "anonymous";
  logoImg.src = getActiveLogoSrc(prefs);
  logoImg.onload = draw;

  function draw() {
    const w = canvas.width;
    const h = canvas.height;
    const bg = bgPicker?.value || "#152559";

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, "#090f28");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle glass header card
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(40, 48, w - 80, 110, 26);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 40px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(titleInput?.value || "Koleksi Favoritku", w / 2, 116);

    // Items grid (max 6)
    const cols = 2;
    const cardW = (w - 110) / cols;
    const cardH = 190;
    items.forEach((it, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = 40 + col * (cardW + 30);
      const y = 190 + row * (cardH + 26);

      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#93c5fd";
      ctx.font = "bold 18px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(it.label.toUpperCase(), x + 22, y + 46);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 26px Inter, sans-serif";
      const txt = it.title.length > 18 ? it.title.slice(0, 18) + "…" : it.title;
      ctx.fillText(txt, x + 22, y + 100);
    });

    // Mandatory non-removable NAYZXY branding footer
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(0, h - 108, w, 108);
    if (logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(40, h - 84, 60, 60, 14);
      ctx.clip();
      ctx.drawImage(logoImg, 40, h - 84, 60, 60);
      ctx.restore();
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 32px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NAYZXY", w / 2, h - 42);
  }

  function renderItemsList() {
    if (counterEl) counterEl.textContent = `${items.length} / ${MAX_ITEMS} item`;
    if (addBtn) addBtn.disabled = items.length >= MAX_ITEMS;
    if (!listEl) return;
    listEl.innerHTML = items.map((it, i) => `
      <div class="list-row">
        <div class="list-meta">
          <div class="title">${it.title}</div>
          <div class="sub">${it.label}</div>
        </div>
        <button class="row-action-btn" data-rm="${i}" title="Hapus"><i class="fa-solid fa-trash"></i></button>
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

  addBtn?.addEventListener("click", () => {
    if (items.length >= MAX_ITEMS) return;
    const label = document.getElementById("new-item-type").value;
    const title = document.getElementById("new-item-title").value.trim() || "Item Baru";
    items.push({ label, title });
    document.getElementById("new-item-title").value = "";
    renderItemsList();
    draw();
  });

  titleInput?.addEventListener("input", draw);
  bgPicker?.addEventListener("input", draw);

  document.querySelectorAll("[data-export]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const fmt = btn.dataset.export;
      const mime = fmt === "jpg" ? "image/jpeg" : fmt === "webp" ? "image/webp" : "image/png";
      const a = document.createElement("a");
      a.download = `nayzxy-poster.${fmt}`;
      a.href = canvas.toDataURL(mime, 0.92);
      a.click();
      showToast(`Poster diekspor sebagai ${fmt.toUpperCase()}`);
    });
  });

  renderItemsList();
  draw();
}
