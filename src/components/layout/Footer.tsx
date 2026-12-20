import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Mail, MapPin, Phone, Send } from 'lucide-react'
import { navLinks } from '@/data/navigation'
import { useStoreSettings } from '@/features/storeSettings/useStoreSettings'
import {
  formatStoreAddress,
  resolveStoreName,
  safeExternalUrl,
} from '@/features/storeSettings/defaults'
import type { StoreSocialLinks } from '@/types/api'

const DEFAULT_FOOTER_DESCRIPTION =
  'Experience the quickest way to shop, a personalized homepage and exclusive discounts.'

const SOCIAL_PLATFORMS: ReadonlyArray<{
  key: keyof StoreSocialLinks
  label: string
}> = [
  { key: 'website', label: 'Website' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'x', label: 'X' },
  { key: 'youtube', label: 'YouTube' },
]

export function Footer() {
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const { settings } = useStoreSettings()

  const storeName = resolveStoreName(settings.storeName)
  const description = settings.description?.trim() || DEFAULT_FOOTER_DESCRIPTION
  const contactEmail = settings.contactEmail?.trim() || null
  const phoneNumber = settings.phoneNumber?.trim() || null
  const formattedAddress = formatStoreAddress(settings.address)

  const socialEntries = SOCIAL_PLATFORMS.map(({ key, label }) => {
    const href = safeExternalUrl(settings.socialLinks?.[key])
    return href ? { key, label, href } : null
  }).filter((entry): entry is NonNullable<typeof entry> => entry !== null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!email.trim()) return
    setSubscribed(true)
    setEmail('')
  }

  return (
    <footer className="mt-12 bg-ink text-canvas sm:mt-16">
      {/* ============ DARK BAND: Newsletter + Contact + Links ============ */}
      <div className="relative overflow-hidden">
        {/* Giant faint LOMOR watermark */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
        >
          <span className="whitespace-nowrap text-[34vw] font-black uppercase leading-none tracking-tighter text-white/[0.035] sm:text-[26vw] lg:text-[18vw]">
            {storeName.toUpperCase()}
          </span>
        </div>

        <div className="container-editorial relative z-10">
          {/* Newsletter block */}
          <div className="border-b border-white/10 py-9 sm:py-11 lg:py-14">
            <div className="grid gap-7 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[var(--ctrl-red)]">
                  Newsletter
                </span>
                <h2 className="mt-2 text-[clamp(1.75rem,4vw,3rem)] font-black uppercase leading-[0.94] tracking-[-0.04em] text-canvas">
                  Welcome to {storeName}
                </h2>
                <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-canvas/70 sm:text-[15px]">
                  {description}
                </p>
              </div>

              <div className="lg:col-span-5">
                <form onSubmit={handleSubmit} className="w-full">
                  <label htmlFor="footer-email" className="sr-only">
                    Email
                  </label>
                  <div className="relative">
                    <input
                      id="footer-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="w-full rounded-full border border-white/20 bg-white/5 py-3 pl-5 pr-20 text-[13.5px] text-canvas placeholder:text-canvas/40 focus:border-canvas focus:outline-none transition-colors"
                    />
                    <button
                      type="submit"
                      aria-label="Subscribe"
                      className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--ctrl-red)] px-4 font-mono text-[10.5px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-white hover:text-ink"
                    >
                      {subscribed ? (
                        'Joined'
                      ) : (
                        <>
                          Join <Send size={12} />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* Link grid */}
          <div className="py-8 sm:py-10">
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-12">
              {/* Contact + Social */}
              <div className="col-span-2 lg:col-span-4">
                <h3 className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-canvas">
                  Contact
                </h3>

                <div className="mt-3 space-y-2 text-[13px] text-canvas/70">
                  {contactEmail && (
                    <a
                      href={`mailto:${contactEmail}`}
                      className="flex items-center gap-2 hover:text-canvas transition-colors"
                    >
                      <Mail size={14} className="shrink-0" aria-hidden />
                      <span className="truncate">{contactEmail}</span>
                    </a>
                  )}
                  {phoneNumber && (
                    <a
                      href={`tel:${phoneNumber.replace(/\s+/g, '')}`}
                      className="flex items-center gap-2 hover:text-canvas transition-colors"
                    >
                      <Phone size={14} className="shrink-0" aria-hidden />
                      <span>{phoneNumber}</span>
                    </a>
                  )}
                  {formattedAddress && (
                    <p className="flex items-start gap-2 leading-relaxed">
                      <MapPin size={14} className="mt-0.5 shrink-0" aria-hidden />
                      <span>{formattedAddress}</span>
                    </p>
                  )}
                </div>

                {socialEntries.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {socialEntries.map((item) => (
                      <a
                        key={item.key}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={item.label}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-2.5 py-1 text-[11px] font-medium text-canvas/80 hover:border-white hover:bg-white hover:text-ink transition-colors"
                      >
                        <span>{item.label}</span>
                        <ArrowRight size={11} aria-hidden />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* About */}
              <div className="lg:col-span-2 lg:col-start-6">
                <h3 className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-canvas">
                  About
                </h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {[
                    ['Our Story', '/about'],
                    ['Careers', '/careers'],
                    ['Press', '/press'],
                    ['Sustainability', '/sustainability'],
                  ].map(([label, href]) => (
                    <li key={href}>
                      <Link
                        to={href}
                        className="text-[13px] text-canvas/70 hover:text-canvas transition-colors"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Support */}
              <div className="lg:col-span-2">
                <h3 className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-canvas">
                  Support
                </h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {[
                    ['Contact Us', '/contact'],
                    ['Shipping & Delivery', '/shipping'],
                    ['Returns & Exchanges', '/returns'],
                    ['FAQs', '/faq'],
                  ].map(([label, href]) => (
                    <li key={href}>
                      <Link
                        to={href}
                        className="text-[13px] text-canvas/70 hover:text-canvas transition-colors"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Shop */}
              <div className="lg:col-span-2">
                <h3 className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-canvas">
                  Shop
                </h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {navLinks.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className="text-[13px] text-canvas/70 hover:text-canvas transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      to="/dashboard/bag"
                      className="text-[13px] text-canvas/70 hover:text-canvas transition-colors"
                    >
                      Your Bag
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* ============ BOTTOM BAR (dark, no payments) ============ */}
          <div className="border-t border-white/10 py-4 sm:py-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11.5px] text-canvas/60">
                © {new Date().getFullYear()}{' '}
                {storeName === 'LOMOR' ? 'LOMOR Studio' : storeName}. All rights reserved.
              </p>
              <div className="flex items-center gap-4">
                <Link
                  to="/privacy"
                  className="text-[11.5px] text-canvas/60 hover:text-canvas transition-colors"
                >
                  Privacy
                </Link>
                <Link
                  to="/terms"
                  className="text-[11.5px] text-canvas/60 hover:text-canvas transition-colors"
                >
                  Terms
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}