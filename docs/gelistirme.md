# YKSTracker geliştirme rehberi

[← Proje tanıtımı](../README.md)

Proje React, Vite, TypeScript ve Tailwind CSS kullanır. Yerel geliştirme için Node.js 22.12+ ve npm gerekir.

## Konu ilerlemesi ve alan seçimi

Çalışma Planı ekranında alan seçebilir, konu adına dokunarak ilerleme ve notu birlikte kaydedebilirsiniz. Yarıdan az %25, Yarı %50, Yarıdan fazla %75 olarak hesaplanır. Bu aşamalar ders ve sınav yüzdelerine dahildir. Tamamlanan konu sayısı ve günlük konu hedefi yalnızca %100 olunca artar. Tamamlananlar ekranında geri yüklenen konu önceki kısmi seviyesine döner. Önceki sürümden gelen kayıtlar için veritabanı değişikliği gerekmez.

TYT tüm alanlarda ortaktır. AYT için Sayısal matematik, geometri ve fen derslerini, Eşit Ağırlık matematik, geometri, edebiyat, tarih ve coğrafyayı, Sözel edebiyat ve sosyal derslerini gösterir. Dil seçimi bu TYT ve AYT kataloğunda yalnız TYT gösterir. Alan değişikliği gizli konuların kayıtlarını silmez.

DM Sans 400, 500 ve 600 ağırlıkları Latin ve Latin Extended alt kümeleriyle önceden yüklenir. Sora 400 etiketler için kullanılır. WOFF2 dosyaları ve lisanslar public/fonts içindedir.

## Yerel kurulum

1. `npm ci` ve `npm run dev` çalıştırın. Misafir verisi tarayıcıdaki localStorage içinde kalır. Aynı tarayıcı profilini kullanan herkes bu veriye erişebilir. Misafir kaydı hesaba aktarılmaz.
2. Hesap kullanmak için Supabase projesinde SQL Editor ile [schema.sql](../supabase/schema.sql) dosyasını çalıştırın. RLS her kullanıcıyı kendi satırına sınırlar. İçerik kataloğu uygulamayla gelir. Tamamlama tarihleri, tekrar adımları, denemeler, notlar, yanlışlar, hedefler ve son 50 çözüm kullanıcı başına JSONB içinde saklanır.
3. `.env.example` dosyasını `.env.local` olarak kopyalayın. VITE_SUPABASE_URL ve VITE_SUPABASE_PUBLISHABLE_KEY için proje URL'sini ve tarayıcıya açık publishable veya anon anahtarını kullanın. Service role veya secret anahtarını asla koymayın. Sunucuyu yeniden başlatın.
4. Supabase Authentication ayarlarında e-posta girişini etkinleştirin. Site URL alanına yayın adresini, Redirect URLs listesine ana sayfa adresini ve geliştirme adresini ekleyin. Google için Google Cloud OAuth web istemcisi oluşturun, Supabase Google sağlayıcı sayfasındaki callback adresini izin verilen URI olarak girin, istemci bilgilerini yalnızca Supabase sağlayıcı ayarlarına kaydedin.
5. Profil fotoğrafı ve kullanıcı adı Ayarlar > Profil bölümündedir; e-posta ve Google hesaplarında çalışır. Kullanıcı adı ve fotoğraf adresi Supabase Auth kullanıcı verisinde (`username`, `avatar`) tutulur. Fotoğraf tarayıcıda 256×256 boyutuna kırpılıp `avatars` deposuna `<kullanıcı-id>/avatar` olarak yüklenir. Depo ve izinleri [schema.sql](../supabase/schema.sql) oluşturur; her kullanıcı yalnızca kendi dosyasını yazabilir. Google ile girenlerde özel fotoğraf yoksa Google fotoğrafı gösterilir.
6. İki hesapla oturum açıp birbirlerinin verilerini göremediklerini ve sayfa yenilendiğinde ilerlemenin korunduğunu kontrol edin. Eşzamanlı sekmeler farklı değişiklik yaparsa eski sürüm yazılmaz. Çakışmada JSON yedeğini indirip yenileyin. Veriler oturum açıldığında ve yenilemede yüklenir. Dil ve tema cihazda saklanır. Varsayılan tema koyudur.

## Netlify

Kök dizini Netlify'a bağlayın. Aynı iki VITE değişkenini build ortamına ekleyip yeniden derleyin. [netlify.toml](../netlify.toml) komutu `npm run build`, yayın dizinini `dist` olarak ayarlar. Statik SPA, SSR yok. Netlify HTTPS üzerinde PWA kurulabilir. Uygulama kabuğu önbelleğe alınır. Model, OCR ve hesap işlemleri için ağ gerekebilir.

- `npm test` veri bütünlüğünü kontrol eder.
- `npm run build` TypeScript kontrolü, üretim paketi ve servis çalışanını üretir.
- `node tests/browser.cjs` derleme sonrası yerel Chrome ile boş bir portta geçici önizlemeyi test eder. İsteğe bağlı `--cpu` ilk çalıştırmada yaklaşık 786 MB model indirir.
- `npm run preview` üretim sürümünü yerelde açar.

