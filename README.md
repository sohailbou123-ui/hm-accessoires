# HM Accessoires — $1000 Premium 3D Edition

نسخة احترافية (Premium 3D) من موقع متجر إكسسوارات ذهبية فاخرة — تصميم 3D غامر، دقة، وجمال. مبنية انطلاقاً من صفحة انستقرام ومحتوى المحل الحقيقي.

## ما يميز هذه النسخة ($1000)
- **3D Design**: بطاقات منتجات 3D (tilt على hover)، Hero 3D card (parallax على mouse)، صور 3D (gallery/store/owner) مع transform-style: preserve-3d.
- **Custom Cursor**: نقطة ذهبية + حلقة تتبع حركة الماوس، تتوسع على العناصر التفاعلية.
- **Loading Screen**: شاشة تحميل بشعار HM وشريط تقدم.
- **Particles**: 28 جسيم ذهبي عائم في الخلفية.
- **Glassmorphism**: navbar, cards, modals with backdrop-filter blur.
- **Scroll Reveal**: ظهور 3D (rotateX + translateY) عند التمرير.
- **Counter Animation**: عدادات (متابع، ولاية) تتحرك من 0.
- **Magnetic Buttons**: أزرار تنجذب نحو المؤشر.
- **Hero Parallax**: بطاقة Hero تتفاعل مع حركة الماوس.
- **Glow Effects**: إضاءة ذهبية (box-shadow, text-shadow) على العناصر.
- **Smooth animations**: transitions, keyframes, easing.

## معلومات المحل
- الاسم: HM Accessoires (Haytam Accessories 28)
- الموقع: المسيلة، الجزائر
- الهاتف: 0797959506
- انستقرام: @hm_28.accessoires
- تيك توك: @haytam.accessoires
- العرض: 7 قطع بـ 4900 دج + هدية مجانية

## الملفات
- `index.html` — الصفحة الرئيسية (Loader, Cursor, Particles, Hero 3D, منتجات، عرض، صاحب المحل، معرض، واجهة المحل، آراء، تواصل)
- `styles.css` — تصميم Premium 3D (~1400 سطر): متغيرات، 3D, glassmorphism, animations, responsive.
- `app.js` — سلة، طلب، بحث/فلاتر، عدّاد العرض، لوحة تحكم، + interactions (cursor, particles, tilt, reveal, counters, magnetic, parallax).
- `data.js` — بيانات المتجر، 12 منتج، 58 ولاية.

## صورة صاحب المحل
- `images/owner.jpg` — صورة طبيعية (589×664) في قسم "صاحب المحل".
- `images/shop.jpg` — واجهة المحل في Hero (بانر 9/10).
- `images/promo.jpg` — العرض في قسم "العرض" و"المعرض".

## لوحة التحكم (self-service)
1. افتح الموقع → "إدارة" (تذييل) → كلمة السر `hm2026`.
2. المنتجات: إضافة/تعديل/حذف + **رفع صورة من الجهاز** (مضغوطة تلقائياً).
3. الإعدادات: تغيير كلمة السر، معلومات المتجر، تصدير/استيراد data.js، دليل استخدام.

## نشر التغييرات
1. لوحة التحكم → الإعدادات → "تصدير data.js".
2. استبدل `data.js` في المجلد.
3. أعد رفع المجلد (Netlify/Vercel سحب وإفلات).

## نسخة كلاسيكية (Backup)
`hm-accessoires-classic/` — النسخة السابقة ($100) محفوظة.

## التشغيل
- افتح `index.html` مباشرة، أو `npx serve .`
- النشر: Netlify / Vercel / GitHub Pages.

## ملاحظات
- كلمة السر: `hm2026` (غيّرها فوراً).
- واتساب: `213797959506`.
- Lightbox: انقر على أي صورة في المعرض/الآراء لتكبيرها.
- Custom cursor: يظهر على desktop فقط (hidden على mobile).
