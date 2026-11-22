import React, { useEffect, useState, useRef } from 'react';

const STATS = [
  { target: 1000, label: ' km²', title: 'Operational Swath' },
  { target: 66.3, label: '%', title: 'SegFormer mIoU (LoveDA)' },
  { target: 94.6, label: '%', title: 'FloodNet Validation' },
  { target: 0.94, label: 's', title: 'Inference Latency' },
];

export default function WebTechCounter() {
  const [counts, setCounts] = useState(STATS.map(() => 0));
  const containerRef = useRef(null);
  const animatedRef = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !animatedRef.current) {
          animatedRef.current = true;
          const duration = 1800;
          const startTime = performance.now();

          const step = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease-out cubic
            const ease = 1 - Math.pow(1 - progress, 3);

            setCounts(STATS.map((s) => Number((s.target * ease).toFixed(s.target < 10 ? 2 : 0))));

            if (progress < 1) {
              requestAnimationFrame(step);
            } else {
              setCounts(STATS.map((s) => s.target));
            }
          };

          requestAnimationFrame(step);
        }
      },
      { threshold: 0.3 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section id="counter-section" ref={containerRef}>
      <div className="counter-grid">
        {STATS.map((stat, i) => (
          <div key={stat.title} className="counter-item">
            <h2 className="counter-number">
              {counts[i]}
              {stat.label}
            </h2>
            <p className="counter-label">{stat.title}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
