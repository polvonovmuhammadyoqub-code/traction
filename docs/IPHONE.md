# NEXORA’ni iPhone 13 Pro’da ishlatish

## Kompyuterda birinchi ishga tushirish

1. GitHub’dan `integration/nexora-mobile` branchini oling. Docker Desktop va Node.js 24 o‘rnatilgan kompyuterda loyiha papkasini oching.
2. Faqat yangi o‘rnatishda `.env.example` nusxasini loyiha ildizida `.env` nomi bilan yarating. Mavjud sozlamalarni saqlang. `POSTGRES_PASSWORD` va `JWT_SECRET` uchun quyidagi buyruqni ikki marta ishga tushirib, ikki xil qiymat kiriting. Bu qiymatlarni chatga yubormang yoki GitHub’ga qo‘ymang.

       node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

3. Loyiha ildizida `docker compose up -d --build` buyrug‘ini bajaring. Baza migratsiyalari avtomatik qo‘llanadi. Mavjud bazani yangilashdan oldin zaxira nusxasini oling.
4. Shu kompyuterning o‘zida [NEXORA](http://127.0.0.1:3000/) ni oching. Avval egasi ro‘yxatdan o‘tsin. Shaxsiy rejimda keyingi ro‘yxatdan o‘tishlar yopiladi. Vaqt mintaqasini sozlamalarda tekshiring.
5. [Tayyorlik manzili](http://127.0.0.1:3000/api/v1/ready) `ready` javobini qaytarishi kerak. `docker compose stop` ilovani to‘xtatadi va bazani saqlab qoladi.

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
- “Kamerani och” buyrug‘i brauzer ruxsatini so‘raydi. Agent suratni qurilmada ko‘rsatadi va faqat yorug‘likni o‘lchaydi. Hujjatlar sahifasida alohida tanlangan faylgina saqlash tugmasi orqali serverga yuboriladi.
- Taqvimda kun yoki haftani tanlang. Vaqt belgilangan yozuvlar bor bo‘lsa “.ics yuklash” tugmasi ko‘rinadi. Faylda ko‘rinib turgan oraliqlar va nomlar bo‘ladi. Yarim tundan o‘tadigan voqealar kunlar bo‘yicha ajratiladi. Import bir martalik, qayta import ayrim ilovalarda nusxa yaratishi mumkin.
- Avtomatlashtirish bo‘limida xizmat ishlayotgan paytda yaratilgan oxirgi 100 ta bildirishnomani ko‘rish mumkin. Ochiq sahifa har daqiqada yangilanadi. Telefonning push xabarlari va Telegram hisobiga kirish yoqilmagan.
