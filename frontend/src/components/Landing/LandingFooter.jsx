import React from 'react';

const CURRENT_YEAR = new Date().getFullYear();
const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

function LandingFooter({ onLaunchDashboard }) {
  return (
    <footer className="resq-footer">
      <div className="footer-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }} onClick={scrollToTop}>
          <img src="/landing/imgs/Logo.svg" alt="ResQ-Net Logo" width="28" height="28" style={{ height: '28px', width: '28px' }} />
          <div>
            <h2 style={{ fontSize: '1.1rem', color: '#fff' }}>ResQ-Net</h2>
            <p style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
              Dual-Modality Disaster Intelligence &amp; Fleet Dispatch
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
          <button className="resq-cta-btn" onClick={onLaunchDashboard} style={{ padding: '0.5rem 1.25rem', fontSize: '0.8rem' }}>
            <span>Live Command Deck</span>
            <svg
              className="arrow-icon"
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              fill="currentColor"
              viewBox="0 0 256 256"
            >
              <path d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z" />
            </svg>
          </button>
        </div>

        <div className="footer-copy">
          © {CURRENT_YEAR} ResQ-Net. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

export default React.memo(LandingFooter);
