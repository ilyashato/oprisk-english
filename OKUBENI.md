# OpRisk English — Netlify kurulumu (şifreli)

Klasör yapısı:
- public/index.html — uygulamanın kendisi
- netlify/edge-functions/auth.js — kullanıcı adı/şifre kontrolü
- netlify/functions/progress.mjs — ilerlemeyi sunucuda saklar (Netlify Blobs)
- netlify.toml — Netlify ayarı

## Kurulum (GitHub ile, önerilen)
1. Bu klasörün içeriğini yeni bir GitHub deposuna yükle (ör. `oprisk-english`, gizli/private olabilir).
2. Netlify → Add new site → Import an existing project → GitHub → depoyu seç.
   Build command boş kalsın; publish directory `public` (netlify.toml zaten ayarlıyor).
3. Netlify → Site configuration → Environment variables → iki değişken ekle:
   - `SITE_USER` = istediğin kullanıcı adı
   - `SITE_PASS` = istediğin şifre
4. Deploys → Trigger deploy → Deploy site. Bitti.

## Alternatif: Netlify CLI
    npm i -g netlify-cli
    netlify login
    netlify deploy --prod      (bu klasörün içindeyken)

Not: Netlify'ın sürükle-bırak (Netlify Drop) yüklemesi edge function çalıştırmaz;
şifre koruması için GitHub veya CLI ile yükle.

## Kullanıcılar
- Yönetici: SITE_USER / SITE_PASS
- Personel: SITE_USERS = "kullanici:sifre:Ad,kullanici2:sifre2:Ad2"
  Kişi eklemek/çıkarmak/şifre değiştirmek için bu değeri düzenle ve yeniden deploy et.
- Misafir: SITE_GUEST = "kullanici:sifre" (ilerleme yalnızca cihazda kalır)
- Her kullanıcının ilerlemesi ayrı saklanır.

## Kullanım
- Şifreyi değiştirmek: SITE_PASS'ı değiştir ve yeniden deploy et; açık tüm oturumlar kapanır.
- Çıkış: Ayarlar ve yedek → "Çıkış yap" (ya da siteadresi/logout).
- Oturum bir cihazda 30 gün açık kalır.
- İlerleme hem tarayıcıda hem sunucuda (Netlify Blobs) saklanır; giriş yaptığın her cihazda aynıdır.
  Durumu Ayarlar → "Kayıt durumu" satırında görebilirsin.
