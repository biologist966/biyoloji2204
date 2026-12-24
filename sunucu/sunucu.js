// Cebimdeki Biyoloji oyun sunucusu: farklı yerlerdeki cihazların birlikte oynamasını sağlar.
// İnternette (Render) ya da aynı Wi-Fi'da bir bilgisayarda çalışabilir.
// Ek paket gerekmez (yalnızca Node.js). Başlatmak için: npm start
//
// Nasıl çalışır:
//  - Oyunu (oyun/index.html) tarayıcılara sunar.
//  - Tahta (öğretmen ekranı) bir oda kurar ve 4 haneli bir kod alır.
//  - Telefonlar kodla odaya katılır.
//  - Oyunun kurallarını tahta yürütür; sunucu yalnızca mesajları iletir:
//    tahtanın mesajları odadaki herkese (ya da tek bir cihaza), telefonların mesajları tahtaya gider.
//  - Mesajlar sunucudan cihazlara Server-Sent Events (SSE), cihazlardan sunucuya POST ile gider.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const zlib = require('zlib');
const crypto = require('crypto');
const hesap = require('./hesap');

let PORT = Number(process.env.PORT) || 3000;
const KOK = process.env.VY_OYUN_KLASORU || path.join(__dirname, '..', 'oyun');
const GUNLUK = process.env.VY_GUNLUK_KLASORU || path.join(__dirname, '..', 'sorular', 'gunluk');
const BULUT = !!process.env.RENDER || process.env.VY_BULUT === '1';
const EN_FAZLA_ODA = 300;
const ODA_OMRU = 4 * 60 * 60 * 1000; // 4 saat sonra oda kapanır
const odalar = new Map(); // kod -> { tahta, cihazlar: Map(id -> {res}), bilinen: Set(id), kuruldu }

// Eski odaları temizle
setInterval(() => {
  const simdi = Date.now();
  for (const [kod, oda] of odalar) if (simdi - oda.kuruldu > ODA_OMRU) odaKapat(kod);
}, 10 * 60 * 1000).unref();
function odaKapat(kod) {
  const oda = odalar.get(kod); if (!oda) return;
  for (const c of oda.cihazlar.values()) { olayYaz(c, { tip: 'kapandi' }); try { c.res.end(); } catch {} }
  odalar.delete(kod); console.log(`Oda kapandı: ${kod}`);
}

const yeniKod = () => { let k; do { k = String(Math.floor(1000 + Math.random() * 9000)); } while (odalar.has(k)); return k; };
const yeniId = () => crypto.randomBytes(8).toString('hex');

function adresler() {
  const liste = [];
  if (BULUT) return liste;
  for (const arayuz of Object.values(os.networkInterfaces())) {
    for (const a of arayuz || []) if (a.family === 'IPv4' && !a.internal) liste.push(`http://${a.address}:${PORT}`);
  }
  return liste;
}

function gonderJson(res, kod, veri) {
  res.writeHead(kod, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(veri));
}

function olayYaz(cihaz, veri) {
  if (!cihaz || !cihaz.res || cihaz.res.writableEnded || cihaz.res.destroyed) return false;
  try { cihaz.res.write(`data: ${JSON.stringify(veri)}\n\n`); return true; } catch (e) { console.error('Yazılamadı:', e.message); return false; }
}
// Bağlantısı o an kopuk olan cihazın (ör. telefonda başka uygulamaya geçildi) mesajları kaybolmasın:
// sırada bekletilir, cihaz yeniden bağlanınca sırayla gönderilir
function cihazaYaz(oda, id, veri) {
  if (olayYaz(oda.cihazlar.get(id), veri)) return;
  if (!oda.bekleyen) oda.bekleyen = new Map();
  const q = oda.bekleyen.get(id) || [];
  q.push(veri); if (q.length > 300) q.shift();
  oda.bekleyen.set(id, q);
}

// Beklenmedik bir hata tek bir bağlantıyı etkilesin, bütün sunucuyu kapatmasın
process.on('uncaughtException', e => console.error('Beklenmedik hata (sunucu çalışmaya devam ediyor):', e));
process.on('unhandledRejection', e => console.error('Yakalanmamış hata (sunucu çalışmaya devam ediyor):', e));

function govdeOku(req) {
  return new Promise((ok, hata) => {
    let v = '';
    req.on('data', p => { v += p; if (v.length > 200000) { hata(new Error('çok büyük')); req.destroy(); } });
    req.on('end', () => { try { ok(v ? JSON.parse(v) : {}); } catch (e) { hata(e); } });
  });
}

// Günün soruları: her gece GitHub'daki görev sorular/gunluk klasörüne yazar
const TARIH_KALIBI = /^\d{4}-\d{2}-\d{2}$/;
function gunler() {
  try { return fs.readdirSync(GUNLUK).filter(f => TARIH_KALIBI.test(f.replace(/\.json$/, '')) && f.endsWith('.json')).map(f => f.slice(0, 10)).sort(); }
  catch { return []; }
}
function gunOku(tarih) {
  try { return JSON.parse(fs.readFileSync(path.join(GUNLUK, `${tarih}.json`), 'utf8')); } catch { return null; }
}