[netlify.toml](../netlify.toml) güvenlik başlıklarını (CSP, HSTS, X-Frame-Options vb.) ve önbellek kurallarını da tanımlar. Yeni bir dış alan adına (CDN, API) istek eklerseniz CSP içindeki `connect-src` veya `script-src` listesine ekleyin; `tests/profile.cjs` CSP ihlallerini yakalar.

## Veri kapsamı

[JSON](../src/topics.json) içinde counts dizisi 2018'den 2026'ya kronolojiktir. Yalnızca pozitif toplamlı başlıklar bulunur. [MEB kazanımları](https://ttkb.meb.gov.tr/meb_iys_dosyalar/2025_11/26164023_2026_yks.pdf) ve [ÖSYM kitapçıkları](https://www.osym.gov.tr/2026-yuksekogretim-kurumlari-sinavi-2026yks-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi) resmî referanstır. Sayılar aşağıdaki yayıncı tablolarından alınmıştır. Her soru için bağımsız bir resmî eşleştirme yapılmamıştır. Yayıncılar benzer başlıkları farklı gruplandırabilir. Bir yılda daha geniş bir kavram altında verilen konu ayrı satırda sıfır görünebilir. TYT Kimya için 2025 sınıflandırmasına uymak üzere atom yapısı ve periyodik tablo tüm yıllarda birleştirildi. AYT tarih ve coğrafyada 1 ve 2 testleri birleşiktir. Alan seçimi ders filtresidir. Din muafiyeti alternatifleri ve YDT dahil değildir.

- Ana kaynak [Derece Rehberim TYT](https://www.derecerehberim.com/tyt-konulari) ve [AYT](https://www.derecerehberim.com/ayt-konulari).
- Yıllık toplam farklılıklarında iki sınavın coğrafyası, AYT Edebiyat 2018–2025 ve AYT Din 2021 için [Rehberim Sensin TYT](https://www.rehberimsensin.com/tyt-konulari-ve-soru-dagilimlari) ve [AYT](https://www.rehberimsensin.com/ayt-konulari-ve-soru-dagilimlari), TYT Kimya 2025 için [YKS360](https://yks360.com.tr/cikmis-sorular-konu-dagilimi/tyt/kimya/) kullanılır.
- [MEB OGM Çıkmış Sorular TYT 2018–2026](https://ogmmateryal.eba.gov.tr/ogm-test/book/6aba4cb35748c605dd7ff053) kitabı (MEBİ video çözümlü) sayılara **eklenmez**: veri setindeki ÖSYM sorularının aynısıdır ve eklemek her soruyu iki kez saydırır. Yalnızca doğrulama ve çalışma bağlantısı olarak kullanılır. Kitaptaki yıl etiketleriyle karşılaştırmada Türkçe her yıl 40/40, Matematik+Geometri 360/360 eşleşir; diğer derslerde ±1–3 fark sayfa paylaşımından ve iptal sorulardan kaynaklanır. Kitapta Din Kültürü yoktur; yıldızlı (*) sorular "Din Kültürü yerine" alternatif felsefe sorularıdır ve veri setine alınmaz. TYT konu detayında (Din Kültürü hariç) kitaba bağlantı gösterilir.
- Python 3 ve beautifulsoup4 ile `python import-data.py` tabloları indirip anlık görüntüyü yeniden üretir. Yerel .tmp önbelleğini kullanır. Kaynaklar değişirse önce tablo başlıklarını ve toplamları doğrulayın. Konu adları kayıt anahtarının parçası olduğundan yeniden adlandırma veri geçişi gerektirir.
- Görülme sıklığı, soru çıkan yıl sayısının dokuza oranıdır. %75 ve üstü yüksek, %40 ve üstü orta, altı düşük önceliklidir. Öneri puanı yıllık ortalama ile yüzde değerinin çarpımına kayıtlı yanlış başına 100 ekler. Yakın yıl seçeneği ortalamada 1–9 ağırlıklarını kullanır. Tekrar günleri öğrenme tarihinden itibaren 1, 3, 7, 14 ve 30'dur.
- Sayaç [19 Haziran 2027 TYT](https://www.osym.gov.tr/yks-19-20-haziran-2027de-yapilacak) için Türkiye saatiyle 10.15 varsayar. Yeni dönemde tarih ve soru dizilerini güncelleyin.

## Cihazdaki öğretmen

Transformers.js ile ayrı bir Web Worker içinde Qwen2.5 Instruct çalışır. [WebGPU sürümü](https://huggingface.co/onnx-community/Qwen2.5-1.5B-Instruct/tree/main/onnx) yaklaşık 1,79 GB, [CPU sürümü](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct/tree/main/onnx) 786 MB model indirir. Ek dosyalar ve boş RAM gerekir. Model dosyaları Hugging Face üzerinden, OCR bileşenleri CDN üzerinden gelir. Fotoğraf Tesseract.js ile cihazda metne çevrilir. Şekilleri yorumlamaz. Metni kontrol edin. Modelin yanıtları hatalı olabilir. Oturum açıldığında soru ve yanıt metinleri Supabase ile senkronize edilir. Fotoğraf kaydedilmez. Sesli okuma işletim sisteminde bulunan seslere bağlıdır.


### Bulut modu (Gemini, şekilleri görür)

Giriş yapan kullanıcılar için varsayılan motor buluttur. Fotoğraf tarayıcıda en fazla 1600 piksele küçültülüp [netlify/edge-functions/tutor.ts](../netlify/edge-functions/tutor.ts) üzerinden Gemini'ye gönderilir. API anahtarı yalnızca Netlify'da durur, tarayıcıya hiç gelmez.

- **Ortam değişkenleri (Netlify):** `GEMINI_API_KEY` zorunlu. İsteğe bağlı: `GEMINI_MODEL` (varsayılan `gemini-3.8-flash`), `GEMINI_FALLBACK_MODEL` (varsayılan `gemini-3.6-flash`; ilk modelin kotası dolunca kullanılır), `GEMINI_CHECK_MODEL` (varsayılan `gemini-3.1-flash-lite`; ikinci kontrol). Fonksiyon ayrıca `VITE_SUPABASE_URL` ve `VITE_SUPABASE_PUBLISHABLE_KEY` değerlerini okur.
- **Güvenlik:** Her istek kullanıcının Supabase oturum anahtarıyla gelir. Fonksiyon `use_ai_quota()` RPC'sini bu anahtarla çağırır; bu çağrı hem oturumu doğrular hem sayacı artırır. Kişi başı günde 40 çağrı vardır (20 soru × çözüm + kontrol). Limit SQL fonksiyonunun içinde sabittir, kullanıcı değiştiremez.
- **İkinci kontrol:** Adım adım çözüm, Daha basit anlat ve Başka yöntemle çöz işlemlerinden sonra ayrı ve daha hafif bir model soruyu bağımsız çözüp sonucu karşılaştırır. Farklı sonuç bulursa uyarı gösterilir. Cihaz modunda adım adım çözümden sonra aynı model kısa bir kontrol turu yapar.
- **Yedek:** Anahtar yoksa, günlük hak bittiyse, Gemini kotası dolduysa ya da internet yoksa cihazdaki Qwen modeline geçilir (WebGPU yoksa CPU). Bu durumda fotoğraftaki yazı OCR ile okunur.
- **Maliyet:** Gemini ücretsiz katmanında faturalandırma açılmadığı sürece ücret çıkmaz; kota dolunca istekler hata verir. Edge Function Netlify'da istek sayısına göre ücretlendirilir (10.000 istek = 2 kredi). Ücretsiz katmanda Google gönderilen verileri ürün geliştirmede kullanabilir; arayüz bunu kullanıcıya söyler.
- **Testler:** `node --test tests/tutor-edge.mjs` (sunucu fonksiyonu) ve `node tests/tutor.cjs` (arayüz, hesap testiyle aynı derleme).

Model tarayıcı önbelleğine sığmazsa sonraki açılışta tekrar indirilebilir. Hesaplar için kaynak koddan ortam değişkenleriyle yeniden derleyin.


## Hesap testi

Canlı hizmet kullanmadan hesap akışını test etmek için PowerShell'de ayrı bir oturumda aşağıdaki komutları çalıştırın. Test oturumunun Vite ayarlarını yayın derlemesine taşımayın.

```powershell
$env:VITE_SUPABASE_URL="https://study-test.supabase.co"
$env:VITE_SUPABASE_PUBLISHABLE_KEY="test-only"
node node_modules/vite/bin/vite.js build --outDir test-results/auth
node tests/account.cjs
node tests/profile.cjs
node tests/tutor.cjs
```

Bu test tarayıcı isteklerini yerelde karşılar. Gerçek RLS ve OAuth yapılandırmasını doğrulamaz.

## Yönetici paneli

Şemayı uyguladıktan sonra yalnızca Supabase yönetim ekranından özel bir davet oluşturun. Bunun için dashboard_invites tablosunun email alanına hedef Google adresini küçük harflerle kaydedin. Adresi kaynak koduna veya Vite ortamına eklemeyin. Eşleşen doğrulanmış Google kimliğiyle ilk panel kontrolünde davet tüketilir ve yetki dashboard_admins tablosunda kullanıcı kimliğine bağlanır. Yetkiyi kaldırmak için ilgili kullanıcı satırını ve varsa bekleyen daveti kaldırın.

Ayarlar içindeki panel yalnızca toplam hesap sayısını, çalışma kaydı sayısını ve İstanbul gününe göre yapay zekâ istek sayısını gösterir. Günlük görevler, video listeleri ve izleme konumları mevcut study kaydında tutulur.
