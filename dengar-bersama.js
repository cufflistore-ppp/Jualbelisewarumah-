import { bootstrapPage, showToast } from "./app.js";
import { initFirebase, getFirebaseModules, getDbInstance, getCurrentUser } from "./firebase.js";
import { escapeHTML } from "./api-core.js";

const RULES_KEY = "nayzxy_chat_rules_ok";
const BLOCK_KEY = "nayzxy_blocked_users";
const LOCAL_CHAT_KEY = "nayzxy_public_chat_local";
const CUSTOM_STICKERS_KEY = "nayzxy_custom_stickers_v1";
const ADMIN_EMAIL = "raffliraffli649@gmail.com";

const BUILTIN_STICKERS = [
  "nayzxy-white.png",
  "nayzxy-blue.png",
  "nayzxy-pink.png",
  "nayzxy-purple.png",
  "nayzxy-gold.png",
  "nayzxy-green.png",
  "nayzxy-red.png",
  "nayzxy-comic.png",
  "nayzxy-wave-sage.png",
  "nayzxy-eq-solid.png",
  "nayzxy-n-corner-dark.png",
  "nayzxy-n-corner-light.png",
];

const ROOMS_DEMO = [
  { id: "r1", title: "Santai Malam Minggu", host: "@nayzxy_host", song: "Kenangan Manis", listeners: 14 },
  { id: "r2", title: "Ngopi & Lofi", host: "@kopi_sore", song: "Nina", listeners: 9 },
  { id: "r3", title: "Request Bebas", host: "@penikmat_musik", song: "Takut", listeners: 6 }
];

// Filter ketat anti-link dan anti-judol
const URL_REGEX = /(https?:\/\/|www\.|t\.me\/|wa\.me\/|bit\.ly\/|tinyurl\.com\/|linktr\.ee\/|discord\.gg\/|\b[a-z0-9-]+\s*\.\s*(com|net|org|id|xyz|site|online|top|vip|club|shop|store|link|live|pro|app|info|cc|me|gg|io|co|biz|fun|win|bet|games|click|lol|icu)\b)/i;

const JUDOL_WORDS = [
  "judol", "judi online", "judi", "slot", "gacor", "maxwin", "rtp", "togel",
  "sbobet", "zeus", "olympus", "pragmatic", "pgsoft", "pg soft", "depo",
  "deposit", "withdraw", "bonus new member", "scatter", "jackpot", "jp paus",
  "casino", "poker", "bandar", "situs terpercaya", "link alternatif",
  "daftar sekarang", "bonus 100", "garansi kekalahan", "mahjong ways",
  "starlight princess", "anti rungkad", "rungkad", "bet kecil", "wd cepat",
  "to kecil", "bocoran pola", "pola gacor", "akun pro", "situs resmi slot"
];

function checkBlockedContent(raw) {
  if (!raw) return "";
  const txt = String(raw).toLowerCase();
  const compact = txt.replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ");
  if (URL_REGEX.test(compact)) {
    return "Pesan ditolak: link atau tautan tidak diizinkan di obrolan.";
  }
  if (JUDOL_WORDS.some((w) => compact.includes(w))) {
    return "Pesan ditolak: promosi judol atau spam terdeteksi.";
  }
  return "";
}

function getBlocked() {
  try { return JSON.parse(localStorage.getItem(BLOCK_KEY) || "[]"); } catch { return []; }
}
function saveBlocked(list) {
  localStorage.setItem(BLOCK_KEY, JSON.stringify([...new Set(list)]));
}
function formatTime(ts) {
  try {
    return new Date(ts || Date.now()).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  } catch { return ""; }
}

function getSenderProfile() {
  const user = getCurrentUser();
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("nayzxy_profile_v1") || localStorage.getItem("nayzxy_profile") || "{}"); } catch {}
  const name = saved.displayName || user?.displayName || user?.email?.split("@")[0] || "Kamu";
  const rawU = saved.username || (user?.email ? user.email.split("@")[0] : "tamu");
  const username = rawU.startsWith("@") ? rawU : `@${rawU}`;
  const avatar = saved.avatar || saved.photoURL || user?.photoURL || "";
  return { name, username, avatar, uid: user?.uid || "" };
}

