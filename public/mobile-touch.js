(() => {
  const attachPinch = () => {
    const cv = document.querySelector('canvas');
    if (!cv || cv.dataset.mtPinch) return;
    cv.dataset.mtPinch = '1';
    cv.style.touchAction = 'none';

    let pinching = false, lastDist = 0, lastMid = null;
    const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const mid = (a, b) => {
      const r = cv.getBoundingClientRect();
      return { x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top };
    };

    const blockPtr = (e) => {
      if (window.__edBlockTouch) { e.stopImmediatePropagation(); e.preventDefault(); }
    };
    cv.addEventListener('pointerdown', blockPtr, { capture: true });
    cv.addEventListener('pointermove', blockPtr, { capture: true });

    cv.addEventListener('touchstart', (e) => {
      if (e.touches.length >= 2) {
        pinching = true;
        window.__edBlockTouch = true;
        if (window.__edCancelTouch) window.__edCancelTouch();
        lastDist = dist(e.touches[0], e.touches[1]);
        lastMid = mid(e.touches[0], e.touches[1]);
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, { capture: true, passive: false });

    cv.addEventListener('touchmove', (e) => {
      if (!pinching || e.touches.length < 2) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const d = dist(e.touches[0], e.touches[1]);
      const m = mid(e.touches[0], e.touches[1]);
      if (window.__edPinch && lastMid) {
        window.__edPinch(m.x - lastMid.x, m.y - lastMid.y, lastDist > 0 ? d / lastDist : 1, m.x, m.y);
      }
      lastDist = d;
      lastMid = m;
    }, { capture: true, passive: false });

    const stopPinch = (e) => {
      if (e.touches.length < 2) pinching = false;
      if (e.touches.length === 0) setTimeout(() => { window.__edBlockTouch = false; }, 80);
    };
    cv.addEventListener('touchend', stopPinch, { capture: true });
    cv.addEventListener('touchcancel', stopPinch, { capture: true });
  };
  attachPinch();
  setTimeout(attachPinch, 600);
})();
