import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  Mail,
  MapPin,
  Phone,
  Plus,
  Minus,
  ExternalLink,
  Clock,
  MessageCircle,
} from 'lucide-react'
import { useStoreSettings } from '@/features/storeSettings/useStoreSettings'
import { resolveStoreName } from '@/features/storeSettings/defaults'

const EASE = [0.16, 1, 0.3, 1] as const

const MAPS_URL = 'https://maps.app.goo.gl/4SchrG5B9Zz7zoLbA?g_st=it'
const MAP_EMBED_SRC =
  'https://www.google.com/maps?q=Phnom+Penh,+Cambodia&output=embed'

const FACEBOOK_URL = 'https://facebook.com/lanh.phala'
const TELEGRAM_URL = 'https://t.me/lanhphalla03'

function MaskReveal({
  text,
  delay = 0,
  className = '',
}: {
  text: string
  delay?: number
  className?: string
}) {
  const reduced = useReducedMotion()
  const words = text.split(' ')
  return (
    <span className={`inline-flex flex-wrap ${className}`}>
      {words.map((word, i) => (
        <span
          key={i}
          className="mr-[0.26em] inline-block overflow-hidden pb-[0.06em]"
        >
          <motion.span
            className="inline-block"
            initial={reduced ? false : { y: '110%' }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{
              duration: 0.75,
              delay: delay + i * 0.045,
              ease: EASE,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  )
}

/* ---------- Inline social icons ---------- */
function FacebookIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  )
}

function TelegramIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21.5 3.5 2.8 10.6c-.9.3-.9 1.6 0 2l4.7 1.7 1.8 5.5c.3.9 1.4 1 1.9.3l2.6-3.4 4.8 3.5c.8.6 1.9.2 2.2-.8L23 4.6c.3-1-.7-1.7-1.5-1.1z" />
      <path d="m7.5 14.3 11-8.6" />
    </svg>
  )
}

const FAQS = [
  {
    q: 'How long does shipping take?',
    a: 'Orders are inspected and dispatched from our studio within 1–2 business days. Local delivery takes 2–4 days, and international shipping takes 7–14 business days depending on destination.',
  },
  {
    q: 'Can I return or exchange a garment?',
    a: 'Yes. Unworn items in original condition can be returned or exchanged within 14 days of delivery. Please contact our support team with your order number to initiate a return.',
  },
  {
    q: 'How do I find my size?',
    a: 'Every product page includes a detailed size chart with measurements in cm and inches. Our garments are designed with an oversized streetwear fit — if you prefer a regular fit, consider sizing down.',
  },
  {
    q: 'Do you restock sold-out drops?',
    a: 'Some core essentials are restocked periodically. Limited seasonal drops are rarely re-released. Follow our newsletter or social channels to stay notified.',
  },
]

export default function Contact() {
  const { settings } = useStoreSettings()
  const storeName = resolveStoreName(settings.storeName)
  const reduced = useReducedMotion()

  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <div className="overflow-hidden bg-[#FCFCFA] font-sans text-ink selection:bg-[var(--ctrl-red)] selection:text-white">
      {/* ============ SECTION 1 — POSTER HEADER ============ */}
      <section className="relative border-b border-ink/10 px-5 pb-12 pt-20 sm:px-8 sm:pb-16 sm:pt-24 lg:px-14">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden select-none"
        >
          <motion.span
            initial={reduced ? false : { opacity: 0, scale: 1.05 }}
            animate={{ opacity: 0.04, scale: 1 }}
            transition={{ duration: 1.1, ease: EASE }}
            className="whitespace-nowrap text-[38vw] font-black uppercase leading-none tracking-tighter text-black"
          >
            LOMOR
          </motion.span>
        </div>

        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/70 sm:text-[12px]">
              LOMOR · Contact
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Online · Replies in 24h
            </span>
          </div>

          <motion.h1
            initial={reduced ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.95, ease: EASE }}
            className="mt-8 text-center font-black uppercase leading-[0.85] tracking-[-0.05em] text-ink text-[clamp(3.5rem,15.5vw,13rem)]"
          >
            GET IN TOUCH
          </motion.h1>

          <div className="mt-4 flex items-center justify-between border-t border-ink/15 pt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/65 sm:text-[12px]">
            <span>Order Support</span>
            <span className="hidden sm:inline">Wholesale & Collabs</span>
            <span>General Inquiries</span>
          </div>
        </div>
      </section>

      {/* ============ SECTION 2 — CONTACT INFORMATION ============ */}
      <section className="border-b border-ink/10 px-5 py-16 sm:px-8 sm:py-24 lg:px-14">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--ctrl-red)]">
                01 / Reach Us
              </span>
              <h2 className="mt-3 text-[clamp(2.2rem,5.5vw,4.2rem)] font-black uppercase leading-[0.9] tracking-[-0.04em]">
                <MaskReveal text="Talk to the studio directly." />
              </h2>
            </div>
            <p className="max-w-sm font-mono text-[12px] uppercase leading-relaxed tracking-[0.08em] text-ink/65">
              Pick whichever channel suits you best — our team monitors them all
              daily.
            </p>
          </div>

          {/* Info Grid: 5 channels */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {/* Email */}
            <motion.a
              href="mailto:hello@lomor.studio"
              initial={reduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.8, ease: EASE }}
              whileHover={reduced ? undefined : { y: -5 }}
              className="group rounded-2xl border border-ink/12 bg-white p-6 shadow-xs transition-all hover:border-[var(--ctrl-red)]/40 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="grid size-12 place-items-center rounded-xl bg-rose-50 text-[var(--ctrl-red)]">
                  <Mail size={20} />
                </div>
                <ArrowRight
                  size={16}
                  className="text-ink/30 transition-transform group-hover:translate-x-1 group-hover:text-[var(--ctrl-red)]"
                />
              </div>
              <p className="mt-8 font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink/55">
                Email
              </p>
              <p className="mt-1 text-[17px] font-extrabold tracking-tight text-ink">
                phallalanh9@gmail.com
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink/65">
                Order support, wholesale, and collaboration.
              </p>
            </motion.a>

            {/* Telegram */}
            <motion.a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              initial={reduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.8, delay: 0.08, ease: EASE }}
              whileHover={reduced ? undefined : { y: -5 }}
              className="group rounded-2xl border border-ink/12 bg-white p-6 shadow-xs transition-all hover:border-sky-300 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="grid size-12 place-items-center rounded-xl bg-sky-50 text-sky-600">
                  <TelegramIcon size={20} />
                </div>
                <ExternalLink
                  size={15}
                  className="text-ink/30 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sky-600"
                />
              </div>
              <p className="mt-8 font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink/55">
                Telegram
              </p>
              <p className="mt-1 text-[17px] font-extrabold tracking-tight text-ink">
                @lanhphalla03
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink/65">
                Fastest reply for drop alerts & direct chat.
              </p>
            </motion.a>

            {/* Facebook */}
            <motion.a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              initial={reduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.8, delay: 0.16, ease: EASE }}
              whileHover={reduced ? undefined : { y: -5 }}
              className="group rounded-2xl border border-ink/12 bg-white p-6 shadow-xs transition-all hover:border-blue-300 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="grid size-12 place-items-center rounded-xl bg-blue-50 text-blue-600">
                  <FacebookIcon size={20} />
                </div>
                <ExternalLink
                  size={15}
                  className="text-ink/30 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600"
                />
              </div>
              <p className="mt-8 font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink/55">
                Facebook
              </p>
              <p className="mt-1 text-[17px] font-extrabold tracking-tight text-ink">
                LOMOR Official
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink/65">
                Community, lookbook updates & announcements.
              </p>
            </motion.a>

            {/* Phone */}
            <motion.a
              href="tel:+85512345678"
              initial={reduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.8, delay: 0.24, ease: EASE }}
              whileHover={reduced ? undefined : { y: -5 }}
              className="group rounded-2xl border border-ink/12 bg-white p-6 shadow-xs transition-all hover:border-emerald-300 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="grid size-12 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Phone size={20} />
                </div>
                <ArrowRight
                  size={16}
                  className="text-ink/30 transition-transform group-hover:translate-x-1 group-hover:text-emerald-600"
                />
              </div>
              <p className="mt-8 font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink/55">
                Phone / WhatsApp
              </p>
              <p className="mt-1 text-[17px] font-extrabold tracking-tight text-ink">
                +855 962657233
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink/65">
                Mon – Sat, 9:00 AM – 7:00 PM.
              </p>
            </motion.a>

            {/* Studio Location (spans 2 on lg) */}
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.8, delay: 0.32, ease: EASE }}
              whileHover={reduced ? undefined : { y: -5 }}
              className="group rounded-2xl border border-ink/12 bg-white p-6 shadow-xs transition-all hover:border-amber-300 hover:shadow-lg sm:col-span-2 lg:col-span-2"
            >
              <div className="flex items-center justify-between">
                <div className="grid size-12 place-items-center rounded-xl bg-amber-50 text-amber-600">
                  <MapPin size={20} />
                </div>
                <a
                  href={MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
                >
                  Google Maps
                  <ExternalLink size={12} />
                </a>
              </div>
              <p className="mt-8 font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink/55">
                Studio Location
              </p>
              <p className="mt-1 text-[17px] font-extrabold tracking-tight text-ink">
                Phnom Penh, Cambodia
              </p>
              <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-ink/65">
                Open by appointment only. Tap Google Maps for exact directions.
              </p>
            </motion.div>
          </div>

          {/* ============ EMBEDDED GOOGLE MAP ============ */}
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.9, delay: 0.15, ease: EASE }}
            className="mt-10 overflow-hidden rounded-2xl border border-ink/12 bg-white p-2 shadow-sm"
          >
            <div className="flex flex-col gap-3 px-4 pb-4 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-amber-50 border border-amber-100 text-amber-600">
                  <MapPin size={18} />
                </div>
                <div>
                  <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink/55">
                    Studio Map
                  </p>
                  <p className="text-[15px] font-bold text-ink">
                    Phnom Penh, Cambodia · By appointment
                  </p>
                </div>
              </div>

              <a
                href={MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[var(--ctrl-red)]"
              >
                Open in Google Maps
                <ExternalLink size={13} />
              </a>
            </div>

            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-bone sm:aspect-[16/8]">
              <iframe
                title="LOMOR Studio Location"
                src={MAP_EMBED_SRC}
                className="h-full w-full border-0 transition-all duration-700"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </motion.div>

          {/* Working Hours strip */}
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.25, ease: EASE }}
            className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-ink/12 bg-gradient-to-r from-[#fafafa] to-white px-6 py-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <Clock size={18} />
              </div>
              <div>
                <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink/55">
                  Studio Hours
                </p>
                <p className="text-[15px] font-bold text-ink">
                  Monday – Saturday · 9:00 AM – 7:00 PM
                </p>
              </div>
            </div>
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-ink px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
            >
              Get Directions
              <ExternalLink size={13} />
            </a>
          </motion.div>
        </div>
      </section>

      {/* ============ SECTION 3 — FAQ ACCORDION ============ */}
      <section className="border-b border-ink/10 bg-white px-5 py-16 sm:px-8 sm:py-24 lg:px-14">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--ctrl-red)]">
                02 / FAQ
              </span>
              <h2 className="mt-2 text-[clamp(2.2rem,5.5vw,4.4rem)] font-black uppercase leading-[0.9] tracking-[-0.04em]">
                <MaskReveal text="Common questions." />
              </h2>
            </div>
            <p className="max-w-xs font-mono text-[11px] uppercase leading-relaxed tracking-[0.08em] text-ink/60">
              Quick answers to frequent inquiries.
            </p>
          </div>

          <div className="divide-y divide-ink/12 border-y border-ink/12">
            {FAQS.map((faq, i) => {
              const open = openFaq === i
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : i)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-[var(--ctrl-red)]"
                  >
                    <span className="text-[17px] font-bold tracking-tight text-ink sm:text-[19px]">
                      {faq.q}
                    </span>
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-full border transition-colors ${
                        open
                          ? 'border-[var(--ctrl-red)] bg-[var(--ctrl-red)] text-white'
                          : 'border-ink/20 text-ink'
                      }`}
                    >
                      {open ? <Minus size={14} /> : <Plus size={14} />}
                    </span>
                  </button>

                  <motion.div
                    initial={false}
                    animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className="overflow-hidden"
                  >
                    <p className="max-w-2xl pb-6 text-[15px] leading-[1.8] text-ink/75">
                      {faq.a}
                    </p>
                  </motion.div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ============ SECTION 4 — BOTTOM CTA ============ */}
      <section className="relative overflow-hidden bg-white py-24 lg:py-40">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden select-none"
        >
          <motion.span
            initial={reduced ? false : { opacity: 0, scale: 1.05 }}
            whileInView={{ opacity: 0.035, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: EASE }}
            className="whitespace-nowrap text-[32vw] font-black uppercase leading-none tracking-tighter text-black sm:text-[26vw] lg:text-[20vw]"
          >
            {storeName.toUpperCase()}
          </motion.span>
        </div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: EASE }}
          className="relative z-10 mx-auto max-w-4xl px-5 text-center sm:px-6"
        >
          <h2 className="mb-6 text-4xl font-bold tracking-tighter sm:text-6xl">
            Discover Your{' '}
            <span className="font-serif italic text-[var(--ctrl-red)]">
              Style.
            </span>
          </h2>
          <p className="mx-auto mb-10 max-w-md text-[16px] leading-relaxed text-graphite">
            Explore pieces designed to complement your everyday style.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center justify-center rounded-md bg-ink px-10 py-4 font-mono text-[12px] uppercase tracking-widest text-canvas transition-colors duration-300 hover:bg-[var(--ctrl-red)]"
          >
            Shop Collection
          </Link>
        </motion.div>
      </section>
    </div>
  )
}