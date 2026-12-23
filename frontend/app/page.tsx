import Link from 'next/link'
import { BrandMark } from '@/components/BrandMark'

const features = [
  {
    title: 'میز تصمیم نقدینگی',
    body: 'فاکتورها، چک‌ها و مانده حساب‌ها را کنار هم می‌گذارد و می‌گوید امروز کدام کار بیشترین اثر را روی نقدینگی دارد.',
    tag: 'تصمیم روزانه',
  },
  {
    title: 'آزمایش تصمیم و سناریو',
    body: 'اثر یک خرید، تعویق دریافت یا کاهش وصول را روی روزهای آینده بسنجید؛ پایه و سناریو کنار هم، بدون حدس.',
    tag: 'شبیه‌سازی',
  },
  {
    title: 'صف وصول و رفتار مشتریان',
    body: 'اولویت پیگیری از روی تأخیر واقعی، چک برگشتی، سابقه پرداخت و قول پرداخت گذشته ساخته می‌شود؛ شفاف و قابل توضیح.',
    tag: 'مطالبات',
  },
  {
    title: 'افق ۱۳ هفته',
    body: 'جریان نقد هفتگی را تا سه ماه آینده ببینید و پیش از رسیدن به کف نقدینگی، از کسری احتمالی باخبر شوید.',
    tag: 'برنامه‌ریزی',
  },
  {
    title: 'چک‌ها، تعهدات و تطبیق بانکی',
    body: 'چک‌های صادره و دریافتی، برگه‌های بانکی و تراکنش‌ها را تطبیق دهید تا تصویر نقدینگی روی سند واقعی بایستد.',
    tag: 'کنترل',
  },
  {
    title: 'کیفیت داده و آمادگی',
    body: 'قبل از تصمیم می‌گوییم کدام داده ناقص است؛ اگر محاسبه به دلیل واحد پول یا حساب نامعتبر ممکن نیست، صریح اعلام می‌شود.',
    tag: 'اعتماد',
  },
]

const pillars = [
  {
    title: 'فقط دادهٔ خود شما',
    body: 'در مسیرهای واقعی هیچ عدد نمونه یا ساختگی نشان نمی‌دهیم. اگر سرور در دسترس نباشد، خطای صریح و گزینهٔ تلاش دوباره می‌بینید.',
  },
  {
    title: 'قابل توضیح، نه جعبه سیاه',
    body: 'هر اولویت و هر هشدار با دلیلش می‌آید: چند روز تأخیر، کدام چک، کدام فرض سناریو. عدد بی‌منبع جایی در تصمیم ندارد.',
  },
  {
    title: 'آزمایشگاه جدا و برچسب‌دار',
    body: 'برای یادگیری، آزمایشگاه نقدینگی با دادهٔ کاملاً ساختگی و برچسب روشن وجود دارد؛ جدا از حساب شما و فقط با انتخاب خودتان.',
  },
]

const steps = [
  { n: '۰۱', title: 'حساب و اسناد را وصل کنید', body: 'حساب‌ها، فاکتورها و چک‌ها را ثبت یا از فایل وارد کنید.' },
  { n: '۰۲', title: 'تصویر نقدینگی را ببینید', body: 'میز تصمیم، تعهدات و مطالبات را روی یک تقویم کنار هم می‌آورد.' },
  { n: '۰۳', title: 'تصمیم را بسنجید و اجرا کنید', body: 'سناریو را تغییر دهید، صف وصول را پیگیری کنید و نتیجه را بسنجید.' },
]

