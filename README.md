# Vücut Yarışı

Lise biyoloji müfredatına dayanan, Bil ve Fethet tarzı bir bilgi yarışması oyunu. Virüs, Bakteri, Mantar ve Savunma Hücreleri grupları anatomik bir insan vücudu haritasında yarışır: doğru ve en hızlı cevap veren organlara yerleşir, sonra komşu organlara yayılır.

**Durum:** sürüm 0.22 (yayın öncesi). Tek cihazda ya da farklı yerlerdeki cihazlardan internet üzerinden birlikte oynanır. Bilgisayarda `.exe`, telefonda `.apk` olarak çalışır.

## Birlikte oynamak (farklı yerlerden, internet üzerinden)

Gruplar farklı Wi-Fi'larda, hatta farklı şehirlerde olabilir. Hepsi internetteki oyun sunucusuna bağlanır.

1. Tahta (öğretmen): bilgisayar uygulamasında (`.exe`) **Oda kur**'a basar, ayarları seçer, **Oda aç** der. Ekranda 4 haneli bir oda kodu çıkar.
2. Gruplar: telefondaki Vücut Yarışı uygulamasında **Odaya katıl**'a basar, kodu ve grup adını yazar, rolünü seçer. Uygulaması olmayan, sunucu adresini tarayıcıda açarak da katılabilir.
3. Tahta **Oyunu başlat** der. Katılmayan rolleri bilgisayar oynar.

Sunucu uzun süre kullanılmadıysa uykudadır; ilk bağlantı 1 dakika kadar sürebilir.
Bunu önlemek için UptimeRobot (uptimerobot.com, ücretsiz) ile sunucu uyanık tutulabilir: **Add New Monitor → HTTP(s)**, adres `https://biyoloji2204.onrender.com/api/bilgi`, aralık 5 dakika.

#
### Çoklu oda (öğretmen)
Öğretmen odasında "Oda sayısı" 2–6 seçilirse tahtada odalar yan yana açılır. Her odaya en fazla 4 grup (her grubu bir öğrenci) katılır; boş yerlerde bilgisayar oynar. "Oyunları başlat" bütün odaları birlikte başlatır. Her soru bütün odalarda aynı anda sorulur: bir oda soru istediğinde öbürlerini bekler; "Tamam" ve "Haritada gör" de bütün odalarda birlikte geçer; erken hazır olan oda "Diğer odalardaki gruplar bekleniyor…" yazar. 15 saniyeden uzun beklenirse "Bekleyen odaları şimdi devam ettir" düğmesi çıkar. Odalar sessizdir. "Büyüt" bir odayı tahtada büyütür.

## Oyun sunucusunu internete koymak (bir kez)

Sunucu Render'ın ücretsiz planında çalışır.

1. render.com'da GitHub hesabınızla oturum açın.
2. **New → Blueprint** deyin ve `biyoloji2204` deposunu seçin. Render, depodaki `render.yaml` dosyasını okuyup sunucuyu kendisi kurar.
3. Kurulum bitince Render bir adres verir. Bu projenin sunucusu: `https://biyoloji2204.onrender.com`.
4. Adres bundan farklıysa `package.json` içindeki `oyunSunucusu` satırını yeni adresle değiştirin ve yeni bir sürüm oluşturun (uygulamalar bu adrese bağlanır).

Depoya her gönderimde Render sunucuyu kendiliğinden günceller. Odalar sunucunun belleğinde tutulur; hiçbir şey kaydedilmez, oda 4 saat sonra kapanır.

### Aynı Wi-Fi'da, internetsiz

`npm run sunucu` ile bilgisayarda yerel bir sunucu açılır; telefonlar ekranda yazan `http://192.168…:3000` adresini tarayıcıdan açar.

## Arkadaşla oyna

Ana ekranda **Arkadaşla oyna**: oda kurulur, odayı kuran da bekleme odasında rolünü seçip oynar. Arkadaşlar **Odaya katıl** ile kodu girer (2, 3 ya da 4 kişi; boş yerleri bilgisayar oynar).
Duyurularda ve soru sonuçlarında herkes **Tamam/Devam** deyince oyun ilerler; cevap vermeyen telefon 30 saniye sonra beklenmez.

