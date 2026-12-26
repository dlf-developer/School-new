'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, AlertCircle, ArrowLeft, Lock, KeyRound } from 'lucide-react'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('admin@dlfschools.com')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (res.ok) router.push('/admin')
      })
      .catch(() => {})
  }, [router])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed. Please verify credentials.')
      }

      router.push('/admin')
      router.refresh()
    } catch (err) {
      setError(err.message)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-brand-bg text-brand-charcoal flex flex-col font-sans relative overflow-hidden">
      {/* Subtle Brand Ambient Glows matching public site */}
      <div className="absolute top-0 left-1/4 w-[460px] h-[460px] ambient-glow-1 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[460px] h-[460px] ambient-glow-2 rounded-full blur-3xl pointer-events-none" />

      {/* Matching Top Utility Strip */}
      <div className="w-full bg-brand-greenDeep text-white/90 text-xs py-2.5 px-6 flex items-center justify-between relative z-10">
        <span className="font-semibold tracking-wide">Darbari Lal Foundation &middot; Content Portal</span>
        <a
          href="/"
          className="inline-flex items-center gap-1.5 text-brand-goldlight hover:text-white transition-colors font-semibold"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Website
        </a>
      </div>

      {/* Centered Login Card */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 relative z-10">
        <div className="w-full max-w-md bg-white border border-brand-greenDeep/12 rounded-3xl p-8 sm:p-10 shadow-xl shadow-brand-greenDeep/5">
          {/* Crest & Title */}
          <div className="text-center mb-8 space-y-3">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-brand-bg border border-brand-gold/30 shadow-sm flex items-center justify-center p-2">
              <img
                src="/media/images/dlf-crest.webp"
                alt="Darbari Lal Foundation Crest"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-brand-greenDeep">
                DLF Schools Admin
              </h1>
              <p className="text-xs text-brand-muted mt-1 font-medium">
                Sign in to manage Darbari Lal Foundation, DLPS &amp; DLWS content
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl flex items-start gap-2.5 text-xs font-medium">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-brand-charcoal"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@dlfschools.com"
                className="w-full bg-white text-brand-charcoal border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-greenDeep focus:ring-2 focus:ring-brand-greenDeep/15 transition-colors placeholder:text-brand-muted/70"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-brand-charcoal"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-white text-brand-charcoal border border-gray-200 rounded-xl pl-4 pr-11 py-3 text-sm focus:outline-none focus:border-brand-greenDeep focus:ring-2 focus:ring-brand-greenDeep/15 transition-colors placeholder:text-brand-muted/70"
                  required
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-brand-muted hover:text-brand-greenDeep transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {process.env.NODE_ENV === 'development' &&
              process.env.NEXT_PUBLIC_DEV_ADMIN_EMAIL &&
              process.env.NEXT_PUBLIC_DEV_ADMIN_PASSWORD && (
              <button
                type="button"
                onClick={() => {
                  setEmail(process.env.NEXT_PUBLIC_DEV_ADMIN_EMAIL)
                  setPassword(process.env.NEXT_PUBLIC_DEV_ADMIN_PASSWORD)
                  setError('')
                }}
                className="w-full py-2.5 rounded-xl bg-brand-greenDeep/8 border border-brand-greenDeep/25 text-brand-greenDeep hover:bg-brand-greenDeep/15 text-xs font-semibold tracking-wider uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Fill Dev Credentials
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white font-semibold transition-colors shadow-md shadow-brand-greenDeep/15 flex items-center justify-center gap-2 text-sm disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-2"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 text-brand-goldlight" />
                  <span>Sign In to Dashboard</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-gray-100 text-center">
            <p className="text-xs text-brand-muted">
              Secured with encrypted password hashing &amp; HTTP-only sessions.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
