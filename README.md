# Aritman Su Arıtma Sistemleri

Kurumsal site, ürün kataloğu, online servis randevusu ve Türkçe yönetim paneli. Next.js ve Payload CMS aynı SQLite dosyasını kullanır.

## Yerel kurulum

Node.js 22.23.5 ve pnpm 10 ile doğrulandı.

```bash
pnpm install --frozen-lockfile
cp .env.example .env
openssl rand -hex 32
```

Üretilen anahtarı `PAYLOAD_SECRET` alanına yazın. İlk yönetici için `SEED_ADMIN_EMAIL` ve en az 12 karakterli `SEED_ADMIN_PASSWORD` değerlerini belirleyin.

```bash
pnpm seed        # Yerelde örnek içerik, medya ve ilk yönetici
pnpm dev
```

Site [localhost:3000](http://localhost:3000), yönetim paneli [localhost:3000/admin](http://localhost:3000/admin) adresindedir.

## Randevuları yönetme

- Müşteri `/randevu` üzerinden ücretsiz keşif, filtre bakımı veya teknik servis seçer. Tercih ettiği saat ekip telefonla doğrulayana kadar **Onay bekliyor** durumunda tutulur.
- Müşteri `/randevu/sorgula` üzerinden takip kodu ve telefonla durumu kontrol edebilir. Ziyaret başlamadan önce bekleyen veya onaylanan randevuyu iptal edebilir. İptal edilen saat, takvim kuralları uygunsa tekrar açılır.
- Ekip **Müşteri Talepleri → Randevular** ekranından telefonla teyit verir, tarih ve saati düzenler, durum günceller ve ekip notu ekler. Sistem aynı saati tek ziyaret için ayırır. **Teklif & Keşif Talepleri** genel iletişim formundan gelen geri arama isteklerini gösterir.
- **Müşteri Talepleri → Randevu ayarları** ekranında online alımı durdurabilir, hafta içi sunulan saatleri seçebilir ve kapalı tarihleri belirleyebilirsiniz. Varsayılan saatler Türkiye saatiyle 09.00, 11.00, 14.00 ve 16.00. Site, önümüzdeki 30 gün içinde en az 24 saat sonrasına talep alır. Ayar değişiklikleri yeni taleplere uygulanır.
- Takip kodu müşteriye ekranda verilir. Onay ve adres teyidini ekip telefonla yapar.

## Yayına alma

1. Mevcut kurulumda `data/` ve `media/` klasörlerini taşıyın. Uygulama ilk üretim isteğinde gerekli tabloları ekler. Yeni kurulumda klasörleri oluşturun, `.env` dosyasını hazırlayın ve siteyi erişime açmadan ilk yöneticiyi oluşturun.

   ```bash
   mkdir -p data media
   pnpm install --frozen-lockfile
   NODE_ENV=production pnpm seed --admin-only
   ```

2. Linux sunucuda Compose içindeki uygulama kullanıcısına veri ve medya yazma izni verin. Bağlı klasörlerde mevcut dağıtımın dosya sahipliğini kontrol edin.

   ```bash
   sudo chown -R 1001:1001 data media
   docker compose up -d --build
   ```

3. `SITE_URL` değerini yayındaki HTTPS adresine ayarlayın. Canonical etiketleri, paylaşım önizlemeleri ve site haritası bu adresi kullanır. Mevcut Dokploy yayını için adres `https://aritman.dincnet.com`. HTTPS ters vekil sunucusunu yerel 3000 portuna yönlendirin. `/admin` üzerinden iletişim bilgilerini, hizmet bölgesini, çalışma saatlerini, ürünleri ve randevu takvimini doğrulayın. Docker, veritabanı ile yüklenen medyayı bağlı klasörlerde saklar. SQLite dosyasını tek uygulama örneği kullanır.

Docker dışı yerel üretim doğrulaması için `pnpm build && pnpm start` çalıştırın.

## Test ve yedek

```bash
pnpm exec playwright install chromium
pnpm lint
pnpm test
pnpm build
```

Testler geçici SQLite dosyalarıyla çalışır. Tarayıcı test sunucusu 3107 portunu kullanır.

Tutarlı bir dosya yedeği almak için uygulamayı durdurup `data/` ve `media/` klasörlerini birlikte arşivleyin.

```bash
docker compose stop
tar -czf "aritman-yedek-$(date +%F).tar.gz" data/ media/
docker compose up -d
```