## Ayarlar (oda kurarken)

- **Savunma:** kapalı (varsayılan) = saldırıda tek soru, hızlı doğru bilen alır; açık = 3 soruluk karşılaşma.
- **Vücut:** 2D (varsayılan) ya da **3D**; ikisinde de 12 bölge vardır.
  - **3D:** Gerçek bir insan anatomisi modeli (BodyParts3D): koyu arka planda yarı saydam deri, iskelet, atardamar ve toplardamarlar, beyin, akciğerler, kalp, karaciğer, mide, bağırsaklar, böbrekler ve kol-bacak kasları. Organlar derinin içinde görünür; kollar ve bacaklar (kaslar) yarı saydamdır. Vücut parmakla sürüklenerek çevrilir; organa dokunarak seçilir. Sağdaki düğmelerle **kemikler** ve **damarlar** gizlenip gösterilebilir; ⟲ ⟳ düğmeleri vücudu çeyrek tur çevirir. Bölge seçme sırası gelince vücut parçalarına ayrılıp etrafa saçılır (kemik, damar ve deri solar, kamera biraz geri çekilir); seçim yapılınca parçalar yeniden birleşir. Ele geçirilen bölgeler grubun rengini alır; kemikler yarı saydam çizilir, kaburgaların arkasındaki organların rengi görünür. Bölgeler ve kurallar 2D 12 bölgeyle aynıdır. Kendi küçük WebGL çizicisiyle çalışır; ek kütüphane gerekmez. Model (yaklaşık 220 bin üçgen, 1,4 MB) oyunun içine gömülüdür, internetsiz çalışır. Cihaz WebGL desteklemiyorsa oyun 2D çizimle devam eder; modeli açamayan eski tarayıcılarda basit şekillerle çizilir.
  - **Model kaynağı:** BodyParts3D, © The Database Center for Life Science, CC BY 4.0 (dbarchive.biosciencedbc.jp/en/bodyparts3d). Oyunda 3D görünümün köşesinde yazar. Model `araclar/model3d_hazirla.py` ile sadeleştirilip `kaynak/model3d.bin` dosyasına dönüştürüldü.
- **Mutasyonlar:** kapalı (varsayılan) ya da açık. Açıkken her rolün gerçek biyolojiye dayanan bir gücü olur; rol seçme ekranlarında her rolün altındaki **Mutasyonu öğren** düğmesi ne işe yaradığını anlatır.

## Mutasyonlar

| Rol | Mutasyon | Ne yapar | Biyoloji |
|---|---|---|---|
| Virüs | Mutasyon (1 kez) | Kaybettiği bir karşılaşmayı yeniden oynar; Savunma'nın onu tanıyan belleği silinir. | Virüsler hızlı mutasyona uğrar; değişen virüsü bağışıklık sistemi tanıyamayabilir (grip aşısı her yıl yenilenir). |
| Bakteri | Endospor (1 kez, kendiliğinden) | Başlangıç bölgesi düşecekken bir kez dayanır. | Bazı bakteriler kötü koşullarda dayanıklı endospor oluşturur. |
| Mantar | Spor yayılımı (1 kez) | Komşu olmayan herhangi bir organı hedef seçebilir. | Mantar sporları havayla uzaklara taşınır. |
| Savunma Hücreleri | Bağışıklık belleği (sürekli) | Bir mikrobu yendikten sonra, ona karşı ikisi de doğru bilirse Savunma kazanır. | Bellek hücreleri aynı mikroba ikinci kez çok daha hızlı yanıt verir; aşılar bu ilkeyle çalışır. |

Bir mutasyon devreye girince bütün ekranlarda kısa bir "Biliyor muydun?" kartı çıkar. Yeni mutasyonlar `kaynak/sablon.html` içindeki `MUTASYONLAR` listesine eklenir.

## Vücut haritası

12 bölge: beyin, ağız ve boğaz, sağ ve sol kol, akciğerler, kalp, karaciğer, mide-dalak-pankreas, böbrekler ve idrar kesesi, bağırsaklar, sağ ve sol bacak.
Roller: Virüs (kırmızı), Bakteri (sarı), Mantar (yeşil), Savunma Hücreleri (mavi, antikor).

