// Günlük soru görevi: Gemini'ye her sınıf için günlük soru yazdırır, kontrol ettirir,
// benzerleri eler ve sorular/gunluk/YYYY-AA-GG.json dosyasına kaydeder.
// GitHub Actions her gece çalıştırır (.github/workflows/gunluk.yml). Elle denemek için:
//   GEMINI_API_KEY=... node araclar/gunluk_sorular.js
// Ayarlar (ortam değişkenleri):
//   GEMINI_API_KEY  zorunlu
//   GUNLUK_ADET     her sınıf için soru sayısı (varsayılan 20)
//   GUNLUK_TARIH    dosyanın tarihi, YYYY-AA-GG (varsayılan: Türkiye saatiyle bugün)
//   GEMINI_API_URL  yalnızca deneme için (varsayılan Google'ın adresi)
const fs = require('fs');
const path = require('path');

const KOK = path.join(__dirname, '..');
const GUNLUK = path.join(KOK, 'sorular', 'gunluk');
const DIZIN = path.join(GUNLUK, 'dizin.json');
const API = (process.env.GEMINI_API_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');
const ANAHTAR = process.env.GEMINI_API_KEY || '';
const ADET = Math.max(1, Math.min(200, Number(process.env.GUNLUK_ADET) || 20));
const SINIFLAR = [9, 10, 11];
const KONU_SAYISI = Math.max(4, Math.ceil(ADET / 5));  // her gün her sınıfta kaç konu (çok soru istenirse daha çok konu)
const EN_FAZLA_DENEME = Math.ceil(ADET / 40) + 2;  // eksik kalırsa kaç kez daha yazdırılsın
const BENZERLIK = 0.7;      // ortak kelime kökü oranı bunu geçen soru elenir

const BOLGE = {hucre:'hücre, hücre bölünmesi, kalıtım, DNA, sinir sistemi, homeostazi', kas:'destek ve hareket, kas, iskelet, bağışıklık', agiz:'ağızda sindirim, dişler, tükürük', besin:'besinler, enzimler, fotosentez, solunum ve enerji, ATP', akciger:'solunum sistemi, gaz değişimi', kan:'kan, dolaşım sistemi, kalp, damarlar', karaciger:'karaciğer, safra', mide:'mide, midede sindirim', pankreas:'pankreas, hormonlar, endokrin sistem', incebagirsak:'ince bağırsak, emilim', kalinbagirsak:'kalın bağırsak', bosaltim:'boşaltım sistemi, böbrek, idrar oluşumu, idrar kesesi', cevre:'ekosistem, ekoloji, canlıların sınıflandırılması, biyoçeşitlilik, çevre'};

const bugun = () => new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Istanbul', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
const TARIH = process.env.GUNLUK_TARIH || bugun();
const oku = (f, yedek) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return yedek; } };
const bekle = ms => new Promise(r => setTimeout(r, ms));
const temiz = s => String(s || '').replace(/\s+/g, ' ').trim();
const kucuk = s => temiz(s).toLocaleLowerCase('tr');
const norm = s => kucuk(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const karistir = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// Benzerlik: soru kalıbı kelimeleri (hangi, nedir, nerede…) sayılmaz; kelimelerin ilk 5 harfi
// kök gibi karşılaştırılır (sindirimi = sindirim), ortak kök oranı (Dice) BENZERLIK'i geçerse benzerdir.
const DOLGU = new Set(['hangi','hangisi','hangisidir','hangisinde','nedir','nelerdir','nerede','nereden','neye','olan','olarak','için','ile','ve','veya','bir','bu','da','de','en','ne','nasıl','neden','kaç','aşağıdakilerden','denir','verilir','adı','adlandırılır','görevi','sağlar','yapar','bulunur','gerçekleşir','olur']);
const kelimeler = s => new Set(norm(s).split(' ').filter(k => k.length > 2 && !DOLGU.has(k)).map(k => k.slice(0, 5)));
function benzer(a, b){
  if (!a.size || !b.size) return false;
  let ortak = 0; for (const k of a) if (b.has(k)) ortak++;
  return 2 * ortak / (a.size + b.size) >= BENZERLIK;
}

// Gemini meşgulse (503, 500, cevap gelmiyor) beklemek yerine sıradaki modele geçilir.
// Ücretsiz kullanım sınırları her model için ayrıdır; başka modele geçmek günlük sınırı da tazeler.
let MODELLER = [], aktif = 0, hepsiMesgul = false;
const kullanilan = new Set();
function digerModel(neden){
  if (aktif + 1 >= MODELLER.length) return false;
  console.log(`  ${MODELLER[aktif]} ${neden}; ${MODELLER[aktif + 1]} modeline geçiliyor.`);
  aktif++; return true;
}
async function istek(_model, govde){
  if (hepsiMesgul) throw new Error('Gemini kullanım sınırı doldu ya da cevap vermiyor.'); // boşuna istek harcanmaz
  let tur = 0, sinirBekleme = 0;
  for (;;){
    const model = MODELLER[aktif];
    let r = null, sorun = '';
    try {
      r = await fetch(`${API}/models/${model}:generateContent?key=${encodeURIComponent(ANAHTAR)}`,
        {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(govde), signal:AbortSignal.timeout(180000)});
    } catch (h) { sorun = h.name === 'TimeoutError' ? '3 dakikada cevap vermedi' : `bağlanılamadı (${h.message})`; }
    if (r && r.status === 429){
      // Dakikalık sınır kısa bir beklemeyle açılır; olmazsa (günlük sınır) başka modele geçilir
      if (sinirBekleme < 2){ sinirBekleme++; console.log(`  ${model} kullanım sınırına takıldı, ${30 * sinirBekleme} saniye bekleniyor…`); await bekle(30000 * sinirBekleme); continue; }
      sinirBekleme = 0;
      if (digerModel('kullanım sınırı dolu')) continue;
      hepsiMesgul = true; throw new Error('Gemini kullanım sınırı doldu ya da cevap vermiyor.');
    }
    if (!r || r.status >= 500){
      if (digerModel(r ? `meşgul (${r.status})` : sorun)) continue;
      // Bütün modeller denendiyse bir dakika bekleyip baştan bir kez daha denenir
      if (tur++ < 1){ console.log('  Bütün modeller meşgul, 60 saniye bekleniyor…'); await bekle(60000); aktif = 0; continue; }
      hepsiMesgul = true; throw new Error('Gemini kullanım sınırı doldu ya da cevap vermiyor.');
    }
    const g = await r.json().catch(() => null);
    if (!r.ok) throw new Error(`Gemini hatası ${r.status}: ${g?.error?.message || ''}`);
    const metin = (g?.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('');
    kullanilan.add(model);
    return JSON.parse(metin);
  }
}

// Kullanılabilecek flash modelleri, en yeniden eskiye (aynı sürümde kararlı olan önce); en fazla 4 tane
async function modelBul(){
  const r = await fetch(`${API}/models?pageSize=200&key=${encodeURIComponent(ANAHTAR)}`);
  const g = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`Anahtar denenemedi (${r.status}): ${g?.error?.message || ''}`);
  const ad = m => m.name.replace(/^models\//, '');
  const uygun = (g.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /^gemini-[\d.]+-flash/.test(ad(m)) && !/lite|image|tts|audio|live|embed|thinking|exp|robotics|computer/.test(ad(m)));
  const surum = m => ad(m).match(/^gemini-([\d.]+)/)[1].split('.').map(Number);
  const kararli = m => /^gemini-[\d.]+-flash$/.test(ad(m)) ? 1 : 0;
  uygun.sort((a, b) => { const x = surum(a), y = surum(b); for (let i = 0; i < 3; i++){ if ((y[i] || 0) !== (x[i] || 0)) return (y[i] || 0) - (x[i] || 0); } return kararli(b) - kararli(a); });
  // her sürümden en iyi aday: aynı sürümün iki önizlemesi aynı sunucuda olduğundan birlikte meşgul olur
  const liste = [], gorulen = new Set();
  for (const m of uygun){ const v = surum(m).join('.'); if (gorulen.has(v)) continue; gorulen.add(v); liste.push(ad(m)); }
  return liste.length ? liste.slice(0, 4) : ['gemini-flash-latest'];
}

// Oyunun soru tarzını gösteren sabit örnekler (havuzda yeterli soru yokken kullanılır)
const TARZ = [
  {soru:'Işığa bağlı evre kloroplastın neresinde olur?', secenekler:['Granum','Stroma','Krista','Matriks'], aciklama:'Işığa bağlı evre granumlarda, ışıktan bağımsız evre stromada gerçekleşir.'},
  {soru:'Safra nerede üretilir?', secenekler:['Karaciğer','Safra kesesi','Pankreas','Mide'], aciklama:'Safra karaciğerde üretilir, safra kesesinde depolanır.'},
  {soru:'Gause deneyi hangi etkileşimi gösterir?', secenekler:['Türler arası rekabet','Tür içi rekabet','Mutualizm','Kommensalizm'], aciklama:'Ekolojik nişleri örtüşen iki tür sınırlı besin için rekabet etmiş, daha hızlı üreyen tür kalmıştır.'},
  {soru:"ADP'den ATP üretilmesine ne denir?", secenekler:['Fosforilasyon','Defosforilasyon','Fotoliz','Hidroliz'], aciklama:"ATP'nin fosfat kaybetmesi ise defosforilasyondur."},
  {soru:'Aşılama hangi bağışıklık türüdür?', secenekler:['Aktif bağışıklık','Pasif bağışıklık','Doğal bağışıklık','Serum bağışıklığı'], aciklama:'Aşılama kazanılmış aktif bağışıklıktır; serum ise pasif bağışıklık sağlar.'}
];

function talimat(sinif, ornekler){
  return `Sen Türkiye'de lise biyoloji öğretmenisin. "Cebimdeki Biyoloji" adlı hızlı bir sınıf bilgi yarışması oyunu için soru yazıyorsun. Öğrenciler soruyu birkaç saniyede okuyup en hızlı doğru cevabı vermeye çalışır.

Kurallar:
- MEB ortaöğretim biyoloji dersi öğretim programına ve ${sinif}. sınıf ders kitabının kapsamına uy. Programın dışına çıkma.
- Soru kökü kısa olsun: tek cümle, en fazla 15 kelime, soru işaretiyle bitsin.
- 1 doğru cevap ve 3 yanlış seçenek yaz. Seçenekler 1-4 kelime, aynı türden ve yaklaşık aynı uzunlukta olsun.
- Doğru cevap kesin ve tek olsun; tartışmalı ya da kitaptan kitaba değişen bilgi sorma.
- Yanlış seçenekler mantıklı çeldiriciler olsun ama kesinlikle yanlış olsun.
- "Hepsi", "Hiçbiri", "I ve II", "Yalnız I" gibi seçenekler, olumsuz kökler (değildir, yanlıştır) ve görsel, tablo, grafik gerektiren sorular kullanma.
- Açıklama 1-2 kısa cümle olsun: doğru cevabın nedenini ve gerekiyorsa sık yapılan yanılgıyı söylesin.
- Zorluk: kolay = temel kavramı hatırlama; orta = iki kavramı ilişkilendirme; zor = süreç ayrıntısı ve güçlü çeldirici.
- Türkçe yazım kurallarına uy; terimleri ders kitabındaki gibi yaz.
- Her sorunun konusunu "konu" alanına kısaca yaz ve "bolge" alanına konuya en uygun bölgeyi seç: ${Object.entries(BOLGE).map(([k, v]) => `${k} (${v})`).join('; ')}.
- ÇEŞİTLİLİK ÇOK ÖNEMLİ: Sorular birbirine ve verilen mevcut sorulara benzemesin. Aynı kavramı farklı kelimelerle tekrar sorma. Her soru farklı bir bilgiyi ölçsün; konunun farklı alt başlıklarına dağıl.

Oyundaki mevcut sorulardan örnekler (bu tarzda yaz):
${ornekler}`;
}

const SEMA = {type:'OBJECT', properties:{sorular:{type:'ARRAY', items:{type:'OBJECT', properties:{
  konu:{type:'STRING'}, bolge:{type:'STRING', enum:Object.keys(BOLGE)}, zorluk:{type:'STRING', enum:['kolay','orta','zor']}, soru:{type:'STRING'}, dogru_cevap:{type:'STRING'},
  yanlis_secenekler:{type:'ARRAY', items:{type:'STRING'}}, aciklama:{type:'STRING'}},
  required:['konu','bolge','zorluk','soru','dogru_cevap','yanlis_secenekler','aciklama'], propertyOrdering:['konu','bolge','zorluk','soru','dogru_cevap','yanlis_secenekler','aciklama']}}}, required:['sorular']};

const KONTROL_SEMA = {type:'OBJECT', properties:{kontrol:{type:'ARRAY', items:{type:'OBJECT', properties:{no:{type:'INTEGER'}, cevap:{type:'STRING'}, tek_kesin_dogru:{type:'BOOLEAN'}, program_uygun:{type:'BOOLEAN'}, kurallara_uygun:{type:'BOOLEAN'}, sorun:{type:'STRING'}},
  required:['no','cevap','tek_kesin_dogru','program_uygun','kurallara_uygun','sorun']}}}, required:['kontrol']};

// Gemini soruları cevabı söylenmeden çözer; tutmayan ya da sorunlu olan atılır
async function kontrolEt(model, sinif, sorular){
  const kar = sorular.map(q => karistir(q.secenekler));
  const liste = sorular.map((q, i) => `${i + 1}. ${q.soru}\n   Seçenekler: ${kar[i].join(' | ')}`).join('\n');
  const t = `Sen titiz bir lise biyoloji öğretmeni ve soru editörüsün. Sana ${sinif}. sınıf düzeyinde çoktan seçmeli sorular verilecek. Cevaplar sana söylenmiyor.
Her soru için:
- Soruyu kendin çöz ve doğru seçeneğin metnini aynen yaz (cevap).
- Seçeneklerden tam olarak birinin kesin doğru olup olmadığını değerlendir (tek_kesin_dogru). İki seçenek savunulabiliyorsa ya da hiçbiri doğru değilse false yaz.
- Soru MEB ortaöğretim biyoloji programı ve ${sinif}. sınıf kapsamında mı (program_uygun)?
- Kurallara uyuyor mu (kurallara_uygun): kısa tek cümlelik kök, olumsuz kök yok, "hepsi/hiçbiri" yok, görsel gerektirmiyor, bilimsel olarak doğru.
- Bir sorun varsa "sorun" alanına kısa Türkçe açıklama yaz; yoksa boş bırak.`;
  const v = await istek(model, {systemInstruction:{parts:[{text:t}]}, contents:[{role:'user', parts:[{text:liste}]}], generationConfig:{responseMimeType:'application/json', responseSchema:KONTROL_SEMA, temperature:0}});
  const gecen = new Set();
  for (const k of v.kontrol || []){
    const q = sorular[k.no - 1]; if (!q) continue;
    if (norm(k.cevap) === norm(q.secenekler[0]) && k.tek_kesin_dogru && k.program_uygun && k.kurallara_uygun) gecen.add(q);
    else console.log(`  Elendi (kontrol): ${q.soru}${k.sorun ? ` — ${k.sorun}` : ''}`);
  }
  return sorular.filter(q => gecen.has(q));
}

// İstenen sayıyı zorluğa göre dengeli seç: yaklaşık üçte bir kolay, orta, zor
function hedefler(adet){ const kolay = Math.ceil(adet / 3), orta = Math.ceil((adet - kolay) / 2); return {kolay, orta, zor:adet - kolay - orta}; }
function dengeliSec(sorular, adet){
  const hedef = hedefler(adet);
  const secilen = [];
  for (const z of ['kolay','orta','zor']) secilen.push(...sorular.filter(q => q.zorluk === z).slice(0, hedef[z]));
  for (const q of sorular) if (secilen.length < adet && !secilen.includes(q)) secilen.push(q);
  return secilen.slice(0, adet);
}

async function sinifIcin(model, sinif, konular, mevcut){
  const ayni = mevcut.filter(q => q.sinif === sinif);
  const kume = ayni.map(q => kelimeler(q.soru));
  const ornek = [...karistir(TARZ).slice(0, 3), ...karistir(ayni).slice(0, 2)]
    .map(q => `- Soru: ${q.soru} | Doğru: ${q.secenekler[0]} | Yanlışlar: ${q.secenekler.slice(1).join(', ')} | Açıklama: ${q.aciklama}`).join('\n');
  const kabul = [];
  for (let deneme = 0; deneme <= EN_FAZLA_DENEME && kabul.length < ADET; deneme++){
    const eksik = ADET - kabul.length, iste = Math.min(50, eksik + Math.ceil(eksik / 4) + 2);  // tek istekte en fazla 50: kullanım sınırını az harcar
    const h = hedefler(ADET), say = t => kabul.filter(q => q.zorluk === t).length;
    const hedef = {kolay:Math.max(0, h.kolay - say('kolay')), zor:Math.max(0, h.zor - say('zor'))};
    // Benzememesi için Gemini'ye aynı konulardaki mevcut sorular gösterilir
    const anahtarlar = konular.flatMap(k => [...kelimeler(k.ad)]);
    const yakin = ayni.filter(q => [...kelimeler(q.soru + ' ' + q.konu)].some(k => anahtarlar.includes(k))).slice(-120);
    const gosterilen = [...yakin, ...kabul].map(q => q.soru).join(' | ');
    const metin = `${iste} soru yaz. Sınıf: ${sinif}.
Konular (soruları bunlara dengeli dağıt): ${konular.map(k => k.ad).join('; ')}.
Zorluk: karışık; en az ${hedef.kolay} kolay ve en az ${hedef.zor} zor olsun, kalanı orta.
Oyunda zaten olan şu soruları ve bunlara benzeyenleri yazma: ${gosterilen || '(yok)'}`;
    console.log(`  ${sinif}. sınıf: ${iste} soru isteniyor (deneme ${deneme + 1})…`);
    let veri; // konu adı listeden aynen seçilir (enum); tema buna göre bulunur
    try { veri = await istek(model, {systemInstruction:{parts:[{text:talimat(sinif, ornek)}]}, contents:[{role:'user', parts:[{text:metin}]}], generationConfig:{responseMimeType:'application/json', responseSchema:{...SEMA, properties:{sorular:{...SEMA.properties.sorular, items:{...SEMA.properties.sorular.items, properties:{...SEMA.properties.sorular.items.properties, konu:{type:'STRING', enum:konular.map(k => k.ad)}}}}}}, temperature:.9}}); }
    catch (h) { console.log(`  Yazdırılamadı: ${h.message}`); if (/sınırı|429/.test(h.message)) break; continue; }
    const taslak = [];
    for (const s of veri.sorular || []){
      const dogru = temiz(s.dogru_cevap), soru = temiz(s.soru);
      const yanlis = [...new Set((s.yanlis_secenekler || []).map(temiz).filter(x => x && kucuk(x) !== kucuk(dogru)))].slice(0, 3);
      if (!soru || !dogru || yanlis.length !== 3) continue;
      const k = kelimeler(soru);
      if (kume.some(m => benzer(k, m))){ console.log(`  Elendi (benzer): ${soru}`); continue; }
      kume.push(k);
      taslak.push({sinif, zorluk:['kolay','orta','zor'].includes(s.zorluk) ? s.zorluk : 'orta', bolge:BOLGE[s.bolge] ? s.bolge : (konular[0]?.bolge || 'hucre'),
        ...(() => { const k = konular.find(x => x.ad === temiz(s.konu)) || konular[0]; return {tema:k?.tema || '', konu:k?.ad || temiz(s.konu) || 'Biyoloji'}; })(), soru, secenekler:[dogru, ...yanlis], dogru:0, aciklama:temiz(s.aciklama)});
    }
    if (!taslak.length) continue;
    let gecen;
    try { gecen = await kontrolEt(model, sinif, taslak); }
    catch (h) { console.log(`  Kontrol yapılamadı, bu sorular kullanılmıyor: ${h.message}`); continue; }
    kabul.push(...gecen);
    console.log(`  ${sinif}. sınıf: ${gecen.length}/${taslak.length} soru kontrolden geçti, toplam ${Math.min(kabul.length, ADET)}/${ADET}.`);
  }
  return dengeliSec(kabul, ADET);
}

async function ana(){
  if (!ANAHTAR){ console.error('GEMINI_API_KEY yok. GitHub > Settings > Secrets and variables > Actions bölümüne ekleyin.'); process.exit(1); }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(TARIH)){ console.error(`Tarih biçimi yanlış: ${TARIH}`); process.exit(1); }
  fs.mkdirSync(GUNLUK, {recursive:true});
  const dosya = path.join(GUNLUK, `${TARIH}.json`);
  const onceki = oku(dosya, null);
  if (onceki && SINIFLAR.every(s => onceki.sorular.filter(q => q.sinif === s).length >= ADET)){ console.log(`${TARIH} için sorular zaten var.`); return; }

  const konular = oku(path.join(KOK, 'sorular', 'konular.json'), {});
  const dizin = oku(DIZIN, {gunler:[], konuSirasi:{}});
  // Benzerlik kontrolü için bütün havuz: kitap soruları ve önceki günler
  const mevcut = [...oku(path.join(KOK, 'sorular', 'sorular.json'), [])];
  for (const g of dizin.gunler) if (g.tarih !== TARIH) mevcut.push(...(oku(path.join(GUNLUK, `${g.tarih}.json`), {sorular:[]}).sorular || []));

  MODELLER = await modelBul();
  const model = MODELLER[0];
  console.log(`${TARIH} · model: ${MODELLER.join(' → ')} (meşgulse sıradakine geçilir) · her sınıf için ${ADET} soru`);
  const sonuc = [...(onceki?.sorular || [])];
  for (const sinif of SINIFLAR){
    const zaten = sonuc.filter(q => q.sinif === sinif).length;
    if (zaten >= ADET) continue;
    const liste = konular[sinif] || [];
    const bas = (dizin.konuSirasi[sinif] || 0) % Math.max(1, liste.length);
    const secilen = Array.from({length:Math.min(KONU_SAYISI, liste.length)}, (_, i) => liste[(bas + i) % liste.length]);
    console.log(`${sinif}. sınıf konuları: ${secilen.map(k => k.ad).join(' · ')}`);
    const yeni = await sinifIcin(model, sinif, secilen, [...mevcut, ...sonuc]);
    yeni.slice(0, ADET - zaten).forEach((q, i) => sonuc.push({id:`g${TARIH.replace(/-/g, '')}-${sinif}-${zaten + i + 1}`, ...q,
      kaynak:`Günün soruları (${TARIH}), yapay zekâ ile yazıldı ve kontrol edildi`, gunluk:TARIH}));
    dizin.konuSirasi[sinif] = (bas + secilen.length) % Math.max(1, liste.length);
  }
  if (!sonuc.length){ console.error('Hiç soru yazılamadı.'); process.exit(1); }
  const say = Object.fromEntries(SINIFLAR.map(s => [s, sonuc.filter(q => q.sinif === s).length]));
  fs.writeFileSync(dosya, JSON.stringify({tarih:TARIH, model:[...kullanilan].join(', ') || model, sorular:sonuc}, null, 1) + '\n');
  dizin.gunler = [...dizin.gunler.filter(g => g.tarih !== TARIH), {tarih:TARIH, say}].sort((a, b) => a.tarih.localeCompare(b.tarih));
  fs.writeFileSync(DIZIN, JSON.stringify(dizin, null, 1) + '\n');
  console.log(`Kaydedildi: sorular/gunluk/${TARIH}.json · ${Object.entries(say).map(([s, n]) => `${s}. sınıf ${n}`).join(', ')}`);
  if (SINIFLAR.some(s => say[s] < ADET)) console.log('Uyarı: bazı sınıflar eksik kaldı. Görev yeniden çalıştırılırsa eksikler tamamlanır.');
}

ana().catch(h => { console.error(h.message || h); process.exit(1); });
