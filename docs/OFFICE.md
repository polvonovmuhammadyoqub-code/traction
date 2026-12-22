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
| Traction | Hech narsa |

Modelni `GEMINI_MODEL`, `NVIDIA_MODEL` va `DEEPSEEK_MODEL` bilan almashtirish mumkin. Yangi agent qo‘shish uchun `packages/shared/agents.ts` ro‘yxatiga yozuv va `apps/web/src/features/office/scene.ts` faylidagi `places` ga stol o‘rnini qo‘shing.

## Ruxsatlar

- Claude Code va Antigravity `OFFICE_WORKSPACE` papkasidagi fayllarni o‘zgartiradi. Bo‘sh qoldirilsa, shu loyiha papkasi olinadi. Ular bir vaqtda emas, navbat bilan ishlaydi.
- Direktor ularga bergan har bir ish sizning ruxsatingizni kutadi. O‘zingiz to‘g‘ridan-to‘g‘ri bergan ish darhol boshlanadi.
- Direktorning o‘zida fayl yoki terminalga kirish yo‘q.
- Traction agenti yozuv yaratmoqchi bo‘lsa, uni AI Yordamchi sahifasida tasdiqlaysiz.

## Qayerga nima yuboriladi

Topshiriq matni tanlangan agentning xizmatiga (Anthropic, Google, NVIDIA yoki DeepSeek) boradi. Traction agentining javobi, masalan moliya hisoboti, xulosa uchun direktorga, ya’ni Anthropic’ka boradi. Topshiriqqa parol yoki karta raqamini yozmang.

## Hali yo‘q

Telegram va Instagram ulanmagan. Claude Duet’dan ofisga to‘g‘ridan-to‘g‘ri xabar yuborish ham hali yo‘q.