## Ses ve bağlantı

- Sağ üstteki **Ses** düğmesi: müzik, müzik sesi, ses efektleri ve titreşim ayrı ayrı ayarlanır; seçim cihazda hatırlanır.
- Odada oynarken bağlantı zayıflar ya da koparsa ekranın altında uyarı çıkar; bağlantı geri gelince kalkar. Telefonun cevabı gidemezse birkaç kez tekrar gönderilir.

## Seri modu (tek kişi, bota karşı)

Ana ekranda **Seri modu**. Saldıran (Virüs, Bakteri, Mantar) ya da savunan (Savunma Hücreleri) olursun.
Her karşılaşmada sana ve bota aynı 3 soru gelir. Kazandıkça serin artar ve bot güçlenir; ilk yenilgide oyun biter.

## Öğrenci hesapları

Ana ekranda **Hesabım**: öğrenci kullanıcı adı ve şifreyle hesap açar ya da giriş yapar. E-posta gerekmez.

- **Kullanıcı adı:** 3-20 karakter; harf, rakam ve alt çizgi. Türkçe harfler İngilizce karşılığına çevrilir (Çağrı → cagri). Uygunsuz kelimeler (harf yerine rakam yazılsa, harfler tekrarlansa ya da araya alt çizgi konsa da) ve "admin", "öğretmen" gibi taklit için kullanılabilecek adlar reddedilir. Denetim sunucuda yapılır; uygulamadan atlanamaz.
- **Gizlilik:** Kullanıcı adı yalnızca hesabın sahibine, kendi cihazında gösterilir. Sunucu kullanıcı adını hiçbir zaman başkasına göndermez; oyunlarda ve odalarda grup adı ya da rol görünür. Öğrenciye gerçek adını kullanmaması söylenir.
- **Şifre:** en az 6 karakter; Supabase'de güvenli biçimde (hash) saklanır. E-posta olmadığı için unutulan şifre geri alınamaz.
- Öğrenci **Hesabımı sil** ile hesabını kalıcı olarak silebilir.
- Okulda bütün sınıf aynı internet adresinden bağlandığı için deneme sınırları geniş tutuldu; aynı kullanıcı adına 15 dakikada 10'dan fazla yanlış şifre denenemez.
- Hesaba bağlı özellikler (mutasyon kazanma, sıralama) sonra eklenecek.

Kurulum (bir kez):
1. supabase.com'da yeni proje açın (bölge: Frankfurt). Veritabanı şifresini kimseyle paylaşmayın.
2. **Authentication → Sign In / Providers**: Email açık kalsın; **Allow new users to sign up** kapatılsın. Böylece hesaplar yalnızca oyun sunucusundan, kullanıcı adı denetiminden geçerek açılır.
3. **Project Settings → API Keys**: Project URL, anon (publishable) anahtar ve service_role (secret) anahtarı alın.
4. Render'da servisin **Environment** bölümüne `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` olarak yazıp kaydedin. service_role anahtarı yalnızca Render'a yazılır; depoya, uygulamaya ya da sohbete yazılmaz.

## Soru havuzu ve Günün soruları

Oyunun ortak soru havuzu her gece kendiliğinden büyür:

1. GitHub'daki **Günün soruları** görevi (`.github/workflows/gunluk.yml`) her gece 03:17'de (Türkiye saati) çalışır.
2. Gemini'ye 9, 10 ve 11. sınıf için ayrı ayrı 20'şer soru yazdırır (zorluk dengeli: yaklaşık 7 kolay, 7 orta, 6 zor). Konular `sorular/konular.json` listesinden sırayla dolaşır; her gün her sınıfta 4 konu.
3. Benzememesi için Gemini'ye havuzdaki benzer sorular gösterilir, gelen sorular da havuzdakilerle kelime kelime karşılaştırılıp çok benzeyenler elenir.
4. Gemini her soruyu cevabı söylenmeden bir kez daha çözer; cevabı tutmayan ya da sorunlu bulunan soru atılır. Eksik kalan sınıf en fazla 3 kez daha yazdırılarak 20'ye tamamlanır.
5. Sorular `sorular/gunluk/YYYY-AA-GG.json` dosyasına kaydedilir. Render sunucusu bu değişiklikle kendini günceller.

