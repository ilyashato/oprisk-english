// OpRisk English — ilerleme kaydı (Netlify Blobs). Yalnızca giriş yapmış oturum erişebilir.
import { getStore } from "@netlify/blobs";

const enc = new TextEncoder();
const env = (k) => (globalThis.Netlify?.env?.get(k)) ?? process.env[k];

async function token(user, pass) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(`oprisk-english|${user}|${pass}`));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default async (req) => {
  const USER = env("SITE_USER"), PASS = env("SITE_PASS");
  if (!USER || !PASS) return json({ error: "setup" }, 500);
  const m = (req.headers.get("cookie") || "").match(/(?:^|;\s*)oprisk_auth=([a-f0-9]{64})/);
  if (!m || m[1] !== (await token(USER, PASS))) return json({ error: "unauthorized" }, 401);

  const store = getStore({ name: "oprisk-progress", consistency: "strong" });
  const key = "user-" + (await token(USER, "progress")).slice(0, 16);

  if (req.method === "GET") {
    const data = await store.get(key, { type: "json" });
    return json(data ?? null);
  }
  if (req.method === "PUT" || req.method === "POST") {
    const text = await req.text();
    if (text.length > 900000) return json({ error: "too_large" }, 413);
    let body;
    try { body = JSON.parse(text); } catch { return json({ error: "bad_json" }, 400); }
    if (!body || typeof body !== "object" || !body.days) return json({ error: "bad_state" }, 400);
    const cur = await store.get(key, { type: "json" });
    if (cur && cur.ts && body.ts && cur.ts > body.ts) return json({ ok: false, stale: true, ts: cur.ts }, 409);
    await store.setJSON(key, body);
    return json({ ok: true, ts: body.ts || null });
  }
  return json({ error: "method" }, 405);
};

export const config = { path: "/api/progress" };
