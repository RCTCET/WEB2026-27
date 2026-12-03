import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";

const FOUNDING_DEVELOPERS = [
  { name: "Mihir Sonawane", role: "Founding Developer" },
  { name: "Fuzail Khan", role: "Founding Developer" },
];

export default function BehindTheCodeModal({ isOpen, onClose }) {
  const shouldReduceMotion = useReducedMotion();
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const transition = shouldReduceMotion
    ? { duration: 0.01 }
    : { duration: 0.28, ease: [0.22, 1, 0.36, 1] };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="behind-the-code-heading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={transition}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md px-4 py-6"
        >
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={transition}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-purple-500/25 bg-[#09080f] p-6 sm:p-8 text-slate-100 shadow-2xl shadow-purple-950/40"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-purple-600/15 blur-3xl"
            />

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close Behind the Code modal"
              className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition-colors hover:bg-purple-500/15 hover:text-purple-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative space-y-5 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-purple-300/90">
                YOU FOUND OUR LITTLE SECRET.
              </p>

              <div className="space-y-2">
                <h2
                  id="behind-the-code-heading"
                  className="text-3xl sm:text-4xl font-semibold tracking-tight text-white"
                >
                  Behind the Code.
                </h2>
                <p className="mx-auto max-w-md text-sm sm:text-base leading-relaxed text-slate-300">
                  Every platform has a beginning. This one had two developers.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {FOUNDING_DEVELOPERS.map((dev) => (
                  <div
                    key={dev.name}
                    className="rounded-xl border border-purple-500/20 bg-white/[0.03] px-4 py-4"
                  >
                    <p className="text-base font-medium text-white">{dev.name}</p>
                    <p className="mt-1 text-xs uppercase tracking-wider text-purple-300/80">
                      {dev.role}
                    </p>
                  </div>
                ))}
              </div>

              <blockquote className="pt-2 text-sm italic text-slate-300/90">
                “Positions change. Contributions remain.”
              </blockquote>

              <div className="border-t border-white/10 pt-4">
                <p className="text-xs tracking-wide text-slate-400">
                  Originally engineered for RCTCET.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
