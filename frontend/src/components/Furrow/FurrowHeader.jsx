import React, { useState, useEffect } from 'react';
import { useFurrowTheme } from './useFurrowTheme';
import { useFurrowCursor } from './useFurrowCursor';

const FurrowHeader = ({ isMenuOpen, onToggleMenu }) => {
  const { theme, toggleTheme } = useFurrowTheme();
  const { addCursorBorder, removeCursorBorder } = useFurrowCursor();
  const [hidden, setHidden] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > 120) {
        if (currentScrollY > lastScrollY && !isMenuOpen) {
          setHidden(true);
        } else {
          setHidden(false);
        }
      } else {
        setHidden(false);
      }
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY, isMenuOpen]);

  return (
    <header className={`furrow-app-bar ${hidden ? 'hidden' : 'visible'}`}>
      <div className="furrow-header-container">
        {/* Left: Minimalist Editorial Brand */}
        <div
          className="furrow-brand"
          onMouseEnter={addCursorBorder}
          onMouseLeave={removeCursorBorder}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <span className="brand-title">ResQ Net</span>
          <span className="brand-dot" />
        </div>

        {/* Right: Theme Toggle + Signature Furrow 2-Bar Menu Button */}
        <div className="furrow-header-actions">
          <button
            type="button"
            className="furrow-theme-dot-btn"
            onClick={toggleTheme}
            onMouseEnter={addCursorBorder}
            onMouseLeave={removeCursorBorder}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} theme`}
            aria-label="Toggle theme"
          >
            <span className="theme-indicator-dot" />
            <span className="theme-indicator-label">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            className={`furrow-menu-btn ${isMenuOpen ? 'open' : ''}`}
            onClick={onToggleMenu}
            onMouseEnter={addCursorBorder}
            onMouseLeave={removeCursorBorder}
            aria-label="Toggle menu"
          >
            <span className="menu-hover-label">Projects</span>
            <div className="furrow-bars">
              <span className="furrow-bar furrow-bar-1" />
              <span className="furrow-bar furrow-bar-2" />
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};

export default FurrowHeader;
