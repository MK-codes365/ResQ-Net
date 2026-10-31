import React from 'react';
import { motion } from 'framer-motion';

const FurrowContent = () => {
  return (
    <section className="furrow-content-section">
      <motion.div
        className="furrow-content-wrapper"
        initial={{ opacity: 0, y: 60 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.9, ease: [0, 0.7, 0.29, 0.97] }}
      >
        <h2 className="furrow-content-text">
          Great missions don’t just happen—
          <br />
          they need to be uncovered. And we dig deep to discover the lives that
          lie cut off below the flood surface. Dirt under our fingernails and all.
        </h2>
      </motion.div>
    </section>
  );
};

export default FurrowContent;
