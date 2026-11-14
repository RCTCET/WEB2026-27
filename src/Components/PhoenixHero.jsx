import { useRef, useEffect, useState, useContext } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { Link } from "react-router-dom";
import { Calendar, ArrowUpRight } from "lucide-react";
import ThemeContext from "../context/themeContext";

gsap.registerPlugin(ScrollTrigger);

// Fallback events in case API is cold-starting
const FALLBACK_EVENTS = [
  {
    eventId: "pawsome-sunday",
    eventName: "PAWSOME SUNDAY",
    avenue: "COMMUNITY SERVICE",
    eventImage: "/club_assets/endeavor_1.jpg",
    description: "Animal care & adoption drive.",
    memberPrice: "Free",
    nonMemberPrice: "Free",
  },
  {
    eventId: "yaariyaan",
    eventName: "YAARIYAAN TREK",
    avenue: "CLUB SERVICE",
    eventImage: "/club_assets/endeavor_2.jpg",
    description: "Membership fellowship trek.",
    memberPrice: "100",
    nonMemberPrice: "150",
  },
  {
    eventId: "suraksha",
    eventName: "SURAKSHA WORKSHOP",
    avenue: "YOUTH EMPOWERMENT",
    eventImage: "/club_assets/suraksha.jpg",
    description: "Youth safety & defense awareness.",
    memberPrice: "Free",
    nonMemberPrice: "Free",
  },
];

