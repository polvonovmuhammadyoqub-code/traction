# NEXORA’ni iPhone 13 Pro’da ishlatish

## Kompyuterda birinchi ishga tushirish

[NEXORA ZIP faylini](https://github.com/polvonovmuhammadyoqub-code/traction/archive/refs/heads/integration/nexora-mobile.zip) yuklab olib, alohida papkaga oching. Yoki GitHub’dan `integration/nexora-mobile` branchini oling. Docker Desktop va Node.js 24.2 yoki yangiroq versiyasini o‘rnating. Docker Desktop’ni ishga tushiring.

Loyiha ildizida PowerShell yoki terminalni oching va quyidagi buyruqni bajaring.

    node start-local.mjs

Birinchi ishga tushishda fayl yoki tizim sozlamalari yo‘q bo‘lsa, dastur ikkita alohida tasodifiy maxfiy qiymat bilan mahalliy `.env` faylini yaratadi. Mavjud `.env` o‘zgarmaydi. Bu faylni shaxsiy saqlang, chatga yubormang va GitHub’ga qo‘ymang.

Dastur Docker Compose orqali ilovani yig‘adi, bazani ishga tushiradi va API hamda veb-sahifani tekshiradi. Birinchi ishga tushirishda internet va diskda bo‘sh joy kerak.

1. “NEXORA tayyor” yozuvi chiqqanda shu kompyuterda [NEXORA](http://127.0.0.1:3000/) ni oching. Avval egasi ro‘yxatdan o‘tsin. Shaxsiy rejimda keyingi ro‘yxatdan o‘tishlar yopiladi. Vaqt mintaqasini sozlamalarda tekshiring.
2. Mavjud bazani yangilashdan oldin zaxira nusxasini oling. Boshqa kompyuterda yangi o‘rnatish avvalgi shaxsiy yozuvlarni o‘zi ko‘chirmaydi.
3. To‘xtatish uchun `docker compose stop`, qayta ishga tushirish uchun `node start-local.mjs` buyrug‘ini ishlating. Agar `.env` oldin bo‘sh yaratilgan bo‘lsa, [qo‘lda sozlash](../README.md#start-with-docker-compose) bo‘limidagi ikki qiymatni to‘ldiring. Mavjud baza uchun avvalgi parol kerak.

## Telefon orqali kirish

Kompyuterdagi `127.0.0.1` faqat shu kompyuterda ishlaydi. Telefon va server o‘zaro bog‘lana oladigan shaxsiy tarmoqda ishlasin. Ishonchli HTTPS manzilini serverdagi `127.0.0.1:3000` ga yo‘naltiring. Bitta manzilda ilova va `/api/v1` birga ishlaydi. PostgreSQL portini internetga ochmang. Agent uchun tashqi model kaliti kerak emas.

1. iPhone Safari’da shaxsiy HTTPS manzilini oching, hisobga kiring. Share → Add to Home Screen orqali NEXORA belgisini qo‘shing.
2. Ilovadagi Integratsiyalar bo‘limida agent manzilini nusxalang. Bu havola faqat `/assistant` sahifasiga olib boradi va sessiya kalitini o‘z ichiga olmaydi.
3. Shortcuts’da yangi “Polvonovvs Agent” yorlig‘ini yarating. Open URLs amaliga nusxalangan manzilni kiriting.
4. Settings → Accessibility → Touch → Back Tap → Double Tap bo‘limida shu yorliqni tanlang. Telefon orqasiga ikki marta tegib tekshiring. iPhone 13 Pro’ning yon tugmasi bu veb-ilova orqali o‘zgarmaydi.

Ilova ochiq turganda sessiya xotirada saqlanadi. Yangi oyna yoki sahifa qayta yuklanganda hisobga yana kirish kerak. Shaxsiy yozuvlar va fayllar serverda qoladi. Ular bilan ishlash uchun serverga ulanish zarur.

## Ovoz, kamera va taqvim

- Mikrofon tugmasi brauzer nutqni tanishga ruxsat bersa chiqadi. Ovoz brauzerning nutq xizmatiga yuborilishi mumkin. Matnni ko‘rib, so‘ng jo‘nating. Klaviatura diktovkasi yoki oddiy matn ham ishlaydi. O‘zbekcha ovoz har bir qurilmada mavjud bo‘lmasligi mumkin.
- “Ochiq vazifalar”, “Ertangi rejam”, “Mijozlarim” yoki “Haftalik maqsad: Yangi darsni tugatish” buyruqlarini sinang. Yangi yozuv faqat tasdiqlangach saqlanadi. “Xotira: Rang” buyrug‘i tegishli ruxsat berilgan yagona “Rang” qaydini topadi.
- “Kamerani och” buyrug‘i brauzer ruxsatini so‘raydi. Agent kadr yorug‘ligini o‘lchaydi. “Taomni tahlil qilish” tugmasi [Health kamerasini](HEALTH.md) ochadi. Hujjatlar sahifasida alohida tanlangan faylgina saqlash tugmasi orqali serverga yuboriladi.
- Taqvimda kun yoki haftani tanlang. Vaqt belgilangan yozuvlar bor bo‘lsa “.ics yuklash” tugmasi ko‘rinadi. Faylda ko‘rinib turgan oraliqlar va nomlar bo‘ladi. Yarim tundan o‘tadigan voqealar kunlar bo‘yicha ajratiladi. Import bir martalik, qayta import ayrim ilovalarda nusxa yaratishi mumkin.
- Avtomatlashtirish bo‘limida xizmat ishlayotgan paytda yaratilgan oxirgi 100 ta bildirishnomani ko‘rish mumkin. Ochiq sahifa har daqiqada yangilanadi. Telefonning push xabarlari va Telegram hisobiga kirish yoqilmagan.
