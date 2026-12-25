// Cebimdeki Biyoloji: oyunu kaynaklardan oluşturur.
// Şablona soru havuzu ve vücut çizimi (kaynak/vucut.json) yerleştirilir.
// Soru havuzu: sorular/sorular.json (elle eklenen sorular) + sorular/gunluk/*.json (günün soruları).
// Böylece uygulama internetsiz de o güne kadar birikmiş bütün soruları içerir; yeni günleri sunucudan alır.
// Çıktılar:
//   oyun/index.html  -> bilgisayarda çift tıklayarak oynanır
//   android/app/src/main/assets/www/index.html -> Android uygulamasının (APK) içindeki kopya
// Kullanım: npm run hazirla   (ya da: node araclar/oyunu_olustur.js)
const fs = require('fs');
const path = require('path');

const kok = path.join(__dirname, '..');
const yol = (...p) => path.join(kok, ...p);
const gom = o => JSON.stringify(o).replace(/<\//g, '<\\/');

const sablon = fs.readFileSync(yol('kaynak', 'sablon.html'), 'utf8');
const sorular = JSON.parse(fs.readFileSync(yol('sorular', 'sorular.json'), 'utf8'));
const gunlukKlasor = yol('sorular', 'gunluk');
const gunler = fs.existsSync(gunlukKlasor) ? fs.readdirSync(gunlukKlasor).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort() : [];
for (const f of gunler) sorular.push(...(JSON.parse(fs.readFileSync(path.join(gunlukKlasor, f), 'utf8')).sorular || []));
// Temalar: her sınıfın temaları ve bu temalara ait konu adları (konular.json ve soru havuzundaki adlar).
// Oyun, teması yazılı olmayan soruların temasını konu adına bakarak bulur.
const konular = JSON.parse(fs.readFileSync(yol('sorular', 'konular.json'), 'utf8'));
const temalar = {};
const temaEkle = (sinif, tema, ad) => { if (!tema || !ad) return; const t = (temalar[sinif] = temalar[sinif] || {}); (t[tema] = t[tema] || []).includes(ad) || t[tema].push(ad); };
// Havuzdaki kısa konu adları, kitaptaki sırası korunsun diye en çok benzediği konunun hemen arkasına yazılır
const konuKok = t => new Set(String(t).toLocaleLowerCase('tr').replace(/[^a-zçğıöşüâîû\s]/g, ' ').split(/\s+/).filter(w => w.length >= 4).map(w => w.slice(0, 5)));
for (const sinif of ['9', '10', '11']){
  const liste = konular[sinif] || [], ek = liste.map(() => []);
  for (const q of sorular.filter(q => String(q.sinif) === sinif)){
    if (liste.some(k => k.ad === q.konu) || ek.some(e => e.includes(q.konu))) continue;
    const a = konuKok(q.konu); let en = -1, puan = 0;
    liste.forEach((k, i) => { if (q.tema && k.tema !== q.tema) return; let p = 0; for (const w of konuKok(k.ad)) if (a.has(w)) p++; if (p > puan){ puan = p; en = i; } });
    if (en >= 0) ek[en].push(q.konu); else temaEkle(sinif, q.tema, q.konu);
  }
  liste.forEach((k, i) => { temaEkle(sinif, k.tema, k.ad); ek[i].forEach(ad => temaEkle(sinif, k.tema, ad)); });
}
for (const q of sorular) temaEkle(String(q.sinif), q.tema, q.konu);
const vucut = JSON.parse(fs.readFileSync(yol('kaynak', 'vucut.json'), 'utf8'));

// Basit kontrol: her sorunun 4 seçeneği ve geçerli bir sınıfı olsun
const hatalar = sorular.filter(q => !Array.isArray(q.secenekler) || q.secenekler.length !== 4 || ![9, 10, 11].includes(q.sinif));
if (hatalar.length) {
  console.error('Hatalı sorular:', hatalar.map(q => q.id).join(', '));
  process.exit(1);
}

// İnternetteki oyun sunucusunun adresi: package.json > oyunSunucusu (ya da VY_SUNUCU ortam değişkeni)
const paket = JSON.parse(fs.readFileSync(yol('package.json'), 'utf8'));
const sunucuAdresi = (process.env.VY_SUNUCU || paket.oyunSunucusu || '').replace(/\/+$/, '');
// Eski tarayıcı ve cihaz uyumu: önce 3D çizici yerleştirilir, sonra CSS ve JavaScript çevrilir (araclar/uyumluluk.js), en son veriler gömülür
const { uyumluYap } = require('./uyumluluk');
const kod = uyumluYap(sablon.replace(/\r\n/g, '\n').replace('/*__UC__*/', () => fs.readFileSync(yol('kaynak', 'uc.js'), 'utf8').replace(/\r\n/g, '\n')));
// Sürüm: GitHub'da etiketle derlenirken etiketin adı (SURUM, ör. v0.24.0), değilse package.json > version. "Güncelle" düğmesi bununla karşılaştırır.
const surum = (/^v?(\d+(?:\.\d+){1,2})$/.exec(process.env.SURUM || '') || [])[1] || paket.version;
const hazir = kod.replace('__SORULAR__', () => gom(sorular)).replace('__BEDEN__', () => gom(vucut)).replace('__TEMALAR__', () => gom(temalar)).replace('__SUNUCU__', () => sunucuAdresi).replace(/__SURUM__/g, () => surum)
  // 3D anatomi modeli (BodyParts3D, CC BY 4.0): gzip + base64 olarak gömülür; internetsiz çalışır
  .replace('__YAZITIPI__', () => fs.readFileSync(yol('kaynak', 'fonts', 'PatrickHand.woff')).toString('base64'))
  .replace('__MODEL3D__', () => fs.existsSync(yol('kaynak', 'model3d.bin')) ? require('zlib').gzipSync(fs.readFileSync(yol('kaynak', 'model3d.bin')), {level:9}).toString('base64') : '');
// Yapım kodu: oyunun içeriği değişince değişir; sitedeki "Güncelle" düğmesi yeni hâli bununla anlar
const html = hazir.replace('__YAPIM__', () => require('crypto').createHash('sha1').update(hazir).digest('hex').slice(0, 12));

for (const klasor of ['oyun', path.join('android', 'app', 'src', 'main', 'assets', 'www')]) {
  fs.mkdirSync(yol(klasor), { recursive: true });
  fs.writeFileSync(yol(klasor, 'index.html'), html, 'utf8');
}

const sinif = s => sorular.filter(q => q.sinif === s).length;
console.log(`Oyun sunucusu: ${sunucuAdresi || '(yok)'}`);
console.log(`Günün soruları: ${gunler.length} gün${gunler.length ? ` (son: ${gunler[gunler.length - 1].slice(0, 10)})` : ''}`);
console.log(`Oyun hazır: ${sorular.length} soru (9. sınıf ${sinif(9)}, 10. sınıf ${sinif(10)}, 11. sınıf ${sinif(11)})`);
