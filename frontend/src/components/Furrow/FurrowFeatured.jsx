import React, { useCallback } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { useFurrowCursor } from './useFurrowCursor';

const transition = {
  duration: 0.45,
  ease: [0.4, 0, 0.2, 1],
};

const Arrow = ({ animate }) => (
  <motion.svg
    animate={animate}
    transition={transition}
    width="101"
    height="57"
    viewBox="0 0 101 57"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M0 28.5H97.5M97.5 28.5L69.5 1M97.5 28.5L69.5 56"
      stroke="currentColor"
      strokeWidth="5"
    />
  </motion.svg>
);

const FurrowFeatured = ({ onOpenMenu, onLaunchDashboard }) => {
  const controlsInfo = useAnimation();
  const controlsArrow = useAnimation();
  const { addCursorBorder, removeCursorBorder } = useFurrowCursor();

  const handleAnchorHoverStart = useCallback(() => {
    addCursorBorder();
    controlsInfo.start({ opacity: 1 });
    controlsArrow.start({ x: 0 });
  }, [addCursorBorder, controlsInfo, controlsArrow]);

  const handleAnchorHoverEnd = useCallback(() => {
    removeCursorBorder();
    controlsInfo.start({ opacity: 0 });
    controlsArrow.start({ x: -33 });
  }, [removeCursorBorder, controlsInfo, controlsArrow]);

  React.useEffect(() => {
    controlsArrow.start({ x: -33 });
  }, [controlsArrow]);

  return (
    <section className="furrow-featured-section">
      <div className="furrow-container">
        <motion.div
          className="furrow-project-anchor"
          onMouseEnter={handleAnchorHoverStart}
          onMouseLeave={handleAnchorHoverEnd}
          onClick={onLaunchDashboard}
        >
          <div className="furrow-project-info">
            <h3>Featured Project</h3>
            <motion.div
              initial={{ opacity: 0 }}
              animate={controlsInfo}
              transition={transition}
              className="project-meta-info"
            >
              <h4>Mahanadi Delta</h4>
              <h4>2025</h4>
            </motion.div>
            <h1 className="furrow-project-title">
              NOT <br /> ALONE
              <span className="arrow-wrap">
                <Arrow animate={controlsArrow} />
              </span>
            </h1>
          </div>

          <div className="furrow-video-preview">
            <video
              loop
              autoPlay
              muted
              playsInline
              src="/videos/vid2.mp4"
              className="featured-preview-video"
            />
          </div>
        </motion.div>

        {/* Furrow Signature "All Projects" Button */}
        <div className="furrow-menu-container">
          <button
            type="button"
            className="furrow-all-projects-btn"
            onClick={onOpenMenu}
            onMouseEnter={addCursorBorder}
            onMouseLeave={removeCursorBorder}
          >
            <span>All Projects</span>
            <div className="btn-bars">
              <span className="btn-bar" />
              <span className="btn-bar" />
            </div>
          </button>
        </div>
      </div>
    </section>
  );
};

export default FurrowFeatured;
