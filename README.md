# پیش‌بین (Pishbin)

**دستیار هوشمند مدیریت مالی برای کسب‌وکارهای کوچک و متوسط ایرانی**

خیلی از صاحبان کسب‌وکار وقت و تخصص یک حسابدار حرفه‌ای را ندارند، اما باید همیشه بدانند «الان چقدر پول داریم؟» و «تا کِی دوام می‌آوریم؟». **پیش‌بین** دقیقاً همین کار را می‌کند: حساب‌ها، تراکنش‌ها، چک‌ها و بودجه‌ها را در یک‌جا جمع می‌کند و با یک نگاه ساده نشان می‌دهد وضعیت نقدینگی کسب‌وکار در ۳۰ روز آینده چطور خواهد بود.

پروژه از دو بخش تشکیل شده: **بک‌اند** (سرور و پایگاه‌داده، با FastAPI) و **فرانت‌اند** (رابط کاربری وب، با Next.js).

## چه کارهایی می‌توان با پیش‌بین انجام داد؟

- 🔐 ورود امن به حساب کاربری، همراه با **تأیید دومرحله‌ای** برای امنیت بیشتر
- 🏢 مدیریت چند کسب‌وکار یا شعبه با یک حساب کاربری
- 💳 ثبت و مدیریت حساب‌های بانکی (جاری، پس‌انداز، کارت اعتباری و ...)
- 🧾 ثبت و دسته‌بندی تراکنش‌های درآمد و هزینه
- 📊 تعیین بودجه برای هر دسته‌بندی و پیگیری میزان خرج نسبت به آن
- 🎯 تعریف اهداف مالی (مثلاً پس‌انداز) و دیدن پیشرفت آن‌ها
- 📩 خواندن خودکار پیامک‌های بانکی و تبدیل آن‌ها به تراکنش
- 🔁 مدیریت تراکنش‌های تکرارشونده مثل اجاره یا حقوق ماهانه
- 🧿 ثبت و پیگیری چک‌های صادرشده و دریافتی
- 🔗 تطبیق خودکار صورت‌حساب بانکی با تراکنش‌های ثبت‌شده
- 💰 پرداخت آنلاین امن با درگاه زرین‌پال
- 🔔 هشدارهای مالی و امکان پشتیبان‌گیری از اطلاعات
- 📈 داشبورد ساده با خلاصه وضعیت مالی، گزارش‌ها و پیش‌بینی هزینه‌ها

## پشته فناوری

### بک‌اند
- FastAPI — فریم‌ورک وب پایتون
- SQLAlchemy — ORM برای عملیات دیتابیس
- PostgreSQL — دیتابیس
- JWT + TOTP (2FA) — احراز هویت
- Pydantic — اعتبارسنجی داده

### فرانت‌اند
- Next.js 15+ — فریم‌ورک React
- TypeScript — type safety
- Tailwind CSS — استایل‌دهی
- Zod — اعتبارسنجی schema
- Recharts — نمایش داده

## UI backlog delivery — October 2026

- Shared token-based glass surfaces, cards, loading buttons, native confirmation dialogs, reduced-motion/transparency fallbacks, and Persian theme labels reuse the existing component APIs.
- Responsive RTL navigation includes section search, active-route semantics, environment labeling, offline feedback, and on-demand invoice/check/budget follow-ups. Alerts describe registered documents, not sent reminders or realtime notifications. Data remains scoped to the signed-in user across businesses.
- Invoice/check tables provide search, sortable columns, 25-row client-side pagination, sticky headers, document deep links, localized dates, settlement context, and confirmation before cancellation/bounce/void actions. Pagination bounds rendered rows, not API response size. No new bulk writes or exports were added.
- The decision desk shows baseline/scenario cash-position charts with distinct line styles and equivalent daily tables. Calculations, source-exclusive receipt assumptions, settlement APIs, and authorization remain unchanged.
- Shared Persian/English errors distinguish permission, validation, conflict, throttling, network, and system failures without displaying raw server exceptions. System-theme changes update the document; unavailable preference storage no longer breaks theme initialization.

### Validation

```bash
npm --prefix frontend ci --ignore-scripts --no-audit --no-fund
npm --prefix frontend run prisma:generate
npm --prefix frontend run test:regression
npm --prefix frontend run typecheck
```

Tests cover calculation/auth/settlement regressions, component markup, bounded tables, sorting/search, deep-linked pages, safe errors, and system-theme changes. They do not replace browser interaction tests.

### Remaining backlog and acceptance gates

This is not completion of all 18 backlog sections. The existing decision desk supplies financial KPIs, collections, observed customer behavior, and simulations; a replacement legacy dashboard, transaction-table migration, advanced/saved filters, complete field-level form validation, and a full primary-screen RTL/accessibility audit remain. Business switching, invoice attachments/line items/partial payments, document matching, persisted scenarios, scheduled reminders/preferences, and richer audit/role-based redaction need supported data contracts and product rules rather than mock financial workflows. No artificial risk scores or confidence values were introduced.

