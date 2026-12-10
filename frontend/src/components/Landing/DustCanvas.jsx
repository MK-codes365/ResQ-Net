import React, { useEffect, useRef } from 'react';

/**
 * Lightweight, offscreen-pausing ambient particle layer for the hero banner.
 * Batches draw calls into 3 opacity buckets and pauses RAF when scrolled out of view.
 */
function DustCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animationFrameId = null;
    let isVisible = true;
    let resizeTimer = null;

    const BUCKETS = [
      'rgba(220, 230, 255, 0.16)',
      'rgba(220, 230, 255, 0.28)',
      'rgba(220, 230, 255, 0.40)',
    ];
    const particles = [];

    const setCanvasSize = () => {
      canvas.width = canvas.clientWidth || window.innerWidth;
      canvas.height = canvas.clientHeight || window.innerHeight;
    };

    const createParticles = () => {
      particles.length = 0;
      const count = canvas.width < 768 ? 36 : 64;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          radius: Math.random() * 1.4 + 0.5,
          bucket: i % BUCKETS.length,
          speedX: (Math.random() - 0.5) * 0.4,
          speedY: (Math.random() - 0.5) * 0.4,
        });
      }
    };

    const drawFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (let b = 0; b < BUCKETS.length; b++) {
        ctx.fillStyle = BUCKETS[b];
        ctx.beginPath();
        for (let i = b; i < particles.length; i += BUCKETS.length) {
          const p = particles[i];
          if (!reducedMotion) {
            p.x += p.speedX;
            p.y += p.speedY;
            if (p.x < 0) p.x = w;
            else if (p.x > w) p.x = 0;
            if (p.y < 0) p.y = h;
            else if (p.y > h) p.y = 0;
          }
          ctx.moveTo(p.x + p.radius, p.y);
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    };

    setCanvasSize();
    createParticles();

    if (reducedMotion) {
      drawFrame();
      return undefined;
    }

    const animate = () => {
      if (!isVisible) {
        animationFrameId = null;
        return;
      }
      if (!document.hidden) {
        drawFrame();
      }
      animationFrameId = requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (animationFrameId === null && isVisible) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    let io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting);
          if (isVisible) startLoop();
        },
        { threshold: 0.01 }
      );
      io.observe(canvas);
    }

    startLoop();

    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        setCanvasSize();
        createParticles();
      }, 150);
    };

    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
      if (resizeTimer) clearTimeout(resizeTimer);
      if (io) io.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas id="dustCanvas" ref={canvasRef} aria-hidden="true" />;
}

export default React.memo(DustCanvas);
