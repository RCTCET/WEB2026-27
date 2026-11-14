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
          { opacity: 0, pointerEvents: "none" },
          { opacity: 1, pointerEvents: "auto", duration: 0.22, ease: "power2.out" },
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
        {/* Layer 0: Thematic Atmospheric Backgrounds (Light = Sky & Volumetric Clouds, Dark = Cosmic Nebula, Stars & Rising Embers) */}
        <div ref={atmosphericBgRef} className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          {/* Keyframe styles for organic cloud drift and cosmic starlight */}
          <style>{`
            @keyframes driftCloud1 {
              0%, 100% { transform: translate3d(0, 0, 0); }
              50% { transform: translate3d(45px, -8px, 0); }
            }
            @keyframes driftCloud2 {
              0%, 100% { transform: translate3d(0, 0, 0); }
              50% { transform: translate3d(-50px, 10px, 0); }
            }
            @keyframes driftCloud3 {
              0%, 100% { transform: translate3d(0, 0, 0); }
              50% { transform: translate3d(35px, 6px, 0); }
            }
            @keyframes driftCloud4 {
              0%, 100% { transform: translate3d(0, 0, 0); }
              50% { transform: translate3d(-40px, -6px, 0); }
            }
            @keyframes sparkleTwinkle {
              0%, 100% { opacity: 0.25; transform: scale(0.7) rotate(0deg); }
              50% { opacity: 1; transform: scale(1.3) rotate(90deg); }
            }
            @keyframes emberRise {
              0% { transform: translate3d(0, 0, 0) scale(0.6); opacity: 0; }
              20% { opacity: 0.9; }
              80% { opacity: 0.75; }
              100% { transform: translate3d(25px, -180px, 0) scale(1.1); opacity: 0; }
            }
          `}</style>

          {/* Light Mode: Vivid Blue Day Sky & Volumetric Clouds */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              !isDark ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* 1. Rich Celestial Day Sky Gradient */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#0284c7] via-[#38bdf8] via-30% via-[#bae6fd] via-60% to-[#fdf8f3]" />

            {/* 2. Golden Solar Flare / Sun Aura radiating from behind Phoenix & Flaming Halo */}
            <div className="absolute top-[20%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[950px] h-[650px] bg-[radial-gradient(ellipse_at_center,rgba(254,240,138,0.75)_0%,rgba(253,186,116,0.45)_35%,rgba(186,230,253,0.2)_65%,transparent_80%)] rounded-full blur-3xl pointer-events-none animate-[pulse_6s_ease-in-out_infinite]" />

            {/* 3. Volumetric Clouds System */}
            <div className="absolute inset-0">
              {/* Cloud Formation 1 - Upper Left Sweeping Cumulus */}
              <div
                className="absolute top-[5%] -left-10 w-[520px] h-[220px]"
                style={{ animation: "driftCloud1 24s ease-in-out infinite" }}
              >
                <svg
                  viewBox="0 0 500 200"
                  className="w-full h-full filter drop-shadow-[0_16px_32px_rgba(2,132,199,0.28)]"
                  fill="none"
                >
                  <defs>
                    <linearGradient id="cGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                      <stop offset="70%" stopColor="#F0F9FF" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.9" />
                    </linearGradient>
                    <linearGradient id="cShadow1" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.55" />
                      <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.75" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M60 145 C40 145 20 130 20 105 C20 80 45 65 70 70 C80 42 120 22 165 32 C195 10 245 15 275 42 C305 20 355 25 385 52 C425 52 455 78 455 110 C455 140 425 150 395 150 Z"
                    fill="url(#cShadow1)"
                    transform="translate(0, 10)"
                    filter="blur(4px)"
                  />
                  <path
                    d="M60 145 C40 145 20 130 20 105 C20 80 45 65 70 70 C80 42 120 22 165 32 C195 10 245 15 275 42 C305 20 355 25 385 52 C425 52 455 78 455 110 C455 140 425 150 395 150 Z"
                    fill="url(#cGrad1)"
                  />
                </svg>
              </div>

              {/* Cloud Formation 2 - Upper Right Sunlit Cloud Bank */}
              <div
                className="absolute top-[8%] -right-16 w-[560px] h-[240px]"
                style={{ animation: "driftCloud2 28s ease-in-out infinite" }}
              >
                <svg
                  viewBox="0 0 540 220"
                  className="w-full h-full filter drop-shadow-[0_18px_36px_rgba(2,132,199,0.25)]"
                  fill="none"
                >
                  <defs>
                    <linearGradient id="cGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                      <stop offset="65%" stopColor="#F8FAFC" stopOpacity="0.94" />
                      <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.88" />
                    </linearGradient>
                    <linearGradient id="cShadow2" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.7" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M70 155 C45 155 25 135 25 110 C25 82 52 68 80 72 C92 45 135 22 185 34 C220 12 275 16 310 44 C342 22 395 28 430 56 C472 56 505 82 505 115 C505 148 472 160 440 160 Z"
                    fill="url(#cShadow2)"
                    transform="translate(0, 10)"
                    filter="blur(4px)"
                  />
                  <path
                    d="M70 155 C45 155 25 135 25 110 C25 82 52 68 80 72 C92 45 135 22 185 34 C220 12 275 16 310 44 C342 22 395 28 430 56 C472 56 505 82 505 115 C505 148 472 160 440 160 Z"
                    fill="url(#cGrad2)"
                  />
                </svg>
              </div>

              {/* Cloud Formation 3 - Mid-Left Flank Cloud */}
              <div
                className="absolute top-[44%] -left-20 w-[480px] h-[200px]"
                style={{ animation: "driftCloud3 32s ease-in-out infinite" }}
              >
                <svg
                  viewBox="0 0 460 180"
                  className="w-full h-full filter drop-shadow-[0_12px_24px_rgba(2,132,199,0.2)]"
                  fill="none"
                >
                  <defs>
                    <linearGradient id="cGrad3" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.94" />
                      <stop offset="70%" stopColor="#F0F9FF" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.82" />
                    </linearGradient>
                    <linearGradient id="cShadow3" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.65" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M50 130 C30 130 15 115 15 95 C15 72 38 60 60 62 C70 38 105 20 148 28 C175 10 218 12 245 36 C270 18 312 22 340 46 C375 46 405 68 405 95 C405 125 375 135 348 135 Z"
                    fill="url(#cShadow3)"
                    transform="translate(0, 8)"
                    filter="blur(3px)"
                  />
                  <path
                    d="M50 130 C30 130 15 115 15 95 C15 72 38 60 60 62 C70 38 105 20 148 28 C175 10 218 12 245 36 C270 18 312 22 340 46 C375 46 405 68 405 95 C405 125 375 135 348 135 Z"
                    fill="url(#cGrad3)"
                  />
                </svg>
              </div>

              {/* Cloud Formation 4 - Mid-Right Flank Cloud */}
              <div
                className="absolute top-[48%] -right-16 w-[490px] h-[210px]"
                style={{ animation: "driftCloud4 26s ease-in-out infinite" }}
              >
                <svg
                  viewBox="0 0 480 190"
                  className="w-full h-full filter drop-shadow-[0_14px_28px_rgba(2,132,199,0.22)]"
                  fill="none"
                >
                  <defs>
                    <linearGradient id="cGrad4" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                      <stop offset="65%" stopColor="#F1F5F9" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.85" />
                    </linearGradient>
                    <linearGradient id="cShadow4" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.65" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M55 135 C35 135 18 118 18 98 C18 75 42 62 65 65 C78 40 115 20 160 30 C190 10 238 12 268 38 C296 20 342 24 372 50 C410 50 440 72 440 100 C440 128 410 140 380 140 Z"
                    fill="url(#cShadow4)"
                    transform="translate(0, 8)"
                    filter="blur(3px)"
                  />
                  <path
                    d="M55 135 C35 135 18 118 18 98 C18 75 42 62 65 65 C78 40 115 20 160 30 C190 10 238 12 268 38 C296 20 342 24 372 50 C410 50 440 72 440 100 C440 128 410 140 380 140 Z"
                    fill="url(#cGrad4)"
                  />
                </svg>
              </div>

              {/* Cloud Formation 5 - Horizon Wispy Cumulus Layer */}
              <div className="absolute bottom-[16%] left-1/2 -translate-x-1/2 w-[92vw] max-w-[1300px] h-[130px] opacity-75">
                <svg viewBox="0 0 1000 120" className="w-full h-full filter blur-[1px]" fill="none">
                  <path
                    d="M20 90 Q120 40 240 75 Q360 20 500 60 Q640 15 760 65 Q880 30 980 90 L980 120 L20 120 Z"
                    fill="white"
                    opacity="0.85"
                  />
                  <path
                    d="M80 95 Q180 55 300 80 Q420 35 560 70 Q700 30 820 75 Q920 45 990 95 L990 120 L80 120 Z"
                    fill="#BAE6FD"
                    opacity="0.55"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Dark Mode: Deep Space Cosmic Nebula, Radiant Stars & Rising Embers */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              isDark ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* Deep Cosmic Void Gradient */}
            <div className="absolute inset-0 bg-[#020617]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_75%_at_50%_35%,rgba(15,23,42,0.95)_0%,rgba(2,6,23,0.98)_60%,#020617_100%)]" />

            {/* Radiant Interstellar Nebulae */}
            {/* 1. Deep Violet / Indigo Cosmic Dust on Left */}
            <div className="absolute top-[22%] left-[18%] -translate-x-1/2 -translate-y-1/2 w-[750px] h-[520px] bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.42)_0%,rgba(139,92,246,0.25)_40%,rgba(67,56,202,0.12)_65%,transparent_80%)] rounded-full blur-[85px] pointer-events-none animate-[pulse_8s_ease-in-out_infinite]" />

            {/* 2. Brilliant Amber / Solar Flare Core behind Phoenix */}
            <div className="absolute top-[28%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[500px] bg-[radial-gradient(circle_at_center,rgba(249,115,22,0.38)_0%,rgba(234,88,12,0.25)_35%,rgba(245,158,11,0.15)_60%,transparent_75%)] rounded-full blur-[75px] pointer-events-none animate-[pulse_6s_ease-in-out_infinite_1s]" />

            {/* 3. Cyan Stardust Cloud on Right */}
            <div className="absolute top-[20%] right-[16%] translate-x-1/2 -translate-y-1/2 w-[680px] h-[460px] bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.32)_0%,rgba(14,165,233,0.18)_40%,transparent_75%)] rounded-full blur-[80px] pointer-events-none animate-[pulse_10s_ease-in-out_infinite_2s]" />

            {/* Sparkle Diamond Stars (Twinkling Crosses) */}
            <div className="absolute inset-0 pointer-events-none">
              {/* Sparkle Star 1 - Top Left */}
              <div
                className="absolute top-[14%] left-[12%]"
                style={{ animation: "sparkleTwinkle 4.2s ease-in-out infinite" }}
              >
                <svg viewBox="0 0 24 24" className="w-6 h-6 text-white filter drop-shadow-[0_0_10px_#67e8f9]">
                  <path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" fill="currentColor" />
                </svg>
              </div>

              {/* Sparkle Star 2 - Top Right */}
              <div
                className="absolute top-[18%] right-[15%]"
                style={{ animation: "sparkleTwinkle 5s ease-in-out infinite 1.5s" }}
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-amber-200 filter drop-shadow-[0_0_8px_#fde047]">
                  <path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" fill="currentColor" />
                </svg>
              </div>

              {/* Sparkle Star 3 - Mid Right */}
              <div
                className="absolute top-[52%] right-[10%]"
                style={{ animation: "sparkleTwinkle 4.8s ease-in-out infinite 0.8s" }}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 text-sky-200 filter drop-shadow-[0_0_8px_#38bdf8]">
                  <path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" fill="currentColor" />
                </svg>
              </div>

              {/* Sparkle Star 4 - Upper Center */}
              <div
                className="absolute top-[8%] left-[45%]"
                style={{ animation: "sparkleTwinkle 6s ease-in-out infinite 2.2s" }}
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-white filter drop-shadow-[0_0_10px_#a855f7]">
                  <path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" fill="currentColor" />
                </svg>
              </div>

              {/* Sparkle Star 5 - Mid Left */}
              <div
                className="absolute top-[60%] left-[8%]"
                style={{ animation: "sparkleTwinkle 5.5s ease-in-out infinite 1.2s" }}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 text-amber-300 filter drop-shadow-[0_0_8px_#f97316]">
                  <path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" fill="currentColor" />
                </svg>
              </div>

              {/* Bright Glowing Core Stars with Halos */}
              <div className="absolute top-[26%] left-[28%] w-2 h-2 rounded-full bg-white shadow-[0_0_8px_2px_#ffffff,0_0_16px_4px_#38bdf8] animate-pulse" />
              <div className="absolute top-[32%] right-[24%] w-2.5 h-2.5 rounded-full bg-amber-100 shadow-[0_0_10px_2px_#fed7aa,0_0_20px_4px_#f97316] animate-[pulse_4s_ease-in-out_infinite_1s]" />
              <div className="absolute top-[16%] left-[68%] w-1.5 h-1.5 rounded-full bg-cyan-100 shadow-[0_0_8px_2px_#bae6fd,0_0_14px_3px_#06b6d4] animate-[pulse_5s_ease-in-out_infinite_2s]" />
              <div className="absolute top-[48%] left-[16%] w-2 h-2 rounded-full bg-indigo-100 shadow-[0_0_8px_2px_#c7d2fe,0_0_16px_3px_#6366f1] animate-[pulse_4.5s_ease-in-out_infinite_0.5s]" />
              <div className="absolute top-[65%] right-[22%] w-2 h-2 rounded-full bg-white shadow-[0_0_8px_2px_#ffffff,0_0_14px_3px_#38bdf8] animate-[pulse_3.8s_ease-in-out_infinite]" />

              {/* Multi-layered dense star dust array */}
              <div
                className="absolute inset-0 opacity-80"
                style={{
                  backgroundImage: `
                    radial-gradient(1.5px 1.5px at 6% 12%, #ffffff 100%, transparent),
                    radial-gradient(2px 2px at 22% 24%, #fed7aa 100%, transparent),
                    radial-gradient(1.5px 1.5px at 38% 14%, #ffffff 100%, transparent),
                    radial-gradient(2.2px 2.2px at 54% 20%, #67e8f9 100%, transparent),
                    radial-gradient(1.5px 1.5px at 72% 34%, #ffffff 100%, transparent),
                    radial-gradient(2px 2px at 86% 15%, #fed7aa 100%, transparent),
                    radial-gradient(1.5px 1.5px at 94% 42%, #ffffff 100%, transparent),
                    radial-gradient(1.8px 1.8px at 14% 68%, #ffffff 100%, transparent),
                    radial-gradient(2px 2px at 32% 78%, #fde047 100%, transparent),
                    radial-gradient(1.5px 1.5px at 48% 88%, #ffffff 100%, transparent),
                    radial-gradient(2px 2px at 64% 72%, #67e8f9 100%, transparent),
                    radial-gradient(1.5px 1.5px at 80% 86%, #ffffff 100%, transparent),
                    radial-gradient(2px 2px at 92% 76%, #fed7aa 100%, transparent),
                    radial-gradient(1.2px 1.2px at 18% 46%, #ffffff 100%, transparent),
                    radial-gradient(1.2px 1.2px at 82% 58%, #ffffff 100%, transparent)
                  `,
                }}
              />

              {/* Rising Fire Embers from the Phoenix */}
              <div
                className="absolute top-[48%] left-[46%] w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_10px_#f97316]"
                style={{ animation: "emberRise 6s ease-out infinite" }}
              />
              <div
                className="absolute top-[44%] left-[52%] w-2 h-2 rounded-full bg-orange-400 shadow-[0_0_12px_#ea580c]"
                style={{ animation: "emberRise 7.5s ease-out infinite 1.8s" }}
              />
              <div
                className="absolute top-[52%] left-[49%] w-1.5 h-1.5 rounded-full bg-yellow-300 shadow-[0_0_10px_#eab308]"
                style={{ animation: "emberRise 6.5s ease-out infinite 3.2s" }}
              />
              <div
                className="absolute top-[46%] left-[42%] w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_#f59e0b]"
                style={{ animation: "emberRise 8s ease-out infinite 0.8s" }}
              />
              <div
                className="absolute top-[45%] left-[56%] w-2 h-2 rounded-full bg-orange-300 shadow-[0_0_10px_#f97316]"
                style={{ animation: "emberRise 7s ease-out infinite 2.5s" }}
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
