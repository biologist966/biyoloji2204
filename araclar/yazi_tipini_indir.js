// Patrick Hand yazı tipini Google Fonts'tan indirir: kaynak/fonts/PatrickHand.woff2
// Böylece oyun, telefonda internet olmadan da doğru yazı tipiyle görünür.
// Patrick Hand, SIL Open Font License ile ücretsiz dağıtılan bir yazı tipidir.
//
// Dosya yalnızca oyunda geçen harfleri içerir (küçük olsun diye): ASCII, Türkçe harfler
// ve şablonla soru bankasında geçen bütün karakterler. Yeni sorular yeni bir simge getirirse
// bu komutu bir kez daha çalıştırın.
// Kullanım: npm run yazitipi   (Node.js 18 veya üstü gerekir)
const fs = require('fs');
const path = require('path');

const kok = path.join(__dirname, '..');
const hedef = path.join(kok, 'kaynak', 'fonts', 'PatrickHand.woff2');

const harfler = new Set();
for (let c = 32; c < 127; c++) harfler.add(String.fromCharCode(c));
for (const c of 'çÇğĞıİöÖşŞüÜâÂîÎûÛ–—…·’‘“”«»°×') harfler.add(c);
for (const dosya of [path.join(kok, 'kaynak', 'sablon.html'), path.join(kok, 'sorular', 'sorular.json')]) {
  for (const c of fs.readFileSync(dosya, 'utf8')) if (c.codePointAt(0) >= 32 && c.codePointAt(0) < 0x2700) harfler.add(c);
}
const metin = encodeURIComponent([...harfler].sort().join(''));
const css = `https://fonts.googleapis.com/css2?family=Patrick+Hand&text=${metin}`;

(async () => {
  try {
    // Google, woff2 dosyasını yeni bir tarayıcı kimliği görünce verir
    const yanit = await fetch(css, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36' } });
    if (!yanit.ok) throw new Error(`Google Fonts yanıtı: ${yanit.status}`);
    const adres = (await yanit.text()).match(/src:\s*url\(([^)]+)\)/)?.[1];
    if (!adres) throw new Error('Yazı tipi adresi bulunamadı');
    const dosya = await fetch(adres);
    if (!dosya.ok) throw new Error(`İndirme yanıtı: ${dosya.status}`);
    fs.mkdirSync(path.dirname(hedef), { recursive: true });
    fs.writeFileSync(hedef, Buffer.from(await dosya.arrayBuffer()));
    console.log(`İndirildi: kaynak/fonts/PatrickHand.woff2 (${harfler.size} karakter)`);
    console.log('Şimdi "npm run hazirla" çalıştırın.');
  } catch (e) {
    console.error('Yazı tipi indirilemedi:', e.message);
    console.error('İnternet bağlantınızı kontrol edip tekrar deneyin. Oyun yazı tipi olmadan da çalışır.');
    process.exit(1);
  }
})();
