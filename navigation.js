/* ============================================================
   NAYZXY — Swipeable Liquid Glass Bottom Nav + Search FAB
   Bentuk tetap 5 item (Beranda, Musik, Buku, Film, Akun),
   dengan pill aktif yang bisa DIGESER (touch/mouse drag)!
   ============================================================ */

import { resolvePath } from "./config.js";

const NAV_ITEMS = [
  { key: "home",    label: "Beranda", icon: "fa-house",        href: "index.html" },
  { key: "music",   label: "Musik",   icon: "fa-music",        href: "music.html" },
  { key: "book",    label: "Buku",    icon: "fa-book-open",    href: "book.html" },
  { key: "film",    label: "Film",    icon: "fa-clapperboard", href: "film.html" },
  { key: "account", label: "Akun",    icon: "fa-user",         href: "account.html" }
];

export function renderBottomNav(activeKey = "home") {
  const existing = document.querySelector(".bottom-nav-wrap");
  if (existing) existing.remove();

  const wrap = document.createElement("div");
  wrap.className = "bottom-nav-wrap";

  const nav = document.createElement("nav");
  nav.className = "bottom-nav swipe-nav";
  nav.setAttribute("aria-label", "Navigasi Utama");

  // Sliding glass pill indicator
  const pill = document.createElement("div");
  pill.className = "nav-slider-pill";
  nav.appendChild(pill);

  const activeIdx = Math.max(0, NAV_ITEMS.findIndex((x) => x.key === activeKey));
  const links = [];

  NAV_ITEMS.forEach((item, idx) => {
    const a = document.createElement("a");
    a.href = resolvePath(item.href);
    a.dataset.idx = String(idx);
    a.className = `nav-item${idx === activeIdx ? " active" : ""}`;
    a.innerHTML = `<i class="fa-solid ${item.icon}"></i><span>${item.label}</span>`;
    nav.appendChild(a);
    links.push(a);
  });

  const movePill = (idx, animate = true) => {
    pill.style.transition = animate ? "transform 0.28s cubic-bezier(0.22,1,0.36,1)" : "none";
    pill.style.transform = `translateX(${idx * 100}%)`;
    links.forEach((el, i) => el.classList.toggle("active", i === idx));
  };
  movePill(activeIdx, false);

  // Touch & pointer drag / swipe across bottom navigation
  let dragging = false;
  let moved = false;
  let targetIdx = activeIdx;
  let startX = 0;

  const idxFromClientX = (clientX) => {
    const rect = nav.getBoundingClientRect();
    const rel = Math.max(0, Math.min(rect.width - 1, clientX - rect.left));
    return Math.max(0, Math.min(NAV_ITEMS.length - 1, Math.floor((rel / rect.width) * NAV_ITEMS.length)));
  };

  nav.addEventListener("pointerdown", (e) => {
    dragging = true;
    moved = false;
    startX = e.clientX;
    targetIdx = idxFromClientX(e.clientX);
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    if (Math.abs(e.clientX - startX) > 8) moved = true;
    if (moved) {
      targetIdx = idxFromClientX(e.clientX);
      movePill(targetIdx, true);
    }
  });

  window.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    if (moved && targetIdx !== activeIdx) {
      window.location.href = resolvePath(NAV_ITEMS[targetIdx].href);
    }
  });

  const searchBtn = document.createElement("a");
  searchBtn.href = resolvePath("search.html");
  searchBtn.className = "fab-search";
  searchBtn.setAttribute("aria-label", "Pencarian Global");
  searchBtn.innerHTML = `<i class="fa-solid fa-magnifying-glass"></i>`;

  wrap.appendChild(nav);
  wrap.appendChild(searchBtn);
  document.body.appendChild(wrap);
}

export function registerMediaSession({ title, artist, album, artwork }) {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: title || "NAYZXY",
      artist: artist || "NAYZXY Media",
      album: album || "",
      artwork: artwork ? [{ src: artwork, sizes: "512x512", type: "image/png" }] : []
    });
  } catch (_) {}
}
