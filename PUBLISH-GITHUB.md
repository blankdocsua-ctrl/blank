# Публікація на GitHub

Проєкт повністю готовий до публікації: історія чиста, секретів немає, README написаний.

## Що залишилось зробити власнику (3 кроки)

### Крок 1 — підключити репозиторій

Відкрийте в папці `C:\Projects\Generate Documents` термінал (правий клік по порожньому місцю папки →
«Відкрити в терміналі») і виконайте по одному рядку:

```
git remote add origin https://github.com/blankdocsua-ctrl/blank.git
```

```
git push -u origin main
```

Під час першого `push` GitHub попросить увійти. Найпростіше — увести свій логін і
**Personal Access Token** замість пароля (GitHub давно не приймає звичайний пароль).

Якщо репозиторію `blank` ще не існує — спершу створіть його:
GitHub → **New repository** → назва `blank` → **Create repository** (без README, без .gitignore,
без ліцензії — щоб не створився зайвий перший коміт).

### Крок 2 — зробити репозиторій публічним

У репозиторії: **Settings** → прокрутити вниз до **Danger Zone** →
**Change repository visibility** → **Change to public** → підтвердити, вписавши назву репозиторію.

### Крок 3 — додати topics

На головній сторінці репозиторію, праворуч біля опису, натисніть ⚙️ (шестерня) біля **Topics**
і додайте по одному:

```
ukraine
documents
generator
nextjs
typescript
pdf
docx
privacy
static-site
```

Натисніть **Save changes**.

---

## Перевірено перед публікацією

- У файлах, які відправляються на GitHub, **немає секретів**: `CF_API_TOKEN`, `ADMIN_PASSWORD`,
  `ADMIN_SESSION_SECRET` трапляються лише як назви змінних і в документації, без значень.
- `.env.production` містить лише публічні `NEXT_PUBLIC_*` (домен сайту); решта полів порожні.
- `.dev.vars`, `.env*` (крім шаблонів) і теки знімків — у `.gitignore` і не відправляються.
- Гілка називається `main`.

## Надалі: оновлення сайту

```
npm run lint
npm run typecheck
npm run build:prod
npm run verify:urls
npm run deploy
```

`npm run deploy` публікує збірку у **Production** (гілка `blank-ua`). Перевірка `verify:urls`
має видати `78 сторінок, 78 URL у sitemap` і домен `https://blank-ua.pages.dev`.
