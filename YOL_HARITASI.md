# Vücut Yarışı · Yapılacaklar listesi


## 1. Öğretmenin soru eklemesi ✓ (sürüm 0.19)
- Öğretmen soruyu kendisi yazar: soru kökü, 1. şık (doğru cevap), 2., 3. ve 4. şık (yanlışlar), isterse açıklama.
- Oyun şıkların yerini her soruşta karıştırır; doğru cevap hep aynı yerde çıkmaz.
- Sınıf, zorluk ve konu seçilir; soru o öğretmenin cihazındaki soru bankasına eklenir (Gemini sorularıyla aynı yere).

## 2. Soruları şifreli paylaşma
- Öğretmen kendi sorularını (elle yazdığı ve Gemini ile ürettiği) seçer, pakete ad verir, şifre belirler.
- Paket iki şekilde paylaşılır: dosya (`.vyq`) ya da kopyalanıp mesaja yapıştırılan şifreli metin.
- İçe aktaran: dosyayı seçer ya da metni yapıştırır, şifreyi girer; önce önizleme (ad, soru sayısı, sınıflar, konular), sonra onay. Zaten olan sorular atlanır.
- İçe aktarılan paketler ayrı listelenir, tek düğmeyle silinebilir.
- Şifreleme cihazda yapılır (AES-256-GCM, şifreden anahtar PBKDF2 ile, yavaş); sorular sunucuya gitmez. Paket adı da şifreli. Gemini anahtarı pakete girmez.
- Şifre en az 6 karakter; unutulursa açılamaz (ekranda yazılacak). Yanlış şifre ya da bozuk dosyada "Şifre yanlış ya da dosya bozuk".
- Sınır: şifreyi bilen soruları yeniden paylaşabilir.
- Yapım sırası: (1) şifreleme + metin olarak paylaşma, (2) dosya olarak paylaşma (Android'de dosya seçme/kaydetme için uygulamaya küçük ekleme), (3) paket listesi ve silme, (4) denemeler.
- Paket biçimi sürümlü olacak; öğretmen hesabı gelince hesaptan hesaba kodla paylaşmaya genişletilebilir.
- Karar bekleyenler: içe aktarılan sorular düzenlenebilsin mi (öneri: evet, kendi kopyası); gönderenin adı pakette yazsın mı (öneri: isteğe bağlı).

## 3. Günlük soru sistemi ✓0.23 (ilk bölüm)
- Yapıldı: her gece Gemini her sınıf için 20 soru yazar ve kontrol eder; ortak havuz büyür; ana ekranda **Günün soruları**.
- Yapıldı: öğretmen odasında ortak havuz yok; öğretmen kendi sorularından seçer.
- Eski 51 soru silindi; yerine ders kitaplarından sayfa kaynaklı 300 soru yazıldı (sınıf başına 100, zorluk dengeli).
- Sonra: puanın sunucuda hesaplanması (dereceli modun temeli); oyunda "Bu soru hatalı" bildirme düğmesi.

## 4. Dereceli mod
- Günlük sorulardan alınan puanlarla sıralama.
- İlk 10 gösterilir (günlük ve haftalık).
- Oyuncu adı ya da takma adla katılır; hile olmaması için puan sunucuda hesaplanır.
- Bunun için sunucuya kalıcı bir veri deposu eklenmesi gerekir (şu an odalar yalnızca bellekte tutuluyor).

## 5. Hesaplar: öğretmen, sınıf ve öğrenci
- ✓0.23 Öğrenci kendi hesabını açar: kullanıcı adı + şifre, e-posta yok; uygunsuz ad denetimi sunucuda; kullanıcı adı yalnızca sahibine görünür; hesabı silme. (Önceki plandaki "öğrenci hesabını öğretmen açar" yerine bu yapıldı.)
Altyapı: Supabase (veritabanı + giriş), Render'daki oyun sunucusu.

**Öğretmen hesabı**
- Giriş: e-posta ile 6 haneli kod (Gmail, Supabase'e özel SMTP olarak bağlanır) ya da Telegram botu.
- Giriş ekranında uyarı: "Bu bölüm yalnızca öğretmenler içindir."
- Soru bankası, geçmiş oyunların raporları ve sınıflar hesapta saklanır; cihaz değişse de kaybolmaz.
- Kurulum (bir kez): ayrı bir Gmail hesabı + 2 adımlı doğrulama + uygulama şifresi; Supabase projesi (Frankfurt); Supabase'te Authentication → SMTP Settings'e Gmail bilgileri. Uygulamaya yalnızca Project URL ve anon (publishable) anahtar konur. Gmail uygulama şifresi ve service_role anahtarı sohbete yazılmaz, uygulamaya konmaz.

**Sınıf ve öğrenci hesapları (öğretmen oluşturur)**
- Öğretmen **Sınıf ekle** der (örneğin 10-A). Sınıfa girince **Öğrenci ekle**.
- Öğrenci için kişisel veri alınmaz: takma ad ya da baş harfler yeterli (gerçek ad soyad yazılmaması önerilir, ekranda belirtilir).
- Uygulama her öğrenciye bir giriş bilgisi üretir: sınıf kodu + kullanıcı adı + 4 haneli PIN. Öğretmen bunları yazdırılabilir kartlar ya da QR olarak dağıtır.
- Öğrenci uygulamada **Öğrenci girişi** ile girer ve oynar. Puanları, rekorları, yanlışları, dereceli sırası ve kazandığı mutasyonlar hesabında saklanır.
- Öğretmen PIN sıfırlayabilir, öğrenciyi silebilir; öğrenciler yalnızca kendi verisini, öğretmen yalnızca kendi sınıflarını görür (Supabase güvenlik kuralları).

**Telegram botu (öğretmen girişinden sonra)**
- Öğretmen girişi; günlük soru gönderme; oyun sonu raporunu Telegram'a gönderme; oda kodunu sınıf grubuna paylaşma; bota yazarak soru ekleme.
- Bot anahtarı (BotFather) yalnızca Render'ın gizli ayarlarına girilir.

**Mutasyon ilerlemesi (hesaplardan sonra)**
- Her mutasyonun biyolojiyle bağlantılı bir kazanma şartı olur; kazanılanlar öğrencinin hesabına kaydedilir.
- Hesabı olmayan ya da misafir oynayan yalnızca başlangıç mutasyonlarını kullanır.
- Oda ayarı: Mutasyonlar Kapalı / Herkese açık / Kazanılanlar.
- Kazanma şartları ağırlıklı olarak sunucunun kontrol ettiği günlük soru ve dereceli moda bağlanır (hileye karşı).

## 6. Ses ve titreşim ayarı ✓ (sürüm 0.19)
- Müzik, ses efektleri ve titreşim ayrı ayrı açılıp kapatılabilir; müzik sesi kaydırıcıyla kısılabilir.
- Seçim cihazda hatırlanır.

## 7. Bağlantı göstergesi ✓ (sürüm 0.19)
- Telefonun bağlantısı zayıflar ya da koparsa ekranda küçük bir uyarı çıkar.
- Bağlantı geri gelince uyarı kendiliğinden kalkar; öğrenci cevabının gidip gitmediğini bilir.

## 8. Oyunu duraklatma (yalnızca öğretmen modu) ✓ (sürüm 0.20)
- Öğretmen tahtadan **Duraklat** der; süre durur, telefonlarda "Öğretmen oyunu durdurdu" yazar.
- **Devam** deyince kaldığı yerden sürer.

## 10. 24 bölgeli vücudu kaldırma
- Ayarlardaki "2D · 24 bölge" seçeneği kaldırılacak; geriye "2D · 12 bölge" ve "3D · 12 bölge" kalacak.
- Daha önce 24 bölgeyi seçip kaydetmiş cihazlar kendiliğinden 12 bölgeye geçecek.
- Kod ve vücut çiziminden 24 bölge düzeni (DUZEN[24], D24) temizlenecek.

## 9. Play Store
- Gizlilik politikası sayfası.
- İmzalı `.aab` (imza anahtarı GitHub Secrets'a eklenir).
- Mağaza simgesi, ekran görüntüleri, açıklama metni.
- Yazı tipini uygulamanın içine koymak (internet yokken de aynı görünsün).

## Mutasyonlar (rollere biyolojik güçler)
- ✓ (sürüm 0.21) Oda ayarlarında **Mutasyonlar** açık/kapalı; rol seçme ekranlarında **Mutasyonu öğren**.
- ✓ İlk dört: Virüs **Mutasyon**, Bakteri **Endospor**, Mantar **Spor yayılımı**, Savunma **Bağışıklık belleği**.
- Sonra eklenecek fikirler: Virüs **Hızlı çoğalma** (yerleşmede her 2 doğruda bir fazladan organ), Bakteri **Biyofilm** (bitişik 3 organda eşitlikte kazanır), Mantar **Nemli ortam** (ağız, akciğer, ayakta 2 sn avantaj), Savunma **Ateş** (bir tur mikroplara +3 sn).

## Vazgeçilenler
- İpucu hakkı ("iki yanlışı ele"): eklenmeyecek.
