/* ============================================================
   NAYZXY — External Integrations Status (integrations.js)
   Spotify OAuth Resmi (membutuhkan server Pterodactyl + credentials).
   ============================================================ */

import { hasServer, getServerUrl, fetchJSON } from "./api-core.js";

export async function getSpotifyStatus() {
  if (!hasServer()) {
    return { active: false, status: "Belum terhubung (Server Pterodactyl belum diset)" };
  }
  try {
    return await fetchJSON(`${getServerUrl()}/api/integrations/spotify/status`);
  } catch {
    return { active: false, status: "Server tidak terjangkau" };
  }
}

export function startSpotifyOAuth() {
  if (!hasServer()) return false;
  window.location.href = `${getServerUrl()}/api/integrations/spotify/login`;
  return true;
}
