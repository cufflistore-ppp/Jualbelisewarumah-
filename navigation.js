/* ============================================================
   NAYZXY — Fixed 5-Item Liquid Glass Bottom Nav + Search FAB
   Exact items: Beranda, Musik, Buku, Film, Akun (Font Awesome)
   + separate circular Search button linking to search.html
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
  nav.className = "bottom-nav";
  nav.setAttribute("aria-label", "Navigasi Utama");

  NAV_ITEMS.forEach((item) => {
    const a = document.createElement("a");
    a.href = resolvePath(item.href);
    a.className = `nav-item${item.key === activeKey ? " active" : ""}`;
    a.innerHTML = `<i class="fa-solid ${item.icon}"></i><span>${item.label}</span>`;
    nav.appendChild(a);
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
