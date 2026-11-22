import React, { useEffect } from 'react';
import './webtech.css';

import DustCanvas from './DustCanvas';
import WebTechNavbar from './WebTechNavbar';
import WebTechHero from './WebTechHero';
import WebTechAbout from './WebTechAbout';
import WebTechCounter from './WebTechCounter';
import WebTechSolutions from './WebTechSolutions';
import WebTechVideoShowcase from './WebTechVideoShowcase';
import WebTechServices from './WebTechServices';
import WebTechPortfolio from './WebTechPortfolio';
import WebTechContact from './WebTechContact';
import WebTechFooter from './WebTechFooter';

export default function WebTechLanding({ onLaunchDashboard }) {
  useEffect(() => {
    // Scroll to top on initial mount
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="webtech-root">
      {/* Floating Canvas Dust Particles */}
      <DustCanvas />

      {/* Glassmorphic Sticky Navbar */}
      <WebTechNavbar onLaunchDashboard={onLaunchDashboard} />

      {/* Main Hero with Background and Animated Chevrons */}
      <WebTechHero onLaunchDashboard={onLaunchDashboard} />

      {/* Academic Mission & About Section */}
      <WebTechAbout onLaunchDashboard={onLaunchDashboard} />

      {/* Real-Time Quantitative Benchmark Counter */}
      <WebTechCounter />

      {/* Core Technical Solutions (4 Pillars) */}
      <WebTechSolutions />

      {/* Interactive Reconnaissance Video Showcase (Feeds 1 to 5) */}
      <WebTechVideoShowcase onLaunchDashboard={onLaunchDashboard} />

      {/* Hierarchical Pipeline Accordion */}
      <WebTechServices />

      {/* Case Study Showcase (Mahanadi River Basin) */}
      <WebTechPortfolio onLaunchDashboard={onLaunchDashboard} />

      {/* Operational Hub & Emergency Alert Form */}
      <WebTechContact onLaunchDashboard={onLaunchDashboard} />

      {/* Footer with Team & Supervisor Credits */}
      <WebTechFooter onLaunchDashboard={onLaunchDashboard} />
    </div>
  );
}