function FeatureIcon({ index }: { index: number }) {
  const paths = [
    'M4 18h16M7 14l3-4 3 3 4-6',
    'M5 7h14v10H5zM9 17v3M15 17v3',
    'M6 6h12M6 12h8M6 18h5M17 9l2 2 3-3',
    'M4 6h16M4 12h16M4 18h16M8 4v4M14 10v4M18 16v4',
    'M6 4h12v16H6zM9 9h6M9 13h6',
    'M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7z',
  ]
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[index % paths.length]} />
    </svg>
  )
}

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandMark subtitle="میز تصمیم مالی" />
          <nav aria-label="بخش‌های صفحه" className="hidden items-center gap-1 md:flex">
            <a href="#features" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">قابلیت‌ها</a>
            <a href="#trust" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">اعتماد به داده</a>
            <a href="#how" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">شروع کار</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">ورود</Link>
            <Link href="/register" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground shadow-sm hover:bg-accent/90">شروع رایگان</Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.1fr_.9fr] lg:px-8 lg:pb-24">
            <div>
              <span className="eyebrow">کوپایلوت تصمیم‌سازی مالی برای کسب‌وکار ایرانی</span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.25] tracking-tight sm:text-5xl lg:text-[3.4rem]">
                قبل از تصمیم،
                <br />
                <span className="text-accent">فردا را ببین.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
                فاکتور، چک و مانده حساب‌ها را از پراکندگی خارج کنید و روی یک میز ببینید. پیش‌بین کمک می‌کند بدانید امروز کدام تصمیم نقدینگی فردا را امن‌تر می‌کند — با عددی که از اسناد واقعی خودتان می‌آید.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link href="/register" className="inline-flex h-12 items-center justify-center rounded-xl bg-accent px-6 text-base font-semibold text-accent-foreground shadow-sm hover:bg-accent/90">
                  ساخت حساب و شروع
                </Link>
                <Link href="/login" className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-surface px-6 text-base font-medium text-foreground hover:bg-muted">
                  ورود به حساب
                </Link>
                <Link href="/onboarding" className="inline-flex h-12 items-center justify-center rounded-xl px-4 text-sm font-medium text-accent hover:bg-accent/10">
                  راهنمای شروع
                </Link>
              </div>
              <p className="mt-6 flex items-start gap-2 text-sm leading-7 text-muted-foreground">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                بدون دادهٔ نمونه در فضای کاری واقعی؛ اگر اتصال برقرار نشود، به‌جای عدد ساختگی خطا می‌بینید.
              </p>
            </div>

            <div className="relative" aria-label="نمای شماتیک میز تصمیم" role="img">
              <div className="hero-panel p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">میز تصمیم</p>
                    <p className="mt-1 text-lg font-extrabold">یک تصویر از نقدینگی فردا</p>
                  </div>
                  <span className="rounded-full bg-accent/10 px-3 py-1 text-[11px] font-semibold text-accent">سند واقعی</span>
                </div>

                <div className="mt-5 space-y-3">
                  {[
                    ['فاکتورها و مطالبات', 'چه کسی، چه زمانی پرداخت می‌کند؟'],
                    ['چک‌ها و تعهدات', 'کدام روز باید چقدر کنار بگذارم؟'],
                    ['مانده حساب‌ها', 'امروز دقیقاً چقدر در دسترس دارم؟'],
                  ].map(([title, hint], i) => (
                    <div key={title} className="flex items-center gap-4 rounded-2xl border border-border bg-surface/85 p-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                        <FeatureIcon index={i} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-foreground">{title}</p>
                        <p className="mt-0.5 text-xs leading-6 text-muted-foreground">{hint}</p>
                      </div>
                      <span className="hidden h-2 w-2 shrink-0 rounded-full bg-accent sm:block" aria-hidden="true" />
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl bg-accent p-4 text-accent-foreground">
                  <p className="text-[11px] font-semibold opacity-80">خروجی امروز</p>
                  <p className="mt-1 text-sm font-bold leading-7">برنامهٔ پرداخت، صف وصول و اثر سناریو — همه روی یک صفحه</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-t border-border/70 bg-surface/45">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <span className="eyebrow">قابلیت‌ها</span>
            <h2 className="mt-4 max-w-2xl text-3xl font-extrabold sm:text-4xl">از دفتر پراکنده تا تصمیم روشن.</h2>
            <p className="mt-4 max-w-2xl leading-8 text-muted-foreground">
              هر بخش برای یک سؤال مشخص ساخته شده است؛ نه داشبورد تزئینی. پاسخ‌ها از همان اسنادی می‌آید که ثبت کرده‌اید.
            </p>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, index) => (
                <article key={feature.title} className="card flex flex-col p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                      <FeatureIcon index={index} />
                    </span>
                    <span className="text-[11px] font-semibold text-muted-foreground">{feature.tag}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{feature.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="trust" className="border-t border-border/70">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[.9fr_1.1fr] lg:px-8 lg:py-20">
            <div>
              <span className="eyebrow">قرارداد اعتماد</span>
              <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">عددی که نمی‌توانید توضیح دهید، تصمیم نیست.</h2>
              <p className="mt-4 leading-8 text-muted-foreground">
                تصمیم مالی بر پایهٔ عدد اشتباه گران تمام می‌شود. به همین دلیل پیش‌بین دادهٔ ساختگی را در مسیر واقعی پنهان نمی‌کند و هر محاسبه را با فرض و سندش نشان می‌دهد.
              </p>
            </div>
            <div className="space-y-3">
              {pillars.map((pillar, i) => (
                <div key={pillar.title} className="card flex gap-4 p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-sm font-extrabold text-accent">
                    {['۰۱', '۰۲', '۰۳'][i]}
                  </span>
                  <div>
                    <h3 className="text-base font-bold">{pillar.title}</h3>
                    <p className="mt-1.5 text-sm leading-7 text-muted-foreground">{pillar.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="border-t border-border/70 bg-surface/45">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <span className="eyebrow">شروع کار</span>
            <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">سه قدم تا اولین تصمیم مبتنی بر داده.</h2>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map(step => (
                <div key={step.n} className="card relative overflow-hidden p-6">
                  <span className="text-4xl font-extrabold text-accent/25" aria-hidden="true">{step.n}</span>
                  <h3 className="mt-3 text-lg font-bold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
            <div className="hero-panel mt-12 flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-extrabold sm:text-3xl">تصمیم امروز را به فردای امن‌تر وصل کنید.</h2>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">حساب بسازید، اسناد را وارد کنید و میز تصمیم را ببینید.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/register" className="inline-flex h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground hover:bg-accent/90">شروع رایگان</Link>
                <Link href="/decisions" className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-surface px-5 text-sm font-medium hover:bg-muted">ورود به میز تصمیم</Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/70 bg-surface/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <BrandMark />
          <p className="text-center leading-7">پیش‌بین — میز تصمیم مالی برای کسب‌وکارهای کوچک و متوسط ایرانی.</p>
        </div>
      </footer>
    </div>
  )
}
