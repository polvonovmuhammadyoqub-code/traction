# Health · shaxsiy kundalik

Menyu → Health orqali oching. Tahlil uchun tashqi model kaliti talab qilinmaydi.

## Qanday ishlaydi

1. Kun tanlang. “Bugun” va “kecha” so‘zlari profilning vaqt mintaqasi bo‘yicha talqin qilinadi. Saqlashdan oldin sanani tekshiring.
2. Masalan, “Ikkita tuxum va bir bo‘lak non yedim, yarim soat yugurdim” deb yozing. Brauzer qo‘llasa, mikrofon tugmasi orqali aytish ham mumkin. Klaviatura diktovkasi ham ishlaydi.
3. Tahlil qilish tugmasini bosing. Mahsulot turi, pishirish usuli, miqdor va birlikni tekshiring. Noto‘g‘ri topilgan qatorni almashtiring yoki olib tashlang. Tanilmagan taomni izoh sifatida saqlash mumkin.
4. Faqat Tasdiqlash bosilganda kundalikka yoziladi. Yozuv yonidagi qalam belgisi orqali keyin ham miqdorni tuzatish mumkin.
5. AI Yordamchi sahifasida ham “Bugun 250 gramm osh yedim” kabi jumla shu oynani ochadi. “Bugun nimalar yedim?” buyrug‘i kundalikka olib boradi.

## Hisoblash usuli va chegaralari

- Qurilmada ishlaydigan kichik model o‘zbekcha so‘zlarni oldindan berilgan namunalar asosida tasniflaydi. Model harflar juftligi va uchliklari bo‘yicha eng o‘xshash namunani topadi. O‘xshashlik past bo‘lsa yoki ikki tur juda yaqin bo‘lsa, taxmin qilmaydi. Miqdor va birliklarni ajratish hamda kunlik xulosa uchun alohida qoidalar ishlatiladi. Yozuvlaringiz modelni o‘rgatish uchun ishlatilmaydi.
- Ozuqa ma’lumotlari [USDA FoodData Central SR Legacy](https://fdc.nal.usda.gov/download-datasets/) bazasidan olingan. Har bir mos yozuvning FDC raqami va porsiya og‘irligi [mahsulotlar ro‘yxatida](../packages/shared/health.ts) keltirilgan. Taom qiymati 100 grammlik ko‘rsatkich va kiritilgan yeyiladigan qism og‘irligidan hisoblanadi. Miqdorsiz mahsulot umumiy hisobga kirmaydi.
- Bir dona qaynatilgan tuxum 50 g, bir bo‘lak oq non 29 g deb olinadi. O‘zbek nonining og‘irligi va tarkibi farq qiladi. Butun non yoki bir kosa osh uchun og‘irlikni grammda kiriting.
- Osh uchun quyidagi ikkita namunaviy retsept natijalari ko‘rsatiladi. Ular haqiqiy porsiyaning eng kichik yoki eng katta qiymatini kafolatlamaydi. Guruch va go‘sht pishgan holatda hisoblanadi.

| 100 g osh tarkibi | A | B |
|---|---:|---:|
| Guruch · FDC 168878 | 68 g | 53 g |
| Mol go‘shti · FDC 174033 | 15 g | 22 g |
| Sabzi · FDC 170394 | 12 g | 12 g |
| Kungaboqar yog‘i · FDC 171017 | 5 g | 13 g |

Kundalik kiritilgan ma’lumotlar bilan cheklanadi. Jismoniy faollik daqiqalarda, suv millilitrda hisoblanadi. Ovqatdan sarflangan energiya chegirilmaydi. Shaxsiy kaloriya maqsadi yoki tibbiy tashxis berilmaydi. Porsiya vaznini foydalanuvchi kiritadi.

## Maxfiylik

- Yosh, bo‘y va vazn ixtiyoriy. Profilni tozalash kundalikni saqlab qoladi.
- Health oynasida matn lokal tahlil qilinadi. Brauzer nutqni tanish uchun ruxsatdan keyin o‘z xizmatiga ovoz yuborishi mumkin. Ovozli matnni ko‘rib chiqing. Health oynasi orqali serverga faqat tasdiqlangan qatorlar, sana va ixtiyoriy izoh yuboriladi.
- Profil va qaydlar egasining akkauntiga bog‘langan va JSON eksportiga kiradi. Eksport hamda baza nusxalarini shaxsiy saqlang.

## Taom kamerasi

1. Telefoningizda HTTPS orqali Health → Taomni suratga olish tugmasini bosing. AI Yordamchiga “Kamera orqali ovqat kaloriyasini hisobla” deb ham aytishingiz mumkin.
2. Kamera ruxsatini bering. Bitta mahsulotni kadr o‘rtasiga joylab “Surat olish” tugmasini bosing.
3. Model banan, yashil olma, apelsin, qulupnay, bodring va oq non uchun taxmin bera oladi. Natijani tekshiring. Noto‘g‘ri yoki noaniq javobda mahsulotni ro‘yxatdan tanlang. Osh uchun alohida “Osh (palov)” tugmasi bor.
4. Porsiyani grammda yoki ko‘rsatilgan birliklarda kiriting. Taxminiy qiymat chiqadi. Faqat saqlamoqchi bo‘lsangiz tasdiqlang.

Tasvir qurilmada MobileNet V1 yordamida tahlil qilinadi. Tahlil uchun surat serverga yuborilmaydi va kundalikka biriktirilmaydi. Model suratdan porsiya vazni yoki taomdagi yog‘ miqdorini aniqlamaydi. Model ishlamasa ham mahsulotni qo‘lda tanlash mumkin.
