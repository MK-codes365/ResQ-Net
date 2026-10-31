import React from 'react';
import { useFurrowCursor } from './useFurrowCursor';

const FurrowBadge = () => {
  const { addCursorBorder, removeCursorBorder } = useFurrowCursor();

  return (
    <aside
      className="furrow-site-of-day-badge"
      onMouseEnter={addCursorBorder}
      onMouseLeave={removeCursorBorder}
      title="B-Tech Major Project 2025"
    >
      <div className="badge-ribbon">
        <span className="badge-letter">R.</span>
        <span className="badge-label">B-TECH</span>
      </div>
    </aside>
  );
};

export default FurrowBadge;
