# Vücut Yarışı

Lise biyoloji müfredatına dayanan, Bil ve Fethet tarzı bir bilgi yarışması oyunu. Virüs, Bakteri, Mantar ve Savunma Hücreleri grupları anatomik bir insan vücudu haritasında yarışır: doğru ve en hızlı cevap veren organlara yerleşir, sonra komşu organlara yayılır.

**Durum:** Demo 9 (prototip). Tek cihazda oynanır, diğer grupları bilgisayar oynar.

## Bilgisayarda oynamak

`oyun/index.html` dosyasına çift tıklayın (Chrome önerilir). Kurulum gerekmez.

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

- Gerçek çok oyunculu oyun: gruplar kendi telefonlarından oda koduyla katılır (Node.js sunucusu).
- 9, 10 ve 11. sınıf için tam soru bankaları.
- Uygulama simgesi ve açılış ekranı.
