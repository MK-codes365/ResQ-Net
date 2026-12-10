import React from 'react';
import SmartReconVideo from './SmartReconVideo';

function LandingAbout({ onLaunchDashboard }) {
  return (
    <section id="about-us">
      <div className="about-us-container">
        <div className="section-heading">
          <p className="section-tag">Dual-Modality Intelligence System</p>
          <h2 className="section-title">
            Bridging the Macro-to-Micro Remote Sensing Gap in Disaster Response.
          </h2>
        </div>

        <div className="about-grid">
          <div className="about-img-frame" style={{ position: 'relative' }}>
            <div className="video-live-badge">
              <span className="live-dot" />
              <span>LIVE RECON DRONE FEED</span>
            </div>
            <SmartReconVideo
              src="/videos/web/vid2.mp4"
              poster="/videos/posters/vid2.webp"
              title="Live aerial UAV disaster flood reconnaissance feed"
            />
          </div>

          <div className="about-text-content">
            <p className="paragraph-quote">
              Engineered to solve the critical "Golden 72 Hours" post-flood survival window.
            </p>

            <p>
              When catastrophic floods strike, satellites offer wide regional visibility but cannot resolve human survivors,
              while drones provide sub-decimeter clarity but face severe battery endurance limits.
              ResQ-Net unites both into a coordinated, multi-tier operational pipeline.
            </p>

            <p>
              Our system combines modified SegFormer satellite semantic segmentation, Xception false-alarm gating,
              thermal VarifocalNet UAV detection, and TOPSIS multi-criteria triage prioritization to route
              rescue fleets dynamically across submerged road networks.
            </p>

            <div style={{ marginTop: '1rem' }}>
              <button className="btn-hero-primary" onClick={onLaunchDashboard} style={{ padding: '0.75rem 1.75rem' }}>
                <span>Launch Live Mission Deck</span>
                <svg
                  className="arrow-icon"
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  fill="currentColor"
                  viewBox="0 0 256 256"
                >
                  <path d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default React.memo(LandingAbout);