export default function PhoenixHero() {
  const { theme } = useContext(ThemeContext);
  const containerRef = useRef(null);
  const heroSectionRef = useRef(null);
  
  // Dedicated stages for hover loop and cinematic fly sequence
  const hoverStageRef = useRef(null);
  const flyStageRef = useRef(null);
  
  // Videos
  const hoverDarkVidRef = useRef(null);
  const hoverLightVidRef = useRef(null);
  const flyDarkVidRef = useRef(null);
  const flyLightVidRef = useRef(null);

  // UI Elements
  const wordmarkRef = useRef(null);
  const letterRefs = useRef([]);
  const leftHeroContentRef = useRef(null);
  const rightHeroCardsRef = useRef(null);
  const scrollIndicatorRef = useRef(null);
  const atmosphericBgRef = useRef(null);

  const themeRef = useRef(theme);
  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  // Dynamic Upcoming Events State
  const [liveEvents, setLiveEvents] = useState(FALLBACK_EVENTS);

  // Staggered letters for IGNITE
  const letters = ["I", "G", "N", "I", "T", "E"];

  // Fetch real upcoming events from the club's backend API (or cache)
  useEffect(() => {
    const fetchClubEvents = async () => {
      try {
        const cached = localStorage.getItem("rctcet_events_cache");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed.data) && parsed.data.length > 0) {
            setLiveEvents(parsed.data.slice(0, 3));
          }
        }
      } catch {
        // Cache miss
      }

      const backendUrl = import.meta.env.VITE_API_BASE_URL;
      if (backendUrl) {
        try {
          const res = await fetch(`${backendUrl}/api/events`);
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setLiveEvents(data.slice(0, 3));
          }
        } catch (err) {
          console.warn("Using offline event fallback:", err);
        }
      }
    };

    fetchClubEvents();
  }, []);

  useEffect(() => {
    // Lenis Smooth Scroll
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    // Initial play for hover loops
    if (hoverDarkVidRef.current) hoverDarkVidRef.current.play().catch(() => {});
    if (hoverLightVidRef.current) hoverLightVidRef.current.play().catch(() => {});

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroSectionRef.current,
          start: "top top",
          end: "+=280%",
          pin: true,
          scrub: 0.5,
          onUpdate: (self) => {
            const p = self.progress;
            const currentTheme = themeRef.current;
            const isDarkMode = currentTheme === "dark";

            const activeHover = isDarkMode ? hoverDarkVidRef.current : hoverLightVidRef.current;
            const activeFly = isDarkMode ? flyDarkVidRef.current : flyLightVidRef.current;

            // Idle Hover Zone at the very top
            if (p < 0.02) {
              if (activeFly && !activeFly.paused) {
                activeFly.pause();
                activeFly.currentTime = 0;
              }
              if (activeHover && activeHover.paused) {
                activeHover.play().catch(() => {});
              }
            } else {
              // Active Flight & Transformation Zone
              if (activeHover && !activeHover.paused) {
                activeHover.pause();
              }

              // Duration of fly video is 15.0s (0 to 3s flight, 3s to 5.5s feather, 5.5s to 9s vortex, 9s to 12s emblem lock)
              const flyDuration = 14.8;
              const targetTime = Math.min(flyDuration, Math.max(0, ((p - 0.03) / 0.79) * flyDuration));

              if (activeFly) {
                // Keep video tightly synced without decoder stalls
                if (Math.abs(activeFly.currentTime - targetTime) > 0.4) {
                  activeFly.currentTime = targetTime;
                }
                if (activeFly.paused && p < 0.85) {
                  activeFly.play().catch(() => {});
                }
                if (p >= 0.85 && !activeFly.paused) {
                  activeFly.pause();
                }
              }
            }
          },
        },
      });

      // 1. Initial UI Elements Dissolve immediately as scroll begins (0.0 to 0.08)
      // This guarantees "IGNITE" and text NEVER overlap with bird flight or emblem!
      tl.to(
        [leftHeroContentRef.current, rightHeroCardsRef.current, scrollIndicatorRef.current],
        { opacity: 0, y: -25, duration: 0.08, ease: "power2.out" },
        0
      );

      // (a) Zigzag letters converge to horizontal center line
      tl.to(
        letterRefs.current.filter(Boolean),
        {
          y: 0,
          duration: 0.06,
          ease: "power2.out",
        },
        0
      );

      // (b) Wordmark fades out cleanly within the first 8% of scroll
      tl.to(
        wordmarkRef.current,
        {
          scale: 0.88,
          opacity: 0,
          duration: 0.08,
          ease: "power2.inOut",
        },
        0
      );

      // 2. Seamless Stage Crossfade: Hover Loop fades out, Fly Video fades in (0 to 0.08)
      if (hoverStageRef.current) {
        tl.to(
          hoverStageRef.current,
          { opacity: 0, duration: 0.08, ease: "power2.out" },
          0
        );
      }

      if (flyStageRef.current) {
        tl.fromTo(
          flyStageRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.08, ease: "power2.in" },
          0
        );
      }
    }, containerRef);

    return () => {
      lenis.destroy();
      gsap.ticker.remove(lenis.raf);
      ctx.revert();
    };
  }, []);

  const isDark = theme === "dark";

  return (
    <div ref={containerRef} className="relative w-full">
      <section
        ref={heroSectionRef}
        className="relative h-screen w-full overflow-hidden flex items-center justify-center bg-background text-foreground transition-colors duration-500"
      >
        {/* Layer 0: Real Cinematic Photorealistic Backgrounds (Light = Natural Sky & Organic Clouds, Dark = Cosmic Space Nebula) */}
        <div ref={atmosphericBgRef} className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          {/* Light Mode: Real Photographic Daytime Sky & Naturally Dispersed Asymmetrical Clouds */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              !isDark ? "opacity-100" : "opacity-0"
            }`}
          >
            <img
              src="/sky_clouds_bg.jpg"
              alt="Day Sky Background"
              className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
            />
            {/* Subtle warm atmospheric horizon gradient to blend with website page base */}
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background/90 via-background/40 to-transparent pointer-events-none" />
          </div>

          {/* Dark Mode: Real Astrophotography Deep Space Nebula & Sparkling Starfield */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              isDark ? "opacity-100" : "opacity-0"
            }`}
          >
            <img
              src="/cosmic_nebula_bg.jpg"
              alt="Cosmic Space Nebula Background"
              className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
            />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_85%_at_50%_50%,transparent_45%,rgba(2,6,23,0.75)_100%)] pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/50 to-transparent pointer-events-none" />
          </div>
        </div>

        {/* Layer 1: Exact IGNITE Elemental Wordmark (Crisp, High-Contrast with Clean Golden Solar Glow, NO dirty gray blur) */}
        <div
          ref={wordmarkRef}
          className="absolute inset-x-0 bottom-[14vh] sm:bottom-[16vh] md:bottom-[18vh] flex items-center justify-center pointer-events-none select-none transition-colors duration-500"
          style={{ zIndex: 25 }}
        >
          <div className="flex items-center justify-center gap-[2.5vw] sm:gap-[3.5vw] md:gap-[4.5vw] px-4">
            {letters.map((char, idx) => {
              const zigzagY = idx % 2 === 0 ? -18 : 18;

              return (
                <span
                  key={idx}
                  ref={(el) => (letterRefs.current[idx] = el)}
                  className={`font-black text-[9.5vw] sm:text-[8.5vw] md:text-[7.2vw] lg:text-[6.5vw] leading-none uppercase select-none transition-transform duration-300 tracking-wider font-sans ${
                    isDark ? "text-white" : "text-[#180a03]"
                  }`}
                  style={{
                    transform: `translateY(${zigzagY}px)`,
                    WebkitTextStroke: isDark
                      ? "1.5px rgba(255, 255, 255, 0.75)"
                      : "1.5px rgba(234, 88, 12, 0.65)",
                    textShadow: isDark
                      ? "0 0 25px rgba(249, 115, 22, 0.7), 0 0 50px rgba(234, 88, 12, 0.4), 0 4px 15px rgba(0, 0, 0, 0.9)"
                      : "0 0 25px rgba(255, 255, 255, 0.95), 0 0 35px rgba(249, 115, 22, 0.45)",
                  }}
                >
                  {char}
                </span>
              );
            })}
          </div>
        </div>

        {/* Layer 2A: Idle Hover Video Stage (100% 60FPS seamless hardware loop at top) */}
        {/* Zoomed out framing (scale-[0.68]) makes feathers and flame ring ultra-sharp */}
        <div
          ref={hoverStageRef}
          className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none flex items-center justify-center z-20"
        >
          {/* Dark Mode Hover Video */}
          <video
            ref={hoverDarkVidRef}
            src="/phoenix_hover_dark.mp4"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className={`absolute inset-0 w-full h-full object-contain object-center scale-[0.66] sm:scale-[0.68] md:scale-[0.70] max-h-[72vh] pointer-events-none transition-opacity duration-500 ${
              isDark ? "opacity-100" : "opacity-0"
            }`}
            style={{
              mixBlendMode: "screen",
            }}
          />

          {/* Light Mode Hover Video (VP9 with Alpha Channel) */}
          <video
            ref={hoverLightVidRef}
            src="/phoenix_hover_transparent.webm"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className={`absolute inset-0 w-full h-full object-contain object-center scale-[0.66] sm:scale-[0.68] md:scale-[0.70] max-h-[72vh] pointer-events-none transition-opacity duration-500 ${
              !isDark ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>

        {/* Layer 2B: Cinematic Flight & Transformation Stage (Takeoff -> Floating Feather -> Flame Vortex -> Emblem) */}
        <div
          ref={flyStageRef}
          className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none flex items-center justify-center opacity-0 z-20"
        >
          {/* Dark Mode Fly Video */}
          <video
            ref={flyDarkVidRef}
            src="/phoenix_fly_dark.mp4"
            muted
            playsInline
            preload="auto"
            className={`absolute inset-0 w-full h-full object-contain object-center scale-[0.66] sm:scale-[0.68] md:scale-[0.70] max-h-[72vh] pointer-events-none transition-opacity duration-500 ${
              isDark ? "opacity-100" : "opacity-0"
            }`}
            style={{
              mixBlendMode: "screen",
            }}
          />

          {/* Light Mode Fly Video (VP9 with Alpha Channel) */}
          <video
            ref={flyLightVidRef}
            src="/phoenix_fly_transparent.webm"
            muted
            playsInline
            preload="auto"
            className={`absolute inset-0 w-full h-full object-contain object-center scale-[0.66] sm:scale-[0.68] md:scale-[0.70] max-h-[72vh] pointer-events-none transition-opacity duration-500 ${
              !isDark ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>

        {/* Layer 3: Split-Screen Editorial & Upcoming Events (Leaves Phoenix Center Completely Clear!) */}
        <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-between px-6 sm:px-10 md:px-14">
          {/* Left Hero Editorial Column */}
          <div ref={leftHeroContentRef} className="max-w-xs sm:max-w-sm md:max-w-md pointer-events-auto">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight leading-[1.05] mb-4 font-sans text-foreground drop-shadow-sm">
              IGNITE YOUR SOUL <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-secondary to-warning">
                IN SERVICE.
              </span>
            </h2>

            <p className="text-xs sm:text-sm md:text-base leading-relaxed font-normal mb-6 max-w-sm text-foreground/80 dark:text-muted">
              Self Development — Fellowship Through Service. Fostering youthful leadership, 
              community impact, and lifelong bonds across every avenue.
            </p>

            <div className="flex items-center gap-3">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-primary to-header-end text-white font-mono text-[11px] tracking-widest uppercase font-bold shadow-[0_0_20px_rgb(var(--primary)/0.4)] hover:shadow-[0_0_35px_rgb(var(--primary)/0.65)] hover:scale-105 transition-all"
              >
                <span>DISCOVER ABOUT US</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                to="/events"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-primary/20 bg-card/70 backdrop-blur-md text-[11px] font-mono tracking-widest uppercase font-bold text-foreground transition-all hover:scale-105 hover:bg-card/90 hover:border-primary/40"
              >
                <span>ALL EVENTS</span>
              </Link>
            </div>
          </div>

          {/* Right Hero Cards (Dynamically populated from Club Backend API) */}
          <div ref={rightHeroCardsRef} className="hidden lg:flex flex-col gap-3.5 pointer-events-auto">
            {liveEvents.map((evt, idx) => {
              const priceText =
                evt.memberPrice === "Free" || evt.memberPrice === "0" || !evt.memberPrice
                  ? "FREE"
                  : `₹${evt.memberPrice}`;

              return (
                <Link
                  key={evt.eventId || idx}
                  to={`/events`}
                  className="w-80 p-3 rounded-2xl border border-primary/15 bg-card/80 backdrop-blur-xl transition-all duration-300 transform hover:-translate-y-1 hover:shadow-2xl flex items-center gap-3.5 group cursor-pointer"
                >
                  <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-primary/10 border border-primary/20">
                    <img
                      src={
                        evt.eventImage ||
                        "https://res.cloudinary.com/dtc2xaeaf/image/upload/v1757125056/logo_pdqctw_ztwsvl.png"
                      }
                      alt={evt.eventName}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-mono text-[9px] text-primary tracking-widest uppercase font-bold flex items-center gap-1">
                        <Calendar className="w-3 h-3 inline" /> UPCOMING EVENT
                      </span>
                      <span
                        className={`font-mono text-[9px] font-bold uppercase tracking-wider ${
                          priceText === "FREE" ? "text-success" : "text-warning"
                        }`}
                      >
                        {priceText}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold uppercase tracking-wider truncate text-foreground">
                      {evt.eventName}
                    </h4>
                    <p className="text-[11px] leading-tight line-clamp-1 mt-0.5 text-muted">
                      {evt.description || evt.avenue || "Rotaract Club of TCET Initiative"}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Layer 4: Scroll Indicator */}
        <div
          ref={scrollIndicatorRef}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 pointer-events-none select-none"
        >
          <span className="font-mono text-[9px] tracking-[0.3em] uppercase text-foreground/70 dark:text-muted font-bold">
            SCROLL TO IGNITE
          </span>
          <div className="w-5 h-8 rounded-full border border-primary/40 flex items-start justify-center p-1">
            <div className="w-1 h-2 rounded-full bg-primary animate-bounce" />
          </div>
        </div>
      </section>
    </div>
  );
}