Gerekli (bir kez): GitHub'da **Settings → Secrets and variables → Actions → New repository secret**, ad `GEMINI_API_KEY`, değer Gemini anahtarı.
Elle çalıştırmak için: **Actions → Günün soruları → Run workflow** (soru sayısı ve tarih seçilebilir). Günlük soru sayısını değiştirmek için `gunluk.yml` içindeki `'20'` değerini değiştirin.
Hatalı bir soru varsa o günün dosyasından silin.

- **Günün soruları** (ana ekran): o gün yazılan sorular; sınıf seçilir, test gibi çözülür, sonunda puan ve yanlışlar görünür.
- Uygulama internete bağlıyken yeni günlerin sorularını sunucudan alıp cihazda saklar. Sürüm derlenirken o güne kadarki bütün günlük sorular uygulamanın içine konur; böylece internetsiz de oynanır.
- **Tek cihazda oyna**, **Arkadaşla oyna** ve **Seri modu** ortak havuzu kullanır. **Öğretmen odası** (Oda kur) ortak havuzu kullanmaz: bkz. "Öğretmen için".

## Yapay zekâ ile soru (öğretmen)

Ana ekranda **Yapay zekâ ile soru üret** (ya da oyun kurma ekranındaki aynı düğme).

1. Google AI Studio'dan (aistudio.google.com) bir Gemini API anahtarı alın: **Get API key → Create API key**.
2. Anahtarı yapıştırıp **Kaydet ve dene** deyin. Uygulama, anahtarın açtığı en güncel Gemini Flash modelini kendisi seçer.
3. Sınıf, zorluk, soru sayısı ve isterseniz konu ile ek talimat seçip **Soruları yazdır** deyin.
4. Gemini yazdığı soruları bir kez de kontrol eder: soruları cevabı söylenmeden, seçenekleri karışık olarak çözer; tek ve kesin doğru cevap, program kapsamı ve soru kurallarına bakar. Cevabı tutmayan ya da sorunlu bulunan soru, sebebiyle birlikte "çıkarıldı" olarak gelir.
5. Gelen soruları okuyun; hatalı olanları **Çıkar** ile işaretleyin, sonra **oyuna ekle** deyin.

Gemini'ye oyunun tarzı anlatılır: kısa soru kökü, 4 kısa seçenek, tek kesin doğru cevap, 1-2 cümlelik açıklama, MEB programı kapsamı ve oyundaki örnek sorular.
Anahtar ve sorular yalnızca o cihazda saklanır. Birlikte oyunda sorular öğretmenin cihazından gelir; öğrenci telefonlarına anahtar gerekmez.
Yapay zekâ hata yapabilir: soruları oyuna eklemeden önce mutlaka okuyun.

## Öğretmen için

- **Sorulacak sorular:** Öğretmen odasında (Oda kur) ortak havuz kullanılmaz. Oda kurma ekranındaki **Sorulacak sorular** bölümünden öğretmen kendi sorularını (elle yazdığı ve Gemini ile ürettiği) işaretler; oyunda yalnızca işaretlenenler sorulur. Sınıf, konu ve zorluk seçimi listeyi süzer. Seçim cihazda hatırlanır.
- **Duraklatma:** Öğretmen odasında oyun sırasında sağ üstte **Duraklat** düğmesi (ya da boşluk tuşu). Süreler durur, telefonlarda "Öğretmen oyunu durdurdu" yazar; **Devam et** deyince kaldığı yerden sürer. Arkadaşla oynarken yoktur.
- **Soru ekle:** Ana ekranda **Öğretmen araçları → Soru ekle**. Soru kökü, 1. şık (doğru cevap) ve üç yanlış şık yazılır; oyun şıkları her soruşta karıştırır. Eklenen sorular düzenlenip silinebilir ve o cihazda saklanır.
- **Konu seçimi:** Oyunu kurarken bir ya da birkaç konu seçilirse yalnızca o konulardan soru gelir.
- **QR kodla katılma:** Bekleme odasında oda kodunun yanında QR kod çıkar; telefon kamerasıyla okutan öğrenci kod yazmadan katılır.
- **Kopan grubun geri dönmesi:** Bağlantısı kopan ya da uygulamayı kapatan grup, telefonunda **Oyuna geri dön** deyince kendi rolüne döner (4 saat içinde). O arada grubu bilgisayar oynar.
- **Öğretmen raporu:** Oyun sonunda grupların doğru oranları, konu konu başarı, tekrar edilmesi önerilen konular ve en çok yanlış yapılan sorular. **Raporu kopyala** ile metin olarak alınır.
- **Yanlışlarım:** Oyun sonunda her öğrenci kendi yanlışlarını doğru cevap ve açıklamasıyla görür.

