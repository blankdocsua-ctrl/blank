# Публікація на GitHub

Репозиторій: **blankdocsua-ctrl/blank**. Локальна гілка — `main`. Репозиторій ще не підключено до GitHub, тому перші команди виконує власник.

## Перевірено перед публікацією

- У відстежуваних файлах немає значень `CF_API_TOKEN`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`.
- `.env.production` містить лише публічні `NEXT_PUBLIC_*`; секретів немає.
- `.dev.vars` у `.gitignore` і не відправляється.
- Сайт статичний, без серверної бази даних; дані форм не залишають браузер.

## Крок 1 — створити репозиторій

На GitHub: **New repository** → назва `blank` → **Create repository**. Не додавайте README, .gitignore чи ліцензію, щоб не створити зайвий перший коміт.

## Крок 2 — підключити й відправити

У папці `C:\Projects\Generate Documents` відкрийте PowerShell і виконайте по одній команді:

```
git remote add origin https://github.com/blankdocsua-ctrl/blank.git
```

```
git push -u origin main
```

Під час першого входу GitHub попросить логін і **Personal Access Token** замість пароля.

## Крок 3 — зробити репозиторій публічним

**Settings** → **Danger Zone** → **Change repository visibility** → **Change to public** → підтвердити назву репозиторію.

## Крок 4 — додати topics

На головній сторінці репозиторію — шестерня біля **Topics**. Додайте по одному:

```
ukraine
```

```
documents
```

```
generator
```

```
nextjs
```

```
typescript
```

```
pdf
```

```
docx
```

```
privacy
```

```
static-site
```

```
dark-mode
```

Натисніть **Save changes**.

## Перевірка після публікації

У репозиторії має бути видно:

- 20 документів у 7 категоріях;
- 8 інструментів і 11 сторінок інструментів;
- 6 форматів завантаження;
- темну тему й живе прев'ю A4;
- README українською та `LAUNCH.md`;
- 102 URL у sitemap після збірки.

## Оновлення сайту надалі

По одній команді:

```
npm run lint
```

```
npm run typecheck
```

```
npm run build:prod
```

```
npm run verify:urls
```

```
npm run deploy
```

`npm run deploy` публікує у **Production** (гілка `blank-ua`). `verify:urls` має показати `102 сторінки, 102 URL у sitemap` і домен `https://blank-ua.pages.dev`.

## Секрети для Cloudflare Pages

Їх не можна додавати в GitHub. Значення задаються лише в Cloudflare Pages → Settings → Environment variables → Production. Повний порядок — у `LAUNCH.md`.
