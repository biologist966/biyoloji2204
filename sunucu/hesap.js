// Öğrenci hesapları: kullanıcı adı ve şifreyle hesap açma, giriş, hesabı silme.
// E-posta gerekmez. Hesaplar Supabase'de (Auth) saklanır; şifreler Supabase'de güvenli biçimde (hash) tutulur.
// Kullanıcı adı yalnızca hesabın sahibine gösterilir: sunucu hiçbir yerde başkasına kullanıcı adı göndermez.
//
// Render ortam değişkenleri (Render > Environment):
//   SUPABASE_URL                 https://xxxx.supabase.co
//   SUPABASE_ANON_KEY            "anon / publishable" anahtar
//   SUPABASE_SERVICE_ROLE_KEY    "service_role / secret" anahtar: YALNIZCA Render'a yazılır, uygulamaya ve sohbete asla
// Supabase'de: Authentication > Sign In / Providers > "Allow new users to sign up" KAPALI olmalı.
// Böylece hesaplar yalnızca bu sunucudan (kullanıcı adı denetiminden geçerek) açılabilir.

// Adres https://xxxx.supabase.co olmalı; sonuna /rest/v1 gibi ek yapıştırıldıysa atılır
const URL_ = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/(rest|auth)\/v1$/i, '').replace(/\/+$/, '');
const ANON = process.env.SUPABASE_ANON_KEY || '';
const SERVIS = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const ALAN = 'ogrenci.vucutyarisi.app'; // Supabase e-posta istediği için kullanıcı adı bu sahte adresin başına yazılır; e-posta gönderilmez
const hazir = () => !!(URL_ && ANON && SERVIS);

// --- Kullanıcı adı denetimi ---
const TR = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
// Yazılan adı biçimine getir: küçük harf, Türkçe harfler İngilizce karşılığına
function bicimle(ad) {
  return String(ad || '').trim().toLocaleLowerCase('tr').replace(/[çğıİöşüâîû]/g, h => TR[h] || h).replace(/\s+/g, '_');
}
// Denetim için sadeleştir: rakamları benzediği harfe çevir, harf dışındakileri at, tekrar eden harfleri teke indir
const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's', '!': 'i' };
function sade(ad) {
  return bicimle(ad).replace(/[0-9@$!]/g, h => LEET[h]).replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
}
// Uygunsuz kelime kökleri (sadeleştirilmiş biçimde). Adın herhangi bir yerinde geçerse reddedilir.
const ICINDE = [
  'orospu', 'orosbu', 'oruspu', 'kahpe', 'kaltak', 'yavsak', 'pezevenk', 'ibne', 'gavat', 'siktir', 'sikis', 'sikik', 'sikim', 'sikerim', 'sikiyim',
  'yarak', 'dalyarak', 'amcik', 'amina', 'aminak', 'aminako', 'gotveren', 'gotlek', 'gotun', 'pust', 'kancik', 'fahise', 'surtuk', 'serefsiz',
  'gerizekali', 'dangalak', 'aptal', 'salak', 'boktan', 'pislik', 'tasak', 'yosma', 'kevase', 'hassiktir',
  'penis', 'vajina', 'porno', 'porn', 'nude', 'fuck', 'shit', 'bitch', 'pussy', 'asshole', 'nigger', 'nigga', 'hitler', 'terorist',
  'uyusturucu', 'kokain', 'eroin', 'intihar', 'tecavuz',
].map(sade);
// Kısa kökler: yalnızca adın tamamıysa ya da yanında yalnızca rakam/alt çizgi varsa reddedilir (ör. "mal" reddedilir, "kemal" geçer)
const KISA = ['amk', 'aq', 'oc', 'mal', 'bok', 'sik', 'got', 'pic', 'sex', 'nazi', 'pkk', 'isis', 'daes', 'feto', 'am', 'meme', 'seks', 'sexy'];
// Başkasını taklit etmeyi önleyen ayrılmış adlar
const AYRILMIS = ['admin', 'yonetici', 'moderator', 'ogretmen', 'hoca', 'mudur', 'sistem', 'destek', 'vucutyarisi', 'claude', 'anthropic', 'meb', 'resmi'];

