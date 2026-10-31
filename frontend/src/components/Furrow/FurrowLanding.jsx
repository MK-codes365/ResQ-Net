import React, { useState } from 'react';
import ErrorBoundary from './ErrorBoundary';
import { ThemeProvider } from './ThemeContext';
import { CursorProvider } from './CursorProvider';
import FurrowHeader from './FurrowHeader';
import FurrowMenu from './FurrowMenu';
import FurrowBanner from './FurrowBanner';
import FurrowContent from './FurrowContent';
import FurrowFeatured from './FurrowFeatured';
import FurrowAbout from './FurrowAbout';
import FurrowContact from './FurrowContact';
import FurrowBadge from './FurrowBadge';
import './furrow.css';

const FurrowLandingInner = ({ onLaunchDashboard }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => setIsMenuOpen((prev) => !prev);
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <div className="furrow-landing-wrapper">
      <FurrowHeader
        isMenuOpen={isMenuOpen}
        onToggleMenu={toggleMenu}
      />

      <FurrowMenu
        isOpen={isMenuOpen}
        onClose={closeMenu}
        onLaunchDashboard={onLaunchDashboard}
      />

      <FurrowBanner />

      <FurrowContent />

      <FurrowFeatured
        onOpenMenu={toggleMenu}
        onLaunchDashboard={onLaunchDashboard}
      />

      <FurrowAbout />

      <FurrowContact onOpenMenu={toggleMenu} />

      <FurrowBadge />
    </div>
  );
};

export default function FurrowLanding({ onLaunchDashboard }) {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <CursorProvider>
          <FurrowLandingInner onLaunchDashboard={onLaunchDashboard} />
        </CursorProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
