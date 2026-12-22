// Vücut Yarışı: oyunu kaynaklardan oluşturur.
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
const html = sablon.replace('__SORULAR__', () => gom(sorular)).replace('__BEDEN__', () => gom(vucut)).replace('__SUNUCU__', () => sunucuAdresi).replace('__SURUM__', () => paket.version).replace('/*__UC__*/', () => fs.readFileSync(yol('kaynak', 'uc.js'), 'utf8'))
  // 3D anatomi modeli (BodyParts3D, CC BY 4.0): gzip + base64 olarak gömülür; internetsiz çalışır
  .replace('__MODEL3D__', () => fs.existsSync(yol('kaynak', 'model3d.bin')) ? require('zlib').gzipSync(fs.readFileSync(yol('kaynak', 'model3d.bin')), {level:9}).toString('base64') : '');

for (const klasor of ['oyun', path.join('android', 'app', 'src', 'main', 'assets', 'www')]) {
  fs.mkdirSync(yol(klasor, 'fonts'), { recursive: true });
  fs.writeFileSync(yol(klasor, 'index.html'), html, 'utf8');
  const yazi = yol('kaynak', 'fonts', 'PatrickHand.woff2');
  if (fs.existsSync(yazi)) fs.copyFileSync(yazi, yol(klasor, 'fonts', 'PatrickHand.woff2'));
}

const sinif = s => sorular.filter(q => q.sinif === s).length;
console.log(`Oyun sunucusu: ${sunucuAdresi || '(yok)'}`);
console.log(`Günün soruları: ${gunler.length} gün${gunler.length ? ` (son: ${gunler[gunler.length - 1].slice(0, 10)})` : ''}`);
console.log(`Oyun hazır: ${sorular.length} soru (9. sınıf ${sinif(9)}, 10. sınıf ${sinif(10)}, 11. sınıf ${sinif(11)})`);
if (!fs.existsSync(yol('kaynak', 'fonts', 'PatrickHand.woff2'))) {
  console.log('Not: yazı tipi dosyası yok. İnternetsiz çalışması için bir kez "npm run yazitipi" çalıştırın.');
}
