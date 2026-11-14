import { useRef, useEffect, useState, useContext } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { Link } from "react-router-dom";
import { Calendar, ArrowUpRight } from "lucide-react";
import ThemeContext from "../context/themeContext";
import RotaractClubLayout from "./heroSection";

gsap.registerPlugin(ScrollTrigger);

// Exact hover loop timestamps from our verified editorial master
const HOVER_START = 2.17;
const HOVER_END = 3.42;
const SCROLL_START = 3.42;
const TOTAL_DURATION = 9.8;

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
  const videoStageRef = useRef(null);
  const videoRef = useRef(null);
  const lightVideoRef = useRef(null);
  const wordmarkRef = useRef(null);
  const letterRefs = useRef([]);
  const leftHeroContentRef = useRef(null);
  const rightHeroCardsRef = useRef(null);
  const scrollIndicatorRef = useRef(null);
  const homeContentRef = useRef(null);
  const atmosphericBgRef = useRef(null);
  const isScrubbingRef = useRef(false);

  // Dynamic Upcoming Events State
  const [liveEvents, setLiveEvents] = useState(FALLBACK_EVENTS);

  // Staggered letters for IGNITE (Exact match to the reference elemental product)
  const letters = ["I", "G", "N", "I", "T", "E"];

  // Fetch real upcoming events from the club's backend API (or cache)
  useEffect(() => {
    const fetchClubEvents = async () => {
      // 1. Check local / session cache first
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

      // 2. Fetch fresh events from backend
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
    // Smooth scroll integration with Lenis
    const lenis = new Lenis({
      duration: 1.4,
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

    const video = videoRef.current;
    const lightVideo = lightVideoRef.current;
    if (!video) return;

    video.currentTime = HOVER_START;
    video.play().catch(() => {});
    if (lightVideo) {
      lightVideo.currentTime = HOVER_START;
      lightVideo.play().catch(() => {});
    }

    // Continuous smooth hover loop
    const handleTimeUpdate = (e) => {
      if (!isScrubbingRef.current) {
        const v = e.target;
        if (v && v.currentTime >= HOVER_END) {
          v.currentTime = HOVER_START;
          v.play().catch(() => {});
        }
      }
    };

    video.addEventListener("timeupdate", handleTimeUpdate);
    if (lightVideo) {
      lightVideo.addEventListener("timeupdate", handleTimeUpdate);
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroSectionRef.current,
          start: "top top",
          end: "+=450%",
          pin: true,
          scrub: 0.6,
          // Magnetic checkpoints
          snap: {
            snapTo: [0, 0.45, 0.78, 1.0],
            duration: { min: 0.25, max: 0.6 },
            delay: 0.1,
            ease: "power2.inOut",
          },
          onUpdate: (self) => {
            const p = self.progress;

            // Top hover idle zone
            if (p < 0.02) {
              if (isScrubbingRef.current) {
                isScrubbingRef.current = false;
                video.currentTime = HOVER_START;
                video.play().catch(() => {});
                if (lightVideo) {
                  lightVideo.currentTime = HOVER_START;
                  lightVideo.play().catch(() => {});
                }
              }
            } else {
              isScrubbingRef.current = true;
              if (!video.paused) video.pause();
              if (lightVideo && !lightVideo.paused) lightVideo.pause();

              // Map progress from 0.02 to 0.76 into video scrub time (3.42s to 9.8s)
              const videoProgress = Math.min(1, Math.max(0, (p - 0.02) / 0.74));
              const targetTime = SCROLL_START + videoProgress * (TOTAL_DURATION - SCROLL_START);

              if (Math.abs(video.currentTime - targetTime) > 0.03) {
                video.currentTime = targetTime;
              }
              if (lightVideo && Math.abs(lightVideo.currentTime - targetTime) > 0.03) {
                lightVideo.currentTime = targetTime;
              }
            }
          },
        },
      });

      // 1. Initial split editorial text and upcoming events dissolve as scroll begins (0 to 0.14)
      tl.to(
        [leftHeroContentRef.current, rightHeroCardsRef.current, scrollIndicatorRef.current],
        { opacity: 0, y: -25, duration: 0.14, ease: "power2.out" },
        0
      );

      // 2. Exact IGNITE-style Zigzag Wordmark Choreography:
      // (a) First converge from alternating zigzag (+22px / -22px) to dead center horizontal line (0 to 0.20)
      tl.to(
        letterRefs.current.filter(Boolean),
        {
          y: 0,
          duration: 0.20,
          stagger: 0.012,
          ease: "power2.out",
        },
        0
      );

      // (b) Zoom out: Scale from 1.0 to 0.82 while letterSpacing expands slightly and fades out (0.20 to 0.52)
      tl.to(
        wordmarkRef.current,
        {
          scale: 0.82,
          letterSpacing: "0.22em",
          opacity: 0,
          duration: 0.32,
          ease: "power2.inOut",
        },
        0.20
      );

      // 3. At 76% scroll progress (Phoenix emblem locked):
      // Clean crossfade: FADE OUT the phoenix video canvas & background, and FADE IN the original home page!
      if (videoStageRef.current) {
        tl.to(
          videoStageRef.current,
          { opacity: 0, duration: 0.22, ease: "power2.inOut" },
          0.76
        );
      }

      if (atmosphericBgRef.current) {
        tl.to(
          atmosphericBgRef.current,
          { opacity: 0, duration: 0.22, ease: "power2.inOut" },
          0.76
        );
      }

      if (homeContentRef.current) {
        tl.fromTo(
          homeContentRef.current,
          { opacity: 0, scale: 0.98, pointerEvents: "none" },
          { opacity: 1, scale: 1, pointerEvents: "auto", duration: 0.22, ease: "power2.out" },
          0.76
        );
      }
    }, containerRef);

    return () => {
      video.removeEventListener("timeupdate", handleTimeUpdate);
      if (lightVideo) {
        lightVideo.removeEventListener("timeupdate", handleTimeUpdate);
      }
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
        {/* Layer 0: Thematic Atmospheric Backgrounds (Light = Sky & Clouds, Dark = Cosmic Void & Stars) */}
        <div ref={atmosphericBgRef} className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          {/* Light Mode: Sky & Drifting Clouds Atmosphere */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              !isDark ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* Soft Celestial Sky Gradient */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#BAE6FD]/40 via-[#FDF8F3] to-[#FDF8F3]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_25%,rgba(186,230,253,0.45)_0%,rgba(254,243,199,0.3)_45%,rgba(253,248,243,0.95)_75%,#FDF8F3_100%)]" />

            {/* Subtle Horizon / Sun Glow behind Phoenix */}
            <div className="absolute top-[18%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[450px] bg-gradient-to-r from-amber-200/25 via-orange-250/20 to-sky-200/30 rounded-full blur-3xl pointer-events-none" />

            {/* Stylized Floating Clouds (SVG Wisps with Gentle Keyframe Float) */}
            <div className="absolute inset-0 opacity-80">
              {/* Cloud Formation 1 - Upper Left */}
              <svg
                className="absolute top-[8%] -left-12 w-[420px] h-[180px] text-white/80 filter blur-[1px] animate-[pulse_8s_ease-in-out_infinite]"
                viewBox="0 0 300 120"
                fill="currentColor"
              >
                <path d="M50 85 Q70 50 110 55 Q135 25 175 40 Q215 30 240 60 Q270 65 270 85 Q270 100 240 100 L50 100 Z" opacity="0.85" />
                <path d="M30 90 Q50 65 85 70 Q110 45 150 55 Q190 50 210 75 Q235 80 235 90 L30 90 Z" opacity="0.5" />
              </svg>

              {/* Cloud Formation 2 - Upper Right */}
              <svg
                className="absolute top-[12%] -right-16 w-[480px] h-[210px] text-white/75 filter blur-[1.5px] animate-[pulse_10s_ease-in-out_infinite_1s]"
                viewBox="0 0 320 130"
                fill="currentColor"
              >
                <path d="M40 90 Q65 55 110 60 Q140 25 190 40 Q240 30 270 65 Q300 70 300 90 Q300 110 260 110 L40 110 Z" opacity="0.8" />
                <path d="M80 95 Q105 70 145 75 Q175 50 220 65 Q255 75 255 95 L80 95 Z" opacity="0.45" />
              </svg>

              {/* Cloud Formation 3 - Mid-Low Soft Layer */}
              <svg
                className="absolute top-[52%] left-[4%] w-[380px] h-[150px] text-white/60 filter blur-[2px] animate-[pulse_12s_ease-in-out_infinite_2s]"
                viewBox="0 0 280 100"
                fill="currentColor"
              >
                <path d="M30 75 Q55 45 95 50 Q120 30 160 40 Q200 35 220 60 Q245 65 245 75 L30 75 Z" opacity="0.75" />
              </svg>

              {/* Cloud Formation 4 - Bottom Right Subtle Wisp */}
              <svg
                className="absolute top-[58%] right-[6%] w-[360px] h-[140px] text-white/55 filter blur-[2px] animate-[pulse_9s_ease-in-out_infinite_3s]"
                viewBox="0 0 260 90"
                fill="currentColor"
              >
                <path d="M20 70 Q45 45 80 50 Q105 35 145 42 Q180 38 205 58 Q225 65 225 70 L20 70 Z" opacity="0.7" />
              </svg>
            </div>
          </div>

          {/* Dark Mode: Deep Cosmic Void, Nebula Glow & Starlight Atmosphere */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              isDark ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* Deep Obsidian / Cosmic Void Gradient */}
            <div className="absolute inset-0 bg-[#050811]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_65%_at_50%_40%,rgba(17,24,47,0.85)_0%,rgba(10,15,30,0.95)_50%,#050811_85%)]" />

            {/* Deep Celestial Nebula Core behind Phoenix Wing Span */}
            <div className="absolute top-[35%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[550px] bg-gradient-to-tr from-amber-500/10 via-orange-600/15 to-indigo-900/20 rounded-full blur-[110px] pointer-events-none" />
            <div className="absolute top-[22%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[320px] bg-amber-500/15 rounded-full blur-[90px] pointer-events-none" />

            {/* Multi-Layered Starfield & Ambient Starlight */}
            <div className="absolute inset-0">
              {/* Star Layer 1: Fine Distant Stars */}
              <div
                className="absolute inset-0 opacity-40 animate-[pulse_6s_ease-in-out_infinite]"
                style={{
                  backgroundImage: `
                    radial-gradient(1px 1px at 12% 18%, #ffffff 100%, transparent),
                    radial-gradient(1.2px 1.2px at 28% 42%, #fed7aa 100%, transparent),
                    radial-gradient(1px 1px at 44% 15%, #ffffff 100%, transparent),
                    radial-gradient(1.5px 1.5px at 62% 22%, #ffffff 100%, transparent),
                    radial-gradient(1px 1px at 78% 38%, #fed7aa 100%, transparent),
                    radial-gradient(1.2px 1.2px at 88% 18%, #ffffff 100%, transparent),
                    radial-gradient(1px 1px at 94% 65%, #ffffff 100%, transparent),
                    radial-gradient(1px 1px at 8% 72%, #ffffff 100%, transparent),
                    radial-gradient(1.5px 1.5px at 22% 85%, #fef08a 100%, transparent),
                    radial-gradient(1px 1px at 82% 82%, #ffffff 100%, transparent)
                  `,
                }}
              />
              {/* Star Layer 2: Radiant Twinkling Stars */}
              <div
                className="absolute inset-0 opacity-55 animate-[pulse_9s_ease-in-out_infinite_2s]"
                style={{
                  backgroundImage: `
                    radial-gradient(1.5px 1.5px at 18% 28%, #ffffff 100%, transparent),
                    radial-gradient(2px 2px at 35% 12%, #fdba74 100%, transparent),
                    radial-gradient(1.5px 1.5px at 52% 8%, #ffffff 100%, transparent),
                    radial-gradient(1.5px 1.5px at 70% 30%, #ffffff 100%, transparent),
                    radial-gradient(2px 2px at 84% 48%, #fef08a 100%, transparent),
                    radial-gradient(1.5px 1.5px at 15% 62%, #fdba74 100%, transparent),
                    radial-gradient(1.8px 1.8px at 38% 88%, #ffffff 100%, transparent),
                    radial-gradient(1.5px 1.5px at 68% 85%, #ffffff 100%, transparent)
                  `,
                }}
              />
            </div>
          </div>
        </div>

        {/* Layer 1: Exact IGNITE Elemental Wordmark (Crisp, High-Contrast with Vibrant Flame Glow) */}
        <div
          ref={wordmarkRef}
          className="absolute inset-x-0 bottom-[14vh] sm:bottom-[16vh] md:bottom-[18vh] flex items-center justify-center pointer-events-none select-none transition-colors duration-500"
          style={{ zIndex: 25 }}
        >
          <div className="flex items-center justify-center gap-[2.5vw] sm:gap-[3.5vw] md:gap-[4.5vw] px-4">
            {letters.map((char, idx) => {
              // Exact IGNITE alternating vertical zigzag offsets (-20px / +20px)
              const zigzagY = idx % 2 === 0 ? -20 : 20;

              return (
                <span
                  key={idx}
                  ref={(el) => (letterRefs.current[idx] = el)}
                  className={`font-black text-[9.5vw] sm:text-[8.5vw] md:text-[7.2vw] lg:text-[6.5vw] leading-none uppercase select-none transition-transform duration-300 tracking-wider font-sans drop-shadow-2xl ${
                    isDark ? "text-white" : "text-[#100703]"
                  }`}
                  style={{
                    transform: `translateY(${zigzagY}px)`,
                    WebkitTextStroke: isDark
                      ? "1.5px rgba(255, 255, 255, 0.7)"
                      : "1.5px rgba(234, 88, 12, 0.6)",
                    textShadow: isDark
                      ? "0 0 25px rgba(255, 255, 255, 0.6), 0 0 50px rgba(249, 115, 22, 0.5), 0 4px 15px rgba(0, 0, 0, 0.8)"
                      : "0 0 30px rgba(255, 255, 255, 0.95), 0 2px 15px rgba(234, 88, 12, 0.45), 0 4px 20px rgba(0, 0, 0, 0.15)",
                  }}
                >
                  {char}
                </span>
              );
            })}
          </div>
        </div>

        {/* Layer 2: Dual Synchronized Video Engines (Dedicated Video Stage that fades out cleanly on emblem arrival) */}
        <div
          ref={videoStageRef}
          className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none flex items-center justify-center transition-opacity duration-300 z-20"
        >
          {/* Dark Mode Video */}
          <video
            ref={videoRef}
            src="/phoenix_master.mp4"
            muted
            playsInline
            preload="auto"
            className={`absolute inset-0 w-full h-full object-cover object-center pointer-events-none scale-[0.88] transition-opacity duration-700 ${
              isDark ? "opacity-100" : "opacity-0"
            }`}
            style={{
              mixBlendMode: "screen",
            }}
          />

          {/* Light Mode Video (Hardware-accelerated all-intra MP4 with multiply blend on #FDF8F3 paper) */}
          <video
            ref={lightVideoRef}
            src="/phoenix_light.mp4"
            muted
            playsInline
            preload="auto"
            className={`absolute inset-0 w-full h-full object-cover object-center pointer-events-none scale-[0.88] transition-opacity duration-700 ${
              !isDark ? "opacity-100" : "opacity-0"
            }`}
            style={{
              mixBlendMode: "multiply",
              WebkitMaskImage: "radial-gradient(ellipse 68% 58% at 50% 50%, black 50%, rgba(0,0,0,0.6) 72%, transparent 92%)",
              maskImage: "radial-gradient(ellipse 68% 58% at 50% 50%, black 50%, rgba(0,0,0,0.6) 72%, transparent 92%)",
            }}
          />

          {/* Dark Mode Perimeter Vignette */}
          <div
            className={`absolute inset-0 pointer-events-none transition-opacity duration-500 ${
              isDark ? "opacity-100" : "opacity-0"
            }`}
            style={{
              background:
                "radial-gradient(ellipse 65% 55% at 50% 50%, transparent 20%, rgba(5, 8, 17, 0.4) 45%, rgba(5, 8, 17, 0.85) 65%, #050811 82%)",
            }}
          />
        </div>

        {/* Layer 3: Split-Screen Layout (Sides of the Screen, Leaves Phoenix Center Completely Clear!) */}
        <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-between px-6 sm:px-10 md:px-14">
          {/* Left Hero Editorial Column */}
          <div ref={leftHeroContentRef} className="max-w-xs sm:max-w-sm md:max-w-md pointer-events-auto">
            {/* Display Typography */}
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight leading-[1.05] mb-4 font-sans text-foreground">
              IGNITE YOUR SOUL <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-secondary to-warning">
                IN SERVICE.
              </span>
            </h2>

            {/* Authentic Rotaract Slogan */}
            <p className="text-xs sm:text-sm md:text-base leading-relaxed font-normal mb-6 max-w-sm text-muted">
              Self Development — Fellowship Through Service. Fostering youthful leadership, 
              community impact, and lifelong bonds across every avenue.
            </p>

            {/* Clean Action Buttons */}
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
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-primary/20 bg-card/60 backdrop-blur-md text-[11px] font-mono tracking-widest uppercase font-bold text-foreground transition-all hover:scale-105 hover:bg-card/90 hover:border-primary/40"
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
                  className="w-80 p-3 rounded-2xl border border-primary/15 bg-card/75 backdrop-blur-xl transition-all duration-300 transform hover:-translate-y-1 hover:shadow-2xl flex items-center gap-3.5 group cursor-pointer"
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

        {/* Layer 4: Original Home Page (RotaractClubLayout) - Clean Fullscreen Crossfade on Checkpoint 4 */}
        <div
          ref={homeContentRef}
          className="absolute inset-0 w-full h-full z-40 bg-background opacity-0 pointer-events-none"
        >
          <RotaractClubLayout />
        </div>

        {/* Layer 5: Scroll Indicator */}
        <div
          ref={scrollIndicatorRef}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 pointer-events-none select-none"
        >
          <span className="font-mono text-[9px] tracking-[0.3em] uppercase text-muted">
            SCROLL TO IGNITE
          </span>
          <div className="w-5 h-8 rounded-full border border-primary/30 flex items-start justify-center p-1">
            <div className="w-1 h-2 rounded-full bg-primary animate-bounce" />
          </div>
        </div>
      </section>
    </div>
  );
}
