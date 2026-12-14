# Changelog — !NJECS!A

Bütün diqqətəlayiq dəyişikliklər bu faylda qeyd olunur.
Format: [Keep a Changelog](https://keepachangelog.com/az/1.1.0/),
versiyalama: [Semantic Versioning](https://semver.org/lang/az/).

## [1.3.7] — 2026-10-18 · "Delta" · build 3117

### Dəyişdirildi

- **Brend adı:** UNICSS → **!NJECS!A** (texniki identifikatorlar üçün
  **INJECSIA**). Müəllif: **!NFECS!A** (texniki identifikator: **INFECSIA**).
- **Class prefiksi:** `u-` → `inj-`.
- **Token prefiksi:** `--u-` → `--inj-`.
- **CSS layer adları:** `unicss.*` → `injecsia.*`.
- **Paket və fayllar:** `unicss` → `injecsia`;
  `dist/injecsia.css`, `dist/injecsia.min.css` və s.
- Versiya **1.3.7**, kod adı **Delta**, build **3117**.

### Düzəldildi

- **Bağlı dialoqlar səhifədə görünürdü:** `dialog` sənəd strukturu
  siyahısından çıxarıldı; `display:block` artıq bağlı dialoqu açıq göstərmir.
- **Field xəta mətni gizli qalırdı:** `.inj-field-error` default-u
  `components` layer-ində olduğu üçün `states` layer-indəki `:has()` qaydası
  onu üstələyə bilmirdi. Vəziyyət qaydası komponent default-undan sonra
  köçürüldü; `aria-invalid` xətası indi görünür.
- **`details` açılanda ox dönmürdü:** `:where(details[open])` selektoru
  `details > summary::before` default-undan aşağı spesifikliyə düşürdü;
  `details[open]` bərpa olundu. Ox, başlıq radiusu və ayırıcı sərhəd düzgün
  işləyir.
- **`select[multiple]` oxu görünürdü:** çoxseçimli select üçün
  `background-image: none` qaydası əsas select qaydasından güclü edildi.
- **Hover vəziyyətləri itirdi:** nav, breadcrumb, pagination və tab hover
  selektorları sıfır spesifikliyə düşüb əsas komponent qaydasına uduzurdu;
  selektorlar `:where(konteyner) elementi:hover` formasına gətirildi.
- **`figure img` radiusu:** sonrakı `img` qaydası `figure` radiusunu
  əvəzləyirdi; `figure img` spesifikliyi bərpa olundu.
- **`kbd` kontrastı:** irsi `fg-subtle` rəngi `bg-muted` üzərində 4.34:1
  verirdi; `kbd` indi `--inj-color-fg` istifadə edir (≥ 4.5:1).
- **Axe a11y tapıntıları:** `hgroup` nümunəsində başlıq səviyyəsi düzəldildi,
  dekorativ `aside` nümunəsi `role="presentation"` aldı, `aria-errormessage`
  hədəfinə `aria-live` əlavə olundu. Altı səhifə və dörd tema axe ilə
  0 pozuntu verir.
- **RTL mətn qarışması:** `code`, `kbd`, `var` və `pre` LTR izolyasiya edildi;
  brend və rəqəmsal statistikalar RTL-də düzgün oxunur.
- **Mobil naviqasiya:** aktiv səhifə linki üfüqi scroll-da görünən sahəyə
  gətirilir; scroll padding mobil header hündürlüyünə uyğunlaşdırılıb.
- **Kod bloklarında “Kopyala”:** düymə mobilde kodun üstünə düşmür, desktopda
  sağ üst küncdə qalır; uzun sətirlər mobilde sarılır.
- **Animasiya kartları:** class adları tam görünür (ellipsis yox), “Yenidən”
  düyməsi aydın ikinci dərəcəli düymədir; 104 class + 3 scroll animasiyası
  sənəddə dəqiq göstərilib.
- Reset-dəki `button`, `a`, `input` qaydaları `:where()` ilə sıfır
  spesifikliyə salındı; reset layer-i element default-ları ilə spesifiklik
  yarışına girmir.
- Utility-lərin komponentləri üstələməsi üçün alert, badge, nav, pagination,
  breadcrumb, tabs, field, avatar və cədvəl selektorlarının spesifikliyi
  azaldıldı.
- `audio` kontrolunun hündürlüyü sabit 44px idi və native kontrolu kəsirdi.
- `inj-float-start/end` üçün `float: inline-start` köhnə brauzerlərdə
  dəstəklənmirdi; fiziki `left/right` + RTL override ilə əvəz olundu.
- `[popover]` dəstəklənməyən brauzerlərdə səhifədə görünən panel kimi qalırdı;
  indi `@supports not selector(:popover-open)` ilə gizlədilir.
- `inj-print-only` `display: initial` səbəbilə blok elementləri inline edirdi;
  `display: revert` ilə düzəldildi.
- `inj-w-screen` horizontal scrollbar yarada bilərdi; `max-width: 100%` əlavə
  olundu.
- `inj-anim-underline-grow` reduced-motion rejimində underline-i tamamilə
  itirirdi; statik vəziyyət 100% eninə keçirildi.
- Gradient mətn forced-colors rejimində görünmürdü; `CanvasText` fallback
  əlavə olundu.
- Flash/blink/flicker animasiyalarının default tempi foto-həssaslıq üçün
  təhlükəli idi; default 2 saniyəyə salındı.
- `prefers-reduced-motion` artıq animation/transition gecikmələrini də sıfırlayır.
- Sepia teması natamam token dəsti ilə nested istifadədə qarışırdı; tamamlandı.
- `prefers-contrast: more` fokus rəngi `currentColor` yerinə semantik `fg`
  tokeninə bağlandı.
- `label:has(+ :required)` əlavə olundu — `for` ilə bağlanmış required
  sahələrdə ulduz indi görünür.
- Tabların ilkin `aria-selected` vəziyyəti JS ilə normallaşdırılır.
- Animasiya qalereyasında hər “Yenidən” düyməsinə unikal `aria-label`,
  nəticəsiz axtarış üçün mesaj əlavə olundu.
- Sənəddə `contenteditable` sahəsinə accessible name, `hidden` toggle-a
  `aria-expanded`/`aria-controls`, canvas-a fallback mətn əlavə olundu.

### Əlavə edildi

- **280px–4K responsivlik:** min/max width/height, `size-*`, `order-*`,
  responsive text ölçüləri və responsive min/max ölçü utility-ləri.
- `inj-table-scroll` mobil cədvəl wrapper-i.
- `@media (pointer: coarse)` üçün kiçik düymələrin 44px hədəf ölçüsü.
- Sənəd üçün 280/360/600/900/1536px xüsusi responsive qaydaları.
- `min-h-screen`, `max-h-screen`, `max-w-prose`, `max-w-screen-*` və s.
- `npm run check` artıq smoke test faylını açıq şəkildə işlədir.
- Repository/homepage/bugs metadata-sı `package.json`-a əlavə olundu.

### Sənəd

- Bütün 6 səhifə yeni brend, müəllif və versiya ilə yeniləndi.
- 4K üçün container eni 90rem-ə qədər genişlənir; mətn ölçüsü fluid qalır.
- Mobil header naviqasiyası üfüqi sürüşdürmə ilə işləyir; scroll padding
  mobil header hündürlüyünə uyğunlaşdırılıb.
- Kod bloklarının “Kopyala” düyməsi mobilde kodun üstünə düşmür.
- Cədvəllər, formalar, tablar, dialoqlar və animasiya qalereyası 280px-dən
  başlayaraq 4K-ya qədər responsiv qurulub.

## [1.0.0] — 2026-10-18

İlkin daxili buraxılış (əvvəlki UNICSS adı ilə): 11 layer, 107 keyframe,
199 token, 5 tema, RTL, print və a11y əsasları.

[1.3.7]: https://github.com/injecsia/injecsia/releases/tag/v1.3.7
[1.0.0]: https://github.com/injecsia/injecsia/releases/tag/v1.0.0