function adDenetle(girilen) {
  const ad = bicimle(girilen);
  if (ad.length < 3 || ad.length > 20) return { hata: 'Kullanıcı adı 3 ile 20 karakter arasında olmalı.' };
  if (!/^[a-z0-9_]+$/.test(ad)) return { hata: 'Kullanıcı adında yalnızca harf, rakam ve alt çizgi (_) kullanılabilir.' };
  if (!/[a-z]/.test(ad)) return { hata: 'Kullanıcı adında en az bir harf olmalı.' };
  const s = sade(ad), kalan = ad.replace(/[0-9_]/g, '');
  const uygunsuz = ICINDE.some(k => k && s.includes(k)) || KISA.some(k => kalan === k || s === k);
  if (uygunsuz) return { hata: 'Bu kullanıcı adı uygun değil. Lütfen başka bir ad seç.' };
  if (AYRILMIS.some(k => s.includes(k))) return { hata: 'Bu kullanıcı adı kullanılamaz. Lütfen başka bir ad seç.' };
  return { ad };
}
const sifreDenetle = s => typeof s !== 'string' || s.length < 6 ? 'Şifre en az 6 karakter olmalı.' : s.length > 72 ? 'Şifre en fazla 72 karakter olabilir.' : null;

// --- Basit deneme sınırı (kaba kuvvete ve toplu hesap açmaya karşı) ---
const sayac = new Map();
function sinirli(anahtar, enFazla, sureMs) {
  const simdi = Date.now(), k = sayac.get(anahtar);
  if (!k || simdi > k.bitis) { sayac.set(anahtar, { n: 1, bitis: simdi + sureMs }); return false; }
  k.n++; return k.n > enFazla;
}
setInterval(() => { const s = Date.now(); for (const [k, v] of sayac) if (s > v.bitis) sayac.delete(k); }, 10 * 60 * 1000).unref();

async function supa(yol, { yontem = 'POST', govde, anahtar = ANON, yetki } = {}) {
  // Yeni Supabase anahtarları (sb_publishable_…, sb_secret_…) yalnızca apikey başlığında gönderilir;
  // eski anahtarlar (eyJ… ile başlayan) ve kullanıcı oturumları Authorization başlığına da yazılır.
  const basliklar = { 'Content-Type': 'application/json', apikey: anahtar };
  if (yetki) basliklar.Authorization = `Bearer ${yetki}`;
  else if (anahtar.startsWith('eyJ')) basliklar.Authorization = `Bearer ${anahtar}`;
  const r = await fetch(URL_ + yol, {
    method: yontem,
    headers: basliklar,
    body: govde ? JSON.stringify(govde) : undefined,
  });
  const v = await r.json().catch(() => ({}));
  return { durum: r.status, v };
}
const oturum = (v, ad) => ({ kullanici: ad, access_token: v.access_token, refresh_token: v.refresh_token, bitis: Date.now() + (v.expires_in || 3600) * 1000 });

// Kurulum denetimi: anahtar göstermeden, ayarların doğru olup olmadığını söyler (tarayıcıda /api/hesap/durum)
async function durum() {
  const v = { ayarlar: { SUPABASE_URL: !!URL_, SUPABASE_ANON_KEY: !!ANON, SUPABASE_SERVICE_ROLE_KEY: !!SERVIS } };
  if (!hazir()) return { ...v, sonuc: 'Render > Environment bölümünde eksik ayar var.' };
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(URL_)) v.uyari = 'SUPABASE_URL https://xxxx.supabase.co biçiminde olmalı.';
  try {
    const a = await supa('/auth/v1/settings', { yontem: 'GET' });
    v.anon_anahtar = a.durum === 200 ? 'çalışıyor' : `hata ${a.durum}`;
    if (a.durum === 200) v.yeni_hesap_kapali = !!a.v.disable_signup;
    const s = await supa('/auth/v1/admin/users?per_page=1', { yontem: 'GET', anahtar: SERVIS });
    v.servis_anahtari = s.durum === 200 ? 'çalışıyor' : `hata ${s.durum}`;
    v.sonuc = a.durum === 200 && s.durum === 200 ? 'Hesaplar kullanılabilir.' : 'Anahtarlardan biri çalışmıyor; yanlış yapıştırılmış olabilir.';
  } catch (e) { v.sonuc = `Supabase'e ulaşılamadı: ${e.message}`; }
  return v;
}

