import React from 'react';

export default function WebTechHero({ onLaunchDashboard }) {
  const scrollToAbout = () => {
    const el = document.getElementById('about-us');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="hero-section">
      {/* Cinematic Ambient Background Video */}
      <video
        src="/videos/vid1.mp4"
        autoPlay
        loop
        muted
        playsInline
        className="hero-bg-video"
      />
      <div className="hero-video-overlay" />

      <div className="hero-title">
        <div className="hero-badge-pill">
          <span>Dual-Modality Remote Sensing &amp; Disaster Triage</span>
        </div>

        <h1 className="hero-heading">
          AI-Powered Disaster Intelligence. Rapid Survivor Localization.
        </h1>

        <div className="hero-subtitle">
          <p className="hero-subheading">
            Fusing spaceborne satellite semantic segmentation with autonomous multi-spectral UAV reconnaissance
            and dynamic hydrodynamic road routing to save lives during critical flood crests.
          </p>
        </div>

        <div className="hero-actions">
          <button className="btn-hero-primary" onClick={onLaunchDashboard} id="btn-hero-launch-dash">
            <span>Launch Tactical Command</span>
            <svg
              className="arrow-icon"
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              fill="currentColor"
              viewBox="0 0 256 256"
            >
              <path d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z" />
            </svg>
          </button>

          <button className="btn-hero-outline" onClick={scrollToAbout}>
            <span>Explore Architecture</span>
          </button>
        </div>
      </div>

      <div className="scroll-down" onClick={scrollToAbout}>
        <div className="chevron" />
        <div className="chevron" />
        <div className="chevron" />
        <span className="text">Scroll down</span>
      </div>
    </div>
  );
}
