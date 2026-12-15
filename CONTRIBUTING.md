# YKSTracker’a katkıda bulun

Bir konu eşleştirmesini düzeltmek, mobil görünümü iyileştirmek veya bir test eklemek için katkıda bulunabilirsin.

1. Depoyu çatalla ve değişikliğin için bir dal aç.
2. Node.js 22.12+ ile `npm ci` ve `npm run dev` çalıştır. Misafir modu anahtar gerektirmez.
3. Değişikliğini küçük tut. Davranışı değiştirdiğinde bunu sınayan bir test ekle.
4. `npm test`, `npm run build` ve Chrome yüklüyse `npm run test:ui` çalıştır. Hesap akışları için [sahte verilerle test rehberine](docs/gelistirme.md#hesap-testi) bak.
5. Pull request açıklamasında değişikliğin nedenini ve denediğin senaryoları belirt. Arayüz için kişisel bilgi içermeyen bir ekran görüntüsü ekleyebilirsin.

## İçerik değişiklikleri

- [Soru dağılımı](src/topics.json) için sınavı, yılı, dersi ve doğrulanabilir kaynağı belirt. Hiç soru görülmeyen konuları ekleme.
- [Anlatımlarda](src/lessons.json) özgün Türkçe metin kullan. Videoları sahibinin kanalından bağla ve gömülü oynatmayı dene. PDF ve videoları depoya yükleme.
- Arayüz değiştiğinde Türkçe ve İngilizceyi, açık ve koyu temayı kontrol et.

Gizli bilgileri ve güvenlik bildirimlerini herkese açık kayıtlara koyma. [Güvenlik bildirimleri](SECURITY.md) için ayrı kanalı kullan.
