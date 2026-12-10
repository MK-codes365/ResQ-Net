import React, { useEffect } from 'react';
import './landing.css';

import DustCanvas from './DustCanvas';
import LandingNavbar from './LandingNavbar';
import LandingHero from './LandingHero';
import LandingAbout from './LandingAbout';
import LandingCounter from './LandingCounter';
import LandingSolutions from './LandingSolutions';
import LandingVideoShowcase from './LandingVideoShowcase';
import LandingServices from './LandingServices';
import LandingPortfolio from './LandingPortfolio';
import LandingFooter from './LandingFooter';

function LandingPage({ onLaunchDashboard }) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="resq-landing-root">
      {/* Floating Canvas Dust Particles */}
      <DustCanvas />

      {/* Glassmorphic Sticky Navbar */}
      <LandingNavbar onLaunchDashboard={onLaunchDashboard} />

      <main id="main-content">
        {/* Main Hero Section */}
        <LandingHero onLaunchDashboard={onLaunchDashboard} />

        {/* Mission & About Section */}
        <LandingAbout onLaunchDashboard={onLaunchDashboard} />

        {/* Real-Time Quantitative Benchmark Counter */}
        <LandingCounter />

        {/* Core Technical Solutions (4 Pillars) */}
        <LandingSolutions />

        {/* Interactive Reconnaissance Video Showcase (Feeds 1 to 5) */}
        <LandingVideoShowcase onLaunchDashboard={onLaunchDashboard} />

        {/* Hierarchical Pipeline Accordion */}
        <LandingServices />

        {/* Case Study Showcase (Mahanadi River Basin) */}
        <LandingPortfolio onLaunchDashboard={onLaunchDashboard} />
      </main>

      {/* Footer */}
      <LandingFooter onLaunchDashboard={onLaunchDashboard} />
    </div>
  );
}

export default React.memo(LandingPage);
