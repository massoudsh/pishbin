'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { fa } from '@/lib/fa'
import { BrandMark } from '@/components/BrandMark'
import { Button } from '@/components/ui/button'

const inputClass = 'block w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground'

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<'password' | '2fa'>('password')
  const [tempToken, setTempToken] = useState('')
  const [code, setCode] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (step === 'password') {
        const result = await apiClient.login(username, password)
        if ('requires_2fa' in result && result.requires_2fa) {
          setTempToken(result.temp_token)
          setStep('2fa')
        } else {
          router.push('/dashboard')
        }
      } else {
        await apiClient.verify2faLogin(tempToken, code)
        router.push('/dashboard')
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || fa.auth.loginFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-5xl overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--glass-shadow)] lg:grid-cols-[1.05fr_1fr]">
        <aside className="hero-panel hidden flex-col justify-between border-0 !rounded-none p-10 lg:flex">
          <BrandMark />
          <div className="relative space-y-4">
            <span className="eyebrow">میز تصمیم مالی</span>
            <h1 className="text-3xl font-extrabold leading-[1.35]">قبل از تصمیم،<br /><span className="text-accent">فردا را ببین.</span></h1>
            <p className="max-w-sm leading-8 text-muted-foreground">
              فاکتورها، چک‌ها و مانده حساب‌هایتان را روی یک میز ببینید و اثر تصمیم امروز را روی نقدینگی فردا بسنجید.
            </p>
          </div>
          <p className="relative text-xs leading-6 text-muted-foreground">همهٔ اعداد از اسناد واقعی حساب شما می‌آید.</p>
        </aside>

        <main className="flex flex-col justify-center p-6 sm:p-10">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-8 lg:hidden">
              <BrandMark />
            </div>
            <span className="eyebrow">ورود به حساب</span>
            <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">{fa.auth.signInToPishbin}</h2>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              {error && (
                <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              {step === '2fa' ? (
                <div className="space-y-4">
                  <p className="text-sm leading-7 text-muted-foreground">{fa.auth.enter2faCode}</p>
                  <div>
                    <label htmlFor="code" className="sr-only">{fa.auth.twoFactorCode}</label>
                    <input
                      id="code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="۰۰۰۰۰۰"
                      className={`${inputClass} text-center text-lg tracking-[.5em]`}
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                  <button type="button" onClick={() => { setStep('password'); setCode(''); setTempToken(''); setError('') }} className="text-sm font-medium text-accent hover:underline">
                    {fa.common.cancel}
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="username" className="mb-1.5 block text-sm font-medium">{fa.auth.username}</label>
                      <input
                        id="username"
                        name="username"
                        type="text"
                        required
                        autoComplete="username"
                        className={inputClass}
                        placeholder={fa.auth.username}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="password" className="mb-1.5 block text-sm font-medium">{fa.auth.password}</label>
                      <input
                        id="password"
                        name="password"
                        type="password"
                        required
                        autoComplete="current-password"
                        className={inputClass}
                        placeholder={fa.auth.password}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <Link href="/forgot-password" className="font-medium text-accent hover:underline">{fa.auth.forgotPassword}</Link>
                    <Link href="/register" className="text-muted-foreground hover:text-foreground">{fa.auth.dontHaveAccount}</Link>
                  </div>
                </>
              )}
              <Button
                type="submit"
                size="lg"
                loading={loading}
                disabled={step === '2fa' && code.length !== 6}
                className="w-full"
              >
                {step === '2fa' ? (loading ? fa.auth.signingIn : fa.auth.verify) : (loading ? fa.auth.signingIn : fa.common.signIn)}
              </Button>
            </form>

            <p className="mt-8 text-center text-sm text-muted-foreground">
              <Link href="/" className="hover:text-foreground">بازگشت به صفحهٔ اصلی</Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  )
}
