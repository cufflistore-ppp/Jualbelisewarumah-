/* ============================================================
   NAYZXY — Optional Firebase Auth (auth.js)
   Email/Password + Google Sign-In + Guest Continue.
   ============================================================ */

import { initFirebase, getFirebaseModules, getAuthInstance } from "./firebase.js";
import { bootTheme } from "./themes.js";
import { showToast } from "./notifications.js";

export async function initAuthPage(mode = "login") {
  await bootTheme();
  await initFirebase();
  const form = document.getElementById("auth-form");
  const googleBtn = document.getElementById("btn-google");

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("auth-email").value.trim();
    const pass = document.getElementById("auth-password").value;
    const mods = getFirebaseModules();
    const auth = getAuthInstance();
    if (!mods || !auth) { showToast("Firebase belum terhubung / offline"); return; }
    try {
      if (mode === "register") {
        await mods.createUserWithEmailAndPassword(auth, email, pass);
        showToast("Akun dibuat! Mengalihkan...");
      } else {
        await mods.signInWithEmailAndPassword(auth, email, pass);
        showToast("Berhasil masuk! Mengalihkan...");
      }
      setTimeout(() => { window.location.href = "account.html"; }, 600);
    } catch (err) {
      showToast(`Gagal: ${err.message}`);
    }
  });

  googleBtn?.addEventListener("click", async () => {
    const mods = getFirebaseModules();
    const auth = getAuthInstance();
    if (!mods || !auth) { showToast("Firebase belum terhubung / offline"); return; }
    try {
      const provider = new mods.GoogleAuthProvider();
      await mods.signInWithPopup(auth, provider);
      showToast("Berhasil masuk dengan Google!");
      setTimeout(() => { window.location.href = "account.html"; }, 600);
    } catch (err) {
      showToast(`Login Google gagal: ${err.message}`);
    }
  });
}
