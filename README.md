# Vücut Yarışı

Lise biyoloji müfredatına dayanan, Bil ve Fethet tarzı bir bilgi yarışması oyunu. Virüs, Bakteri, Mantar ve Savunma Hücreleri grupları anatomik bir insan vücudu haritasında yarışır: doğru ve en hızlı cevap veren organlara yerleşir, sonra komşu organlara yayılır.

**Durum:** Demo 10 (prototip). Tek cihazda ya da sınıfta farklı cihazlardan birlikte oynanır.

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

## Android uygulaması (APK) yapmak

Oyun web teknolojisiyle yazıldı. [Capacitor](https://capacitorjs.com/) onu bir Android uygulamasına paketler. Aynı kod hem tarayıcıda hem telefonda çalışır.

### Bir kez kurulacak programlar

1. **Node.js** (LTS sürümü): https://nodejs.org
2. **Android Studio**: https://developer.android.com/studio
   İlk açılışta önerilen kurulumu seçin. Android SDK'yı ve Java'yı kendisi kurar.

Android Studio, Windows 10 veya 11 ister.

### İlk kez

Proje klasöründe bir komut penceresi açın: klasörün adres çubuğuna `cmd` yazıp Enter'a basın. Sonra sırayla:

```
npm install
npm run yazitipi
npm run android-ekle
npm run ac
```

| Komut | Ne yapar |
| --- | --- |
| `npm install` | Capacitor'ı indirir (`node_modules` klasörü oluşur). |
| `npm run yazitipi` | El yazısı yazı tipini indirir; uygulama internetsiz de doğru görünür. |
| `npm run android-ekle` | Oyunu oluşturur ve `android` klasöründe Android projesini kurar. |
| `npm run ac` | Projeyi Android Studio'da açar. |

**Ekranı dik tutmak (bir kez):** `android/app/src/main/AndroidManifest.xml` dosyasında `<activity` satırının içine `android:screenOrientation="portrait"` ekleyin.

### APK üretmek (telefonda denemek için)

Android Studio'da: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
APK şurada oluşur: `android/app/build/outputs/apk/debug/app-debug.apk`.
Bu dosyayı telefona kopyalayıp açın. Telefon "bilinmeyen kaynaklardan yükleme" izni isteyebilir.

### Play Store için (AAB)

Play Store yeni uygulamalar için APK değil **AAB** (Android App Bundle) ister.
Android Studio'da: **Build → Generate Signed App Bundle / APK → Android App Bundle**.
Burada bir **imza anahtarı (keystore)** oluşturursunuz.

> **Önemli:** İmza anahtarını ve şifresini güvenli bir yerde yedekleyin ve depoya koymayın. Kaybolursa uygulamanın güncellemesini yükleyemezsiniz.

### Oyunu değiştirdikten sonra

Soru ekledikten ya da kodu değiştirdikten sonra:

```
npm run android
```

Bu komut oyunu yeniden oluşturur ve Android projesine kopyalar. Sonra Android Studio'da yeniden APK üretin.

## Klasörler

| Klasör / dosya | İçindekiler |
| --- | --- |
| `oyun/index.html` | Bilgisayarda oynanan oyun (oluşturulmuş dosya). |
| `sorular/sorular.json` | Soru bankası. |
| `kaynak/sablon.html` | Oyunun kodu: ekranlar, kurallar, efektler, müzik. |
| `kaynak/vucut.json`, `kaynak/vucut.py` | Anatomik vücut çizimi ve onu üreten betik. |
| `araclar/` | Oyunu oluşturan ve yazı tipini indiren komutlar. |
| `sunucu/sunucu.js` | Birlikte oyun sunucusu (`npm start`). Ek paket gerektirmez. |
| `capacitor.config.json` | Uygulamanın adı ve kimliği. |

Uygulama kimliği (`com.biologist966.vucutyarisi`) Play Store'a ilk yüklemeden sonra değiştirilemez. Başka bir kimlik isterseniz ilk yüklemeden önce `capacitor.config.json` dosyasında değiştirin.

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
3. **Yayılma:** Her grup 4 kez komşu bir organa yayılmaya çalışır. Boş organa doğru cevapla yerleşilir; başka grubun organında hız yarışı olur. Yeni organ 400 puan, koruyan gruba +100 puan. Başlangıç bölgesi 2 kez kaybedilirse düşer.
4. En çok puanı toplayan grup kazanır.

Oyunu kuran kişi sınıf seviyesini, zorluğu, grup sayısını (2–4) ve soru süresini (10–30 sn) seçer.

## Sıradaki adımlar

- Telefon uygulamasından (APK) odaya katılma: uygulamaya sunucu adresi girme ekranı.
- İnternet üzerinden (farklı ağlardan) oynama için sunucuyu bir barındırma hizmetine koymak.
- 9, 10 ve 11. sınıf için tam soru bankaları.
- Uygulama simgesi ve açılış ekranı.
