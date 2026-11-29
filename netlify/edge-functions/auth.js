// OpRisk English — kullanıcı adı/şifre koruması (Netlify Edge Function)
// Kullanıcı adı ve şifre Netlify ortam değişkenlerinden okunur: SITE_USER, SITE_PASS
const enc = new TextEncoder();
const COOKIE = "oprisk_auth";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 gün oturum

async function token(user, pass) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(`oprisk-english|${user}|${pass}`));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function same(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function page(error, status) {
  const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>OpRisk English · Giriş</title>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--bg:light-dark(#F3EDE2,#121C1B);--card:light-dark(#FFFBF4,#1B2827);--ink:light-dark(#1E2928,#ECE5D8);--mute:light-dark(#5D6765,#A3AEAB);--line:light-dark(#E0D5C3,#2C3A39);--teal:light-dark(#1E5B58,#6DB6AF);--band:light-dark(#1E5B58,#16302E);--terra:light-dark(#B4532F,#E3906B);--bad:light-dark(#AE3A2A,#F2907F)}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:var(--bg);color:var(--ink);font:17px/1.5 "Source Sans 3",system-ui,sans-serif;display:grid;grid-template-rows:auto 1fr}
header{background:var(--band);color:#F6F0E5;padding:40px 22px 56px}
header p{margin:0;color:#F2B496;font-weight:700;font-size:14px}
h1{font:600 clamp(32px,8vw,44px)/1.05 Fraunces,Georgia,serif;margin:6px 0 0}
main{padding:0 18px 40px}
form{max-width:420px;margin:-32px auto 0;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:22px}
label{display:block;font-weight:700;font-size:15px;margin:12px 0 6px}
input{width:100%;font:inherit;font-size:17px;padding:14px;border-radius:14px;border:2px solid var(--line);background:var(--bg);color:var(--ink)}
input:focus{outline:3px solid var(--terra);outline-offset:1px}
button{margin-top:20px;width:100%;min-height:50px;border:0;border-radius:14px;background:var(--terra);color:#fff;font:700 17px "Source Sans 3",sans-serif;cursor:pointer}
.err{color:var(--bad);font-weight:600;margin:4px 0 0}
.note{color:var(--mute);font-size:14px;text-align:center;margin-top:16px}
</style></head><body>
<header><p>Operasyonel risk İngilizcesi</p><h1>OpRisk English</h1></header>
<main><form method="post" action="/login" autocomplete="on">
${error ? '<p class="err" role="alert">Kullanıcı adı veya şifre hatalı.</p>' : ""}
<label for="u">Kullanıcı adı</label><input id="u" name="user" autocomplete="username" autocapitalize="off" required autofocus>
<label for="p">Şifre</label><input id="p" name="pass" type="password" autocomplete="current-password" required>
<button type="submit">Giriş yap</button>
<p class="note">Oturumun bu cihazda 30 gün açık kalır.</p>
</form></main></body></html>`;
  return new Response(html, {
    status: status || 401,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}

export default async (request, context) => {
  const USER = Netlify.env.get("SITE_USER");
  const PASS = Netlify.env.get("SITE_PASS");
  if (!USER || !PASS) {
    return new Response("Kurulum eksik: Netlify'da SITE_USER ve SITE_PASS ortam değişkenlerini tanımlayın.", {
      status: 500, headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const url = new URL(request.url);
  const good = await token(USER, PASS);

  if (url.pathname === "/logout") {
    return new Response(null, { status: 302, headers: { Location: "/", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } });
  }

  if (url.pathname === "/login" && request.method === "POST") {
    let user = "", pass = "";
    try { const f = await request.formData(); user = String(f.get("user") || "").trim(); pass = String(f.get("pass") || ""); } catch (e) {}
    if (same(user, USER) && same(pass, PASS)) {
      return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `${COOKIE}=${good}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax` } });
    }
    await new Promise((r) => setTimeout(r, 900)); // deneme yanılmayı yavaşlatır
    return page(true, 401);
  }

  const m = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  if (m && same(m[1], good)) return context.next();
  return page(false, 401);
};
