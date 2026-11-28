# Бланк

Безкоштовний генератор юридичних документів українською: 12 шаблонів, PDF і Word, без реєстрації, оплат і реклами. Форми, чернетки та генерація працюють у браузері.

## Локальний запуск

```bash
npm install
npm run dev
```

Сайт відкривається на http://localhost:3000. Корінь `/` веде на `/uk/`; кожна мова має власний префікс: `/uk/`, `/en/`, `/pl/`.

Найпростіше — двічі клікнути **`Відкрити сайт.cmd`** у корені проєкту: файл за потреби збере сайт, підніме перегляд на http://localhost:4173/uk/ і відкриє браузер. Вікно консолі тримає сервер; закрийте його, щоб зупинити.

## Збірка та перевірка

```bash
npm run lint
npm run typecheck
npm run build
npm run build:prod
npm run verify:urls
```

`npm run build` — звичайна збірка Next.js; вона теж читає `.env.production`, тому без домену не збереться. `npm run build:prod` додатково явно перевіряє https-домен і є обовʼязковим кроком перед деплоєм. `npm run verify:urls` перевіряє `out/**/*.html`, `sitemap.xml` і `robots.txt`: у них не має бути `localhost`, `127.0.0.1` чи `:3000`, а canonical, hreflang, `og:url`, `og:image` мають вказувати на заданий домен. Скрипт завершується кодом 1, якщо перевірка не пройдена.

## Деплой на Cloudflare Pages

Ім'я `blank` у Cloudflare Pages уже зайняте (перевірено 27.11.2026; за ним Cloudflare Access), тому проєкт зафіксовано як **`blank-ua`**, а робочий домен — **https://blank-ua.pages.dev**. Альтернативи на випадок зайнятості: `blank-docs`, `blankdocs`.

Порядок деплою:

1. У `.env.production` задайте `NEXT_PUBLIC_SITE_URL=https://blank-ua.pages.dev` (або власний домен).
2. Виконайте `npm run build:prod`.
3. Виконайте `npm run verify:urls` — він має завершитися з `OK`.
4. Виконайте `npm run deploy`; скрипт ще раз перевіряє URL і виконує `wrangler pages deploy out --project-name=blank-ua`.

Після зміни домену або будь-якої змінної, яка вставляється під час збірки, повторіть кроки 2–4.

### Змінні Cloudflare Pages

Додайте у **Pages → Settings → Variables and Secrets**:

| Змінна | Де взяти | Коли застосовується |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Домен Pages або власний домен, напр. `https://blank-ua.pages.dev` | Під час збірки; після зміни потрібен redeploy |
| `NEXT_PUBLIC_CF_BEACON_TOKEN` | Cloudflare Dashboard → Web Analytics → JS snippet | Під час збірки; публічний, не секрет |
| `NEXT_PUBLIC_GSC_VERIFICATION` | Google Search Console → HTML tag → лише `content` | Необов'язково, під час збірки |
| `CF_API_TOKEN` | My Profile → API Tokens → Create Token, право **Account → Account Analytics → Read** | Runtime-секрет |
| `CF_ACCOUNT_TAG` | Cloudflare Dashboard → Account ID (32 символи) | Runtime |
| `CF_SITE_TAG` | Web Analytics → сайт → Site Tag | Runtime |
| `ADMIN_PASSWORD` | Ваш пароль власника | Runtime-секрет |
| `ADMIN_SESSION_SECRET` | Випадкові 32+ символи, напр. `openssl rand -hex 32` | Runtime-секрет |

`NEXT_PUBLIC_*` потрапляють у клієнтський HTML; решта має залишатися без префікса `NEXT_PUBLIC_`. Після додавання або зміни змінних у Pages потрібен **повторний деплой**, інакше нові значення не застосуються.

### Beacon і приватність

Beacon рендериться лише в `app/[locale]/layout.tsx`, тому його немає на `/admin/*`. У Cloudflare **вимкніть автоматичну інʼєкцію Web Analytics** (Automatic setup / Inject beacon automatically): інакше Cloudflare може додати beacon на `/admin/` на рівні периметра, і код сайту це не зупинить. Використовуйте ручний snippet із токеном у `NEXT_PUBLIC_CF_BEACON_TOKEN`.

### Google Search Console

**Варіант A — meta-тег:** у Search Console виберіть HTML tag, скопіюйте лише значення `content` у `NEXT_PUBLIC_GSC_VERIFICATION`, виконайте `npm run build:prod` і `npm run deploy`. У HTML публічних сторінок зʼявиться `<meta name="google-site-verification" ...>`; на `/admin/` його немає.

**Варіант B — файл:** покладіть виданий Google файл, наприклад `google1234567890abcdef.html`, у `public/`, виконайте `npm run build:prod` і `npm run deploy`. Файл буде доступний за адресою `https://<домен>/google1234567890abcdef.html`.

## Приватна аналітика

Панель `/admin/` показує знеособлену статистику Cloudflare Web Analytics: перегляди, візити, країни, сторінки, джерела, пристрої, браузери й ОС. Beacon не читає поля форм, документи, чернетки, IBAN, картки чи паролі. Аналітика без cookie; Cloudflare не отримує вміст документів.

Якщо `/api/stats` повертає помилку, панель показує конкретну причину: яких змінних бракує, чи Cloudflare відхилив токен (401/403 або код 9106), чи це помилка GraphQL (400) із текстом і кодом. Технічні деталі також пишуться в лог Functions (`wrangler tail` або Logs у Pages).

Локально Functions перевіряються через Wrangler: створіть `.dev.vars` з тими самими змінними (не комітьте його), виконайте `npm run build`, потім `npm run dev:admin` і відкрийте <http://localhost:8788/admin/>. Панель доступна лише після входу; `/api/stats` без сесії повертає 401.

## Налаштування

Для локальної роботи створіть `.env.local` (не комітьте його):

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Для продакшену використовуйте `.env.production` (шаблон — `.env.example`) і `npm run build:prod`. Значення `NEXT_PUBLIC_SITE_URL` використовується для canonical, hreflang, Open Graph, robots і sitemap. Публічні сторінки статичні; API існує лише для приватної аналітики.

## Що всередині

- Next.js App Router, TypeScript, Tailwind CSS, next-intl.
- Статичний експорт: `output: "export"`, `trailingSlash: true`.
- PDF (pdfmake, PT Serif) і DOCX (docx) генеруються на клієнті.
- Чернетки зберігаються в `localStorage`; дані не надсилаються на сервер.
- Приватна аналітика: Cloudflare Web Analytics + Pages Functions, сесія власника в HttpOnly-cookie.
- Українська, англійська та польська версії з власними canonical і hreflang.

## Важливо

Шаблони надаються в ознайомчих цілях і не є юридичною консультацією. Тексти документів — українською; інтерфейс перекладено українською, англійською та польською.
