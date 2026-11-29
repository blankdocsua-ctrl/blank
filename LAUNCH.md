# Запуск «Бланка»: що натиснути й куди вставити

Ця інструкція — для власника. Код читати не потрібно. Виконуйте кроки по порядку, команди — по одній.

---

## 1. Локальний файл `.env.production`

Ці значення вшиваються в сайт під час збірки, тому вони мають бути на комп’ютері, а не лише в Cloudflare.

Відкрийте `C:\Projects\Generate Documents\.env.production` у блокноті. Там уже є:

- `NEXT_PUBLIC_SITE_URL=https://blank-ua.pages.dev` — не змінюйте.

Допишіть два рядки (значення візьміть у кроках 3 і 4):

```
NEXT_PUBLIC_CF_BEACON_TOKEN=...
```

```
NEXT_PUBLIC_GSC_VERIFICATION=...
```

Збережіть файл. Це публічні ідентифікатори, не паролі.

---

## 2. Змінні в Cloudflare Pages

Відкрийте Cloudflare Dashboard → **Workers & Pages** → **blank-ua** → **Settings** → **Environment variables** → **Production**.

Додайте п’ять змінних (тип — Secret, крім тих, що позначені):

| Назва | Що це |
| --- | --- |
| `CF_API_TOKEN` | токен доступу до аналітики Cloudflare |
| `CF_ACCOUNT_TAG` | Account ID вашого акаунта Cloudflare |
| `CF_SITE_TAG` | токен сайту з Web Analytics |
| `ADMIN_PASSWORD` | пароль для входу в `/admin` |
| `ADMIN_SESSION_SECRET` | довгий випадковий рядок для сесії |

Після додавання натисніть **Save**. Ці значення не потрапляють у GitHub.

---

## 3. Де взяти значення

### Токен Web Analytics і CF_SITE_TAG

Cloudflare Dashboard → **Analytics & Logs** → **Web Analytics** → **Add a site** → адреса `blank-ua.pages.dev` → виберіть **Manual setup** (не автоматичну ін’єкцію).

У сніпеті буде рядок виду `token: "..."`. Скопіюйте значення в лапках:

- у `NEXT_PUBLIC_CF_BEACON_TOKEN` (локальний файл);
- у `CF_SITE_TAG` (Cloudflare Pages).

**Важливо:** саме ручне налаштування. Автоматична ін’єкція додасть лічильник і на `/admin`, а цього не можна.

### CF_ACCOUNT_TAG

Подивіться на адресу в браузері, коли відкритий Cloudflare Dashboard:

`dash.cloudflare.com/`**`ваш-account-id`**`/...`

Рядок між `dash.cloudflare.com/` і наступним `/` — це `CF_ACCOUNT_TAG`.

### CF_API_TOKEN

Cloudflare Dashboard → **My Profile** → **API Tokens** → **Create Token** → **Custom token**.

Права:

- **Account** → **Account Analytics** → **Read**;
- Account Resources: ваш акаунт.

Створіть, скопіюйте токен один раз і вставте в `CF_API_TOKEN`.

### ADMIN_PASSWORD

Придумайте довгий пароль (12+ символів). Він потрібен лише для `/admin`.

### ADMIN_SESSION_SECRET

Відкрийте PowerShell у папці проєкту й виконайте одну команду:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Скопіюйте довгий рядок, що з’явиться, у `ADMIN_SESSION_SECRET`.

### NEXT_PUBLIC_GSC_VERIFICATION

Google Search Console → **Add property** → **URL prefix** → `https://blank-ua.pages.dev/` → підтвердження способом **HTML tag**.

У тегу буде `content="..."`. Скопіюйте лише значення в лапках у `NEXT_PUBLIC_GSC_VERIFICATION` у `.env.production`.

---

## 4. Порядок запуску

Спершу збережіть `.env.production`. Потім у PowerShell у папці `C:\Projects\Generate Documents` — по одній команді:

```
npm run build:prod
```

```
npm run verify:urls
```

```
npm run deploy
```

`build:prod` збирає сайт, `verify:urls` перевіряє 102 адреси й домен, `deploy` публікує в **Production**. Після завершення відкрийте https://blank-ua.pages.dev.

Якщо змінили змінні в Cloudflare, повторіть `npm run deploy`, щоб Functions отримали нові значення.

---

## 5. Після деплою

1. Відкрийте https://blank-ua.pages.dev/uk/ — перевірте головну й кілька документів.
2. Відкрийте https://blank-ua.pages.dev/admin/ — увійдіть паролем `ADMIN_PASSWORD`. Якщо бачите цифри або демо-режим — усе працює.
3. Google Search Console → **Verify** → підтвердіть домен.
4. Там же **Sitemaps** → додайте `sitemap.xml` (повна адреса `https://blank-ua.pages.dev/sitemap.xml`).
5. Bing Webmaster Tools → **Import from Google Search Console** (або додайте сайт вручну й подайте sitemap).

---

## 6. Що видно одразу, а що — пізніше

- **Одразу після деплою:** сайт, документи, інструменти, темна тема, завантаження файлів. Cloudflare зазвичай оновлює сторінки за 1–2 хвилини.
- **Одразу після входу:** `/admin`, якщо токени правильні. Якщо токен неправильний — панель покаже помилку API.
- **Через 1–24 години:** перші цифри Web Analytics.
- **Через кілька днів:** дані Search Console, індексація сторінок і пошукові запити.

---

## 7. Якщо щось не так

- **`verify:urls` не проходить** — перевірте, що `NEXT_PUBLIC_SITE_URL` у `.env.production` дорівнює `https://blank-ua.pages.dev` без слеша в кінці.
- **`/admin` не пускає** — перевірте `ADMIN_PASSWORD` у Production і повторіть `npm run deploy`.
- **У `/admin` помилка Cloudflare** — перевірте `CF_API_TOKEN`, `CF_ACCOUNT_TAG`, `CF_SITE_TAG`; токен має мати право Account Analytics → Read.
- **Лічильник відвідувань не з’являється** — переконайтеся, що Web Analytics налаштовано вручну й `NEXT_PUBLIC_CF_BEACON_TOKEN` додано до `.env.production` перед збіркою.
- **Пошук Google не бачить сайт** — підтвердіть домен у Search Console і подайте sitemap; індексація не миттєва.
