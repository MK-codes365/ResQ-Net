import React, { useState, useCallback, useEffect, useRef } from 'react';
import { CursorContext } from './useFurrowCursor';

export const CursorProvider = ({ children }) => {
  const [cursorStyle, setCursorStyle] = useState({
    bordered: false,
    color: '#EA281E',
    text: '',
  });

  const addCursorBorder = useCallback((text = '') => {
    const validText = typeof text === 'string' ? text : '';
    setCursorStyle((prev) => ({ ...prev, bordered: true, text: validText }));
  }, []);

  const removeCursorBorder = useCallback(() => {
    setCursorStyle((prev) => ({ ...prev, bordered: false, text: '' }));
  }, []);

  const setCursorColor = useCallback((color) => {
    setCursorStyle((prev) => ({ ...prev, color }));
  }, []);

  const resetCursorColor = useCallback(() => {
    setCursorStyle((prev) => ({ ...prev, color: '#EA281E' }));
  }, []);

  const setCursorText = useCallback((text) => {
    const validText = typeof text === 'string' ? text : '';
    setCursorStyle((prev) => ({ ...prev, text: validText }));
  }, []);

  return (
    <CursorContext.Provider
      value={{
        cursorStyle,
        addCursorBorder,
        removeCursorBorder,
        setCursorColor,
        resetCursorColor,
        setCursorText,
      }}
    >
      {children}
      <FurrowCursor cursorStyle={cursorStyle} />
    </CursorContext.Provider>
  );
};

const FurrowCursor = ({ cursorStyle }) => {
  const cursorRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    let mouseX = -100;
    let mouseY = -100;

    const onMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!isVisible) setIsVisible(true);
      cursor.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
    };

    const onMouseLeave = () => {
      setIsVisible(false);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [isVisible]);

  return (
    <div
      ref={cursorRef}
      className={`furrow-custom-cursor ${cursorStyle.bordered ? 'bordered' : ''} ${
        isVisible ? 'visible' : ''
      }`}
      style={{
        borderColor: cursorStyle.color,
        backgroundColor: cursorStyle.bordered ? 'transparent' : cursorStyle.color,
      }}
    >
      {typeof cursorStyle.text === 'string' && cursorStyle.text.length > 0 && (
        <span className="furrow-cursor-text">{cursorStyle.text}</span>
      )}
    </div>
  );
};

export default CursorProvider;
