import { useRef, useEffect, useState, useContext } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Link } from "react-router-dom";
import { Calendar, ArrowUpRight } from "lucide-react";
import ThemeContext from "../context/themeContext";

gsap.registerPlugin(ScrollTrigger);

export default function PhoenixHero() {
  const { theme } = useContext(ThemeContext);
  const containerRef = useRef(null);
  const heroSectionRef = useRef(null);
  const videoWrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const idleVideoRef = useRef(null);
  const supportsWebmAlpha =
    typeof navigator === "undefined" ||
    !/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  const crestRef = useRef(null);

  // UI Elements
  const wordmarkRef = useRef(null);
  const leftHeroContentRef = useRef(null);
  const rightHeroCardsRef = useRef(null);
  const scrollIndicatorRef = useRef(null);

  // Dynamic Upcoming Events State
  const [liveEvents, setLiveEvents] = useState([]);
  const isScrubbingRef = useRef(false);
  const hoverImagesRef = useRef([]);
  const flightImagesRef = useRef([]);
  const hoverIndexRef = useRef(0);

  // 1. Dual-Mode Canvas Frame Preloader & Silky-Smooth Idle Hover Loop
  // - Preloads the 38 seamless forward-only hover frames (0 jerk, 0 reversing, bird hovers naturally in place)
  // - Progressively preloads the 188 flight frames in background batches to prevent main-thread lag
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    let animId;
    let isCancelled = false;
    let flightTimer = null;

    const startFlightPreload = () => {
      const flightImgs = new Array(188);
      flightImagesRef.current = flightImgs;

      const loadOrder = [];
      for (let i = 64; i <= 188; i++) loadOrder.push(i);
      for (let i = 1; i < 64; i++) loadOrder.push(i);

      let batchIdx = 0;
      const BATCH_SIZE = supportsWebmAlpha ? 12 : 6;
      const batchDelay = supportsWebmAlpha ? 20 : 80;
      const loadNextBatch = () => {
        if (isCancelled || batchIdx >= loadOrder.length) return;
        const slice = loadOrder.slice(batchIdx, batchIdx + BATCH_SIZE);
        batchIdx += BATCH_SIZE;
        slice.forEach((num) => {
          const img = new Image();
          img.src = `/phoenix_frames/frame_${String(num).padStart(4, "0")}.webp`;
          flightImgs[num - 1] = img;
        });
        if (batchIdx < loadOrder.length) {
          flightTimer = setTimeout(loadNextBatch, batchDelay);
        }
      };

      flightTimer = setTimeout(loadNextBatch, supportsWebmAlpha ? 150 : 1200);
    };

    if (supportsWebmAlpha) {
      startFlightPreload();
    } else {
      const initialImg = new Image();
      initialImg.src = "/phoenix_hover/frame_0000.webp";
      initialImg.onload = () => {
        if (!isScrubbingRef.current) {
          ctx.clearRect(0, 0, 1920, 1080);
          ctx.drawImage(initialImg, 0, 0, 1920, 1080);
        }
      };

      const isMobileViewport = window.innerWidth < 768;
      const step = isMobileViewport ? 2 : 1;
      const TOTAL_HOVER_FRAMES = isMobileViewport ? 60 : 120;
      const hoverPromises = [];
      const hoverImgs = [];
      for (let i = 0; i < 120; i += step) {
        const p = new Promise((resolve) => {
          const img = new Image();
          img.src = `/phoenix_hover/frame_${String(i).padStart(4, "0")}.webp`;
          img.onload = () => resolve(img);
          img.onerror = () => resolve(img);
          hoverImgs.push(img);
        });
        hoverPromises.push(p);
      }
      hoverImagesRef.current = hoverImgs;

      Promise.all(hoverPromises).then(() => {
        if (isCancelled) return;
        let startTime = null;
        let lastDrawnIndex = -1;
        const cycleDuration = 10000;

        const renderIdle = (timestamp) => {
          if (!isScrubbingRef.current) {
            if (startTime === null) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const hoverIndex = Math.floor((elapsed % cycleDuration) / (cycleDuration / TOTAL_HOVER_FRAMES));
            hoverIndexRef.current = hoverIndex;

            if (hoverIndex !== lastDrawnIndex) {
              lastDrawnIndex = hoverIndex;
              const curImg = hoverImgs[hoverIndex];
              if (curImg && curImg.complete && curImg.naturalWidth > 0) {
                ctx.clearRect(0, 0, 1920, 1080);
                ctx.drawImage(curImg, 0, 0, 1920, 1080);
              }
            }
          } else {
            startTime = null;
            lastDrawnIndex = -1;
          }
          animId = requestAnimationFrame(renderIdle);
        };

        animId = requestAnimationFrame(renderIdle);
        startFlightPreload();
      });
    }

    return () => {
      isCancelled = true;
      if (animId) cancelAnimationFrame(animId);
      if (flightTimer) clearTimeout(flightTimer);
    };
  }, []);

  // 2. Fetch real upcoming events from club backend API
  useEffect(() => {
    const fetchClubEvents = async () => {
      try {
        const cached = localStorage.getItem("rctcet_events_cache");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed.data) && parsed.data.length > 0) {
            setLiveEvents(parsed.data.slice(0, 2));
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
          if (Array.isArray(data)) {
            setLiveEvents(data.slice(0, 2));
          }
        } catch (err) {
          console.warn("Using offline event fallback:", err);
        }
      }
    };

    fetchClubEvents();
  }, []);

  // 3. Pinned Hero Scroll Choreography (300vh scroll)
  // - 0%: Idle hovering wing-flap in center in front of I G N I T E
  // - 0% to 22%: Editorial UI text/buttons, right card, and scroll indicator fade out
  // - 0% to 30%: Giant I G N I T E wordmark fades out cleanly
  // - 0% to 70%: Canvas smoothly scrubs upward flight takeoff & falling golden feather with solid 100% alpha
  // - 65% to 100%: Official high-resolution RC TCET crest crossfades in
  useEffect(() => {
    const ctx = gsap.context(() => {
      const scrubObj = { frame: 64 };
      let lastDrawnFrame = -1;

      const drawFlightFrame = (targetFrameFloat) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const c2d = canvas.getContext("2d", { alpha: true });
        const flightImgs = flightImagesRef.current;
        if (!flightImgs || flightImgs.length === 0) return;

        const f = Math.min(188, Math.max(64, Math.round(targetFrameFloat)));
        if (f === lastDrawnFrame) return;
        lastDrawnFrame = f;

        let img = flightImgs[f - 1];

        // Fallback to nearest loaded flight frame if not ready
        if (!img || !img.complete || img.naturalWidth === 0) {
          for (let offset = 1; offset < 35; offset++) {
            const prev = flightImgs[f - 1 - offset];
            if (prev && prev.complete && prev.naturalWidth > 0) { img = prev; break; }
            const next = flightImgs[f - 1 + offset];
            if (next && next.complete && next.naturalWidth > 0) { img = next; break; }
          }
        }

        // Guard against clearing canvas if no image is ready
        if (!img || !img.complete || img.naturalWidth === 0) return;

        // Draw crisp solid frame — zero opacity loss, zero ghosting, pure glowing fire
        c2d.clearRect(0, 0, 1920, 1080);
        c2d.globalAlpha = 1.0;
        c2d.drawImage(img, 0, 0, 1920, 1080);
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroSectionRef.current,
          start: "top top",
          end: "+=500%",
          pin: true,
          anticipatePin: 1,
          scrub: 2, // Damped catch-up + longer 500% scroll distance controls animation speed
          onToggle: (self) => {
            if (self.isActive && self.progress > 0.002) {
              isScrubbingRef.current = true;
            } else if (!self.isActive && self.progress === 0) {
              isScrubbingRef.current = false;
              lastDrawnFrame = -1;
            }
          },
        },
        onUpdate: () => {
          const prog = tl.progress();
          if (prog > 0.002) {
            isScrubbingRef.current = true;
            if (idleVideoRef.current) idleVideoRef.current.style.display = "none";
            if (canvasRef.current) canvasRef.current.style.display = "block";
            drawFlightFrame(scrubObj.frame);
          } else {
            isScrubbingRef.current = false;
            lastDrawnFrame = -1;
            if (supportsWebmAlpha && idleVideoRef.current && canvasRef.current) {
              idleVideoRef.current.style.display = "block";
              canvasRef.current.style.display = "none";
            }
          }
        },
      });

      // Scrub flight sequence from frame 64 to 182 across 0% to 70% scroll
      tl.to(
        scrubObj,
        {
          frame: 182,
          duration: 0.70,
          ease: "none",
        },
        0
      );

      // 0% to 22%: Fade out editorial UI
      tl.to(
        [leftHeroContentRef.current, rightHeroCardsRef.current, scrollIndicatorRef.current],
        { opacity: 0, y: -45, duration: 0.22, ease: "power2.out" },
        0
      );

      // 0% to 38%: Phase 1 aligns zigzag & moves IGNITE to center of screen;
      // Phase 2 expands it out toward the viewer and fades out
      tl.to(
        ".ignite-letter",
        {
          y: 0,
          duration: 0.14,
          stagger: { each: 0.02, from: "center" },
          ease: "power3.out",
        },
        0
      );
      tl.to(
        wordmarkRef.current,
        {
          y: "-35vh",
          scale: 1.15,
          duration: 0.18,
          ease: "power2.out",
        },
        0
      );
      tl.to(
        ".ignite-wordmark-row",
        {
          gap: "2.4rem",
          duration: 0.18,
          ease: "power2.out",
        },
        0
      );
      tl.to(
        wordmarkRef.current,
        {
          scale: 2.2,
          filter: "blur(8px)",
          opacity: 0,
          duration: 0.20,
          ease: "power2.in",
        },
        0.18
      );

      // 60% to 78%: Canvas cleanly fades out as feather settles center stage
      if (videoWrapperRef.current) {
        tl.to(
          videoWrapperRef.current,
          {
            opacity: 0,
            duration: 0.18,
            ease: "power1.inOut",
          },
          0.60
        );
      }

      // 65% to 100%: Official RC TCET high-resolution crest crossfades in
      if (crestRef.current) {
        tl.fromTo(
          crestRef.current,
          { opacity: 0, scale: 0.90 },
          {
            opacity: 1,
            scale: 1.0,
            duration: 0.30,
            ease: "power2.out",
          },
          0.65
        );
      }

      // Allow deterministic scroll testing via URL query param (?scroll=85)
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const testScroll = urlParams.get('scroll');
        if (testScroll) {
          const pct = Math.max(0, Math.min(100, parseFloat(testScroll))) / 100;
          setTimeout(() => {
            tl.progress(pct);
          }, 300);
        }
      } catch {}
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, []);

  const isDark = theme === "dark";

  return (
    <div ref={containerRef} className="relative w-full">
      {/* 
        FULL-SCREEN HERO SECTION: min-h-screen relative overflow-hidden
        Strict 4-Layer z-index Architecture
      */}
      <section
        ref={heroSectionRef}
        className="relative min-h-screen w-full overflow-hidden flex items-center justify-center"
      >
        {/* =========================================================================
            z-index: 0 — Theme-Aware Full-Bleed Background Image
            - Light Mode: Full-bleed Blue Sky & Clouds image (w-full h-full object-cover)
            - Dark Mode: Full-bleed Space Nebula & Stars image (w-full h-full object-cover)
            ========================================================================= */}
        <div className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden">
          {/* Light Mode: Daytime Blue Sky & Sunlit Cumulus Clouds */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              !isDark ? "opacity-100" : "opacity-0"
            }`}
          >
            <img
              src="https://res.cloudinary.com/dtc2xaeaf/image/upload/f_auto,q_auto/v1796645437/sky_clouds_bg_prxwul.jpg"
              fetchpriority="high"
              alt="Daytime Blue Sky and Sunlit Clouds"
              className="w-full h-full object-cover object-center scale-[1.02]"
            />
            {/* Subtle bottom fade into the page below */}
            <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-background/80 via-background/30 to-transparent pointer-events-none" />
          </div>

          {/* Dark Mode: Deep Cosmic Space Nebula & Stars */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              isDark ? "opacity-100" : "opacity-0"
            }`}
          >
            <img
              src="https://res.cloudinary.com/dtc2xaeaf/image/upload/f_auto,q_auto/v1796645437/cosmic_nebula_bg_owy3dw.jpg"
              fetchpriority="high"
              alt="Cosmic Space Nebula and Stars"
              className="w-full h-full object-cover object-center scale-[1.02]"
            />
            {/* Dark vignette overlay for depth */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_85%_at_50%_50%,transparent_35%,rgba(2,6,23,0.55)_100%)] pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-background/90 via-background/40 to-transparent pointer-events-none" />
          </div>
        </div>

        {/* =========================================================================
            z-index: 10 — Balanced Cinematic I G N I T E Typography Behind the Phoenix
            - Positioned in lower portion of the hero (bottom-[5.5%] inset-x-0 text-center)
            - font-size: clamp(2.5rem, 7vw, 6.2rem), letter-spacing: 0.30em, font-weight: 700
            - Balanced scale so it does not compete with or overlap heavily with the bird
            - Light Mode: Refined warm charcoal (#221E1B) standing out clearly against clouds
            - Dark Mode: Pure white with warm luminous glow
            ========================================================================= */}
        <div
          ref={wordmarkRef}
          className="absolute inset-x-0 bottom-[16%] sm:bottom-[10%] flex items-center justify-center pointer-events-auto select-none z-[22] px-4"
        >
          <h1
            aria-label="IGNITE"
            className="ignite-wordmark-row flex items-center justify-center gap-3 sm:gap-5 font-black uppercase font-sans select-none"
            style={{
              fontSize: "clamp(2.4rem, 6.5vw, 5.5rem)",
              fontWeight: 900,
            }}
          >
            {[
              { char: "I", offset: "-translate-y-2.5 sm:-translate-y-3" },
              { char: "G", offset: "translate-y-2.5 sm:translate-y-3" },
              { char: "N", offset: "-translate-y-2.5 sm:-translate-y-3" },
              { char: "I", offset: "translate-y-2.5 sm:translate-y-3" },
              { char: "T", offset: "-translate-y-2.5 sm:-translate-y-3" },
              { char: "E", offset: "translate-y-2.5 sm:translate-y-3" },
            ].map((item, idx) => (
              <span
                key={idx}
                className={`ignite-letter inline-block leading-none cursor-default transition-colors duration-300 ${item.offset} ${
                  isDark
                    ? "text-white hover:text-amber-300"
                    : "text-[#141210] hover:text-orange-600"
                } hover:scale-125`}
                style={{
                  textShadow: isDark
                    ? "0 4px 20px rgba(0, 0, 0, 0.85), 0 0 28px rgba(249, 115, 22, 0.35)"
                    : "0 2px 16px rgba(255, 255, 255, 0.9), 0 4px 10px rgba(0, 0, 0, 0.25)",
                }}
              >
                {item.char}
              </span>
            ))}
          </h1>
        </div>

        {/* =========================================================================
            z-index: 20 — Transparent Phoenix Canvas (Zero Black Box, Smooth 60/120 FPS)
            - Dual-Mode Hardware-Accelerated Canvas:
              1. Idle: Loops 76 seamless hover frames (0 jerk, bird strictly hovers in place)
              2. Scroll: Butter-smooth frame scrubbing of takeoff, ascent, and falling feather
            ========================================================================= */}
        <div
          ref={videoWrapperRef}
          className="absolute inset-0 z-20 w-full h-full pointer-events-none flex items-center justify-center translate-y-20 sm:translate-y-0"
        >
          {supportsWebmAlpha && (
            <video
              ref={idleVideoRef}
              src="https://res.cloudinary.com/dtc2xaeaf/video/upload/v1796644249/rv1_transparent_2k_uexzau.webm"
              autoPlay
              loop
              muted
              playsInline
              className="w-[112vw] sm:w-[88vw] max-w-[1240px] h-auto object-contain pointer-events-none bg-transparent"
            />
          )}
          <canvas
            ref={canvasRef}
            width={1920}
            height={1080}
            style={{ display: supportsWebmAlpha ? "none" : "block" }}
            className="w-[112vw] sm:w-[88vw] max-w-[1240px] h-auto object-contain pointer-events-none bg-transparent"
          />
        </div>

        {/* =========================================================================
            z-index: 25 — High-Resolution Transparent RC TCET Crest (Scroll Reveal)
            - Centered in hero stage, crossfades in as feather descends (65% to 100% scroll)
            - Official crisp transparent vector/PNG emblem (/club_assets/rctcet_logo.png)
            ========================================================================= */}
        <div
          ref={crestRef}
          className="absolute inset-0 z-[25] flex flex-col items-center justify-center pointer-events-none opacity-0 select-none px-4"
        >
          <div className="relative flex flex-col items-center">
            {/* Radiant golden-orange aura glow */}
            <div className="absolute -inset-16 bg-[radial-gradient(circle_at_50%_50%,rgba(249,115,22,0.35),rgba(234,88,12,0.12),transparent_70%)] blur-2xl pointer-events-none" />
            <img
              src="/club_assets/rctcet_logo.png"
              alt="Rotaract Club of TCET Official Emblem"
              className="w-56 sm:w-72 md:w-80 h-auto object-contain drop-shadow-[0_0_45px_rgba(249,115,22,0.65)] relative z-10"
            />
            <div className="mt-6 text-center relative z-10">
              <span className="font-mono text-xs sm:text-sm tracking-[0.35em] uppercase font-bold text-[#F97316] block">
                ROTARACT CLUB OF TCET
              </span>
              <h3
                className={`text-xl sm:text-2xl md:text-3xl font-black uppercase tracking-wider mt-1.5 ${
                  isDark ? "text-white" : "text-[#141210]"
                }`}
                style={{
                  letterSpacing: "0.15em",
                }}
              >
                YOUTH IN ACTION // RID 3141
              </h3>
            </div>
          </div>
        </div>

        {/* =========================================================================
            z-index: 30 — Foreground Editorial UI
            - Left Column: Eyebrow, Main Headline, Subtitle (with scrim in Light Mode), Buttons
            - Right Floating Card: PEAK OR NOTHING - KALSUBAI • Public Relations
            - Bottom Scroll Indicator
            ========================================================================= */}
        <div className="absolute inset-0 z-30 pointer-events-none flex items-start pt-6 sm:pt-0 sm:items-center justify-center sm:justify-between px-5 sm:px-10 md:px-14">
          {/* Left Hero Editorial Column (centered on mobile, left-aligned on desktop) */}
          <div ref={leftHeroContentRef} className="max-w-xs sm:max-w-sm md:max-w-md pointer-events-auto text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2 mb-2.5 sm:mb-3">
              <span className="w-2 h-2 rounded-full bg-[#F97316] animate-pulse shadow-[0_0_8px_#F97316]" />
              <span
                className={`font-mono text-[10px] tracking-[0.25em] uppercase font-bold px-2.5 py-0.5 rounded-full backdrop-blur-md ${
                  isDark
                    ? "text-[#F97316] bg-black/35 border border-white/10"
                    : "text-white bg-black/45 border border-white/20 shadow-sm"
                }`}
              >
                TCET MUMBAI // RID 3141
              </span>
            </div>

            <h2
              className="text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight leading-[1.05] mb-2.5 sm:mb-4 font-sans text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.55)]"
            >
              IGNITE YOUR SOUL <br />
              <span className="text-[#FB923C] drop-shadow-[0_2px_14px_rgba(249,115,22,0.45)]">IN SERVICE.</span>
            </h2>

            {/* Subtitle with soft backdrop blur scrim in Light Mode so text stays 100% legible over clouds */}
            <div
              className={`rounded-2xl p-2.5 sm:p-3.5 mb-3.5 sm:mb-6 max-w-sm transition-colors ${
                !isDark
                  ? "bg-white/70 backdrop-blur-md shadow-sm border border-white/50 text-[#2D2825]"
                  : "bg-black/35 backdrop-blur-sm text-neutral-200 border border-white/10"
              }`}
            >
              <p className="text-xs sm:text-sm md:text-base leading-relaxed font-normal">
                Self Development — Fellowship Through Service. Fostering youthful leadership, 
                community impact, and lifelong bonds across every avenue.
              </p>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-2.5 sm:gap-3">
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap px-4 sm:px-6 py-2 sm:py-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white font-mono text-[10px] sm:text-[11px] tracking-widest uppercase font-bold shadow-[0_0_20px_rgba(249,115,22,0.45)] hover:shadow-[0_0_35px_rgba(249,115,22,0.7)] hover:scale-105 transition-all"
              >
                <span>DISCOVER ABOUT US</span>
                <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </Link>
              <Link
                to="/events"
                className={`inline-flex items-center gap-2 whitespace-nowrap px-4 sm:px-5 py-2 sm:py-2.5 rounded-full border text-[10px] sm:text-[11px] font-mono tracking-widest uppercase font-bold transition-all hover:scale-105 ${
                  !isDark
                    ? "border-neutral-300 bg-white/80 backdrop-blur-md text-neutral-800 hover:bg-white hover:border-neutral-400"
                    : "border-orange-500/30 bg-black/40 backdrop-blur-md text-white hover:bg-black/60 hover:border-orange-500/60"
                }`}
              >
                <span>ALL EVENTS</span>
              </Link>
            </div>

            {liveEvents.length > 0 && (
              <Link
                to="/events"
                className={`mt-2.5 inline-flex lg:hidden items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-medium backdrop-blur-md transition-colors ${
                  !isDark
                    ? "bg-white/75 border-white/60 text-[#181513]"
                    : "bg-black/45 border-orange-500/30 text-neutral-100"
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                <span className="truncate max-w-[200px]">
                  {liveEvents[0].eventName || liveEvents[0].title}
                </span>
                <span className="text-[#F97316] font-mono text-[10px] uppercase shrink-0">→</span>
              </Link>
            )}
          </div>

          {/* Right Floating Upcoming Event Card (PEAK OR NOTHING - KALSUBAI) */}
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
                  className={`w-80 p-3.5 rounded-2xl border backdrop-blur-xl transition-all duration-300 transform hover:-translate-y-1 hover:shadow-2xl flex items-center gap-3.5 group cursor-pointer ${
                    !isDark
                      ? "bg-white/80 border-neutral-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.08)] hover:border-orange-400"
                      : "bg-neutral-950/80 border-orange-500/20 hover:border-orange-500/50 hover:shadow-[0_0_25px_rgba(234,88,12,0.25)]"
                  }`}
                >
                  <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-orange-500/10 border border-orange-500/20">
                    <img
                      src={
                        evt.eventImage ||
                        "/club_assets/rctcet_logo.png"
                      }
                      alt={evt.eventName}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-mono text-[9px] text-[#F97316] tracking-widest uppercase font-bold flex items-center gap-1">
                        <Calendar className="w-3 h-3 inline" /> UPCOMING EVENT
                      </span>
                      <span
                        className={`font-mono text-[9px] font-bold uppercase tracking-wider ${
                          priceText === "FREE"
                            ? "text-emerald-500 dark:text-emerald-400"
                            : "text-[#F97316]"
                        }`}
                      >
                        {priceText}
                      </span>
                    </div>
                    <h4
                      className={`text-xs font-bold uppercase tracking-wider truncate ${
                        !isDark ? "text-neutral-900" : "text-white"
                      }`}
                    >
                      {evt.eventName}
                    </h4>
                    <p
                      className={`text-[11px] leading-tight line-clamp-1 mt-0.5 ${
                        !isDark ? "text-neutral-500" : "text-neutral-400"
                      }`}
                    >
                      {evt.avenue ? `${evt.avenue} • ` : ""}
                      {evt.description || "Rotaract Club of TCET Initiative"}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Scroll Indicator (positioned cleanly below hero content, never overlapping IGNITE wordmark) */}
        <div
          ref={scrollIndicatorRef}
          className="absolute bottom-4 right-5 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-40 flex flex-col items-center gap-1.5 pointer-events-none select-none"
        >
          <span
            className="font-mono text-[9px] tracking-[0.28em] uppercase font-bold px-3 py-1 rounded-full bg-black/45 backdrop-blur-md text-white/95 border border-white/15 shadow-sm"
          >
            SCROLL TO IGNITE
          </span>
          <div
            className="w-5 h-7 rounded-full border border-white/40 bg-black/25 backdrop-blur-sm flex items-start justify-center p-1"
          >
            <div className="w-1 h-1.5 rounded-full bg-[#FB923C] animate-bounce" />
          </div>
        </div>
      </section>
    </div>
  );
}
