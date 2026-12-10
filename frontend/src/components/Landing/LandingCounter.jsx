import React, { useEffect, useRef } from 'react';

const STATS = [
  { target: 1000, label: ' km²', title: 'Operational Swath' },
  { target: 66.3, label: '%', title: 'SegFormer mIoU (LoveDA)' },
  { target: 94.6, label: '%', title: 'FloodNet Validation' },
  { target: 0.94, label: 's', title: 'Inference Latency' },
];

function LandingCounter() {
  const containerRef = useRef(null);
  const numberRefs = useRef([]);
  const animatedRef = useRef(false);

  useEffect(() => {
    let rafId = null;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !animatedRef.current) {
          animatedRef.current = true;
          const duration = 1800;
          const startTime = performance.now();

          const step = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 3);

            STATS.forEach((stat, i) => {
              const el = numberRefs.current[i];
              if (!el) return;
              const val = progress < 1
                ? Number((stat.target * ease).toFixed(stat.target < 10 ? 2 : 0))
                : stat.target;
              el.textContent = `${val}${stat.label}`;
            });

            if (progress < 1) {
              rafId = requestAnimationFrame(step);
            }
          };

          rafId = requestAnimationFrame(step);
        }
      },
      { threshold: 0.3 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section id="counter-section" ref={containerRef}>
      <div className="counter-grid">
        {STATS.map((stat, i) => (
          <div key={stat.title} className="counter-item">
            <h2
              className="counter-number"
              ref={(el) => {
                numberRefs.current[i] = el;
              }}
            >
              0{stat.label}
            </h2>
            <p className="counter-label">{stat.title}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default React.memo(LandingCounter);