Browser screenshots, keyboard/screen-reader interaction, rendered light/dark contrast, responsive visual regression, Core Web Vitals, production build, and live PostgreSQL checks were not run in this environment. WCAG AA and performance acceptance are therefore not certified. Existing CI was not changed.

## Visual identity and data trust — December 2026

- The interface now uses a "paper and lapis" light theme and a "night ink" dark theme, with self-hosted Vazirmatn (variable font, no external font request), semantic tokens for success/warning/destructive states, and a rewritten landing and sign-in screen.
- Live pages no longer import any fabricated sample ledger (`frontend/lib/mock-data.ts` was removed). Failed or incomplete API reads show an explicit error state instead of plausible numbers. The only synthetic dataset is the opt-in, resettable `/decisions/lab`, which never reads live records or writes anything.
- Cheques can be linked to a customer from the cheque form. The backend verifies that both the account and the customer belong to the signed-in user on create (`404` otherwise) and on update (`400` otherwise); a foreign customer id cannot be saved. Linked received cheques now feed the customer's payment-behaviour section by id, not by counterparty name.
- Collection priority reasons and follow-up drafts use Persian digits. Overdue promises rank first, and displayed queue order follows the transparent score.

## شروع کار

### پیش‌نیازها

- Python 3.11+
- Node.js 18+
- PostgreSQL 15+ (یا از Docker استفاده کنید)
- Docker و Docker Compose (اختیاری)

### راه‌اندازی بک‌اند

۱. ورود به پوشه backend:
```bash
cd backend
```

۲. ساخت محیط مجازی:
```bash
python -m venv venv
source venv/bin/activate  # در ویندوز: venv\Scripts\activate
```

۳. نصب وابستگی‌ها:
```bash
pip install -r requirements.txt
```

۴. ساخت فایل `.env` در پوشه backend (نمونه: `backend/.env.example`). **PostgreSQL الزامی است.**
```env
# فقط برای dev محلی — این مقادیر default هرگز نباید در production استفاده شوند
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/personalfinance
AUTO_CREATE_DB=true
SECRET_KEY=your-secret-key-change-in-production
DEBUG=true
```
مطمئن شوید PostgreSQL در حال اجراست و دیتابیس ساخته شده (مثلاً `createdb personalfinance`).

> **Production:** `DEBUG=false`, `SECRET_KEY` و `DATABASE_URL` واقعی الزامی است — اگر این مقادیر default باقی بمانند، اپلیکیشن در startup fail می‌کند (`app/core/config.py`).

۵. راه‌اندازی دیتابیس (یکی را انتخاب کنید):
   - **شروع سریع (فقط ساخت جدول‌ها):** `python -m app.db.init_db`
   - **حالت Production (مایگریشن با Alembic):**
     `alembic upgrade head`
     برای ساخت مایگریشن جدید بعد از تغییر مدل‌ها: `alembic revision --autogenerate -m "description"`

۶. اجرای سرور توسعه:
```bash
uvicorn app.main:app --reload
```

API روی `http://localhost:8000` در دسترس است.
مستندات API: `http://localhost:8000/docs`

### راه‌اندازی فرانت‌اند

۱. ورود به پوشه frontend:
```bash
cd frontend
```

۲. نصب وابستگی‌ها:
```bash
npm install
```

۳. ساخت فایل `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

۴. اجرای سرور توسعه:
```bash
npm run dev
```

فرانت‌اند روی `http://localhost:3000` در دسترس است.

### راه‌اندازی با Docker

کل پروژه (Postgres + بک‌اند + فرانت‌اند) با یک فرمان بالا می‌آید:

```bash
docker compose up -d --build
```

- Backend API: `http://localhost:8000` (مستندات: `/docs`)
- Frontend: `http://localhost:3000`
- Postgres: پورت میزبان `5433`

فایل `docker-compose.override.yml` به‌صورت خودکار در حالت توسعه لود می‌شود (پورت‌ها، mount زنده کد بک‌اند و `--reload`). برای production:

