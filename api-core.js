/* ============================================================
   NAYZXY — Unified API Core Helper (api-core.js)
   ============================================================ */

import { NAYZXY_CONFIG } from "./config.js";

const memCache = new Map();

export function getServerUrl() {
  return (NAYZXY_CONFIG.SERVER_URL || "").replace(/\/+$/, "");
}

export function hasServer() {
  return Boolean(getServerUrl());
}

export async function fetchJSON(url, options = {}, cacheTTLms = 120000) {
  const key = `${options.method || "GET"}:${url}:${options.body || ""}`;
  const cached = memCache.get(key);
  if (cached && Date.now() - cached.ts < cacheTTLms) {
    return cached.data;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeout || 10000);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (cacheTTLms > 0) memCache.set(key, { ts: Date.now(), data });
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function escapeHTML(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
