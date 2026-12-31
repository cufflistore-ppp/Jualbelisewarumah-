/* ============================================================
   NAYZXY — Persistent Background Media (IndexedDB per UID)
   Foto, GIF, dan Video terisolasi per akun sehingga perubahan
   di satu akun tidak memengaruhi akun lain maupun tamu baru.
   ============================================================ */

import { getCurrentUser } from "./firebase.js";

const DB_NAME = "nayzxy_bg_media_db";
const STORE = "media";

function mediaKey() {
  const user = getCurrentUser();
  return user ? `bg_uid_${user.uid}` : "bg_guest";
}

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveBgMedia(file) {
  const db = await openDb();
  const type = file.type.startsWith("video/") ? "video" : "image";
  const record = { blob: file, type, mime: file.type, name: file.name, updatedAt: Date.now() };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(record, mediaKey());
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadBgMedia() {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(mediaKey());
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function clearBgMedia() {
  try {
    const db = await openDb();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(mediaKey());
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {}
}
