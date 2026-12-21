# Portfolio Frontend

El çizimi detaylar ve animasyonlarla hazırlanmış kişisel portföy sitesi ve yönetim paneli. Framework kullanmadan, HTML, Tailwind CSS ve modüler JavaScript ile yazıldı. İçeriğini [Portfolio_Api](https://github.com/Lawhoer/Portfolio_Api) üzerinden alır.

**[Canlı demo](https://lawhoer.github.io/Portfolio_Frontend/)** (API gerektirmez, içerikler doğrudan sayfada tutulur)

![Portföy sitesinin giriş bölümü](screenshots/site-home.png)

## Özellikler

**Portföy sitesi**

- Kaydırdıkça ilerleyen kariyer zaman çizelgesi
- Projelerin arkasında beliren karalama animasyonu ve 3D eğim efekti
- Bulanık geçişli proje görsel slider'ı
- Müzik oynatıcı ve kar efekti
- İletişim formu
- Sayfa görüntüleme, tıklama ve form gönderimi takibi
- API olmadan çalışan statik demo modu

**Yönetim paneli**

- JWT ile oturum açma, süresi dolan oturumda otomatik çıkış
- Ziyaret grafiği, popüler projeler ve sosyal medya tıklamaları
- Proje, kariyer, profil ve istatistik yönetimi
- Görsel yükleme, projeleri taslak veya yayında tutma
- Gelen mesajlar
- Etkileşim kayıtlarını filtreleme ve temizleme

## Ekran görüntüleri

Yönetim paneli görüntülerindeki içerikler örnek veridir.

| Kariyer | Projeler |
| --- | --- |
| ![Kariyer zaman çizelgesi](screenshots/site-career.png) | ![Seçili projeler](screenshots/site-projects.png) |

![İletişim bölümü](screenshots/site-contact.png)

Tasarım masaüstü için hazırlandı; telefonda da masaüstü düzeni açılır.

**Yönetim paneli**

![Yönetim paneli ana ekranı](screenshots/admin-dashboard.png)

| Projeler | Etkileşim kayıtları |
| --- | --- |
| ![Proje yönetimi](screenshots/admin-projects.png) | ![Etkileşim kayıtları](screenshots/admin-events.png) |

## Teknolojiler

- HTML, CSS, JavaScript
- [Tailwind CSS](https://tailwindcss.com/) (CDN)
- Google Fonts ve Material Symbols

## Proje yapısı

```
├── personal/          # Portföy sitesi
│   ├── index.html
│   └── assets/        # Stil, script, görsel, svg ve ses dosyaları
└── admin/             # Yönetim paneli
    ├── *.html
    └── assets/js/
        ├── core/      # API istemcisi ve ortak arayüz
        ├── auth/      # Oturum işlemleri
        └── pages/     # Sayfa script'leri
```

## Çalıştırma

Yalnızca siteyi görmek için API kurmana gerek yok. Klasörü bir yerel sunucuyla (`npx serve .`) açıp `/personal/?demo` adresine git. Demo verileri `personal/assets/js/demo.js` içindedir.

API ve yönetim paneliyle birlikte çalıştırmak için:

1. [Portfolio_Api](https://github.com/Lawhoer/Portfolio_Api) projesini kurup çalıştır.

2. Şu dosyalardaki API adresini (`http://localhost:46473`) kendi adresinle değiştir. API `dotnet run` ile açıldığında adres `http://localhost:5241` olur.

   - `personal/assets/js/api.js`
   - `personal/assets/js/tracker.js`
   - `admin/assets/js/core/api.js`
   - `admin/assets/js/pages/about.js`

3. Profil numarası kodda `67` olarak tanımlıdır. Kendi profilinin numarasını `personal/assets/js/app.js` ve `admin/assets/js/core/api.js` içinde ayarla.

4. Proje klasörünü bir yerel sunucuyla aç:

   ```bash
   npx serve .
   ```

   Site `/personal/`, yönetim paneli `/admin/login.html` adresindedir.

   Panel giriş gerektirir. İlk yöneticiyi API'de `POST /api/Admins/register` ile oluştur.

## Geliştiren

[Eren Akıncı](https://github.com/Lawhoer)
