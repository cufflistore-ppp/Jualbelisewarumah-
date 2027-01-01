/* ============================================================
   NAYZXY — Pusat Konfigurasi (config.js)
   Ubah SERVER_URL ke alamat IP/Domain Pterodactyl kamu.
   Login TIDAK wajib: aplikasi langsung jalan dalam Mode Tamu.
   ============================================================ */

export const NAYZXY_CONFIG = {
  APP_NAME: "NAYZXY",
  APP_VERSION: "1.0.0",

  // 1) ALAMAT SERVER / PTERODACTYL (Node.js Gateway + Python ytmusicapi)
  // Contoh: "http://panel-kamu.my.id:3000" atau "https://api.nayzxy.com"
  // Kosongkan "" jika belum dipasang — Musik akan pakai mode demo berlabel jelas.
  SERVER_URL: "",

  // 2) FIREBASE CONFIG (Sudah diisi sesuai project nayzxy-b3916 kamu)
  FIREBASE: {
    apiKey: "AIzaSyABLvo0HeHIc-0C0VYXdU6cLsWp0S3wpoU",
    authDomain: "nayzxy-b3916.firebaseapp.com",
    databaseURL: "https://nayzxy-b3916-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "nayzxy-b3916",
    storageBucket: "nayzxy-b3916.firebasestorage.app",
    messagingSenderId: "839296728605",
    appId: "1:839296728605:web:3be1910a609a5c872150f4",
    measurementId: "G-B0X6R2ECY1"
  },

  // 3) API KEYS OPSIONAL (Taruh di Pterodactyl .env untuk keamanan produksi!)
  // API tanpa key (langsung jalan): Open Library, Gutendex, MangaDex, Internet Archive, TVmaze, AniList
  PUBLIC_KEYS: {
    GOOGLE_BOOKS_KEY: "AIzaSyC3jNjoUvnWG4GoiO3O1f20F8OvMTv-WhY",   // Opsional (tanpa key tetap bisa tapi terbatas kuota)
    TMDB_KEY: "",           // Sebaiknya taruh di server-pterodactyl/.env
    OMDB_KEY: "",           // Sebaiknya taruh di server-pterodactyl/.env
    YOUTUBE_KEY: "",        // Sebaiknya taruh di server-pterodactyl/.env
    WATCHMODE_KEY: ""       // Sebaiknya taruh di server-pterodactyl/.env
  },

  // 4) 8 PILIHAN LOGO BAWAAN NAYZXY
  LOGOS: [
    { id: "blue",      name: "Aurora Blue",    file: "nayzxy-blue.png" },
    { id: "champagne", name: "Champagne",      file: "nayzxy-champagne.png" },
    { id: "gold",      name: "Solar Gold",     file: "nayzxy-gold.png" },
    { id: "green",     name: "Emerald Neon",   file: "nayzxy-green.png" },
    { id: "red",       name: "Crimson",        file: "nayzxy-red.png" },
    { id: "orange",    name: "Sunset Amber",   file: "nayzxy-orange.png" },
    { id: "bronze",    name: "Royal Bronze",   file: "nayzxy-bronze.png" },
    { id: "silver",    name: "Silver Mono",    file: "nayzxy-silver.png" },
    { id: "purple",    name: "Neon Purple",    file: "nayzxy-purple.png" },
    { id: "pink",      name: "Cyber Pink",     file: "nayzxy-pink.png" },
    { id: "white",     name: "Pure White",     file: "nayzxy-white.png" },
    { id: "wave-sage", name: "Wave Sage", file: "nayzxy-wave-sage.png" },
    { id: "wave-outline", name: "Wave Outline", file: "nayzxy-wave-outline.png" },
    { id: "comic", name: "Komik", file: "nayzxy-comic.png" },
    { id: "n-sage", name: "N Sage", file: "nayzxy-n-sage.png" },
    { id: "n-arc", name: "N Arc", file: "nayzxy-n-arc.png" },
    { id: "n-light", name: "N Light", file: "nayzxy-n-light.png" },
    { id: "eq-outline", name: "EQ Outline", file: "nayzxy-eq-outline.png" },
    { id: "eq-solid", name: "EQ Solid", file: "nayzxy-eq-solid.png" },
    { id: "n-dark", name: "N Dark", file: "nayzxy-n-dark.png" },
    { id: "n-corner-light", name: "N Corner Light", file: "nayzxy-n-corner-light.png" },
    { id: "n-corner-dark", name: "N Corner Dark", file: "nayzxy-n-corner-dark.png" }
  ],

  // 5) 13 TEMA RESMI
  THEMES: [
    { id: "liquid-glass",       name: "Liquid Glass",        desc: "Midnight Aurora",      swatch: "linear-gradient(135deg,#60a5fa,#a78bfa,#f472b6)" },
    { id: "liquid-glass-media", name: "Liquid Glass Media",  desc: "Foto / Video / GIF",   swatch: "linear-gradient(135deg,#1e3a8a,#0f172a)" },
    { id: "neo-brutalism",      name: "Neo-Brutalism",       desc: "Tegas & kontras",      swatch: "linear-gradient(135deg,#fde047,#ff70a6)" },
    { id: "skeuomorphism",      name: "Skeuomorphism",       desc: "Tekstur & bevel",      swatch: "linear-gradient(135deg,#475569,#1e293b)" },
    { id: "glassmorphism",      name: "Glassmorphism",       desc: "Blur neon lembut",     swatch: "linear-gradient(135deg,#ec4899,#6366f1,#06b6d4)" },
    { id: "neumorphism",        name: "Neumorphism",         desc: "Timbul lembut",        swatch: "linear-gradient(135deg,#e2e8f0,#cbd5e1)" },
    { id: "claymorphism",       name: "Claymorphism",        desc: "Empuk pastel",         swatch: "linear-gradient(135deg,#fbcfe8,#c4b5fd,#a5f3fc)" },
    { id: "material-you",       name: "Material You",        desc: "Dinamis modern",       swatch: "linear-gradient(135deg,#252432,#4f46e5)" },
    { id: "terminal",           name: "Terminal",            desc: "Monospace hijau",      swatch: "linear-gradient(135deg,#052e16,#22c55e)" },
    { id: "hand-drawn",         name: "Hand-Drawn",          desc: "Sketsa kertas",        swatch: "linear-gradient(135deg,#fef3c7,#fdba74)" },
    { id: "y2k-chrome",         name: "Y2K Chrome",          desc: "Metalik futuristik",   swatch: "linear-gradient(135deg,#e2e8f0,#67e8f9,#c084fc)" },
    { id: "aurora-gradient",    name: "Aurora Gradient",     desc: "Teal & ungu",          swatch: "linear-gradient(135deg,#2dd4bf,#a855f7,#0b1b3a)" },
    { id: "material-design",    name: "Material Design",     desc: "Bersih & terang",      swatch: "linear-gradient(135deg,#ffffff,#2563eb)" }
  ]
};

// Deteksi path relatif otomatis (root vs subfolder , , dll.)
export function resolvePath(relPath) {
  if (!relPath) return "";
  if (/^(https?:|data:|blob:)/.test(relPath)) return relPath;
  return relPath.replace(/^.*\//, "");
}
