import React from 'react';

const TECH_BADGES = [
  'PyTorch 2.1',
  'SegFormer-B3',
  'VarifocalNet',
  'Xception CNN',
  'TOPSIS Decision Engine',
  'OpenStreetMap Graph',
  'M-DCVRPTW',
  'Leaflet GIS',
];

function LandingPortfolio({ onLaunchDashboard }) {
  return (
    <section id="portfolio">
      <div className="portfolio-wrapper">
        <div className="section-heading">
          <p className="section-tag">Deployment Case Study</p>
          <h2 className="section-title">
            Mahanadi Delta Basin: Flood Breach Evaluation.
          </h2>
        </div>

        <div className="portfolio-slider-card">
          <div className="portfolio-img-box" style={{ position: 'relative', overflow: 'hidden', borderRadius: '8px' }}>
            <div className="video-live-badge" style={{ borderColor: 'rgba(0, 210, 255, 0.6)', color: '#00d2ff' }}>
              <span className="live-dot" style={{ background: '#00d2ff' }} />
              <span>THEATER DISPATCH SORTIE</span>
            </div>
            <video
              src="/videos/vid5.mp4"
              autoPlay
              loop
              muted
              playsInline
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', minHeight: '320px' }}
            />
          </div>

          <div className="portfolio-details">
            <div>
              <p className="portfolio-category">Operational Theater Evaluation</p>
              <h3 className="portfolio-title">Mahanadi Delta Urban Basin</h3>
              <p className="portfolio-desc">
                Simulating an extreme river embankment breach along Odisha’s delta basin with +1.5m flood crest elevation.
                Submerges 43.2 km of municipal roads, evaluates 14 localized survivor clusters (including 18 stranded civilians at Cluster C-08),
                and automatically solves multi-depot fleet routing to evacuate critical P1 victims with a 61% reduction in latency compared to FIFO dispatch.
              </p>
            </div>

            <div>
              <p style={{ fontSize: '0.85rem', color: '#fff', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
                Core Subsystems Integrated:
              </p>
              <div className="tech-badges">
                {TECH_BADGES.map((b) => (
                  <span key={b} className="tech-badge-item">
                    {b}
                  </span>
                ))}
              </div>

              <div style={{ marginTop: '2rem' }}>
                <button className="btn-hero-primary" onClick={onLaunchDashboard} style={{ padding: '0.75rem 1.75rem' }}>
                  <span>Launch Live Simulation Deck</span>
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
      </div>
    </section>
  );
}

export default React.memo(LandingPortfolio);
