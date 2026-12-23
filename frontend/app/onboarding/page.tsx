import Link from 'next/link'
import { fa } from '@/lib/fa'
import { BrandMark } from '@/components/BrandMark'

const STEPS = [
  { title: fa.onboarding.step1Title, desc: fa.onboarding.step1Desc, href: '/register', cta: fa.onboarding.getStarted },
  { title: fa.onboarding.step2Title, desc: fa.onboarding.step2Desc, href: '/accounts', cta: fa.onboarding.addFirstAccount },
  { title: fa.onboarding.step3Title, desc: fa.onboarding.step3Desc, href: '/transactions', cta: fa.transactions.addTransaction },
  { title: fa.onboarding.step4Title, desc: fa.onboarding.step4Desc, href: '/budgets', cta: fa.budgets.createBudget },
] as const

export default function OnboardingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandMark subtitle="راهنمای شروع" />
          <div className="flex items-center gap-2">
            <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted">
              {fa.onboarding.signIn}
            </Link>
            <Link href="/dashboard" className="inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent/90">
              {fa.onboarding.goToDashboard}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mb-12 text-center sm:mb-16">
          <span className="eyebrow">شروع کار</span>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{fa.onboarding.title}</h1>
          <p className="mx-auto mt-3 max-w-xl leading-8 text-muted-foreground">{fa.onboarding.subtitle}</p>
        </div>

        <ol className="grid gap-4">
          {STEPS.map((step, i) => (
            <li key={step.href} className="card p-6 sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-sm font-extrabold text-accent">
                    {new Intl.NumberFormat('fa-IR').format(i + 1)}
                  </span>
                <div>
                    <h2 className="text-lg font-bold">{step.title}</h2>
                    <p className="mt-1.5 text-sm leading-7 text-muted-foreground">{step.desc}</p>
                  </div>
                </div>
                <Link href={step.href} className="inline-flex shrink-0 items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:bg-accent/90">
                  {step.cta}
                </Link>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-12 text-center">
          <p className="mb-4 text-sm text-muted-foreground">{fa.onboarding.alreadyHaveAccount}</p>
          <Link href="/login" className="inline-flex items-center rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium hover:bg-muted">
            {fa.common.signIn}
          </Link>
        </div>
      </main>

      <footer className="mt-auto border-t border-border/70 py-6">
        <div className="mx-auto max-w-4xl px-4 text-center text-sm text-muted-foreground">{fa.landing.footer}</div>
      </footer>
    </div>
  )
}
