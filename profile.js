import { bootstrapPage, showToast } from "./app.js";
import { watchAuth, logoutUser } from "./auth.js";

const KEY = "nayzxy_profile_local_v1";
const DEFAULTS = { name: "Kamu", handle: "", customHandle: false, avatar: "", showStats: true };

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { return { ...DEFAULTS }; }
}
function save(p) { localStorage.setItem(KEY, JSON.stringify(p)); }

(async () => {
  await bootstrapPage("account");
  const p = load();
  const avEl = document.getElementById("prof-avatar-circle");
  const nameEl = document.getElementById("prof-name");
  const handleEl = document.getElementById("prof-handle");
  const emailEl = document.getElementById("prof-email");
  const statsChk = document.getElementById("prof-show-stats");

  function render() {
    nameEl.textContent = p.name;
    handleEl.textContent = p.handle ? `@${p.handle.replace(/^@/, "")}` : "@tamu";
    statsChk.checked = !!p.showStats;
    if (p.avatar) {
      avEl.innerHTML = `<img src="${p.avatar}" alt="Avatar" style="width:100%;height:100%;border-radius:999px;object-fit:cover;">`;
    } else {
      avEl.textContent = (p.name || "N").trim().charAt(0).toUpperCase();
    }
  }

  watchAuth((user) => {
    if (user) {
      if (user.displayName && p.name === "Kamu") p.name = user.displayName;
      if (!p.customHandle && user.email) {
        p.handle = user.email.split("@")[0].replace(/[^a-zA-Z0-9._]/g, "");
      }
      if (!p.avatar && user.photoURL) p.avatar = user.photoURL;
      emailEl.textContent = user.email || "Akun Google aktif";
    } else {
      if (!p.customHandle) p.handle = "tamu";
      emailEl.textContent = "Mode Tamu (login opsional)";
    }
    render();
  });

  document.getElementById("prof-photo-input")?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) { showToast("Ukuran foto maksimal 2MB"); return; }
    const rd = new FileReader();
    rd.onload = () => { p.avatar = String(rd.result); save(p); render(); showToast("Foto profil diperbarui"); };
    rd.readAsDataURL(f);
  });

  document.getElementById("btn-edit-name")?.addEventListener("click", () => {
    const val = prompt("Masukkan nama tampilan:", p.name);
    if (val && val.trim()) { p.name = val.trim(); save(p); render(); showToast("Nama disimpan"); }
  });

  document.getElementById("btn-edit-user")?.addEventListener("click", () => {
    const val = prompt("Masukkan username (tanpa spasi):", p.handle);
    if (val && val.trim()) { p.handle = val.trim().replace(/[^a-zA-Z0-9._]/g, ""); p.customHandle = true; save(p); render(); showToast("Username disimpan"); }
  });

  statsChk.addEventListener("change", () => { p.showStats = statsChk.checked; save(p); showToast("Disimpan"); });

  document.getElementById("btn-prof-logout")?.addEventListener("click", async () => {
    await logoutUser().catch(() => {});
    showToast("Berhasil keluar ke Mode Tamu");
    setTimeout(() => location.href = "account.html", 600);
  });

  document.getElementById("btn-prof-delete")?.addEventListener("click", () => {
    if (confirm("Hapus data profil lokal di perangkat ini?")) {
      localStorage.removeItem(KEY);
      showToast("Data profil lokal dihapus");
      setTimeout(() => location.reload(), 500);
    }
  });

  render();
})();
