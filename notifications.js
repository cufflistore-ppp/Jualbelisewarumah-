/* ============================================================
   NAYZXY — Notifications & Toast (notifications.js)
   ============================================================ */

export function showToast(message, duration = 2600) {
  let wrap = document.getElementById("nayzxy-toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.id = "nayzxy-toast-wrap";
    document.body.appendChild(wrap);
  }
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.25s";
    setTimeout(() => el.remove(), 260);
  }, duration);
}

export function initOfflineWatcher() {
  const update = () => {
    document.body.classList.toggle("is-offline", !navigator.onLine);
  };
  window.addEventListener("online", () => { update(); showToast("Koneksi kembali online"); });
  window.addEventListener("offline", () => { update(); showToast("Kamu sedang offline (Mode Shell)"); });
  update();
}

export async function requestNotificationPermission() {
  if (!("Notification" in window)) return "unsupported";
  return await Notification.requestPermission();
}
