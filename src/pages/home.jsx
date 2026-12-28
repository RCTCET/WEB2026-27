import SEO from "../Components/SEO";
import { Suspense, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { StatsBar } from '../Components/Stats';
import { MomentsFrame } from '../Components/Moments';
import Legacy from '../Components/legacy'
import EndeavorsCarousel from '../Components/EndeavorsCarousel'
import Anantya from '../Components/aboutSection';
import RotaractClubLayout from "../Components/heroSection";
import { Magazine } from '../Components/Magazine';
import FlagshipAccordion from '../Components/FlagshipAccordion';
import { lazy } from "react";

const Chatbot = lazy(() => import("../Components/Chatbot/Chatbot"));

const fadeUpVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
};

import PhoenixHero from "../Components/PhoenixHero";

const Home = () => {
  return (
    <div className="min-h-screen relative">
      <SEO title="Home" description="Welcome to the Rotaract Club of TCET official website." />

      {/* Interactive Phoenix Hero Scrub Experience */}
      <PhoenixHero />

      {/* The Past Home Page (Rotaract Club Showcase with Photo Slideshow) */}
      <div className="relative w-full z-0 min-h-screen">
        <RotaractClubLayout />
      </div>

      {/* Original Website Content Sections (Preserved completely intact) */}
      <div className="-mt-12 md:-mt-20 relative z-10 flex flex-col w-full">
        <Anantya />
        <Suspense fallback={<div>Loading...</div>}>
          <Magazine />
          <FlagshipAccordion />
          <Legacy />
          <EndeavorsCarousel />
          <MomentsFrame />
        </Suspense>
      </div>

      <Suspense fallback={null}>
        <Chatbot />
      </Suspense>
    </div>
  );
};

export default Home;