## Rekorlar

Ana ekranda **Rekorlar**: tek cihazdaki en yüksek puan, kazanılan oyunlar, en uzun saldırı ve savunma serisi, bir seride en çok doğru. Rekorlar o cihazda saklanır.

## Tek cihazda oynamak

`oyun/index.html` dosyasına çift tıklayın (Chrome önerilir) ve **Tek cihazda oyna**'yı seçin. Diğer grupları bilgisayar oynar. Kurulum gerekmez.

## Bilgisayar uygulaması (.exe)

Bir kez Node.js kurun (nodejs.org, LTS sürümü). Sonra proje klasöründe bir terminal açıp:

```
npm install
npm start            (uygulamayı denemek için açar)
npm run exe          (tek dosyalık .exe üretir)
```

`.exe` dosyası `dist/VucutYarisi-0.12.0.exe` olarak oluşur; kurulum gerektirmez, çift tıklayınca açılır.
Kurulum sihirbazlı bir sürüm isterseniz: `npm run kurulum`.

Uygulama birlikte oyun için internetteki oyun sunucusuna bağlanır.

GitHub da derleyebilir: **Actions → Sürüm oluştur → Run workflow**. Bitince **Releases** sayfasında `.exe` ve `.apk` hazır olur.

Not: `.exe` imzasız olduğu için Windows ilk açılışta "Windows bilgisayarınızı korudu" diyebilir: **Ek bilgi → Yine de çalıştır**.

## Android uygulaması (APK / AAB)

`android` klasörü, oyunu Android uygulamasına çeviren Android Studio projesidir. Ayrıntılar `android/BENI_OKU.md` dosyasında.

1. Oyunu değiştirdiyseniz önce `npm run android` çalıştırın (oyun `android/app/src/main/assets/www/` içine kopyalanır).
2. Android Studio: **File → Open → android** klasörü.
3. **Build → Build App Bundle(s) / APK(s) → Build APK(s)**. APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
4. Play Store için: **Build → Generate Signed App Bundle / APK → Android App Bundle**. İmza anahtarını (keystore) güvenli bir yerde yedekleyin ve depoya koymayın.

Uygulama Google Play'in istediği gibi Android 16'yı (API 36) hedefler; Android 7 ve sonrasında çalışır.
APK, birlikte oyun için internetteki oyun sunucusuna bağlanır.

## Klasörler

