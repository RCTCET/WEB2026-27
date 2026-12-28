import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, Plus, Minus } from "lucide-react";
import { Link } from "react-router-dom";

const PILLARS = [
  {
    index: "01",
    tag: "IMPACT",
    title: "Community Service",
    summary:
      "Ground-level drives across Mumbai — education, health camps, blood donation, sustainability, and grassroots outreach led by students who show up.",
    meta: "RID 3141 • Zone 2B",
    to: "/projects",
    cta: "Explore Projects",
  },
  {
    index: "02",
    tag: "GROWTH",
    title: "Professional Development",
    summary:
      "Industry workshops, leadership bootcamps, speaker sessions, and mentorship programs bridging Thakur College students with real-world careers.",
    meta: "Workshops & Talks",
    to: "/avenue",
    cta: "View Avenues",
  },
  {
    index: "03",
    tag: "GLOBAL",
    title: "International Service",
    summary:
      "Cross-border club partnerships, cultural exchanges, and collaborative initiatives connecting RCTCET with Rotaract districts worldwide.",
    meta: "Twin-Club Exchanges",
    to: "/projects",
    cta: "See Collaborations",
  },
  {
    index: "04",
    tag: "CULTURE",
    title: "Sports & Fellowship",
    summary:
      "Tournaments, treks, flagship fests, and club nights built to turn strangers into a tight-knit community across every year of college.",
    meta: "Events & Treks",
    to: "/events",
    cta: "Upcoming Events",
  },
  {
    index: "05",
    tag: "PUBLICATIONS",
    title: "Editorial & Library",
    summary:
      "Interactive digital magazines, newsletters, and club chronicles preserved inside The Rotaract Library — documenting every milestone since 2017.",
    meta: "Est. 2017 Archive",
    to: "/achievement",
    cta: "Our Achievements",
  },
];

export default function FlagshipAccordion() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <section className="relative w-full py-20 md:py-28 bg-background overflow-hidden border-y border-black/10 dark:border-white/10">
      {/* Subtle radial ember glow matching Phoenix theme */}
      <div className="pointer-events-none absolute -top-24 right-0 w-[420px] h-[420px] bg-primary/10 rounded-full blur-[120px]" />

      <div className="max-w-6xl mx-auto px-5 md:px-8 relative z-10">
        {/* Editorial header row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-black/15 dark:border-white/15">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary mb-3">
              Est. 2017 • 8th Best Club in RID 3141 (2025–26)
            </p>
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter leading-[0.95] text-foreground uppercase">
              Our Core Pillars
            </h2>
          </div>
          <Link
            to="/join"
            className="inline-flex items-center gap-2 self-start md:self-auto px-5 py-2.5 rounded-full border border-black/20 dark:border-white/20 text-xs font-semibold uppercase tracking-widest text-foreground hover:bg-primary hover:text-white hover:border-primary transition-colors duration-300"
          >
            Join RCTCET <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Expandable 1px-ruled editorial accordion */}
        <div className="divide-y divide-black/15 dark:divide-white/15 border-b border-black/15 dark:border-white/15">
          {PILLARS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.index} className="group">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="w-full py-6 md:py-7 flex items-center justify-between gap-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded-md"
                >
                  <div className="flex items-baseline gap-4 md:gap-8 min-w-0">
                    <span className="text-xs md:text-sm font-mono font-semibold text-primary/90 shrink-0">
                      {item.index}
                    </span>
                    <span className="text-xl sm:text-2xl md:text-4xl font-extrabold tracking-tight text-foreground group-hover:text-primary transition-colors truncate">
                      {item.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
                      {item.tag}
                    </span>
                    <span className="w-9 h-9 rounded-full border border-black/15 dark:border-white/15 flex items-center justify-center text-foreground group-hover:border-primary group-hover:text-primary transition-colors">
                      {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </span>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pb-7 pl-8 md:pl-16 pr-4 flex flex-col md:flex-row md:items-end justify-between gap-5">
                        <p className="text-sm md:text-base text-muted max-w-2xl leading-relaxed">
                          {item.summary}
                        </p>
                        <div className="flex items-center gap-5 shrink-0">
                          <span className="text-[11px] font-mono uppercase tracking-wider text-muted/80">
                            {item.meta}
                          </span>
                          <Link
                            to={item.to}
                            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary hover:underline underline-offset-4"
                          >
                            {item.cta} <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
