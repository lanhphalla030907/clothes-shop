import { useRef } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
} from "framer-motion";
import { ArrowRight, Quote, Star, ShieldCheck, Truck } from "lucide-react";
import { useStoreSettings } from "@/features/storeSettings/useStoreSettings";
import {
  resolveStoreLogoUrl,
  resolveStoreName,
} from "@/features/storeSettings/defaults";

const HERO_IMAGE = "/images/image.png";
const QUALITY_IMAGE = "/images/clothes-details.png";
const CEO_IMAGE = "/images/ceo.png";

const EASE = [0.16, 1, 0.3, 1] as const;

function MaskReveal({
  text,
  delay = 0,
  className = "",
}: {
  text: string;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const words = text.split(" ");
  return (
    <span className={`inline-flex flex-wrap ${className}`}>
      {words.map((word, i) => (
        <span
          key={i}
          className="mr-[0.26em] inline-block overflow-hidden pb-[0.06em]"
        >
          <motion.span
            className="inline-block"
            initial={reduced ? false : { y: "110%" }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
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
  );
}

export default function About() {
  const { settings } = useStoreSettings();
  const storeName = resolveStoreName(settings.storeName);
  const configuredLogoUrl = resolveStoreLogoUrl(settings.storeLogoUrl);
  void configuredLogoUrl;

  const introDescription =
    settings.description?.trim() ||
    `${storeName} is a premium clothing brand focused on timeless style, quality materials, and thoughtful design. We create modern wardrobe essentials that combine comfort, durability, and effortless style, crafted to become lasting pieces in your everyday wardrobe.`;

  const reduced = useReducedMotion();

  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImgY = useTransform(heroScroll, [0, 1], ["0%", "14%"]);
  const heroTextY = useTransform(heroScroll, [0, 1], ["0%", "28%"]);
  const heroOpacity = useTransform(heroScroll, [0, 0.8], [1, 0]);

  const lookbookRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: lookbookScroll } = useScroll({
    target: lookbookRef,
    offset: ["start end", "end start"],
  });
  const railX = useSpring(
    useTransform(lookbookScroll, [0, 1], ["3%", "-18%"]),
    { stiffness: 90, damping: 24 },
  );

  const founderRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: founderScroll } = useScroll({
    target: founderRef,
    offset: ["start 80%", "center 50%"],
  });
  const lineScale = useSpring(founderScroll, { stiffness: 100, damping: 26 });

  return (
    <div className="overflow-hidden bg-[#FCFCFA] font-sans text-ink selection:bg-[var(--ctrl-red)] selection:text-white">
      <section
        ref={heroRef}
        className="relative flex min-h-[92vh] flex-col justify-between border-b border-ink/10 bg-white px-5 pb-10 pt-20 sm:px-8 sm:pt-24 lg:px-14"
      >
        <motion.div
          style={{ y: heroTextY, opacity: heroOpacity }}
          className="relative my-8 flex flex-col items-center"
        >
          <div className="grid grid-cols-5 gap-1 sm:gap-2">
            {"LOMOR".split("").map((letter, i) => (
              <motion.span
                key={i}
                initial={reduced ? false : { y: "115%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  duration: 1,
                  delay: 0.15 + i * 0.09,
                  ease: EASE,
                }}
                className="relative block overflow-hidden text-[clamp(4.5rem,19vw,15rem)] font-black leading-[0.8] tracking-[-0.06em] text-ink"
              >
                {letter}
              </motion.span>
            ))}
          </div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.7, ease: EASE }}
            className="mt-5 flex w-full max-w-4xl items-center justify-between border-t border-ink/15 pt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/75 sm:text-[13px]"
          >
            <span className="text-[var(--ctrl-red)]">Love More</span>
            <span className="hidden sm:inline">Wear Your Story</span>
            <span>Heavyweight Essentials</span>
          </motion.div>
        </motion.div>

        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.95, delay: 0.5, ease: EASE }}
            className="lg:col-span-7"
          >
            <p className="max-w-2xl text-[17px] leading-[1.8] text-ink/80 sm:text-[20px]">
              {introDescription}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/shop"
                className="group inline-flex items-center gap-2 rounded-full bg-ink px-8 py-4 font-mono text-[12px] font-bold uppercase tracking-[0.18em] text-canvas transition-colors hover:bg-[var(--ctrl-red)]"
              >
                Shop the collection
                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
              <a
                href="#manifesto"
                className="inline-flex items-center gap-2 rounded-full border border-ink/25 px-8 py-4 font-mono text-[12px] font-bold uppercase tracking-[0.18em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-canvas"
              >
                Read manifesto
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4, ease: EASE }}
            className="lg:col-span-5"
          >
            <div className="relative ml-auto max-w-[360px] overflow-hidden rounded-2xl border border-ink/15 bg-white p-2 shadow-xl sm:max-w-[420px]">
              <div className=" overflow-hidden rounded-xl bg-black">
                <motion.img
                  style={{ y: heroImgY }}
                  src={HERO_IMAGE}
                  alt="LOMOR editorial"
                  className="h-[112%] w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between px-2 pb-1 pt-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/70">
                  Lookbook — Vol. 01
                </span>
                <span className="size-2 rounded-full bg-[var(--ctrl-red)]" />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <div
        id="manifesto"
        className="overflow-hidden border-b border-ink/15 bg-ink py-4 text-canvas"
      >
        <motion.div
          animate={reduced ? undefined : { x: ["0%", "-50%"] }}
          transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
          className="flex w-max items-center gap-8 whitespace-nowrap font-mono text-[13px] font-bold uppercase tracking-[0.24em]"
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="flex items-center gap-8">
              <span>LOVE MORE</span>
              <span className="text-[var(--ctrl-red)]">✦</span>
              <span>WEAR YOUR STORY</span>
              <span className="text-[var(--ctrl-red)]">✦</span>
            </span>
          ))}
        </motion.div>
      </div>

      <section
        ref={founderRef}
        className="border-b border-ink/10 bg-white px-5 py-20 sm:px-8 sm:py-28 lg:px-14"
      >
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-12 lg:items-start">
          <motion.div
            initial={reduced ? false : { opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.9, ease: EASE }}
            className="relative lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-2xl border border-rose-100 bg-rose-50/40 p-2">
              <div className="aspect-[4/5] overflow-hidden rounded-xl bg-black">
                <img
                  src={CEO_IMAGE}
                  alt="LOMOR Founder"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <motion.div
              initial={
                reduced ? false : { opacity: 0, scale: 0.8, rotate: -12 }
              }
              whileInView={{ opacity: 1, scale: 1, rotate: -6 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.3, ease: EASE }}
              className="absolute -bottom-5 right-4 rounded-xl border border-ink bg-white px-4 py-2.5 shadow-lg sm:right-8"
            >
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--ctrl-red)]">
                Founder & CEO
              </p>
              <p className="text-[15px] font-extrabold tracking-tight text-ink">
                Lanh Phalla
              </p>
            </motion.div>
          </motion.div>

          <div className="relative lg:col-span-7 lg:pl-6">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--ctrl-red)]">
                01 / The Story
              </span>
              <motion.span
                style={{ scaleX: lineScale }}
                className="h-px flex-1 origin-left bg-[var(--ctrl-red)]/30"
              />
            </div>

            <h2 className="mt-4 text-[clamp(2.6rem,6vw,5rem)] font-black leading-[0.92] tracking-[-0.04em] text-ink">
              <MaskReveal text="Born from intention, built for permanence." />
            </h2>

            <div className="mt-7 space-y-5 text-[17px] leading-[1.8] text-ink/80 sm:text-[18px]">
              <p>
                When I started {storeName}, I wasn't trying to launch another
                streetwear label. I wanted to fix something personal: everyday
                clothes that feel heavy, structured, and worth keeping past one
                season.
              </p>
              <p>
                Every drop we release starts with fabric weight, stitch density,
                and silhouette — not trends. When you wear {storeName}, you feel
                the difference in the little things: the drape, the shoulders,
                the way it moves with you.
              </p>
              <p>
                Thank you for wearing a piece of our story. Your trust is the
                only metric that matters to us.
              </p>
            </div>

            <div className="mt-8 flex items-center gap-4 rounded-xl border border-rose-100 bg-rose-50/40 px-5 py-4">
              <Quote size={20} className="shrink-0 text-[var(--ctrl-red)]" />
              <p className="text-[15px] font-semibold uppercase tracking-[0.08em] text-ink sm:text-[16px]">
                "Quality is the only currency that never devalues."
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============ SECTION 4 — THREE PILLARS ============ */}
      <section className="border-b border-ink/10 bg-[#FCFCFA] px-5 py-20 sm:px-8 sm:py-28 lg:px-14">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--ctrl-red)]">
                02 / Our Philosophy
              </span>
              <h2 className="mt-2 text-[clamp(2.6rem,7vw,5.5rem)] font-black uppercase leading-[0.88] tracking-[-0.04em]">
                <MaskReveal text="Three Pillars" />
              </h2>
            </div>
            <p className="max-w-sm font-mono text-[12px] uppercase leading-relaxed tracking-[0.08em] text-ink/65">
              Every LOMOR garment is filtered through three non-negotiables
              before it reaches the shelf.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                num: "01",
                Icon: Star,
                title: "Quality",
                desc: "Focus on quality and thoughtful product selection. We prioritize enduring materials over seasonal trends.",
                chip: "bg-rose-50 text-[var(--ctrl-red)]",
                border: "hover:border-rose-200",
              },
              {
                num: "02",
                Icon: ShieldCheck,
                title: "Style",
                desc: "Timeless style with modern expression. Our designs are crafted to remain relevant beyond the current season.",
                chip: "bg-amber-50 text-amber-600",
                border: "hover:border-amber-200",
              },
              {
                num: "03",
                Icon: Truck,
                title: "Confidence",
                desc: "Clothing that helps people express themselves. We build garments that make you feel as good as you look.",
                chip: "bg-emerald-50 text-emerald-600",
                border: "hover:border-emerald-200",
              },
            ].map((item, index) => (
              <motion.div
                key={item.title}
                initial={reduced ? false : { opacity: 0, y: 34 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.8, delay: index * 0.12, ease: EASE }}
                whileHover={reduced ? undefined : { y: -6 }}
                className={`group relative flex flex-col justify-between rounded-2xl border border-ink/10 bg-white p-7 shadow-xs transition-all hover:shadow-xl sm:p-8 ${item.border}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[12px] font-bold tracking-[0.2em] text-[var(--ctrl-red)]">
                      {item.num}
                    </span>
                    <span
                      className={`grid size-11 place-items-center rounded-xl transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 ${item.chip}`}
                    >
                      <item.Icon size={20} />
                    </span>
                  </div>

                  <h3 className="mt-12 text-3xl font-black uppercase tracking-[-0.03em] text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-ink/75">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-8 flex items-center justify-between border-t border-ink/10 pt-4">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink/50">
                    LOMOR Standard
                  </span>
                  <span className="h-1.5 w-8 rounded-full bg-ink/15 transition-colors group-hover:bg-[var(--ctrl-red)]" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ SECTION 5 — CRAFT DETAIL ============ */}
      <section className="border-b border-ink/10 bg-white px-5 py-20 sm:px-8 sm:py-28 lg:px-14">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.9, ease: EASE }}
            className="lg:col-span-6"
          >
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--ctrl-red)]">
              03 / The Craft
            </span>
            <h2 className="mt-3 text-[clamp(2.4rem,6vw,4.8rem)] font-black uppercase leading-[0.9] tracking-[-0.04em]">
              <MaskReveal text="Attention to detail." />
            </h2>

            <div className="mt-6 space-y-5 text-[17px] leading-[1.8] text-ink/80 sm:text-[18px]">
              <p>
                We believe the difference lives in the details. From the first
                pattern cut to the final stitch, our process is driven by
                deliberate design and real-world practicality.
              </p>
              <p>
                We choose fabrics not just for how they look, but for comfort,
                weight, and how they feel against the skin after a full day of
                wear.
              </p>
            </div>

            <div className="mt-9 grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-6">
                <p className="text-4xl font-black tracking-tight text-emerald-700 sm:text-5xl">
                  100%
                </p>
                <p className="mt-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/65">
                  Heavyweight Cotton
                </p>
              </div>
              <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-6">
                <p className="text-4xl font-black tracking-tight text-amber-700 sm:text-5xl">
                  0%
                </p>
                <p className="mt-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/65">
                  Wasted Material
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 34 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.9, delay: 0.12, ease: EASE }}
            className="lg:col-span-6"
          >
            <div className="overflow-hidden rounded-2xl border border-ink/15 bg-black p-2">
              <div className="aspect-[4/3] overflow-hidden rounded-xl">
                <img
                  src={QUALITY_IMAGE}
                  alt="Fabric detail"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============ SECTION 6 — LOOKBOOK RAIL ============ */}
      <section
        ref={lookbookRef}
        className="overflow-hidden border-b border-ink/10 bg-[#FCFCFA] py-16 sm:py-20"
      >
        <div className="mb-8 flex items-end justify-between px-5 sm:px-8 lg:px-14">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--ctrl-red)]">
              04 / Lookbook
            </span>
            <h2 className="mt-2 text-[clamp(2.2rem,5.5vw,4.4rem)] font-black uppercase leading-[0.9] tracking-[-0.04em]">
              <MaskReveal text="Seen on the street." />
            </h2>
          </div>
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.2em] text-ink/50 sm:block">
            Scroll to explore →
          </span>
        </div>

        <motion.div
          style={{ x: reduced ? 0 : railX }}
          className="flex w-max gap-4 px-5 sm:gap-6 sm:px-8 lg:px-14"
        >
          {[
            HERO_IMAGE,
            QUALITY_IMAGE,
            CEO_IMAGE,
            HERO_IMAGE,
            QUALITY_IMAGE,
          ].map((src, i) => (
            <div
              key={i}
              className="w-[250px] shrink-0 overflow-hidden rounded-2xl border border-ink/10 bg-white p-2 shadow-sm sm:w-[320px]"
            >
              <div className="aspect-[3/4] overflow-hidden rounded-xl bg-black">
                <img
                  src={src}
                  alt={`Look ${i + 1}`}
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between px-1.5 pb-1 pt-2.5">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink/70">
                  LOMOR / SS26
                </span>
                <span className="font-mono text-[10.5px] text-[var(--ctrl-red)] font-bold">
                  0{i + 1}
                </span>
              </div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* ============ SECTION 7 — FINAL CTA WITH LOMOR WATERMARK ============ */}
      <section className="relative overflow-hidden bg-white py-24 lg:py-40">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden select-none"
        >
          <motion.span
            initial={reduced ? false : { opacity: 0, scale: 1.06 }}
            whileInView={{ opacity: 0.035, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: EASE }}
            className="whitespace-nowrap text-[32vw] sm:text-[26vw] lg:text-[20vw] font-black uppercase leading-none tracking-tighter text-black"
          >
            LOMOR
          </motion.span>
        </div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: EASE }}
          className="relative z-10 mx-auto max-w-4xl px-5 text-center sm:px-6"
        >
          <h2 className="text-4xl sm:text-6xl font-bold tracking-tighter mb-6">
            Discover Your{" "}
            <span className="font-serif italic text-[var(--ctrl-red)]">
              Style.
            </span>
          </h2>
          <p className="text-[16px] text-graphite leading-relaxed mb-10 max-w-md mx-auto">
            Explore pieces designed to complement your everyday style.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center justify-center bg-ink text-canvas px-10 py-4 text-[12px] font-mono tracking-widest uppercase hover:bg-[var(--ctrl-red)] transition-colors duration-300 rounded-md"
          >
            Shop Collection
          </Link>
        </motion.div>
      </section>
    </div>
  );
}