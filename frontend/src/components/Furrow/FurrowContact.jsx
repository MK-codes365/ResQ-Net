import React from 'react';
import { useFurrowCursor } from './useFurrowCursor';

const FurrowContact = ({ onOpenMenu }) => {
  const { addCursorBorder, removeCursorBorder } = useFurrowCursor();

  return (
    <footer className="furrow-contact-section">
      <div className="furrow-container">
        {/* 3-Column Studio Contact (Furrow Exact) */}
        <div className="furrow-contact-grid">
          <div className="column">
            <a
              className="contact-text"
              href="mailto:contact@resqnet.org"
              onMouseEnter={addCursorBorder}
              onMouseLeave={removeCursorBorder}
            >
              contact@resqnet.org
            </a>
            <br />
            <a
              className="contact-text"
              href="tel:+919876543210"
              onMouseEnter={addCursorBorder}
              onMouseLeave={removeCursorBorder}
            >
              +91.98765.43210
            </a>
          </div>

          <address className="column contact-text">
            Department of Information Technology<br />
            B.Tech Capstone Project • 2025<br />
            Team: Mukut Kumar, Kapil, Shivam Kumar<br />
            Faculty Guide: Dr. Sanjeet Kumar
          </address>

          <div className="column social-links">
            <span className="contact-text">Odisha Operation</span>
            <br />
            <span className="contact-text">Mahanadi Delta Basin</span>
          </div>
        </div>

        {/* Minimal Bottom Bar */}
        <div className="furrow-bottom-bar">
          <div
            className="bottom-logo"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            onMouseEnter={addCursorBorder}
            onMouseLeave={removeCursorBorder}
          >
            <span>ResQ Net</span>
          </div>
          <button
            type="button"
            className="bottom-menu-btn"
            onClick={onOpenMenu}
            onMouseEnter={addCursorBorder}
            onMouseLeave={removeCursorBorder}
          >
            <span>Projects</span>
            <div className="btn-bars">
              <span className="btn-bar" />
              <span className="btn-bar" />
            </div>
          </button>
        </div>
      </div>
    </footer>
  );
};

export default FurrowContact;