const TURLER = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

// Oyun sayfası internetten küçük iner: 3D model sayfadan ayrılır (yalnızca 3D seçilince istenir), ikisi de sıkıştırılmış gönderilir.
// Tarayıcı aynı sürümü yeniden istemez (ETag -> 304). Dosya değişince kendiliğinden yenilenir.
let paket = null;
function oyunPaketi() {
  const tam = path.join(KOK, 'index.html'), zaman = fs.statSync(tam).mtimeMs;
  if (paket && paket.zaman === zaman) return paket;
  let html = fs.readFileSync(tam, 'utf8'), model = null;
  html = html.replace(/(<script type="text\/plain" id="model3d">)([A-Za-z0-9+/=]+)(<\/script>)/, (_, a, b64, c) => { model = Buffer.from(b64, 'base64'); return a + 'ayri' + c; });
  const parca = (gz, tur) => ({ gz, tur, etag: `"${crypto.createHash('sha1').update(gz).digest('hex').slice(0, 16)}"` });
  paket = { zaman, dosyalar: { '/index.html': parca(zlib.gzipSync(html, { level: 9 }), TURLER['.html']) } };
  if (model) paket.dosyalar['/model3d.bin'] = parca(model, 'application/octet-stream'); // sayfada zaten gzip olarak duruyordu
  return paket;
}
function paketGonder(req, res, d) {
  const baslik = { 'Content-Type': d.tur, 'Cache-Control': 'no-cache', ETag: d.etag, Vary: 'Accept-Encoding' };
  if (String(req.headers['if-none-match'] || '').includes(d.etag)) { res.writeHead(304, baslik); return res.end(); }
  if (/\bgzip\b/.test(req.headers['accept-encoding'] || '')) { res.writeHead(200, { ...baslik, 'Content-Encoding': 'gzip', 'Content-Length': d.gz.length }); return res.end(d.gz); }
  res.writeHead(200, baslik); res.end(zlib.gunzipSync(d.gz));
}

