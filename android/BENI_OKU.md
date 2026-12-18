# Android uygulaması (APK / AAB)

Bu klasör, oyunu Android uygulamasına çeviren Android Studio projesidir.
Oyunun kendisi `app/src/main/assets/www/index.html` dosyasıdır.

## Oyunu bu klasöre güncellemek

Proje ana klasöründe:

```
npm run android
```

Bu komut oyunu yeniden oluşturur ve `app/src/main/assets/www/` içine kopyalar.

## APK üretmek

1. Android Studio'yu açın: **File → Open** ve bu **android** klasörünü seçin.
2. İlk açılışta Android Studio gerekli araçları (Gradle, Android SDK 36) indirir; birkaç dakika sürebilir. Bir güncelleme önerirse (Upgrade Assistant) kabul edebilirsiniz.
3. **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
4. APK: `app/build/outputs/apk/debug/app-debug.apk`. Telefona kopyalayıp açın.

## Play Store için (AAB)

**Build → Generate Signed App Bundle / APK → Android App Bundle**. Bir imza anahtarı (keystore) oluşturun.
Anahtarı ve şifresini güvenli bir yerde yedekleyin; kaybolursa güncelleme yükleyemezsiniz. Anahtarı depoya koymayın.

Her yeni Play Store sürümünde `app/build.gradle` içindeki `versionCode` sayısını bir artırın.

## Ayarlar

- Uygulama kimliği: `com.biologist966.vucutyarisi` (Play Store'a ilk yüklemeden sonra değiştirilemez)
- Hedef Android sürümü: API 36 (Android 16); en düşük: API 24 (Android 7)
- Ekran: dik (portrait)
