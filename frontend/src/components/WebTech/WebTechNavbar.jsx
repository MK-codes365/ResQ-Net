import React from 'react';

export default function WebTechNavbar({ onLaunchDashboard }) {
  return (
    <nav className="webtech-navbar">
      <div className="webtech-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <img src="/webtech/imgs/Logo.svg" alt="ResQ-Net Logo" className="webtech-brand-logo" />
        <span className="webtech-brand-text">ResQ-Net</span>
      </div>

      <ul className="webtech-nav-links">
        <li className="webtech-nav-item active">
          <a href="#hero-section">Home</a>
        </li>
        <li className="webtech-nav-item">
          <a href="#about-us">About</a>
        </li>
        <li className="webtech-nav-item">
          <a href="#IT-solution">Solutions</a>
        </li>
        <li className="webtech-nav-item">
          <a href="#our-services">Architecture</a>
        </li>
        <li className="webtech-nav-item">
          <a href="#portfolio">Case Study</a>
        </li>
        <li className="webtech-nav-item">
          <a href="#get-in-touch">Contact</a>
        </li>
      </ul>

      <button className="webtech-cta-btn" onClick={onLaunchDashboard} id="btn-navbar-launch-dash">
        <span>Launch Dashboard</span>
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
    </nav>
  );
}