const sunucu = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  // Uygulamalar (APK, .exe) başka bir adresten bağlandığı için izin ver
  if (url.pathname.startsWith('/api/')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  }
  try {
    // --- API ---
    if (url.pathname === '/api/bilgi') return gonderJson(res, 200, { adresler: adresler(), port: PORT, bulut: BULUT });

    // Günün soruları: ?tarih= verilmezse en son gün
    if (url.pathname === '/api/gunluk') {
      const liste = gunler(), iste = url.searchParams.get('tarih');
      const tarih = iste && TARIH_KALIBI.test(iste) ? iste : liste[liste.length - 1];
      const gun = tarih && gunOku(tarih);
      if (!gun) return gonderJson(res, 404, { hata: 'Henüz günün soruları yok.' });
      return gonderJson(res, 200, { tarih: gun.tarih, sorular: gun.sorular || [] });
    }
    // Havuz: uygulama yalnızca son eşitlemeden sonraki günleri ister (her seferde en fazla 30 gün)
    if (url.pathname === '/api/havuz') {
      const sonra = url.searchParams.get('sonra') || '', yeni = gunler().filter(t => t > sonra);
      const parca = yeni.slice(0, 30), sorular = [];
      for (const t of parca) sorular.push(...((gunOku(t) || {}).sorular || []));
      return gonderJson(res, 200, { son: parca[parca.length - 1] || sonra, devam: yeni.length > parca.length, sorular });
    }

    // Öğrenci hesapları (kullanıcı adı + şifre); ayrıntılar sunucu/hesap.js
    if (url.pathname === '/api/hesap/durum') return gonderJson(res, 200, await hesap.durum());
    if (url.pathname.startsWith('/api/hesap/') && req.method === 'POST') {
      const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
      const { kod, veri } = await hesap.islem(url.pathname, await govdeOku(req), ip);
      return gonderJson(res, kod, veri);
    }

    if (url.pathname === '/api/oda' && req.method === 'POST') {
      if (odalar.size >= EN_FAZLA_ODA) return gonderJson(res, 503, { hata: 'Sunucu şu an çok dolu. Biraz sonra tekrar deneyin.' });
      const kod = yeniKod(), id = yeniId();
      odalar.set(kod, { tahta: id, cihazlar: new Map(), bilinen: new Set(), kuruldu: Date.now() });
      console.log(`Oda kuruldu: ${kod}`);
      return gonderJson(res, 200, { kod, id });
    }

    if (url.pathname === '/api/katil' && req.method === 'POST') {
      const { kod } = await govdeOku(req);
      if (!odalar.has(String(kod))) return gonderJson(res, 404, { hata: 'Bu kodla bir oda yok.' });
      return gonderJson(res, 200, { kod: String(kod), id: yeniId() });
    }

    if (url.pathname === '/api/olay') {
      const kod = url.searchParams.get('oda'), id = url.searchParams.get('id'), oda = odalar.get(kod);
      if (!oda || !id) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write(': bagli\n\n');
      const cihaz = { res };
      oda.cihazlar.set(id, cihaz);
      const bekleyen = oda.bekleyen && oda.bekleyen.get(id);
      if (bekleyen) { oda.bekleyen.delete(id); for (const v of bekleyen) olayYaz(cihaz, v); }
      const canli = setInterval(() => { if (!res.writableEnded && !res.destroyed) try { res.write(': nabiz\n\n'); } catch {} }, 15000);
      res.on('error', () => {});
      // İnternet bağlantısı kısa süre kopup yeniden bağlanan cihaz yeni katılmış sayılmaz
      if (id !== oda.tahta && !oda.bilinen.has(id)) { oda.bilinen.add(id); cihazaYaz(oda, oda.tahta, { tip: 'katildi', kim: id }); }
      req.on('close', () => {
        clearInterval(canli);
        if (oda.cihazlar.get(id) === cihaz) oda.cihazlar.delete(id);
        // Kısa bir süre bekle: bağlantı geri gelirse hiçbir şey olmamış gibi devam et
        setTimeout(() => {
          if (!odalar.has(kod) || oda.cihazlar.has(id)) return;
          if (id === oda.tahta) odaKapat(kod);
          else { oda.bilinen.delete(id); oda.bekleyen?.delete(id); cihazaYaz(oda, oda.tahta, { tip: 'ayrildi', kim: id }); }
        }, id === oda.tahta ? 60000 : 30000);
      });
      return;
    }

    if (url.pathname === '/api/gonder' && req.method === 'POST') {
      const { oda: kod, id, kime, mesaj } = await govdeOku(req);
      const oda = odalar.get(String(kod));
      if (!oda || !id || !mesaj) return gonderJson(res, 404, { hata: 'Oda bulunamadı.' });
      if (id !== oda.tahta && !oda.bilinen.has(id)) return gonderJson(res, 403, { hata: 'Bu odada değilsin.' });
      if (id === oda.tahta) {
        // Tahtadan: tek bir cihaza ya da herkese
        if (kime) { if (oda.bilinen.has(kime)) cihazaYaz(oda, kime, mesaj); }
        else for (const cid of oda.bilinen) cihazaYaz(oda, cid, mesaj);
      } else {
        cihazaYaz(oda, oda.tahta, { ...mesaj, kim: id });
      }
      return gonderJson(res, 200, { ok: true });
    }

    // --- Oyun dosyaları ---
    let dosya = decodeURIComponent(url.pathname);
    if (dosya === '/' || dosya === '') dosya = '/index.html';
    if ((dosya === '/index.html' || dosya === '/model3d.bin') && fs.existsSync(path.join(KOK, 'index.html'))) {
      const d = oyunPaketi().dosyalar[dosya];
      if (d) return paketGonder(req, res, d);
    }
    const tam = path.normalize(path.join(KOK, dosya));
    if (!tam.startsWith(KOK) || !fs.existsSync(tam) || fs.statSync(tam).isDirectory()) { res.writeHead(404); return res.end('Bulunamadı'); }
    res.writeHead(200, { 'Content-Type': TURLER[path.extname(tam)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(tam).pipe(res);
  } catch (e) {
    gonderJson(res, 400, { hata: e.message });
  }
});

// Sunucuyu başlatır; port doluysa sıradakini dener. Açılan portu döndürür.
function baslat(port = PORT, deneme = 10) {
  return new Promise((ok, hata) => {
    const dene = (p, kalan) => {
      sunucu.once('error', e => {
        if (e.code === 'EADDRINUSE' && kalan > 0) dene(p + 1, kalan - 1);
        else hata(e);
      });
      sunucu.listen(p, '0.0.0.0', () => { PORT = p; ok(p); });
    };
    dene(port, deneme);
  });
}

module.exports = { baslat, adresler: () => adresler() };

// "node sunucu/sunucu.js" ya da "npm start" ile çalıştırıldıysa
if (require.main === module) {
  baslat().then(port => {
    const liste = adresler();
    console.log('\nCebimdeki Biyoloji sunucusu çalışıyor.\n');
    console.log(`Bu bilgisayarda (tahta):   http://localhost:${port}`);
    if (liste.length) {
      console.log('Telefonlardan (aynı Wi-Fi):');
      for (const a of liste) console.log(`   ${a}`);
    } else console.log('Ağ bağlantısı bulunamadı. Telefonların bağlanması için bilgisayar Wi-Fi\'a bağlı olmalı.');
    console.log('\nKapatmak için bu pencerede Ctrl+C.\n');
  }).catch(e => { console.error('Sunucu açılamadı:', e.message); process.exit(1); });
}
