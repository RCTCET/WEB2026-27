import { useRef, useEffect, useState, useContext, useCallback } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Link } from "react-router-dom";
import { Calendar, ArrowUpRight } from "lucide-react";
import ThemeContext from "../context/themeContext";

gsap.registerPlugin(ScrollTrigger);

// Total pre-rendered WebP alpha frames
const TOTAL_HOVER_FRAMES = 96;
const TOTAL_FLIGHT_FRAMES = 120;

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

  // Single Unified Canvas Engine (100% Native Alpha - Zero Black Box, Zero Video Player Desync)
  const canvasRef = useRef(null);
  const hoverFramesRef = useRef([]);
  const flightFramesRef = useRef([]);

  // Playback state
  const isHoveringRef = useRef(true);
  const hoverFrameIdxRef = useRef(0);
  const flightFrameIdxRef = useRef(0);
  const lastHoverTimeRef = useRef(0);
  const rafIdRef = useRef(null);

  // UI Elements
  const wordmarkRef = useRef(null);
  const letterRefs = useRef([]);
  const leftHeroContentRef = useRef(null);
  const rightHeroCardsRef = useRef(null);
  const scrollIndicatorRef = useRef(null);
  const atmosphericBgRef = useRef(null);

  // Dynamic Upcoming Events State
  const [liveEvents, setLiveEvents] = useState(FALLBACK_EVENTS);

  // Staggered letters for IGNITE
  const letters = ["I", "G", "N", "I", "T", "E"];

  // Frame drawer onto canvas
  const drawFrame = useCallback((img) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx || !img || !img.complete || img.naturalWidth === 0) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }, []);

  // Preload Hover Frames (96 seamless 4.0s flapping loop frames)
  useEffect(() => {
    const images = [];
    let loadedCount = 0;

    for (let i = 1; i <= TOTAL_HOVER_FRAMES; i++) {
      const img = new Image();
      const num = String(i).padStart(3, "0");
      img.src = `/phoenix_hover_frames/hover_${num}.webp`;
      img.onload = () => {
        loadedCount++;
        // Immediately paint the first frame as soon as it arrives
        if (loadedCount === 1 && isHoveringRef.current) {
          drawFrame(img);
        }
      };
      images.push(img);
    }
    hoverFramesRef.current = images;
  }, [drawFrame]);

  // Preload Flight Frames (120 cinematic scrub frames)
  useEffect(() => {
    const images = [];
    for (let i = 1; i <= TOTAL_FLIGHT_FRAMES; i++) {
      const img = new Image();
      const num = String(i).padStart(3, "0");
      img.src = `/phoenix_frames/frame_${num}.webp`;
      images.push(img);
    }
    flightFramesRef.current = images;
  }, []);

  // Idle Hover 24fps Animation Loop (smooth, zero-lag, instant pause on scroll)
  useEffect(() => {
    let active = true;

    const tick = (timestamp) => {
      if (!active) return;

      if (isHoveringRef.current) {
        if (!lastHoverTimeRef.current) lastHoverTimeRef.current = timestamp;
        const elapsed = timestamp - lastHoverTimeRef.current;

        // 24 frames per second (~41.6ms per frame)
        if (elapsed >= 41.6) {
          lastHoverTimeRef.current = timestamp - (elapsed % 41.6);
          hoverFrameIdxRef.current = (hoverFrameIdxRef.current + 1) % TOTAL_HOVER_FRAMES;
          const img = hoverFramesRef.current[hoverFrameIdxRef.current];
          if (img && img.complete) {
            drawFrame(img);
          }
        }
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);

    return () => {
      active = false;
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, [drawFrame]);

  // Fetch real upcoming events from club backend API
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

  // GSAP ScrollTrigger Choreography (Cinematic flight scrub and clean page unlock)
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroSectionRef.current,
          start: "top top",
          end: "+=260%",
          pin: true,
          scrub: 0.6,
          onUpdate: (self) => {
            const p = self.progress;

            // Idle Hover Zone at the very top (progress < 0.02)
            if (p < 0.02) {
              isHoveringRef.current = true;
            } else {
              // Active Cinematic Flight & Transformation Zone
              isHoveringRef.current = false;

              // Map scroll progress (0.02 to 0.88) across the 120 flight frames:
              // 0-25%: ascending takeoff
              // 25-50%: floating feather drifting down
              // 50-75%: cosmic flame vortex
              // 75-100%: Rotaract phoenix emblem formation & locked radiance
              const progressInFlight = Math.min(1, Math.max(0, (p - 0.02) / 0.86));
              const frameIdx = Math.min(
                TOTAL_FLIGHT_FRAMES - 1,
                Math.floor(progressInFlight * (TOTAL_FLIGHT_FRAMES - 1))
              );
              flightFrameIdxRef.current = frameIdx;
              const img = flightFramesRef.current[frameIdx];
              if (img && img.complete) {
                drawFrame(img);
              }
            }
          },
        },
      });

      // 1. Initial UI Elements Dissolve immediately as scroll begins (0.0 to 0.12)
      tl.to(
        [leftHeroContentRef.current, rightHeroCardsRef.current, scrollIndicatorRef.current],
        { opacity: 0, y: -25, duration: 0.1, ease: "power2.out" },
        0
      );

      // (a) Zigzag letters converge to center line and dissolve
      tl.to(
        letterRefs.current.filter(Boolean),
        {
          y: 0,
          duration: 0.08,
          ease: "power2.out",
        },
        0
      );

      tl.to(
        wordmarkRef.current,
        {
          scale: 0.92,
          opacity: 0,
          duration: 0.1,
          ease: "power2.inOut",
        },
        0
      );

      // (b) Subtle camera elevation on the canvas as the phoenix ascends
      if (canvasRef.current) {
        tl.to(
          canvasRef.current,
          {
            scale: 1.18,
            duration: 0.6,
            ease: "power1.inOut",
          },
          0.1
        );
      }
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, [drawFrame]);

  const isDark = theme === "dark";

  return (
    <div ref={containerRef} className="relative w-full">
      <section
        ref={heroSectionRef}
        className="relative h-screen w-full overflow-hidden flex items-center justify-center bg-background text-foreground transition-colors duration-500"
      >
        {/* Layer 0: Real Cinematic Photorealistic Backgrounds with Cinematic Atmospheric Depth */}
        <div ref={atmosphericBgRef} className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          {/* Light Mode: Photographic Daytime Sky & Naturally Dispersed Asymmetrical Clouds */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              !isDark ? "opacity-100" : "opacity-0"
            }`}
          >
            <img
              src="/sky_clouds_bg.jpg"
              alt="Day Sky Background"
              className="absolute inset-0 w-full h-full object-cover object-center scale-[1.05] blur-[1.5px] opacity-75"
            />
            {/* Atmospheric diffusion: soft warm solar glow */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_75%_at_50%_45%,rgba(255,255,255,0.4)_0%,rgba(253,248,243,0.85)_100%)] pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background/90 via-background/40 to-transparent pointer-events-none" />
          </div>

          {/* Dark Mode: Deep Space Cosmic Nebula & Starfield (Soft cinematic depth-of-field & translucent veil) */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              isDark ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="absolute inset-0 bg-[#050814]" />
            <img
              src="/cosmic_nebula_bg.jpg"
              alt="Cosmic Space Nebula Background"
              className="absolute inset-0 w-full h-full object-cover object-center scale-[1.05] blur-[1.5px] opacity-75"
            />
            {/* Atmospheric veil: recedes background into deep cosmic distance so the glowing phoenix pops */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_75%_at_50%_45%,rgba(5,8,20,0.45)_0%,rgba(2,6,23,0.88)_100%)] pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/50 to-transparent pointer-events-none" />
          </div>
        </div>

        {/* Layer 1: Stylized IGNITE Wordmark (Crisp, High-Contrast with Solar Glow) */}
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

        {/* Layer 2: Single Unified Phoenix Canvas Engine */}
        {/* 100% Native Alpha Transparency — ZERO black box on dark or light backgrounds! */}
        {/* Sweet spot scale: grand, majestic, commanding presence with high pixel crispness! */}
        <div
          className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none flex items-center justify-center z-20"
        >
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            className="w-full h-full object-contain object-center scale-[1.05] sm:scale-[1.10] md:scale-[1.14] pointer-events-none transition-transform duration-300"
          />
        </div>

        {/* Layer 3: Split-Screen Editorial & Upcoming Events (Leaves Center Majestic Phoenix Clear!) */}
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
