# NövbəAz — onlayn növbə sistemi (frontend)

Gözəllik salonu, bərbərxana, klinika kimi xidmət müəssisələri üçün onlayn növbə sistemi: müştəri xidməti, mütəxəssisi
və boş saatı seçib növbə alır, admin isə növbələri, iş saatlarını, xidmətləri və ustaları idarə edir.

Bu layihə **"Onion Architecture ilə C# (ASP.NET Core)"** kursu üçün hazırlanmış frontend-dir: əvvəlcə hazır məhsulu görürük,
sonra backend-i bu frontend-ə uyğun addım-addım yazırıq. Backend olmadan da tam işləyir (mock rejim).

## Mündəricat

- [Texnologiyalar](#texnologiyalar)
- [Quraşdırma və işə salma](#quraşdırma-və-işə-salma)
- [İstifadə qaydası](#istifadə-qaydası)
- [Mock rejim və real API](#mock-rejim-və-real-api)
- [Backend-i qoşmaq](#backend-i-qoşmaq)
- [Qovluq quruluşu](#qovluq-quruluşu)
- [Təhlükəsizlik](#təhlükəsizlik)
- [Testlər](#testlər)
- [Lisenziya](#lisenziya)

## Texnologiyalar

Vite 7 · React 19 · TypeScript (strict) · Redux Toolkit 2 + RTK Query · React Router 7 · Tailwind CSS 4 ·
react-hook-form + zod 4 · Vitest.

| Paket | Versiya | Lisenziya |
|---|---|---|
| react, react-dom | 19.1.0 | MIT |
| @reduxjs/toolkit / react-redux | 2.8.2 / 9.2.0 | MIT |
| react-router | 7.7.0 | MIT |
| react-hook-form / @hookform/resolvers | 7.60.0 / 5.1.1 | MIT |
| zod | 4.0.5 | MIT |
| tailwindcss / @tailwindcss/vite | 4.1.11 | MIT |
| vite / @vitejs/plugin-react | 7.0.4 / 4.7.0 | MIT |
| typescript | 5.8.3 | Apache-2.0 |
| vitest | 3.2.4 | MIT |

## Quraşdırma və işə salma

Lazımdır: **Node.js 20.19+** (və ya 22.12+) və npm.

```powershell
git clone https://github.com/musaliimurat/novbeaz-frontend.git
cd novbeaz-frontend
npm install
Copy-Item env.example .env.local      # macOS/Linux: cp env.example .env.local
npm run dev
```

Brauzerdə açın: **http://localhost:5173**

| Əmr | Nə edir |
|---|---|
| `npm run dev` | Development serveri (dəyişikliklər dərhal görünür) |
| `npm test` | Unit testlər |
| `npm run typecheck` | TypeScript yoxlaması |
| `npm run build` | Production build (`dist/` qovluğu) |
| `npm run preview` | Build-i lokal yoxlamaq |

## İstifadə qaydası

### Demo hesablar (yalnız mock rejim)

| Rol | E-poçt | Şifrə |
|---|---|---|
| Admin | `admin@novbeaz.az` | `Admin123!` |
| Müştəri | `leyla@example.com` | `Musteri123!` |
| Müştəri | `orxan@example.com` | `Musteri123!` |

Bunlar saxta (demo) hesablardır, real sistemdə yoxdur.

### Müştəri kimi

1. **Xidmət seçin.** "Xidmətlər" səhifəsində kateqoriya düymələri ilə süzgəcdən keçirin (Saç, Dırnaq, Üz baxımı, Masaj),
   xidmət kartına basın.
2. **Mütəxəssis seçin.** Xidmət səhifəsində ustalar görünür — istədiyinizin yanında **"Növbə al"** basın.
   Daxil olmamısınızsa, sistem giriş səhifəsinə aparır, girişdən sonra geri qaytarır.
3. **Tarix və saat seçin.** Növbəti 14 gündən birini, sonra boş saatlardan birini seçin. Yalnız həqiqətən boş olan
   saatlar göstərilir: usta işləmirsə və ya həmin vaxt tutulubsa, o saat siyahıda olmur.
4. **Təsdiqləyin.** Sağdakı (telefonda aşağıdakı) xülasəni yoxlayıb **"Növbəni təsdiqlə"** basın.
5. **Növbələrim.** Yuxarı menyuda "Növbələrim" — "Gələcək" və "Keçmiş" növbələr.
   - **Ləğv etmək:** yalnız növbəyə **2 saatdan çox** qalıbsa mümkündür. 2 saatdan az qalıbsa, düymə bağlı olur və
     səbəbi yazılır.
6. **Qeydiyyat.** Yeni hesab üçün "Qeydiyyat": ad, e-poçt, telefon (`+994XXXXXXXXX`), şifrə (ən azı 8 simvol, hərf və rəqəm).

### Admin kimi

`admin@novbeaz.az` ilə daxil olun və yuxarı menyuda **"İdarə paneli"**ni açın. 4 bölmə var:

| Bölmə | Nə etmək olar |
|---|---|
| **Bugünkü növbələr** | Bu günün növbələri ustalara görə qruplaşdırılıb, yuxarıda statistika. Başlamış növbəni **"Tamamlandı"** və ya **"Gəlmədi"** kimi qeyd edin (hələ başlamayan növbədə düymələr bağlıdır). |
| **İş saatları** | Ustanı seçin, həftənin hər günü üçün "İş günü" işarəsini və başlama/bitmə vaxtını dəyişib **"Yadda saxla"** basın. Boş saatlar dərhal yenilənir. |
| **Xidmətlər** | Kateqoriya əlavə etmək və adını dəyişmək; xidmət əlavə etmək və redaktə etmək (ad, kateqoriya, təsvir, müddət, qiymət). Xidməti gizlətmək üçün **"Aktiv"** işarəsini götürün. |
| **Ustalar** | Usta əlavə etmək və redaktə etmək (ad, vəzifə, haqqında, göstərdiyi xidmətlər), aktiv/deaktiv etmək. Yeni ustaya avtomatik B.e.–Cümə 09:00–18:00 iş saatı verilir. |

Admin qaydaları:
- Heç nə silinmir, yalnız **deaktiv** edilir — köhnə növbələr pozulmur. Deaktiv xidmət və usta müştərilərə görünmür.
- Gələcək növbəsi olan xidməti və ya ustanı deaktiv etmək olmur.
- Eyni adlı iki xidmət və ya kateqoriya ola bilməz.
- Xidmətin müddəti 15 dəqiqəyə bölünməlidir (15, 30, 45 …), qiymətdə ən çox 2 onluq rəqəm ola bilər.

### Bilmək faydalıdır

- Bütün vaxtlar **Bakı vaxtı** ilə göstərilir; server isə UTC ilə işləyir.
- Mock rejimdə edilən dəyişikliklər brauzer yaddaşındadır: səhifəni tam yeniləsəniz (F5), demo məlumatlar ilkin
  vəziyyətə qayıdır. Sayt daxilində keçidlərlə gəzəndə dəyişikliklər qalır. Girişiniz isə yeniləmədən sonra da qalır.
- Demo növbələr "indi"yə nisbətən yaradılır, ona görə həmişə həm keçmiş, həm yaxın (ləğvi bağlı), həm də uzaq
  (ləğv mümkün) növbə görünür.
- Başlıqda **"Demo"** nişanı görünürsə, mock rejimdəsiniz.

## Mock rejim və real API

Rejim `.env.local` faylında seçilir (nümunə: `env.example`):

| Dəyişən | Mock (backend yoxdur) | Real backend |
|---|---|---|
| `VITE_USE_MOCK` | `true` | `false` |
| `VITE_API_BASE_URL` | istifadə olunmur | development-də `/api` (Vite proxy → `https://localhost:7001`), production-da tam ünvan |

- **Mock rejim:** sorğular `src/mocks/mockBaseQuery.ts`-ə gedir, məlumat `src/mocks/data/*.json`-dandır. 0,25–0,7 san.
  gecikmə simulyasiya olunur və bütün biznes qaydaları işləyir (vaxtların üst-üstə düşməməsi, 2 saat qaydası, rollar,
  401/403/404/409 cavabları).
- **Real API:** `VITE_USE_MOCK=false` yazıb `npm run dev`-i yenidən başladın. Başqa kod dəyişikliyi lazım deyil;
  real build-də mock kodu bundle-a düşmür. Backend ünvanı fərqlidirsə, `vite.config.ts`-də proxy `target`-i dəyişin.

## Backend-i qoşmaq

1. Bütün endpointlər, JSON nümunələri, status kodları, rollar və qaydalar: [`docs/api-contract.md`](docs/api-contract.md).
2. Refresh token `HttpOnly; Secure; SameSite=Strict` cookie-də, access token JSON cavabında qayıdır.
3. Xəta cavabları `ProblemDetails` formatında, `code` sahəsi ilə (məs. `SLOT_UNAVAILABLE`).
4. CORS (proxy-siz istifadədə): frontend ünvanını `WithOrigins(...)` və `AllowCredentials()` ilə icazə verin.

## Qovluq quruluşu

```
src/
  app/            store, router, layout, providers
  shared/
    api/          baseApi (RTK Query), baseQueryWithReauth (mutex ilə token yeniləmə), xəta mesajları
    config/       env dəyişənləri
    lib/          tarix/vaxt (UTC -> Asia/Baku), format, mutex, useNow
    session/      session slice (access token yalnız yaddaşda)
    types/        API tipləri (docs/api-contract.md ilə eyni)
    ui/           UI kit: Button, Input, Select, Textarea, Checkbox, Card, Badge, ChoiceChip, Modal, Spinner,
                  Skeleton, EmptyState, ErrorState, FormAlert, AsyncContent, PageHeader, Toaster
  features/
    auth/         giriş/qeydiyyat formaları, zod sxemləri, route guard-lar, sessiyanın bərpası
    services/     kateqoriyalar, xidmətlər, mütəxəssislər
    booking/      boş vaxtlar və növbə yaratmaq
    appointments/ mənim növbələrim, ləğv qaydası (2 saat)
    admin/        bugünkü növbələr, iş saatları, xidmət/kateqoriya/usta idarəetməsi
  pages/          route səhifələri (lazy yüklənir)
  mocks/          saxta backend: data/*.json, mockBaseQuery, slotEngine
docs/api-contract.md
```

Asılılıq istiqaməti: `shared` ← `features` ← `pages` ← `app`. Redux-da yalnız client state (sessiya, bildirişlər),
server məlumatı isə RTK Query cache-dədir (tag-larla invalidation).

## Təhlükəsizlik

- Access token yalnız yaddaşdadır (`localStorage`-da yox); səhifə yenilənəndə `/auth/refresh` ilə bərpa olunur.
- 401 gələndə `baseQueryWithReauth` bir dəfə refresh edir (paralel sorğular üçün mutex), alınmasa çıxış edir.
- Rollara görə route guard-lar, açıq yönləndirməyə (open redirect) qarşı yoxlama.
- Bütün formalar zod ilə yoxlanılır; `dangerouslySetInnerHTML` yoxdur; kodda gizli açar yoxdur.
- Frontend yoxlamaları istifadəçi rahatlığı üçündür — əsas qaydaları həmişə backend tətbiq etməlidir.

## Testlər

`npm test` — slot alqoritmi (üst-üstə düşməmə), 2 saat ləğv qaydası, Bakı vaxtı çevirmələri, təhlükəsiz yönləndirmə,
admin kataloq qaydaları (mock backend) və zod sxemləri ilə backend qaydalarının uyğunluğu.

## Lisenziya

[MIT](LICENSE) — kodu sərbəst istifadə edə, dəyişə və paylaşa bilərsiniz; yalnız lisenziya mətnini saxlayın.
