import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFurrowCursor } from './useFurrowCursor';

const ROUTES = [
  {
    id: 'mahanadi-basin',
    title: 'mahanadi basin',
    video: '/videos/vid1.mp4',
  },
  {
    id: 'aerial-survey',
    title: 'aerial survey',
    video: '/videos/vid2.mp4',
  },
  {
    id: 'thermal-vision',
    title: 'thermal vision',
    video: '/videos/vid3.mp4',
  },
  {
    id: 'flood-mapping',
    title: 'flood mapping',
    video: '/videos/vid4.mp4',
  },
  {
    id: 'fleet-dispatch',
    title: 'fleet dispatch',
    video: '/videos/vid5.mp4',
  },
];

const listVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.2,
    },
  },
};

const listItemVariants = {
  hidden: { y: 40, opacity: 0 },
  show: {
    y: 0,
    opacity: 1,
    transition: {
      duration: 0.7,
      ease: [0.4, 0, 0.2, 1],
    },
  },
};

const Arrow = () => (
  <svg
    width="101"
    height="57"
    viewBox="0 0 101 57"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="menu-link-arrow"
  >
    <path
      d="M0 28.5H97.5M97.5 28.5L69.5 1M97.5 28.5L69.5 56"
      stroke="currentColor"
      strokeWidth="5"
    />
  </svg>
);

const FurrowMenu = ({ isOpen, onClose, onLaunchDashboard }) => {
  const { addCursorBorder, removeCursorBorder } = useFurrowCursor();
  const [revealVideo, setRevealVideo] = useState('/videos/vid1.mp4');
  const [isHovering, setIsHovering] = useState(false);

  const handleHoverStart = useCallback(
    (video) => {
      addCursorBorder();
      setRevealVideo(video);
      setIsHovering(true);
    },
    [addCursorBorder]
  );

  const handleHoverEnd = useCallback(() => {
    removeCursorBorder();
    setIsHovering(false);
  }, [removeCursorBorder]);

  const handleRouteClick = (route) => {
    onClose();
    if (onLaunchDashboard) {
      onLaunchDashboard();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="furrow-menu-backdrop"
          initial={{ x: '-100%' }}
          animate={{ x: 0 }}
          exit={{ x: '-100%' }}
          transition={{ duration: 0.65, ease: [0.77, 0, 0.175, 1] }}
        >
          <div className="furrow-menu-container">
            <div className="furrow-menu-header">
              <h3>Projects</h3>
              <button
                type="button"
                className="furrow-menu-close-btn"
                onClick={onClose}
                onMouseEnter={addCursorBorder}
                onMouseLeave={removeCursorBorder}
                aria-label="Close menu"
              >
                <span>Close</span>
                <div className="close-x">
                  <span className="close-bar close-bar-1" />
                  <span className="close-bar close-bar-2" />
                </div>
              </button>
            </div>

            <div className="furrow-menu-body">
              <nav className="furrow-menu-nav">
                <motion.ul
                  className="furrow-menu-list"
                  variants={listVariants}
                  initial="hidden"
                  animate="show"
                >
                  {ROUTES.map((route) => (
                    <motion.li
                      key={route.id}
                      variants={listItemVariants}
                      className="furrow-menu-item"
                    >
                      <button
                        type="button"
                        className="menu-link-btn"
                        onMouseEnter={() => handleHoverStart(route.video)}
                        onMouseLeave={handleHoverEnd}
                        onClick={() => handleRouteClick(route)}
                      >
                        <span className="arrow-container">
                          <Arrow />
                        </span>
                        <span className="link-title">{route.title}</span>
                      </button>
                    </motion.li>
                  ))}
                </motion.ul>
              </nav>

              {/* Video Reveal Pane (Furrow Signature Desktop) */}
              <div className="furrow-menu-video-pane">
                <div className="menu-video-frame">
                  <video
                    key={revealVideo}
                    src={revealVideo}
                    loop
                    autoPlay
                    muted
                    playsInline
                    className="menu-reveal-video"
                  />
                </div>
              </div>
            </div>

            <div className="furrow-menu-footer">
              <a
                className="menu-footer-link"
                href="mailto:contact@resqnet.org"
                onMouseEnter={addCursorBorder}
                onMouseLeave={removeCursorBorder}
              >
                contact@resqnet.org
              </a>
              <a
                className="menu-footer-link"
                href="tel:+919876543210"
                onMouseEnter={addCursorBorder}
                onMouseLeave={removeCursorBorder}
              >
                +91.98765.43210
              </a>
              <span className="menu-footer-copy">© ResQ-Net 2025</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default FurrowMenu;
