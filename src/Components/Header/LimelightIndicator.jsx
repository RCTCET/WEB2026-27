import { motion } from "framer-motion";

const LimelightIndicator = () => {
  return (
    <motion.div
      layoutId="limelight"
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="absolute inset-0 pointer-events-none z-0 rounded-full"
      aria-hidden="true"
    >
      {/* Subtle tactile pill surface */}
      <div
        className="absolute inset-0 rounded-full border border-orange-500/25 dark:border-orange-400/25"
        style={{
          background:
            "linear-gradient(180deg, rgb(var(--primary) / 0.12) 0%, rgb(var(--primary) / 0.04) 100%)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)",
        }}
      />

      {/* Crisp bottom crest bar + centered diamond notch */}
      <div className="absolute left-1/2 -translate-x-1/2 -bottom-[1px] flex items-center justify-center w-3/4">
        <div
          className="h-[2px] w-full rounded-full"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgb(var(--primary) / 0.85) 35%, #f59e0b 50%, rgb(var(--primary) / 0.85) 65%, transparent 100%)",
          }}
        />
        <span
          className="absolute h-1.5 w-1.5 rotate-45 rounded-[1px] bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.85)]"
        />
      </div>
    </motion.div>
  );
};

export default LimelightIndicator;
