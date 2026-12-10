import React, { useEffect, useRef, useState } from 'react';

/**
 * Visibility-aware H.264 streaming video player.
 * - Defers media fetch until approaching viewport (protects LCP / page load)
 * - Enforces 16:9 aspect ratio with instant WebP poster (zero CLS / zero blank frame)
 * - Auto-pauses when scrolled offscreen so only visible video decoders run (60 FPS scroll)
 */
function SmartReconVideo({ src, poster, title, aspectRatio = '16 / 9', style = {}, className = '' }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const hasIO = typeof IntersectionObserver !== 'undefined';
  const [shouldLoad, setShouldLoad] = useState(!hasIO);
  const [isVisible, setIsVisible] = useState(!hasIO);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const isReady = loadedSrc === src;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !hasIO) return undefined;

    const loadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoad(true);
          loadObserver.disconnect();
        }
      },
      { rootMargin: '280px 0px', threshold: 0.01 }
    );

    const playObserver = new IntersectionObserver(
      (entries) => {
        setIsVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.08 }
    );

    loadObserver.observe(el);
    playObserver.observe(el);

    return () => {
      loadObserver.disconnect();
      playObserver.disconnect();
    };
  }, [hasIO]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !shouldLoad) return;

    if (isVisible) {
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } else if (!vid.paused) {
      vid.pause();
    }
  }, [isVisible, shouldLoad, src]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio,
        backgroundColor: '#090b0f',
        overflow: 'hidden',
        ...style,
      }}
    >
      {poster && (
        <img
          src={poster}
          alt={title || 'UAV reconnaissance frame'}
          loading="lazy"
          decoding="async"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: isReady ? 0 : 1,
            transition: 'opacity 0.25s ease',
            pointerEvents: 'none',
          }}
        />
      )}

      <video
        ref={videoRef}
        src={shouldLoad ? src : undefined}
        poster={poster}
        muted
        loop
        playsInline
        preload={shouldLoad ? 'auto' : 'none'}
        disablePictureInPicture
        disableRemotePlayback
        aria-label={title}
        onLoadedData={() => setLoadedSrc(src)}
        onCanPlay={() => {
          setLoadedSrc(src);
          if (isVisible && videoRef.current?.paused) {
            videoRef.current.play().catch(() => {});
          }
        }}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
        }}
      />
    </div>
  );
}

export default React.memo(SmartReconVideo);