function compressImageFile(file, maxDim = 640, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

(async () => {
  await bootstrapPage("account");
  const rulesSheet = document.getElementById("sheet-rules");
  if (!localStorage.getItem(RULES_KEY)) rulesSheet.classList.remove("hidden");

  document.getElementById("btn-agree-rules")?.addEventListener("click", () => {
    localStorage.setItem(RULES_KEY, "1");
    rulesSheet.classList.add("hidden");
  });

  // Tabs
  document.querySelectorAll("[data-db-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.dbTab;
      document.querySelectorAll("[data-db-tab]").forEach((b) => b.classList.toggle("active", b === btn));
      document.getElementById("db-pane-ruang").classList.toggle("hidden", tab !== "ruang");
      document.getElementById("db-pane-chat").classList.toggle("hidden", tab !== "chat");
    });
  });

  // Rooms
  const roomsBox = document.getElementById("db-rooms-list");
  function renderRooms(extra = []) {
    const all = [...extra, ...ROOMS_DEMO];
    roomsBox.innerHTML = all.map((r) => `
      <div class="list-row" data-room="${escapeHTML(r.id)}">
        <div class="list-thumb" style="display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#6366f1,#ec4899);"><i class="fa-solid fa-headphones"></i></div>
        <div class="list-meta">
          <div class="title">${escapeHTML(r.title)}</div>
          <div class="sub">${escapeHTML(r.host)} &middot; ${escapeHTML(r.song)} &middot; ${r.listeners} mendengarkan</div>
        </div>
        <i class="fa-solid fa-chevron-right muted"></i>
      </div>
    `).join("");
    roomsBox.querySelectorAll("[data-room]").forEach((row) => {
      row.addEventListener("click", () => showToast("Bergabung ke ruang Dengar Bersama!"));
    });
  }
  renderRooms();

  document.getElementById("btn-open-room")?.addEventListener("click", () => {
    const title = prompt("Nama ruang baru:", "Ruang Santai NAYZXY");
    if (!title?.trim()) return;
    if (checkBlockedContent(title)) {
      return showToast("Nama ruang tidak boleh berisi link atau promosi judol.");
    }
    const code = Math.random().toString(36).slice(2, 6).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
    renderRooms([{ id: code, title: title.trim(), host: "Kamu", song: "Siap putar lagu", listeners: 1 }]);
    showToast(`Ruang dibuat! Kode: ${code}`);
  });

  const joinSheet = document.getElementById("sheet-join-code");
  document.getElementById("btn-join-code")?.addEventListener("click", () => joinSheet.classList.remove("hidden"));
  document.getElementById("btn-cancel-join")?.addEventListener("click", () => joinSheet.classList.add("hidden"));
  document.getElementById("btn-confirm-join")?.addEventListener("click", () => {
    const code = document.getElementById("inp-room-code").value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!code) return showToast("Masukkan kode ruang dulu");
    joinSheet.classList.add("hidden");
    showToast(`Mencoba gabung ke kode ${code}...`);
  });

  // Menu & Blocked Sheet
  const menuSheet = document.getElementById("sheet-db-menu");
  const blockedSheet = document.getElementById("sheet-blocked");
  const blockedListEl = document.getElementById("blocked-list");

  function openBlockedSheet() {
    const list = getBlocked();
    blockedListEl.innerHTML = list.length
      ? list.map((name) => `
          <div class="nx-set-row" style="padding:10px 4px;">
            <div class="nx-set-meta"><div class="nx-set-title">${escapeHTML(name)}</div></div>
            <button type="button" class="nx-chat-act" data-unblock="${escapeHTML(name)}">Buka blokir</button>
          </div>
        `).join("")
      : `<div class="muted" style="text-align:center;padding:16px;font-size:0.86rem;">Belum ada akun yang kamu blokir.</div>`;
    blockedListEl.querySelectorAll("[data-unblock]").forEach((btn) => {
      btn.addEventListener("click", () => {
        saveBlocked(getBlocked().filter((u) => u !== btn.dataset.unblock));
        openBlockedSheet();
        renderAll();
        showToast(`${btn.dataset.unblock} dibuka blokirnya`);
      });
    });
    blockedSheet.classList.remove("hidden");
  }

  document.getElementById("btn-db-menu")?.addEventListener("click", () => menuSheet.classList.remove("hidden"));
  document.getElementById("menu-close-db")?.addEventListener("click", () => menuSheet.classList.add("hidden"));
  document.getElementById("menu-show-rules")?.addEventListener("click", () => { menuSheet.classList.add("hidden"); rulesSheet.classList.remove("hidden"); });
  document.getElementById("menu-show-blocked")?.addEventListener("click", () => { menuSheet.classList.add("hidden"); openBlockedSheet(); });
  document.getElementById("btn-close-blocked")?.addEventListener("click", () => blockedSheet.classList.add("hidden"));

  // Lightbox
  const lightbox = document.getElementById("db-lightbox");
  const lbImg = document.getElementById("db-lightbox-img");
  document.getElementById("btn-close-lightbox")?.addEventListener("click", () => lightbox.classList.add("hidden"));
  lightbox?.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.classList.add("hidden"); });

  // Live Chat state
  const thread = document.getElementById("db-chat-thread");
  const inp = document.getElementById("db-chat-input");
  const sendBtn = document.getElementById("db-chat-send");
  const replyBar = document.getElementById("db-reply-bar");
  const replyNameEl = document.getElementById("db-reply-name");
  const replyTextEl = document.getElementById("db-reply-text");
  const stickerDrawer = document.getElementById("db-sticker-drawer");
  const stickerGrid = document.getElementById("db-sticker-grid");

  let replyTarget = null;
  let remoteMode = false;
  let currentMsgs = [];
  try {
    currentMsgs = JSON.parse(localStorage.getItem(LOCAL_CHAT_KEY) || "[]").filter((m) => m && !checkBlockedContent(m.text));
  } catch { currentMsgs = []; }

  function setReply(msg) {
    const label = msg.mediaType === "sticker" ? "[Stiker]" : msg.mediaType === "image" ? "[Foto]" : msg.mediaType === "video" ? "[Video]" : (msg.text || "").slice(0, 80);
    replyTarget = { id: msg.id || "", sender: msg.sender || "Tamu", username: msg.username || "", text: label };
    replyNameEl.textContent = `Membalas ${replyTarget.sender} ${replyTarget.username}`;
    replyTextEl.textContent = replyTarget.text;
    replyBar.classList.remove("hidden");
    inp.focus();
  }
  function clearReply() {
    replyTarget = null;
    replyBar.classList.add("hidden");
  }
  document.getElementById("db-reply-cancel")?.addEventListener("click", clearReply);

  await initFirebase();
  const mods = getFirebaseModules();
  const db = getDbInstance();

  async function dispatchMessage(extra = {}) {
    const prof = getSenderProfile();
    const payload = {
      text: extra.text || "",
      mediaType: extra.mediaType || "",
      mediaData: extra.mediaData || "",
      sender: prof.name,
      username: prof.username,
      avatar: prof.avatar,
      uid: prof.uid,
      at: Date.now(),
      reactions: {},
      ...(replyTarget ? { replyTo: replyTarget } : {})
    };
    clearReply();

    if (mods && db && (!payload.mediaData || payload.mediaData.length < 220000)) {
      try {
        await mods.push(mods.ref(db, "public/chat"), payload);
        return;
      } catch (_) {}
    }
    payload.id = "loc_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5);
    currentMsgs.push(payload);
    try {
      localStorage.setItem(LOCAL_CHAT_KEY, JSON.stringify(currentMsgs.slice(-30)));
    } catch (_) {}
    renderAll();
  }

  // Stickers drawer
  function getCustomStickers() {
    try { return JSON.parse(localStorage.getItem(CUSTOM_STICKERS_KEY) || "[]"); } catch { return []; }
  }
  function renderStickers() {
    const all = [...getCustomStickers(), ...BUILTIN_STICKERS];
    stickerGrid.innerHTML = all.map((src) => `
      <button type="button" class="nx-sticker-item" data-st="${escapeHTML(src)}">
        <img src="${escapeHTML(src)}" alt="Stiker">
      </button>
    `).join("");
    stickerGrid.querySelectorAll("[data-st]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        stickerDrawer.classList.add("hidden");
        await dispatchMessage({ mediaType: "sticker", mediaData: btn.dataset.st });
      });
    });
  }
  renderStickers();

  document.getElementById("btn-open-sticker")?.addEventListener("click", () => {
    stickerDrawer.classList.toggle("hidden");
  });
  document.getElementById("btn-close-sticker")?.addEventListener("click", () => {
    stickerDrawer.classList.add("hidden");
  });
  document.getElementById("db-add-sticker-inp")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const dataUrl = await compressImageFile(f, 220, 0.8);
      const list = [dataUrl, ...getCustomStickers()].slice(0, 12);
      localStorage.setItem(CUSTOM_STICKERS_KEY, JSON.stringify(list));
      renderStickers();
      showToast("Stiker baru ditambahkan ke koleksi!");
    } catch {
      showToast("Gagal memuat stiker");
    }
  });

  // Send photo or video from gallery
  document.getElementById("db-media-inp")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.type.startsWith("image/")) {
      try {
        showToast("Mengirim foto...");
        const dataUrl = await compressImageFile(f, 640, 0.76);
        await dispatchMessage({ mediaType: "image", mediaData: dataUrl });
      } catch {
        showToast("Gagal memproses foto");
      }
    } else if (f.type.startsWith("video/")) {
      if (f.size > 2.5 * 1024 * 1024) {
        const objUrl = URL.createObjectURL(f);
        await dispatchMessage({ mediaType: "video", mediaData: objUrl });
        showToast("Video dikirim (pratinjau lokal, ukuran > 2.5 MB)");
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        showToast("Mengirim video...");
        await dispatchMessage({ mediaType: "video", mediaData: reader.result });
      };
      reader.readAsDataURL(f);
    }
  });

  function renderAll() {
    const me = getCurrentUser();
    const isAdmin = me?.email === ADMIN_EMAIL;
    const blocked = new Set(getBlocked());
    thread.innerHTML = "";

    const visible = currentMsgs.filter((m) => {
      if (!m) return false;
      if (!m.text && !m.mediaData) return false;
      if (m.text && checkBlockedContent(m.text)) return false;
      if (blocked.has(m.sender)) return false;
      return true;
    }).slice(-60);

    if (!visible.length) {
      thread.innerHTML = `<div class="muted" style="text-align:center;padding:26px 12px;font-size:0.86rem;">Belum ada obrolan. Kirim pesan, stiker, foto, atau video di bawah!</div>`;
      return;
    }

    visible.forEach((msg) => {
      const isMe = (msg.uid && me?.uid && msg.uid === me.uid) || (!msg.uid && msg.sender === "Kamu");
      const canDelete = isMe || isAdmin;
      const rx = msg.reactions || {};
      const senderName = msg.sender || "Tamu";
      const uname = msg.username || "";
      const initial = (senderName[0] || "T").toUpperCase();

      const row = document.createElement("div");
      row.className = `nx-chat-row ${isMe ? "is-me" : ""}`;

      const avatarHtml = msg.avatar
        ? `<img src="${escapeHTML(msg.avatar)}" alt="" class="nx-chat-ava">`
        : `<div class="nx-chat-ava nx-chat-ava-fb">${escapeHTML(initial)}</div>`;

      const quoteHtml = msg.replyTo?.text
        ? `<div class="nx-msg-quote"><strong>${escapeHTML(msg.replyTo.sender || "Tamu")}</strong><span>${escapeHTML(msg.replyTo.text)}</span></div>`
        : "";

      let mediaHtml = "";
      if (msg.mediaType === "sticker" && msg.mediaData) {
        mediaHtml = `<img src="${escapeHTML(msg.mediaData)}" alt="Stiker" class="nx-chat-sticker">`;
      } else if (msg.mediaType === "image" && msg.mediaData) {
        mediaHtml = `<img src="${escapeHTML(msg.mediaData)}" alt="Foto" class="nx-chat-img" data-lb="1">`;
      } else if (msg.mediaType === "video" && msg.mediaData) {
        mediaHtml = `<video src="${escapeHTML(msg.mediaData)}" controls playsinline class="nx-chat-vid"></video>`;
      }

      row.innerHTML = `
        ${!isMe ? avatarHtml : ""}
        <div class="nx-msg ${isMe ? "user" : "bot"}">
          <div class="nx-msg-head">
            <span><strong>${escapeHTML(senderName)}</strong>${uname ? ` <span class="nx-msg-uname">${escapeHTML(uname)}</span>` : ""}</span>
            <small>${formatTime(msg.at)}</small>
          </div>
          ${quoteHtml}
          ${mediaHtml}
          ${msg.text ? `<div class="nx-msg-body">${escapeHTML(msg.text)}</div>` : ""}
          <div class="nx-msg-actions">
            <button type="button" class="nx-chat-act" data-act="reply"><i class="fa-solid fa-reply"></i> Balas</button>
            <button type="button" class="nx-chat-act" data-act="react" data-rx="heart"><i class="fa-regular fa-heart"></i> ${rx.heart || ""}</button>
            <button type="button" class="nx-chat-act" data-act="react" data-rx="like"><i class="fa-regular fa-thumbs-up"></i> ${rx.like || ""}</button>
            ${msg.text ? `<button type="button" class="nx-chat-act" data-act="copy"><i class="fa-regular fa-copy"></i></button>` : ""}
            ${!isMe ? `<button type="button" class="nx-chat-act" data-act="block" title="Blokir"><i class="fa-solid fa-ban"></i></button>` : ""}
            ${canDelete ? `<button type="button" class="nx-chat-act danger" data-act="del" title="Hapus"><i class="fa-regular fa-trash-can"></i></button>` : ""}
          </div>
        </div>
        ${isMe ? avatarHtml : ""}
      `;

      row.querySelector('[data-lb="1"]')?.addEventListener("click", () => {
        lbImg.src = msg.mediaData;
        lightbox.classList.remove("hidden");
      });
      row.querySelector('[data-act="reply"]')?.addEventListener("click", () => setReply(msg));
      row.querySelector('[data-act="copy"]')?.addEventListener("click", () => {
        navigator.clipboard?.writeText(msg.text);
        showToast("Pesan disalin");
      });
      row.querySelector('[data-act="block"]')?.addEventListener("click", () => {
        saveBlocked([...getBlocked(), senderName]);
        renderAll();
        showToast(`${senderName} diblokir`);
      });
      row.querySelector('[data-act="del"]')?.addEventListener("click", async () => {
        if (remoteMode && mods && db && msg.id && !String(msg.id).startsWith("loc_")) {
          try {
            await mods.remove(mods.ref(db, `public/chat/${msg.id}`));
            showToast("Pesan dihapus");
            return;
          } catch (_) {}
        }
        currentMsgs = currentMsgs.filter((x) => x.id !== msg.id && x.at !== msg.at);
        localStorage.setItem(LOCAL_CHAT_KEY, JSON.stringify(currentMsgs.slice(-30)));
        renderAll();
        showToast("Pesan dihapus");
      });
      row.querySelectorAll('[data-act="react"]').forEach((rb) => {
        rb.addEventListener("click", async () => {
          const k = rb.dataset.rx;
          const next = { ...(msg.reactions || {}) };
          next[k] = (next[k] || 0) + 1;
          if (remoteMode && mods && db && msg.id && !String(msg.id).startsWith("loc_")) {
            try {
              await mods.set(mods.ref(db, `public/chat/${msg.id}/reactions`), next);
              return;
            } catch (_) {}
          }
          msg.reactions = next;
          localStorage.setItem(LOCAL_CHAT_KEY, JSON.stringify(currentMsgs.slice(-30)));
          renderAll();
        });
      });

      thread.appendChild(row);
    });
    thread.scrollTop = thread.scrollHeight;
  }

  renderAll();

  if (mods && db) {
    try {
      const chatRef = mods.ref(db, "public/chat");
      mods.onValue(chatRef, (snap) => {
        remoteMode = true;
        if (!snap.exists()) { renderAll(); return; }
        const val = snap.val();
        currentMsgs = Object.entries(val).map(([id, m]) => ({ id, ...m }));
        renderAll();
      });
    } catch (_) {}
  }

  async function sendMsg() {
    const text = inp.value.trim();
    if (!text) return;
    const blockedReason = checkBlockedContent(text);
    if (blockedReason) {
      showToast(blockedReason);
      return;
    }
    inp.value = "";
    stickerDrawer.classList.add("hidden");
    await dispatchMessage({ text });
  }

  sendBtn?.addEventListener("click", sendMsg);
  inp?.addEventListener("keydown", (e) => { if (e.key === "Enter") sendMsg(); });
})();
