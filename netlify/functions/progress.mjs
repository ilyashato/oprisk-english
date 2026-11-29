// OpRisk English — kişi bazlı ilerleme kaydı (Netlify Blobs). Yalnızca giriş yapmış oturum erişebilir.
import { getStore } from "@netlify/blobs";
import { sessionUser, sha } from "../lib/users.js";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default async (req) => {
  const me = await sessionUser(req);
  if (!me) return json({ error: "unauthorized" }, 401);
  if (me.guest) return json({ error: "guest" }, 403); // misafir ilerlemesi yalnızca cihazda kalır
  const store = getStore({ name: "oprisk-progress", consistency: "strong" });
  const key = "user-" + (await sha(`oprisk-english|${me.id}|progress`)).slice(0, 16);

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
