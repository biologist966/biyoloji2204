// Vücut Yarışı oyun sunucusu: aynı Wi-Fi'daki cihazların birlikte oynamasını sağlar.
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
const crypto = require('crypto');

let PORT = Number(process.env.PORT) || 3000;
const KOK = process.env.VY_OYUN_KLASORU || path.join(__dirname, '..', 'oyun');
const odalar = new Map(); // kod -> { tahta: id, cihazlar: Map(id -> {res, ad}) }

const yeniKod = () => { let k; do { k = String(Math.floor(1000 + Math.random() * 9000)); } while (odalar.has(k)); return k; };
const yeniId = () => crypto.randomBytes(8).toString('hex');

function adresler() {
  const liste = [];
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
  if (cihaz && cihaz.res && !cihaz.res.writableEnded) cihaz.res.write(`data: ${JSON.stringify(veri)}\n\n`);
}

function govdeOku(req) {
  return new Promise((ok, hata) => {
    let v = '';
    req.on('data', p => { v += p; if (v.length > 200000) { hata(new Error('çok büyük')); req.destroy(); } });
    req.on('end', () => { try { ok(v ? JSON.parse(v) : {}); } catch (e) { hata(e); } });
  });
}

const TURLER = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

const sunucu = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    // --- API ---
    if (url.pathname === '/api/bilgi') return gonderJson(res, 200, { adresler: adresler(), port: PORT });

    if (url.pathname === '/api/oda' && req.method === 'POST') {
      const kod = yeniKod(), id = yeniId();
      odalar.set(kod, { tahta: id, cihazlar: new Map() });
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
      const canli = setInterval(() => res.write(': nabiz\n\n'), 15000);
      if (id !== oda.tahta) olayYaz(oda.cihazlar.get(oda.tahta), { tip: 'katildi', kim: id });
      req.on('close', () => {
        clearInterval(canli);
        if (oda.cihazlar.get(id) === cihaz) oda.cihazlar.delete(id);
        if (id === oda.tahta) {
          // Tahta ayrıldıysa kısa bir süre bekle (sayfa yenilenmiş olabilir), sonra odayı kapat
          setTimeout(() => {
            if (oda.cihazlar.has(oda.tahta)) return;
            for (const c of oda.cihazlar.values()) olayYaz(c, { tip: 'kapandi' });
            odalar.delete(kod); console.log(`Oda kapandı: ${kod}`);
          }, 20000);
        } else olayYaz(oda.cihazlar.get(oda.tahta), { tip: 'ayrildi', kim: id });
      });
      return;
    }

    if (url.pathname === '/api/gonder' && req.method === 'POST') {
      const { oda: kod, id, kime, mesaj } = await govdeOku(req);
      const oda = odalar.get(String(kod));
      if (!oda || !id || !mesaj) return gonderJson(res, 404, { hata: 'Oda bulunamadı.' });
      if (id === oda.tahta) {
        // Tahtadan: tek bir cihaza ya da herkese
        if (kime) olayYaz(oda.cihazlar.get(kime), mesaj);
        else for (const [cid, c] of oda.cihazlar) if (cid !== oda.tahta) olayYaz(c, mesaj);
      } else {
        olayYaz(oda.cihazlar.get(oda.tahta), { ...mesaj, kim: id });
      }
      return gonderJson(res, 200, { ok: true });
    }

    // --- Oyun dosyaları ---
    let dosya = decodeURIComponent(url.pathname);
    if (dosya === '/' || dosya === '') dosya = '/index.html';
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
    console.log('\nVücut Yarışı sunucusu çalışıyor.\n');
    console.log(`Bu bilgisayarda (tahta):   http://localhost:${port}`);
    if (liste.length) {
      console.log('Telefonlardan (aynı Wi-Fi):');
      for (const a of liste) console.log(`   ${a}`);
    } else console.log('Ağ bağlantısı bulunamadı. Telefonların bağlanması için bilgisayar Wi-Fi\'a bağlı olmalı.');
    console.log('\nKapatmak için bu pencerede Ctrl+C.\n');
  }).catch(e => { console.error('Sunucu açılamadı:', e.message); process.exit(1); });
}
