# NEXORA’ni shaxsiy ishlatish

## Kirishni himoyalash

- Mahalliy Docker Compose portlari faqat 127.0.0.1 manziliga bog‘langan. Dastlab shu kompyuterda hisob oching. Tashqi ulanishdan avval .env ichiga REGISTRATION_MODE=closed yozib, backendni qayta ishga tushiring. Bitta foydalanuvchi uchun SINGLE_USER=true qolsin.
- Docker tasvirini alohida serverda ishlatganda NODE_ENV=production va REGISTRATION_MODE=closed saqlansin. Bo‘sh bazada ham tashqaridan hisob ochish yopiladi. REGISTRATION_MODE=local ro‘yxatdan o‘tishga yo‘l beradi va mijoz IP manzilini tekshirmaydi. Uni ochiq serverda ishlatmang.
- Yangi server uchun alohida PostgreSQL bazasi, DATABASE_URL va tasodifiy JWT_SECRET (kamida 32 bayt) kerak. Avval HTTPS orqali faqat o‘zingiz kira oladigan muhitda ishga tushiring. HOST=0.0.0.0 faqat himoyalangan server tarmog‘i ichida ishlatiladi. PostgreSQL portini internetga ochmang.
- Yangi serverda birinchi hisobni yaratish uchun OWNER_EMAIL va OWNER_PASSWORD qiymatlarini faqat serverning maxfiy sozlamalariga kiriting. Parol 12–72 belgidan iborat, UTF-8 da 72 baytdan oshmasin. Bular alohida server uchun, mahalliy Compose ularni uzatmaydi. Kirishni tekshirgach ikkala qiymatni server sozlamalaridan olib, qayta ishga tushiring. Mavjud hisob paroli avtomatik almashmaydi. Boshqa email ko‘rsatilsa server ishga tushmaydi.
- /api/v1/ready bazaga ulanishni tekshiradi. iPhone Safari’da kirish, ma’lumotni saqlab qayta ochish, mikrofon va kamerani tekshiring. [Telefon qo‘llanmasi](IPHONE.md).

## Linux’da mahalliy Docker Compose bazasini zaxiralash

Bash, GnuPG 2.2+, OpenSSL va Docker Compose kerak. Buyruqlarni loyiha ildizida bajaring. Quyidagi kalitni bir marta yarating va alohida xavfsiz joyda saqlang. Kalitsiz zaxirani tiklab bo‘lmaydi.

```bash
umask 077
export BACKUP_KEY_FILE="$HOME/.nexora-backup-key"
( set -C; openssl rand -hex 32 > "$BACKUP_KEY_FILE" )
export BACKUP_DIR="$HOME/nexora-copies"
archive=$(bash scripts/backup.sh backup) && printf '%s\n' "$archive"
bash scripts/backup.sh verify "$archive"
```

Skript bazani shifrlab, nusxani qayta o‘qib tekshiradi. Faqat .dump.gpg bilan tugagan muvaffaqiyatli nusxalarni boshqa qurilmaga ko‘chiring. .partial fayli tugallanmagan nusxadir. Server sozlamalari va .env nusxaga kirmaydi. Ularni alohida himoyalang.

Har kuni server vaqti bilan 03:15 da ishlatish uchun crontab -e orqali quyidagi qatorni qo‘shish mumkin. Loyiha yo‘lini moslang. Kompyuter va baza ishlayotgan bo‘lishi kerak.

```cron
15 3 * * * cd "$HOME/traction" && BACKUP_KEY_FILE="$HOME/.nexora-backup-key" BACKUP_DIR="$HOME/nexora-copies" /bin/bash scripts/backup.sh backup
```

Nusxalar avtomatik o‘chirilmaydi. Bo‘sh joy va oxirgi muvaffaqiyatli nusxa sanasini tekshirib turing.

Tiklash sinovini faqat o‘zingiz yaratgan ishonchli nusxada bajaring. Buyruq shu PostgreSQL serverida yangi nexora_restore_... bazasini yaratib, nomini chiqaradi. Ishlayotgan bazani o‘zgartirmaydi. Nusxada ham shaxsiy ma’lumotlar va sessiyalar bor. Uni internetga ochmang.

```bash
bash scripts/backup.sh restore-copy "$archive"
```
