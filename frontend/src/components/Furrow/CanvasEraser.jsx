import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import canvasEraserFactory from './CanvasEraserFactory';

const CanvasEraser = forwardRef((props, ref) => {
  const {
    background = '#000000',
    size = 110,
    completeRatio = 1,
    onComplete = null,
    onProgress = null,
    onMouseEnter = null,
    onMouseLeave = null,
    className = '',
  } = props;

  const canvasRef = useRef(null);
  const eraserInstanceRef = useRef(null);

  useImperativeHandle(ref, () => ({
    clear: () => eraserInstanceRef.current?.clear(),
    canvas: canvasRef.current,
  }));

  useEffect(() => {
    const eraser = canvasEraserFactory();
    eraserInstanceRef.current = eraser;

    const handleResize = () => {
      if (canvasRef.current && eraser) {
        eraser.init(canvasRef.current, {
          background,
          size,
          completeRatio,
          onComplete,
          onProgress,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      eraser.destroy();
    };
  }, [background, size, completeRatio, onComplete, onProgress]);

  return (
    <canvas
      ref={canvasRef}
      className={`furrow-canvas-eraser ${className}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    />
  );
});

export default CanvasEraser;