```bash
cp .env.example .env   # SECRET_KEY، POSTGRES_PASSWORD، CORS_ORIGINS، NEXT_PUBLIC_API_URL
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

در این حالت فقط nginx روی پورت ۸۰ منتشر می‌شود، مایگریشن‌های Alembic هنگام بالا آمدن بک‌اند اجرا می‌شوند و هر سه سرویس healthcheck دارند.

> `NEXT_PUBLIC_API_URL` و `NEXT_PUBLIC_APP_ENV` در زمان **build** داخل باندل فرانت‌اند قرار می‌گیرند؛ بعد از تغییرشان ایمیج فرانت‌اند را دوباره build کنید.

بیلد بک‌اند با `pip` و بیلد فرانت‌اند با `npm ci` ابتدا رجیستری رسمی را امتحان می‌کنند و اگر در دسترس نبود، خودکار سراغ mirror عمومی می‌روند (pip: `pypi.org` و سپس `mirror-pypi.runflare.com`؛ npm: `registry.npmjs.org` و سپس `mirror-npm.runflare.com`). بنابراین روی شبکه‌هایی که `pypi.org` در دسترس نیست، `docker compose up -d --build` بدون تنظیم اضافه کار می‌کند. اگر ترتیب دیگری می‌خواهید یا mirror داخلی دارید، در `.env` تنظیم کنید:

```bash
PIP_INDEX_URL=https://your-trusted-mirror.example/simple          # اول امتحان می‌شود
PIP_FALLBACK_INDEX_URLS=https://your-trusted-mirror.example/simple # جایگزین fallback پیش‌فرض
NPM_REGISTRY=https://registry.example.com
NPM_FALLBACK_REGISTRIES=https://registry.example.com
docker compose build backend && docker compose up -d
```

اگر هر دو رجیستری در دسترس نباشند، خروجی بیلد آدرس‌هایی را که امتحان شده نشان می‌دهد. توضیح بررسی اتصال و گزینه‌های `PIP_TRUSTED_HOST` در **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** آمده است.

تصویر پایهٔ کانتینرها هم در `.env` قابل تنظیم است (`PYTHON_IMAGE`، `NODE_IMAGE`، `POSTGRES_IMAGE`، `NGINX_IMAGE`)؛ اگر Docker Hub در دسترس نبود، آن‌ها را به یک mirror مورد اعتماد اشاره دهید. خطای `no match for platform in manifest` و `SSL connection timeout` در `git pull` معمولاً ریشه در شبکه/پروکسی دارد نه Dockerfile؛ راهنمای گام‌به‌گام در بخش «Base images, Docker Hub and the "no match for platform" error» در **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** آمده است.

جزئیات کامل (متغیرها، مایگریشن، Prisma اختیاری، health check) در **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** آمده است.

## ساختار پروژه

```
pishbin/
├── backend/
│   ├── app/
│   │   ├── api/v1/        # endpoint های API
│   │   ├── core/          # پیکربندی هسته
│   │   ├── db/            # راه‌اندازی دیتابیس
│   │   ├── models/        # مدل‌های SQLAlchemy
│   │   ├── schemas/       # اسکیمای Pydantic
│   │   └── services/      # منطق کسب‌وکار
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── app/               # پوشه app در Next.js
│   ├── components/        # کامپوننت‌های React
│   └── lib/               # ابزارهای کمکی
├── docs/                  # مستندات
├── docker/postgres/init/  # ساخت دیتابیس اختیاری Prisma
├── nginx/                 # reverse proxy پروداکشن
├── docker-compose.yml
├── docker-compose.override.yml   # توسعه
└── docker-compose.prod.yml       # production
```

## مسیرهای API

فهرست کامل و دقیق همه مسیرهای API در **[docs/API_SPEC.md](docs/API_SPEC.md)** موجود است. چند نمونه از مهم‌ترین‌ها:

- `POST /api/v1/auth/register` — ثبت‌نام کاربر جدید
- `POST /api/v1/auth/login` — ورود و دریافت توکن
- `GET /api/v1/auth/me` — اطلاعات کاربر فعلی
- `GET/POST /api/v1/businesses` — لیست/ساخت کسب‌وکار (چند شعبه/کسب‌وکار)، `POST /api/v1/businesses/{id}/set-default` برای سوییچ
- `GET/POST /api/v1/accounts` — لیست/ساخت حساب (هر حساب متعلق به یک کسب‌وکار است)
- `GET/POST /api/v1/transactions` — لیست/ساخت تراکنش
- `GET/POST /api/v1/budgets` — لیست/ساخت بودجه
- `GET/POST /api/v1/goals` — لیست/ساخت هدف مالی
- `GET/POST /api/v1/recurring` — تراکنش تکرارشونده
- `GET/POST /api/v1/checks` — ثبت/مشاهده چک (صادره/دریافتی)، `GET /api/v1/checks/cash-flow-forecast` برای چک‌های در جریان تا N روز آینده
- `POST /api/v1/reconciliation/bank-statement` — آشتی‌سازی خودکار صورت‌حساب بانکی (CSV) با تراکنش‌های ثبت‌شده و گزارش ردیف‌های تطبیق‌نیافته
- `POST /api/v1/banking-messages` — استخراج تراکنش از پیامک بانکی
- `POST /api/v1/payments/*` — پرداخت زرین‌پال
- `GET /api/v1/dashboard/summary` — خلاصه داشبورد
- `GET /api/v1/reports/*` — گزارش‌ها

## توسعه

نقشه‌راه توسعه فازبندی‌شده در [docs/PHASES.md](docs/PHASES.md) و از طریق [GitHub issues](https://github.com/massoudsh/pishbin/issues) پیگیری می‌شود. مسیرهای کاربری (flow های تراکنش، حساب، بودجه، هدف، احراز هویت) در [docs/USER_FLOWS.md](docs/USER_FLOWS.md) آمده است.

### اجرای تست‌ها
```bash
# تست‌های بک‌اند
cd backend
pytest

# تست‌های فرانت‌اند
cd frontend
npm test
```

### فرمت‌دهی کد
```bash
# بک‌اند
black app/
isort app/

# فرانت‌اند
npm run lint
npm run format
```

## مجوز

MIT
