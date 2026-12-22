# Agentlar ofisi

Ofis sahifasida (`/office`) barcha agentlar bitta 3D xonada o‘tiradi. Siz direktorga (Claude) yozasiz. U ishni agentlarga bo‘ladi, natijalarini o‘qiydi va sizga xulosa beradi. Istalgan agentni bosib, unga to‘g‘ridan-to‘g‘ri ham yozish mumkin.

## Ishga tushirish

1. NEXORA’ni odatdagidek ishga tushiring.
2. Agentlar turgan kompyuterda loyiha papkasida `npm run office` buyrug‘ini bering. Node.js 24.2 yoki yangirog‘i kerak, `npm ci` shart emas.
3. NEXORA email va parolingizni kiriting. Parol va sessiya diskka yozilmaydi.

Server boshqa joyda bo‘lsa, `.env` fayliga `OFFICE_URL=https://...` qo‘shing. Oyna yopilsa, agentlar ketadi va yangi topshiriqlar navbatda kutadi.

## Agentlarni ulash

| Agent | Nima kerak |
| --- | --- |
| Claude (direktor), Claude Code | Kompyuterda [Claude Code](https://code.claude.com/docs/en/overview) va unga kirilgan hisob |
| Antigravity | [Antigravity CLI](https://antigravity.google/docs/cli/reference/) (`agy`), so‘ng `agy login` |
| Gemini | `.env` ichida `GEMINI_API_KEY` |
| Nemotron 3 Ultra | `.env` ichida `NVIDIA_API_KEY` ([build.nvidia.com](https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b)) |
| DeepSeek | `.env` ichida `DEEPSEEK_API_KEY` ([platform](https://api-docs.deepseek.com/)) |
| Traction | `GEMINI_API_KEY`. Kalitsiz faqat tayyor buyruqlarni bajaradi |

Modelni `GEMINI_MODEL`, `NVIDIA_MODEL` va `DEEPSEEK_MODEL` bilan almashtirish mumkin. Yangi agent qo‘shish uchun `packages/shared/agents.ts` ro‘yxatiga yozuv va `apps/web/src/features/office/scene.ts` faylidagi `places` ga stol o‘rnini qo‘shing.

## Ruxsatlar

- Claude Code va Antigravity `OFFICE_WORKSPACE` papkasidagi fayllarni o‘zgartiradi. Bo‘sh qoldirilsa, shu loyiha papkasi olinadi. Ular bir vaqtda emas, navbat bilan ishlaydi.
- Direktor ularga bergan har bir ish sizning ruxsatingizni kutadi. O‘zingiz to‘g‘ridan-to‘g‘ri bergan ish darhol boshlanadi.
- Direktorning o‘zida fayl yoki terminalga kirish yo‘q.
- Traction kodni faqat o‘qiydi: git kuzatadigan fayllar va commitlar. `.env` va kalit fayllari o‘tkazib yuboriladi. O‘zgartirishni taklif qiladi, faylga yozmaydi. Natijasini “Direktorga yuborish” tugmasi bilan Claude’ga berasiz.
- Traction agenti yozuv yaratmoqchi bo‘lsa, uni AI Yordamchi sahifasida tasdiqlaysiz.

## Qayerga nima yuboriladi

Topshiriq matni tanlangan agentning xizmatiga (Anthropic, Google, NVIDIA yoki DeepSeek) boradi. Traction agentining javobi, masalan moliya hisoboti, xulosa uchun direktorga, ya’ni Anthropic’ka boradi. Topshiriqqa parol yoki karta raqamini yozmang.

Traction o‘qigan kod parchalari, startaplar va kunlik hisobot ma’lumotlari (vazifalar, summalar, ertangi jadval) Google Gemini’ga boradi. Google [narxlar sahifasida](https://ai.google.dev/gemini-api/docs/pricing) bepul tarifdagi matnlardan mahsulotlarini yaxshilashda foydalanishini yozadi. Bu to‘g‘ri kelmasa, pullik tarifni yoqing.

## Kunlik hisobot

Traction har kuni soat 20:00 da (profildagi vaqt mintaqasi bo‘yicha) hisobot yozadi. U “Hisobotlar” sahifasida saqlanadi. Server o‘sha paytda o‘chiq bo‘lsa, yoqilganda oxirgi oqshom hisobotini tuzadi. Kod tahlili kirishi uchun `npm run office` 19:40 dan 20:00 gacha ishlab turishi kerak.

Bildirishnomani “Hisobotlar” sahifasida har bir qurilmada bir marta yoqing. Buning uchun HTTPS manzil yoki shu kompyuterdagi localhost kerak. iPhone’da NEXORA bosh ekranga qo‘shilgan bo‘lishi shart. `JWT_SECRET` almashsa, bildirishnomani qayta yoqing.

`GEMINI_API_KEY` ni loyiha papkasidagi `.env` fayliga yozing va serverni qayta ishga tushiring. Bu fayl git’ga tushmaydi. Kalitni hech qachon kodga yozmang.

## Hali yo‘q

Telegram va Instagram ulanmagan. Claude Duet’dan ofisga to‘g‘ridan-to‘g‘ri xabar yuborish ham hali yo‘q.
