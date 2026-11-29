// Ortak: kullanıcı listesi ve oturum belirteci
// SITE_USER / SITE_PASS  -> yönetici hesabı
// SITE_USERS             -> "kullanici:sifre:Ad,kullanici2:sifre2:Ad2"
const enc = new TextEncoder();
export function getEnv(k) {
  try { if (globalThis.Netlify?.env) return Netlify.env.get(k); } catch (e) {}
  try { return globalThis.process?.env?.[k]; } catch (e) {}
}
export function users() {
  const map = new Map();
  const au = (getEnv("SITE_USER") || "").trim().toLowerCase(), ap = getEnv("SITE_PASS") || "";
  if (au && ap) map.set(au, { pass: ap, name: au.charAt(0).toLocaleUpperCase("tr") + au.slice(1) });
  for (const part of (getEnv("SITE_USERS") || "").split(",")) {
    const [u, p, n] = part.split(":").map((x) => (x || "").trim());
    if (u && p) map.set(u.toLowerCase(), { pass: p, name: n || u });
  }
  // Misafir (keşif) hesabı: SITE_GUEST = "kullanici:sifre" — ilerleme sunucuda tutulmaz
  const [gu, gp] = (getEnv("SITE_GUEST") || "").split(":").map((x) => (x || "").trim());
  if (gu && gp) map.set(gu.toLowerCase(), { pass: gp, name: "Misafir", guest: true });
  return map;
}
export async function sha(s) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const token = (user, pass) => sha(`oprisk-english|${user}|${pass}`);
export function same(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
// Çerezden doğrulanmış kullanıcıyı döndürür (yoksa null)
export async function sessionUser(request) {
  const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)oprisk_auth=([a-z0-9._-]{1,64})\.([a-f0-9]{64})/);
  if (!m) return null;
  const u = users().get(m[1]);
  if (!u) return null;
  return same(m[2], await token(m[1], u.pass)) ? { id: m[1], name: u.name, guest: !!u.guest } : null;
}
