// HTML5 Canvas Eraser Factory with global window tracking
const DEFAULT_OPTIONS = {
  background: '#000000',
  completeRatio: 1,
  enabled: true,
  onComplete: null,
  onProgress: null,
  size: 130,
};

export default function canvasEraserFactory() {
  let _canvas = null;
  let _context = null;
  let _data = {};

  const _handleEraserProgress = (currentX, currentY) => {
    const {
      colParts,
      numParts,
      completeRatio,
      enabled,
      size,
      onComplete,
      onProgress,
    } = _data;

    if (!enabled || !colParts || !numParts) return;

    const p = Math.floor(currentX / size) + Math.floor(currentY / size) * colParts;

    if (p >= 0 && p < numParts && _data.parts) {
      _data.ratio += _data.parts[p] || 0;
      _data.parts[p] = 0;

      if (!_data.complete) {
        const currentRatio = _data.ratio / _data.numParts;

        if (currentRatio >= completeRatio) {
          _data.complete = true;
          if (onComplete) onComplete();
          return;
        }

        if (onProgress) onProgress(currentRatio);
      }
    }
  };

  const _onMouseMove = (event) => {
    if (!_canvas || !_context) return;
    const rect = _canvas.getBoundingClientRect();

    const clientX = event.clientX;
    const clientY = event.clientY;

    // Check if pointer is within canvas bounds
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      _data.touchX = null;
      _data.touchY = null;
      return;
    }

    const currentX = (clientX - rect.left) * (_data.scaleRatio || 1);
    const currentY = (clientY - rect.top) * (_data.scaleRatio || 1);

    if (_data.enabled) {
      _handleEraserProgress(currentX, currentY);
      _context.beginPath();
      const prevX = _data.touchX !== null && _data.touchX !== undefined ? _data.touchX : currentX;
      const prevY = _data.touchY !== null && _data.touchY !== undefined ? _data.touchY : currentY;
      _context.moveTo(prevX, prevY);
      _context.lineTo(currentX, currentY);
      _context.stroke();
    }

    _data.touchX = currentX;
    _data.touchY = currentY;
  };

  const _onMouseDown = (event) => {
    if (!_canvas || !_context) return;
    const rect = _canvas.getBoundingClientRect();

    const clientX = event.clientX;
    const clientY = event.clientY;

    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return;
    }

    const currentX = (clientX - rect.left) * (_data.scaleRatio || 1);
    const currentY = (clientY - rect.top) * (_data.scaleRatio || 1);

    _data.touchX = currentX;
    _data.touchY = currentY;

    if (_data.enabled) {
      _handleEraserProgress(currentX, currentY);
      _context.beginPath();
      _context.arc(currentX, currentY, (_data.size || 130) / 2, 0, Math.PI * 2);
      _context.fill();
    }
  };

  const init = (source, options = {}) => {
    if (!source) return;

    const currentOptions = { ...DEFAULT_OPTIONS, ...options };
    const { size, background } = currentOptions;

    _canvas = source;
    _context = _canvas.getContext('2d');
    if (!_context) return;

    const devicePixelRatio = window.devicePixelRatio || 1;
    const realWidth = _canvas.offsetWidth || window.innerWidth;
    const realHeight = _canvas.offsetHeight || window.innerHeight;
    const scaleRatio = devicePixelRatio;

    _canvas.width = realWidth * scaleRatio;
    _canvas.height = realHeight * scaleRatio;
    _canvas.style.width = `${realWidth}px`;
    _canvas.style.height = `${realHeight}px`;

    // Fill background color
    _context.fillStyle = background;
    _context.fillRect(0, 0, _canvas.width, _canvas.height);

    // Setup eraser composite operation
    _context.globalCompositeOperation = 'destination-out';
    _context.lineWidth = size * scaleRatio;
    _context.lineCap = 'round';
    _context.lineJoin = 'round';

    // Global window listeners for tracking across the entire viewport
    window.removeEventListener('mousemove', _onMouseMove);
    window.removeEventListener('pointermove', _onMouseMove);
    window.removeEventListener('mousedown', _onMouseDown);

    window.addEventListener('mousemove', _onMouseMove, { passive: true });
    window.addEventListener('pointermove', _onMouseMove, { passive: true });
    window.addEventListener('mousedown', _onMouseDown, { passive: true });

    // Initialize progress tracking parts
    const colParts = Math.max(1, Math.floor(_canvas.width / (size * scaleRatio)));
    const numParts = colParts * Math.max(1, Math.floor(_canvas.height / (size * scaleRatio)));
    const parts = new Array(numParts).fill(1);

    _data = {
      scaleRatio,
      touchX: null,
      touchY: null,
      w: _canvas.width,
      h: _canvas.height,
      ratio: 0,
      complete: false,
      colParts,
      numParts,
      parts,
      ...currentOptions,
    };
  };

  const clear = () => {
    if (_canvas && _context && _data) {
      _context.clearRect(0, 0, _canvas.width, _canvas.height);
      _data.complete = true;
      if (_data.onComplete) _data.onComplete();
    }
  };

  const destroy = () => {
    window.removeEventListener('mousemove', _onMouseMove);
    window.removeEventListener('pointermove', _onMouseMove);
    window.removeEventListener('mousedown', _onMouseDown);
  };

  return {
    init,
    clear,
    destroy,
  };
}
