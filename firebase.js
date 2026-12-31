/* ============================================================
   NAYZXY — Firebase Init & Optional Auth (firebase.js)
   Login TIDAK wajib! Pengguna bisa langsung memakai aplikasi
   sebagai Tamu, atau login untuk sinkronisasi cloud per UID.
   ============================================================ */

import { NAYZXY_CONFIG } from "./config.js";

let firebaseModules = null;
let app = null;
let auth = null;
let db = null;
let storage = null;
let currentUser = null;
const authListeners = new Set();

export async function initFirebase() {
  if (app) return { app, auth, db, storage };
  try {
    const [appMod, authMod, dbMod, storageMod] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js"),
      import("https://www.gstatic.com/firebasejs/10.12.5/firebase-storage.js")
    ]);
    firebaseModules = { ...appMod, ...authMod, ...dbMod, ...storageMod };
    app = appMod.initializeApp(NAYZXY_CONFIG.FIREBASE);
    auth = authMod.getAuth(app);
    db = dbMod.getDatabase(app);
    storage = storageMod.getStorage(app);

    authMod.onAuthStateChanged(auth, (user) => {
      currentUser = user || null;
      authListeners.forEach((cb) => {
        try { cb(currentUser); } catch (_) {}
      });
    });

    return { app, auth, db, storage };
  } catch (err) {
    console.warn("[NAYZXY Firebase] Offline / gagal memuat SDK, lanjut Mode Tamu:", err);
    return { app: null, auth: null, db: null, storage: null };
  }
}

export function getFirebaseModules() { return firebaseModules; }
export function getAuthInstance() { return auth; }
export function getDbInstance() { return db; }
export function getStorageInstance() { return storage; }
export function getCurrentUser() { return currentUser; }

export function onUserChange(cb) {
  authListeners.add(cb);
  return () => authListeners.delete(cb);
}
