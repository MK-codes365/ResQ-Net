import { createContext, useContext } from 'react';

export const CursorContext = createContext({
  cursorStyle: { bordered: false, color: '#EA281E', text: '' },
  addCursorBorder: () => {},
  removeCursorBorder: () => {},
  setCursorColor: () => {},
  resetCursorColor: () => {},
  setCursorText: () => {},
});

export const useFurrowCursor = () => useContext(CursorContext);

