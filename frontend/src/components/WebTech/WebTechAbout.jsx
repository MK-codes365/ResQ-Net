import React from 'react';

export default function WebTechAbout({ onLaunchDashboard }) {
  return (
    <section id="about-us">
      <div className="about-us-container">
        <div className="section-heading">
          <p className="section-tag">Academic Capstone System</p>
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
            <video
              src="/videos/vid2.mp4"
              autoPlay
              loop
              muted
              playsInline
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </div>

          <div className="about-text-content">
            <p className="paragraph-quote">
              Built as a B.Tech Information Technology capstone system engineered to solve the "Golden 72 Hours" survival window.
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

            <div>
              <p style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem', color: '#fff' }}>
                Project Team &amp; Supervision
              </p>
              <div className="team-pill-group">
                <span className="team-pill">Lead: Mukut Kumar</span>
                <span className="team-pill">Kapil</span>
                <span className="team-pill">Shivam Kumar</span>
                <span className="team-pill" style={{ borderColor: 'rgba(0, 210, 255, 0.5)', color: '#00d2ff' }}>
                  Guide: Dr. Sanjeet Kumar
                </span>
                <span className="team-pill">Dept. of Information Technology</span>
              </div>
            </div>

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
