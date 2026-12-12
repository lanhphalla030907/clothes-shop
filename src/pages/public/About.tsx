import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { IMG } from '@/lib/images'
import { ArrowRight, Quote, Star, ShieldCheck, Truck } from 'lucide-react'

// Using IMG.wide from your existing library to ensure images load correctly.
// In a real scenario, replace these with specific brand lifestyle images.
const HERO_IMAGE = IMG.wide(5706273)
const QUALITY_IMAGE = IMG.wide(5706275)
const CEO_IMAGE = IMG.wide(5706276) // Placeholder for CEO image

// Official shop logo from public directory
const LOGO_SRC = '/logo.png'

export default function About() {
  return (
    <div className="bg-white text-ink font-sans selection:bg-[var(--ctrl-red)] selection:text-white overflow-hidden">
      
      {/* SECTION 1: Hero — Brand Introduction */}
      <section className="relative w-full max-w-7xl mx-auto pt-24 pb-20 px-6 lg:px-12 flex flex-col lg:flex-row items-center min-h-[90vh]">
        <div className="w-full lg:w-1/2 relative z-10 mb-12 lg:mb-0 pr-0 lg:pr-12">
          {/* Official Shop Logo */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            className="mb-10"
          >
            <img 
              src={LOGO_SRC} 
              alt="Shop Logo"
              className="w-full max-w-[240px] sm:max-w-[280px] lg:max-w-[300px] h-auto object-contain"
            />
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            className="flex items-center gap-4 mb-6"
          >
            <span className="h-px w-10 bg-[var(--ctrl-red)]" aria-hidden />
            <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-graphite">Est. 2024</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 }}
            className="text-[4rem] sm:text-[5rem] lg:text-[6.5rem] font-bold leading-[0.9] tracking-tighter mb-8"
          >
            More Than<br />
            <span className="font-serif italic text-[var(--ctrl-red)]">Fashion.</span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.3 }}
            className="text-[16px] leading-[1.8] text-graphite max-w-lg mb-10"
          >
            CTRL is a premium studio dedicated to helping you achieve a healthier, stronger, and more permanent wardrobe through high-quality materials and deliberate construction.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-4"
          >
            <Link to="/shop" className="inline-flex items-center justify-center bg-ink text-canvas px-8 py-4 text-[12px] font-mono tracking-widest uppercase hover:bg-[var(--ctrl-red)] transition-colors duration-300 rounded-md">
              Explore Collection
            </Link>
            <Link to="/story" className="inline-flex items-center justify-center border border-line text-ink px-8 py-4 text-[12px] font-mono tracking-widest uppercase hover:bg-bone transition-colors duration-300 rounded-md group">
              Our Story <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </div>

        {/* Hero Image Treatment */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }}
          className="w-full lg:w-1/2 relative flex justify-end"
        >
          <div className="absolute top-1/2 -translate-y-1/2 -right-20 w-[120%] h-[80%] bg-bone/50 rounded-full blur-3xl -z-10 hidden lg:block" />
          <div className="w-full max-w-[560px] rounded-2xl overflow-hidden bg-bone border border-line shadow-2xl relative">
            <img 
              src={HERO_IMAGE} 
              alt="Premium editorial fashion photography" 
              className="w-full h-auto object-cover aspect-[4/5] scale-105 hover:scale-100 transition-transform duration-700"
            />
            <div className="absolute bottom-6 left-6 right-6 bg-white/90 backdrop-blur-md p-4 rounded-xl border border-white/20">
              <p className="text-[13px] font-medium text-ink">The Autumn/Winter Collection</p>
              <p className="text-[11px] text-graphite mt-1">Discover the new standard in essentials.</p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* SECTION 2: CEO Message */}
      <section className="bg-bone py-24 px-6 border-y border-line">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
            className="relative"
          >
            <div className="aspect-[4/5] rounded-2xl overflow-hidden border border-line shadow-xl">
              <img 
                src={CEO_IMAGE} 
                alt="CEO Portrait" 
                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-500"
              />
            </div>
            {/* Floating Badge */}
            <div className="absolute -bottom-6 -right-6 bg-white p-6 rounded-xl shadow-lg border border-line max-w-[200px] hidden sm:block">
              <Quote size={24} className="text-[var(--ctrl-red)] mb-2" />
              <p className="text-[12px] font-semibold text-ink leading-tight">"Quality is the only currency that never devalues."</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }}
          >
            <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-[var(--ctrl-red)] mb-4 block">A Note from the Founder</span>
            <h2 className="text-3xl sm:text-4xl font-bold mb-6 tracking-tight">Building a legacy of <span className="font-serif italic text-[var(--ctrl-red)]">intention.</span></h2>
            <div className="space-y-4 text-[15px] text-graphite leading-[1.8]">
              <p>
                When I started CTRL, I wasn't looking to create another clothing brand. I wanted to solve a problem: the lack of everyday garments that balance comfort, durability, and timeless design.
              </p>
              <p>
                Every piece we release is a commitment to our core values. We don't chase trends; we invest in the fundamentals. We believe that when you wear CTRL, you feel the difference in the details—the weight of the fabric, the precision of the stitch, the fit that moves with you.
              </p>
              <p>
                Thank you for being part of this journey. Your trust is our greatest asset.
              </p>
            </div>
            <div className="mt-8">
              <p className="font-semibold text-ink text-lg">Alexander Chen</p>
              <p className="text-sm text-graphite">Founder & CEO</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 3: Our Philosophy */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div 
            initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-[var(--ctrl-red)] mb-4 block">Our Philosophy</span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Three Pillars</h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 text-center md:text-left">
            <motion.div 
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}
              className="p-8 rounded-2xl border border-line bg-white hover:shadow-lg transition-shadow duration-300"
            >
              <div className="grid size-12 place-items-center rounded-xl bg-bone mb-6 mx-auto md:mx-0">
                <Star size={24} className="text-[var(--ctrl-red)]" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-ink">Quality</h3>
              <p className="text-[14.5px] text-graphite leading-relaxed">
                Focus on quality and thoughtful product selection. We prioritize enduring materials over seasonal trends.
              </p>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }}
              className="p-8 rounded-2xl border border-line bg-white hover:shadow-lg transition-shadow duration-300"
            >
              <div className="grid size-12 place-items-center rounded-xl bg-bone mb-6 mx-auto md:mx-0">
                <ShieldCheck size={24} className="text-[var(--ctrl-red)]" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-ink">Style</h3>
              <p className="text-[14.5px] text-graphite leading-relaxed">
                Timeless style with modern expression. Our designs are crafted to remain relevant beyond the current season.
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 }}
              className="p-8 rounded-2xl border border-line bg-white hover:shadow-lg transition-shadow duration-300"
            >
              <div className="grid size-12 place-items-center rounded-xl bg-bone mb-6 mx-auto md:mx-0">
                <Truck size={24} className="text-[var(--ctrl-red)]" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-ink">Confidence</h3>
              <p className="text-[14.5px] text-graphite leading-relaxed">
                Clothing that helps people express themselves. We build garments that make you feel as good as you look.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Our Approach to Quality (Split Layout) */}
      <section className="bg-bone py-24 px-6 border-y border-line">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 lg:gap-20 items-center">
          <motion.div 
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="order-2 md:order-1"
          >
            <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-[var(--ctrl-red)] mb-4 block">The Craft</span>
            <h2 className="text-3xl sm:text-4xl font-bold mb-6 tracking-tight">Attention to detail.</h2>
            <div className="space-y-4 text-[15px] text-graphite leading-[1.8]">
              <p>
                We believe that the difference is in the details. From the initial sketch to the final stitch, our process is driven by a commitment to thoughtful design and practicality.
              </p>
              <p>
                We select materials not just for their appearance, but for their comfort, durability, and how they feel against the skin. Each piece is designed to be worn, lived in, and loved for years.
              </p>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-4">
              <div className="border-l-2 border-[var(--ctrl-red)] pl-4">
                <p className="text-2xl font-bold text-ink">100%</p>
                <p className="text-xs text-graphite uppercase tracking-wide">Organic Cotton</p>
              </div>
              <div className="border-l-2 border-[var(--ctrl-red)] pl-4">
                <p className="text-2xl font-bold text-ink">0%</p>
                <p className="text-xs text-graphite uppercase tracking-wide">Wasted Material</p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }}
            className="order-1 md:order-2"
          >
            <div className="rounded-2xl overflow-hidden border border-line bg-white shadow-lg aspect-square">
              <img 
                src={QUALITY_IMAGE} 
                alt="Detail shot of premium fabric and construction" 
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 5: Brand Experience (Dark Mode) */}
      <section className="bg-ink text-canvas py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div 
            initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-[var(--ctrl-red)] mb-4 block">The Experience</span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Seamless from start to finish.</h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-12 border-t border-canvas/20 pt-12">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}>
              <h3 className="text-lg font-semibold mb-3">Easy Shopping</h3>
              <p className="text-[14px] text-canvas/60 leading-relaxed">
                A clean, intuitive storefront that makes finding your next piece simple.
              </p>
            </motion.div>
            
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }}>
              <h3 className="text-lg font-semibold mb-3">Reliable Delivery</h3>
              <p className="text-[14px] text-canvas/60 leading-relaxed">
                Tracked shipping to ensure your order arrives safely and on time.
              </p>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 }}>
              <h3 className="text-lg font-semibold mb-3">Customer Support</h3>
              <p className="text-[14px] text-canvas/60 leading-relaxed">
                A dedicated team available to help with any questions or concerns.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 6: Final CTA */}
      <section className="max-w-4xl mx-auto px-6 py-32 lg:py-40 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
        >
          <h2 className="text-4xl sm:text-6xl font-bold tracking-tighter mb-6">
            Discover Your <span className="font-serif italic text-[var(--ctrl-red)]">Style.</span>
          </h2>
          <p className="text-[16px] text-graphite leading-relaxed mb-10 max-w-md mx-auto">
            Explore pieces designed to complement your everyday style.
          </p>
          <Link to="/shop" className="inline-flex items-center justify-center bg-ink text-canvas px-10 py-4 text-[12px] font-mono tracking-widest uppercase hover:bg-[var(--ctrl-red)] transition-colors duration-300 rounded-md">
            Shop Collection
          </Link>
        </motion.div>
      </section>

    </div>
  )
}