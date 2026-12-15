<div align="center">

<img src="public/logo.svg" width="76" alt="">

# YKSTracker

**YKS için günlük çalışma planı, konu takibi ve soru çözümü**

Alanına uygun TYT ve AYT konularını seç, gününe görev ekle ve ilerlemeni takip et. YKSTracker Türkçe ve İngilizce arayüzüyle telefonda, tablette ve bilgisayarda çalışır.

[**YKSTracker’ı aç**](https://ykstrackerr.netlify.app/) · [Katkıda bulun](#katkıda-bulun) · [ISC lisansı](LICENSE)

**104 TYT konusu** · **163 AYT konusu** · **9 yıllık sınav verisi**

[Hızlı başlangıç](#hızlı-başlangıç) · [Veri kaynakları](docs/gelistirme.md#veri-kapsamı) · [Supabase kurulumu](docs/gelistirme.md#yerel-kurulum) · [Netlify](docs/gelistirme.md#netlify)

</div>

![YKSTracker açık temada sınav sayacı, TYT ve AYT ilerlemesi, öncelikli konular ve günlük hedefler](docs/images/genel-bakis.png)

## Nereden başlamalıyım?

| İhtiyacın | Kullanacağın bölüm |
| --- | --- |
| Bugün ne yapacağını belirlemek | **Günlük Plan** ile bir gün seç, görev ekle ve bitirdiklerini işaretle. |
| Konu öğrenmek | **Çalışma Planı** içinde konu adına dokun. Özet, örnek, video ve varsa MEB notuna ulaş. |
| Tekrar yapmak | **Tekrarlar** bölümünde günü gelen konulara dön. |
| Cihaz değiştirmek | **Ayarlar** üzerinden e-posta veya yapılandırılmış Google girişiyle hesabına bağlan. |

Hesapsız denemek için [uygulamayı aç](https://ykstrackerr.netlify.app/). Misafir kayıtları o tarayıcıda kalır. Hesaba geçince ayrı bir çalışma alanı açılır. Çıkış yaptığında misafir kayıtların geri gelir.

## Bir çalışma günü

**1. Sıradaki konuyu seç.** Çalışma Planı’nda alanını seçtiğinde TYT derslerinin tamamı kalır, AYT listesi alanına göre değişir. Konuları geçmiş sınavlarda görülme sıklığına, toplam soru sayısına veya kişisel önerilere göre sırala.

**2. Kaldığın yeri yaz.** Örneğin trigonometride birim çemberi bitirdin. Konu adına dokun, **Yarı** seçeneğini işaretle ve “Yarın toplam ve fark formüllerinden başla” notunu ekle. Sonraki oturumda **Devam edenler** filtresiyle doğrudan bu konuya dön.

**3. Öğrendiğini pekiştir.** Tamamladığın konu aktif listeden çıkar. Uygulama, öğrenme tarihinden sonraki 1, 3, 7, 14 ve 30. günlerde konuyu tekrar listesine alır. Geri yüklediğinde önceki ilerleme seviyen korunur.

<div align="center">
  <img src="docs/images/mobil.png" alt="Koyu temada mobil çalışma paneli" width="36%">
  &nbsp;&nbsp;
  <img src="docs/images/ilerleme.png" alt="Konuya ait yıllık soru grafiği, ilerleme seçenekleri ve not alanı" width="36%">
</div>

## Günlük plan ve konu anlatımları

**Günlük Plan** bölümünde tarih seç ve “20 paragraf sorusu çöz” gibi bir görev ekle. Kutuyu işaretleyerek görevi tamamlayabilir veya yeniden açabilirsin. Günlük görevler konu yüzdesini değiştirmez.

**Çalışma Planı → Konu adı → Konu anlatımı ve videolar** yoluyla hızlı özete, örnekli açıklamaya ve ders videosuna ulaş. Bazı başlıklarda [OGM Materyal ders notları](https://ogmmateryal.eba.gov.tr/konu-ozetleri) da bulunur. **Video ekle** ile kişisel listene bir YouTube bağlantısı kaydedebilirsin. Oynatıcı videoyu seçtiğinde yüklenir. İzleme konumu düzenli aralıklarla ve duraklattığında kaydedilir.

## İlerleme nasıl hesaplanır?

| Başlamadım | Yarıdan az | Yarı | Yarıdan fazla | Tamamlandı |
| :---: | :---: | :---: | :---: | :---: |
| %0 | %25 | %50 | %75 | %100 |

Ders ve sınav yüzdeleri her konunun ilerlemesini hesaba katar. Örneğin dört konudan birini bitirip ikisini yarıladığında ders ilerlemen **%50** olur. Günlük tamamlama hedefine ise **1 konu** eklenir.

| Alan | AYT çalışma planı |
| --- | --- |
| Sayısal | Matematik, Geometri, Fizik, Kimya, Biyoloji |
| Eşit Ağırlık | Matematik, Geometri, Edebiyat, Tarih, Coğrafya |
| Sözel | Edebiyat, Tarih, Coğrafya, Felsefe Grubu, Din Kültürü |
| Dil | Yalnızca TYT gösterilir. YDT kapsam dışıdır. |

Alanını değiştirdiğinde gizlenen konulardaki ilerlemen ve notların saklanır.

## Çalışma araçları

| Araç | Nasıl kullanılır? |
| --- | --- |
| **Denemeler** | Doğru ve yanlış sayılarını gir, net gelişimini ve hedefine kalan farkı gör. |
| **Yanlış defteri** | Hatanı ilgili konuyla eşleştir. Sık hata yaptığın konular önerilerde öne çıkar. |
| **Pomodoro** | 25 dakikalık odak oturumları ve 5 dakikalık molalarla çalış. |
| **Hedefler** | Günlük ve haftalık konu, soru ve süre hedeflerini belirle. Çalışma serini takvimde izle. |
| **Dışa aktarma** | Konu ilerlemeni CSV, çalışma verilerini JSON olarak indir. |

Türkçe ve İngilizce arayüz, açık ve koyu tema ve telefona kurulabilen PWA desteği bulunur.

## Soru çözümünde yardım al

Sorunu yaz veya bir fotoğraf ekle. Önce **Sadece ipucu** seçeneğini dene. Çözümü gördükten sonra benzer bir soru isteyerek kendini sınayabilirsin.

| Mod | Nasıl çalışır? |
| --- | --- |
| **Cihazda** | Qwen2.5 tarayıcıda çalışır. API anahtarı gerekmez. İlk indirme CPU için yaklaşık 786 MB, WebGPU için 1,79 GB’tır. Fotoğraftaki yazı okunur, şekiller yorumlanmaz. |
| **Bulutta** | Giriş yapmış kullanıcılar için yapılandırılabilir. Soru ve varsa görsel Netlify Edge Function üzerinden Gemini’ye gönderilir. Şekilli sorular ve ikinci çözüm kontrolü desteklenir. Günlük 40 çağrı hakkından çözüm ve kontrol ayrı ayrı düşer. |

> [!NOTE]
> Fotoğraflardan kişisel bilgilerini çıkar. Hesapla giriş yaptığında soru geçmişi eşitlenebilir. Yapay zekânın verdiği sonuçları ve formülleri kontrol et.

## Sınav verisini nasıl okumalı?

2018–2026 arasında **AYT Trigonometri** için kayıtlı toplam 39 soru var. Dokuz yılın dokuzunda da en az bir soru görüldüğü için geçmişteki görülme sıklığı %100. Bu oran gelecek sınav için garanti vermez.

[Konu veri seti](src/topics.json) yalnızca bu dönemde en az bir soru kaydedilen başlıkları içerir. Konu dağılımları yayıncı tablolarından derlenmiştir. ÖSYM’nin soru bazında doğruladığı bir sınıflandırma değildir. [Kaynakları ve hesaplama yöntemini incele →](docs/gelistirme.md#veri-kapsamı)

## Açık kaynak sürümü

Bu depodaki değişiklikler GitHub Actions ile test edilir. Canlı uygulamanın dağıtımı ayrı yönetilir. Buraya gönderilen bir katkı testlerden geçse bile canlı siteye otomatik olarak çıkmaz.

## Hızlı başlangıç

Node.js 22.12 veya üzeri ve npm ile çalıştırabilirsin.

```bash
git clone https://github.com/regexbaba/YKSTrackerOpen.git
cd YKSTrackerOpen
npm ci
npm run dev
```

Terminalde görünen yerel adresi aç. **Misafir modu** ek ayar gerektirmez. Veriler aynı tarayıcı profilinde kalır ve daha sonra açılan hesaba otomatik aktarılmaz.

Cihazlar arası eşitleme için [Supabase kurulumunu](docs/gelistirme.md#yerel-kurulum) tamamla. Netlify yapılandırması [netlify.toml](netlify.toml) dosyasında hazırdır.

| Komut | İşlev |
| --- | --- |
| `npm test` | Veri setini, ders bağlantılarını, yönetici davetini ve yapay zekâ işlevlerini sınar. |
| `npm run build` | TypeScript kontrolünü çalıştırır ve üretim dosyalarını `dist/` dizinine yazar. |
| `npm run preview` | Üretim sürümünü yerelde açar. |
| `npm run test:ui` | Derlemeden sonra Chrome’da masaüstü ve mobil akışları sınar. |

[**Geliştirme rehberi**](docs/gelistirme.md) · [Veritabanı şeması](supabase/schema.sql) · [Ortam değişkenleri](.env.example)


## Katkıda bulun

[Katkı rehberi](CONTRIBUTING.md) · [Hata bildir](https://github.com/regexbaba/YKSTrackerOpen/issues/new) · [Özel güvenlik bildirimi](SECURITY.md)


Bir konu dağılımını düzeltirken sınav yılını, dersi ve kaynağı ekle. Arayüz değişikliklerinde mobil ve masaüstü görünümünü kontrol et. Pull request açmadan önce `npm test` ve `npm run build` çalıştır.

**Kendi kurulumun için** [.env.example](.env.example) dosyasını `.env.local` olarak kopyala. Yalnızca kendi Supabase proje adresini ve yayımlanabilir anahtarını gir. Bulut çözümü için `GEMINI_API_KEY` değerini Netlify’da sunucu tarafında tanımla. Gizli anahtarlara `VITE_` öneki verme. Hata raporlarına gerçek oturum bilgileri veya öğrenci verileri ekleme.

## Lisans

Uygulama kodu [ISC](LICENSE) lisansıyla sunulur. [DM Sans](public/fonts/dm-sans-LICENSE.txt) ve [Sora](public/fonts/sora-LICENSE.txt) kendi lisanslarına tabidir. Bağlantılı YouTube videoları ve MEB belgeleri ilgili hak sahiplerine aittir. Sınav verilerinin kaynakları [geliştirme rehberinde](docs/gelistirme.md#veri-kapsamı) listelenir.
