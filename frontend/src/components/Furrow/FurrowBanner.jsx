import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { useFurrowTheme } from './useFurrowTheme';
import { useFurrowCursor } from './useFurrowCursor';
import CanvasEraser from './CanvasEraser';

const titleAnimation = {
  animate: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const itemTitleAnimation = {
  initial: { y: '100vh' },
  animate: {
    y: 0,
    transition: {
      duration: 0.9,
      ease: [0.4, 0, 0.2, 1],
    },
  },
};

const FurrowBanner = () => {
  const { theme } = useFurrowTheme();
  const { addCursorBorder, removeCursorBorder } = useFurrowCursor();
  const canvasRef = useRef(null);

  const bgColor = theme === 'dark' ? '#000000' : '#ffffff';

  return (
    <section className="furrow-banner-section">
      <div className="furrow-video-container">
        <video
          src="/videos/vid1.mp4"
          height="100%"
          width="100%"
          loop
          autoPlay
          muted
          playsInline
          className="furrow-banner-video"
        />
      </div>

      <CanvasEraser
        ref={canvasRef}
        background={bgColor}
        size={120}
        className="furrow-canvas-overlay"
        onMouseEnter={addCursorBorder}
        onMouseLeave={removeCursorBorder}
      />

      <motion.h1
        className="furrow-banner-title"
        variants={titleAnimation}
        initial="initial"
        animate="animate"
      >
        <motion.span variants={itemTitleAnimation}>RESQ</motion.span>
        <motion.span variants={itemTitleAnimation}>NET</motion.span>
      </motion.h1>
    </section>
  );
};

export default FurrowBanner;