| Klasör / dosya | İçindekiler |
| --- | --- |
| `oyun/index.html` | Bilgisayarda oynanan oyun (oluşturulmuş dosya). |
| `sorular/sorular.json` | Ortak soru havuzu: 9, 10 ve 11. sınıf için 100'er soru, ders kitaplarından yazıldı, her birinde kitap ve sayfa kaynağı var. |
| `sorular/gunluk/` | Her gece yazılan günün soruları (`YYYY-AA-GG.json`). |
| `sorular/konular.json` | Günlük görevin dolaştığı konular (ders kitaplarının içindekilerinden). |
| `araclar/gunluk_sorular.js` | Günlük soruları Gemini'ye yazdıran ve kontrol ettiren komut. |
| `.github/workflows/gunluk.yml` | Günlük soru görevini her gece çalıştıran ayar. |
| `kaynak/sablon.html` | Oyunun kodu: ekranlar, kurallar, efektler, müzik. |
| `kaynak/vucut.json`, `kaynak/vucut.py` | Anatomik vücut çizimi ve onu üreten betik. |
| `araclar/` | Oyunu oluşturan ve yazı tipini indiren komutlar. |
| `sunucu/hesap.js` | Öğrenci hesapları: kullanıcı adı denetimi, hesap açma, giriş, silme (Supabase). |
| `sunucu/sunucu.js` | Birlikte oyun sunucusu (Render'da ya da `npm run sunucu`). Ek paket gerektirmez. |
| `render.yaml` | Sunucunun Render'a kurulum ayarı. |
| `.github/workflows/surum.yml` | GitHub'da `.exe` ve `.apk` derleyip sürüm oluşturan ayar. |
| `masaustu/main.js` | Bilgisayar uygulaması (Electron, `.exe`). |
| `android/` | Android Studio projesi (`.apk` / `.aab`). |

Uygulama kimliği (`com.biologist966.vucutyarisi`) Play Store'a ilk yüklemeden sonra değiştirilemez. Başka bir kimlik isterseniz ilk yüklemeden önce `android/app/build.gradle` (`applicationId`) ve `package.json` (`appId`) içinde değiştirin.

## Soru ekleme

`sorular/sorular.json` ve günlük dosyalardaki her soru:

| Alan | Açıklama |
| --- | --- |
| `id` | Benzersiz kimlik, ör. `s11-003` |
| `sinif` | 9, 10 veya 11 |
| `zorluk` | `kolay`, `orta` veya `zor` |
| `bolge` | Sorunun geleceği organ konusu: `agiz`, `mide`, `karaciger`, `pankreas`, `incebagirsak`, `kalinbagirsak`, `akciger`, `kan`, `kas`, `hucre`, `besin`, `cevre` |
| `konu` | Konu adı |
| `soru` | Kısa soru metni |
| `secenekler` | 4 seçenek. **İlk seçenek doğru cevaptır**; oyun seçenekleri karıştırır. |
| `dogru` | Her zaman `0` |
| `aciklama` | Cevaptan sonra gösterilen kısa açıklama |
| `kaynak` | Kitap ve sayfa |

## Kurallar (özet)

1. **Başlangıç:** Her grup vücudun bir ucundan başlar (başlangıç bölgesi 1000 puan, direnç 2).
2. **Yerleşme:** Her turda herkese aynı soru gelir. Doğru bilenler hız sırasıyla yanlarındaki boş organa yerleşir; yanlarında boş organ kalmadıysa vücudun başka bir boş yerine. Vücut dolana kadar sürer.
3. **Yayılma:** Her turda önce bütün gruplara bir **sıra sorusu** gelir. Sonra herkes sırayla saldırır: önce doğru bilenler hız sırasıyla, sonra yanlış bilenler (onlar da hız sırasıyla), en son cevap vermeyenler. Herkes bir kez saldırınca yeni sıra sorusu gelir.
   - Bir grup, kendisinden önce sıralanan grubun organını seçemez.
   - Rakibin organı seçilince saldırana ve organın sahibine aynı soru gelir; hızlı doğru bilen organı alır. Ayarlarda **Savunma** açılırsa bunun yerine 3 soruluk karşılaşma olur (çok doğru bilen kazanır, eşitlikte hızlı olan). Saldıran kazanırsa organı alır (400 puan); savunan kazanırsa organı korur (+100 puan).
   - Başlangıç bölgesi 2 kez kaybedilirse düşer ve o grubun organları karşı gruba geçer.
4. **Bütün vücudu (bütün organları) ele geçiren grup kazanır.** Oyun o anda biter. 30 turda kimse bütün vücudu alamazsa en çok puanı toplayan grup kazanır.

Oyunu kuran kişi sınıf seviyesini, zorluğu, grup sayısını (2–4) ve soru süresini (10–30 sn) seçer.

## Sıradaki adımlar

- `.exe` ve `.apk` derlemelerini gerçek cihazlarda denemek.
- 9, 10 ve 11. sınıf için tam soru bankaları.
- Uygulama simgesi ve açılış ekranı.