// Yanıt: { kod, veri }
async function islem(yol, govde, ip) {
  if (!hazir()) return { kod: 503, veri: { hata: 'Hesaplar henüz açılmadı. Öğretmenine haber ver.' } };
  try {
    if (yol === '/api/hesap/denetle') {
      const d = adDenetle(govde.kullanici);
      return { kod: 200, veri: d.hata ? { hata: d.hata } : { ad: d.ad } };
    }
    if (yol === '/api/hesap/ac') {
      // Okulda bütün sınıf aynı internet adresinden gelir: sınır geniş tutuldu (saatte 100 deneme)
      if (sinirli('ac:' + ip, 100, 60 * 60 * 1000)) return { kod: 429, veri: { hata: 'Bu ağdan çok fazla hesap açma denemesi yapıldı. Bir saat sonra tekrar dene.' } };
      const d = adDenetle(govde.kullanici); if (d.hata) return { kod: 400, veri: { hata: d.hata } };
      const sh = sifreDenetle(govde.sifre); if (sh) return { kod: 400, veri: { hata: sh } };
      const r = await supa('/auth/v1/admin/users', { anahtar: SERVIS, govde: { email: `${d.ad}@${ALAN}`, password: govde.sifre, email_confirm: true, user_metadata: { tur: 'ogrenci' } } });
      if (r.durum === 422 || /already|exists|registered/i.test(r.v.msg || r.v.message || r.v.error_code || '')) return { kod: 409, veri: { hata: 'Bu kullanıcı adı alınmış. Başka bir ad seç.' } };
      if (r.durum >= 400) { console.error('Hesap açılamadı:', r.durum, r.v); return { kod: 502, veri: { hata: 'Hesap şu an açılamadı. Biraz sonra tekrar dene.' } }; }
      const g = await supa('/auth/v1/token?grant_type=password', { govde: { email: `${d.ad}@${ALAN}`, password: govde.sifre } });
      if (g.durum >= 400) return { kod: 200, veri: { kullanici: d.ad } };
      return { kod: 200, veri: oturum(g.v, d.ad) };
    }
    if (yol === '/api/hesap/giris') {
      const ad = bicimle(govde.kullanici);
      if (sinirli('giris:' + ip, 300, 15 * 60 * 1000) || sinirli('giris-ad:' + ad, 10, 15 * 60 * 1000)) return { kod: 429, veri: { hata: 'Çok fazla deneme yapıldı. 15 dakika sonra tekrar dene.' } };
      if (!/^[a-z0-9_]{3,20}$/.test(ad) || typeof govde.sifre !== 'string') return { kod: 401, veri: { hata: 'Kullanıcı adı ya da şifre yanlış.' } };
      const g = await supa('/auth/v1/token?grant_type=password', { govde: { email: `${ad}@${ALAN}`, password: govde.sifre } });
      if (g.durum >= 400) return { kod: 401, veri: { hata: 'Kullanıcı adı ya da şifre yanlış.' } };
      return { kod: 200, veri: oturum(g.v, ad) };
    }
    if (yol === '/api/hesap/yenile') {
      const g = await supa('/auth/v1/token?grant_type=refresh_token', { govde: { refresh_token: govde.refresh_token } });
      if (g.durum >= 400) return { kod: 401, veri: { hata: 'Oturumun bitti. Yeniden giriş yap.' } };
      const ad = String(g.v.user?.email || '').split('@')[0];
      return { kod: 200, veri: oturum(g.v, ad) };
    }
    if (yol === '/api/hesap/sil') {
      // Hesabı yalnızca sahibi, geçerli oturumuyla silebilir
      const u = await supa('/auth/v1/user', { yontem: 'GET', yetki: govde.access_token });
      if (u.durum >= 400 || !u.v.id) return { kod: 401, veri: { hata: 'Oturumun bitti. Yeniden giriş yapıp tekrar dene.' } };
      const s = await supa(`/auth/v1/admin/users/${u.v.id}`, { yontem: 'DELETE', anahtar: SERVIS });
      if (s.durum >= 400) return { kod: 502, veri: { hata: 'Hesap şu an silinemedi. Biraz sonra tekrar dene.' } };
      return { kod: 200, veri: { ok: true } };
    }
    return { kod: 404, veri: { hata: 'Bulunamadı.' } };
  } catch (e) {
    console.error('Hesap işlemi hatası:', e.message);
    return { kod: 502, veri: { hata: 'Hesap sunucusuna ulaşılamadı. Biraz sonra tekrar dene.' } };
  }
}

module.exports = { islem, durum, adDenetle, bicimle, hazir };
