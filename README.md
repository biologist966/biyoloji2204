# Vücut Yarışı

Lise biyoloji müfredatına dayanan, Bil ve Fethet tarzı bir bilgi yarışması oyunu. Virüs, Bakteri, Mantar ve Savunma Hücreleri grupları anatomik bir insan vücudu haritasında yarışır: doğru ve en hızlı cevap veren organlara yerleşir, sonra komşu organlara yayılır.

**Durum:** Demo 11 (prototip). Tek cihazda ya da sınıfta farklı cihazlardan birlikte oynanır. Bilgisayarda `.exe`, telefonda `.apk` olarak çalışır.

## Sınıfta birlikte oynamak (farklı cihazlardan)

Bilgisayar oyun tahtası olur (projeksiyona yansıtılabilir), gruplar kendi telefonlarından katılır.

1. Bilgisayarda **Node.js** kurulu olsun: https://nodejs.org (LTS sürümü). Ek paket gerekmez.
2. Proje klasöründe komut penceresini açın (adres çubuğuna `cmd` yazıp Enter) ve şunu yazın:

   ```
   npm start
   ```

3. Pencerede iki adres görünür. Bilgisayarda tarayıcıda `http://localhost:3000` adresini açın.
4. **Oda kur**'a basın, sınıf, zorluk, grup sayısı ve süreyi seçip **Oda aç** deyin. Ekranda 4 haneli oda kodu ve telefonların açacağı adres (ör. `http://192.168.1.25:3000`) görünür.
5. Gruplar telefonlarında bu adresi açar, **Odaya katıl**'a basar, kodu girer ve rollerini seçer.
6. Herkes katılınca bilgisayarda **Oyunu başlat**'a basın. Boş kalan yerleri bilgisayar oynar.

Oyun sırasında sorular telefonlarda cevaplanır; yayılma sırası gelen grup hedef organı telefonundan seçer. Harita ve efektler hem tahtada hem telefonlarda görünür.

**Dikkat:**
- Bilgisayar ve telefonlar **aynı Wi-Fi ağına** bağlı olmalı.
- Windows ilk açılışta güvenlik duvarı izni sorabilir: **Özel ağlar** için izin verin. Telefonlar bağlanamıyorsa bu izni kontrol edin.
- Bazı okul ağları cihazların birbirini görmesini engeller. O durumda öğretmen telefonunun kişisel erişim noktasını (hotspot) kullanın.
- Sunucuyu kapatmak için komut penceresinde **Ctrl+C**.

## Tek cihazda oynamak

`oyun/index.html` dosyasına çift tıklayın (Chrome önerilir) ve **Tek cihazda oyna**'yı seçin. Diğer grupları bilgisayar oynar. Kurulum gerekmez.

## Bilgisayar uygulaması (.exe)

Bir kez Node.js kurun (nodejs.org, LTS sürümü). Sonra proje klasöründe bir terminal açıp:

```
npm install
npm run uygulama     (uygulamayı denemek için açar)
npm run exe          (tek dosyalık .exe üretir)
```

`.exe` dosyası `dist/VucutYarisi-0.11.0.exe` olarak oluşur; kurulum gerektirmez, çift tıklayınca açılır.
Kurulum sihirbazlı bir sürüm isterseniz: `npm run kurulum`.

Uygulama açılınca birlikte oyun sunucusu da kendiliğinden çalışır. Yani bu bilgisayar tahta olur: **Oda kur** deyin, telefonlar aynı Wi-Fi'dan ekrandaki adrese girip odaya katılsın. Windows güvenlik duvarı sorarsa **Özel ağlar** için izin verin.

Not: `.exe` imzasız olduğu için Windows ilk açılışta "Windows bilgisayarınızı korudu" diyebilir: **Ek bilgi → Yine de çalıştır**.

## Android uygulaması (APK / AAB)

`android` klasörü, oyunu Android uygulamasına çeviren Android Studio projesidir. Ayrıntılar `android/BENI_OKU.md` dosyasında.

1. Oyunu değiştirdiyseniz önce `npm run android` çalıştırın (oyun `android/app/src/main/assets/www/` içine kopyalanır).
2. Android Studio: **File → Open → android** klasörü.
3. **Build → Build App Bundle(s) / APK(s) → Build APK(s)**. APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
4. Play Store için: **Build → Generate Signed App Bundle / APK → Android App Bundle**. İmza anahtarını (keystore) güvenli bir yerde yedekleyin ve depoya koymayın.

Uygulama Google Play'in istediği gibi Android 16'yı (API 36) hedefler; Android 7 ve sonrasında çalışır.
APK içindeki oyun tek cihaz modunda çalışır. Sınıfta birlikte oyun için tahta olarak bilgisayar uygulaması (`.exe`) ya da `npm start` kullanılır; telefonlar tarayıcıdan bağlanır.

## Klasörler

| Klasör / dosya | İçindekiler |
| --- | --- |
| `oyun/index.html` | Bilgisayarda oynanan oyun (oluşturulmuş dosya). |
| `sorular/sorular.json` | Soru bankası. |
| `kaynak/sablon.html` | Oyunun kodu: ekranlar, kurallar, efektler, müzik. |
| `kaynak/vucut.json`, `kaynak/vucut.py` | Anatomik vücut çizimi ve onu üreten betik. |
| `araclar/` | Oyunu oluşturan ve yazı tipini indiren komutlar. |
| `sunucu/sunucu.js` | Birlikte oyun sunucusu (`npm start`). Ek paket gerektirmez. |
| `masaustu/main.js` | Bilgisayar uygulaması (Electron, `.exe`). |
| `android/` | Android Studio projesi (`.apk` / `.aab`). |

Uygulama kimliği (`com.biologist966.vucutyarisi`) Play Store'a ilk yüklemeden sonra değiştirilemez. Başka bir kimlik isterseniz ilk yüklemeden önce `android/app/build.gradle` (`applicationId`) ve `package.json` (`appId`) içinde değiştirin.

## Soru ekleme

`sorular/sorular.json` içindeki her soru:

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
2. **Yerleşme:** Herkese aynı soru gelir. Doğru bilenler hız sırasıyla en yakın boş organa kendiliğinden yerleşir. Her grup 4 bölgeye ulaşınca biter. Bölge başına 200 puan.
3. **Yayılma (6 tur):** Her turda soru bütün gruplara aynı anda gelir. Doğru cevap verenler, cevap hızına göre sırayla, kendi organlarına komşu bir organ seçer: boş organa yerleşir ya da başka grubun organını alır. Bir grup, kendisinden daha hızlı doğru cevap veren grubun organını alamaz. Alınan organ 400 puan olur. Başlangıç bölgesi 2 kez seçilirse düşer ve o grubun organları karşı gruba geçer.
4. En çok puanı toplayan grup kazanır.

Oyunu kuran kişi sınıf seviyesini, zorluğu, grup sayısını (2–4) ve soru süresini (10–30 sn) seçer.

## Sıradaki adımlar

- Telefon uygulamasından (APK) odaya katılma: uygulamaya sunucu adresi girme ekranı.
- `.exe` ve `.apk` derlemelerini gerçek cihazlarda denemek.
- İnternet üzerinden (farklı ağlardan) oynama için sunucuyu bir barındırma hizmetine koymak.
- 9, 10 ve 11. sınıf için tam soru bankaları.
- Uygulama simgesi ve açılış ekranı.
