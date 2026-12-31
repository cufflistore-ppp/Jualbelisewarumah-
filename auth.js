/* ============================================================
   NAYZXY — Google Sign-In Only (Optional) (auth.js)
   Login TIDAK wajib. Jika ingin cloud sync, hanya via Google.
   ============================================================ */

import { initFirebase, getFirebaseModules, getAuthInstance, onUserChange, getCurrentUser } from "./firebase.js";
import { bootTheme } from "./themes.js";
import { showToast } from "./notifications.js";

function mapAuthError(err) {
  const code = err?.code || "";
  if (code === "auth/unauthorized-domain") {
    return "Domain website ini belum diizinkan di Firebase Console (Authentication > Settings > Authorized domains).";
  }
  if (code === "auth/operation-not-allowed") {
    return "Login Google belum diaktifkan di Firebase Console (Authentication > Sign-in method > Google).";
  }
  if (code === "auth/popup-closed-by-user") {
    return "Jendela login Google ditutup.";
  }
  if (code === "auth/network-request-failed") {
    return "Koneksi internet bermasalah. Coba lagi.";
  }
  return err?.message || "Login Google gagal. Coba lagi.";
}

export async function initAuthPage() {
  await bootTheme();
  const { auth } = await initFirebase();
  const mods = getFirebaseModules();

  if (mods?.getRedirectResult && auth) {
    try {
      const res = await mods.getRedirectResult(auth);
      if (res?.user) {
        showToast("Berhasil masuk dengan Google!");
        setTimeout(() => { window.location.href = "account.html"; }, 500);
        return;
      }
    } catch (err) {
      showToast(mapAuthError(err));
    }
  }

  const googleBtn = document.getElementById("btn-google");
  googleBtn?.addEventListener("click", async () => {
    const m = getFirebaseModules();
    const a = getAuthInstance();
    if (!m || !a) { showToast("Firebase gagal dimuat. Periksa koneksi internet."); return; }
    const provider = new m.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      await m.signInWithPopup(a, provider);
      showToast("Berhasil masuk dengan Google!");
      setTimeout(() => { window.location.href = "account.html"; }, 500);
    } catch (err) {
      if (err?.code === "auth/popup-blocked") {
        try {
          await m.signInWithRedirect(a, provider);
          return;
        } catch (err2) {
          showToast(mapAuthError(err2));
          return;
        }
      }
      showToast(mapAuthError(err));
    }
  });
}

export function watchAuth(cb) {
  initFirebase().then(() => {
    try { cb(getCurrentUser()); } catch (_) {}
  });
  return onUserChange(cb);
}

export async function logoutUser() {
  await initFirebase();
  const m = getFirebaseModules();
  const a = getAuthInstance();
  if (m?.signOut && a) await m.signOut(a);
}
