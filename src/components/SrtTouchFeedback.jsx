import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useRef } from "react";
import { SRT_TOUCH_FEEDBACK as config } from "../config/srtTouchFeedback";
import "../styles/SrtTouchFeedback.css";

// One reusable decorative node. No answer listeners, React state, timers or layout reads.
const SrtTouchFeedback = memo(forwardRef(function SrtTouchFeedback({ enabled }, ref) {
  const ripple = useRef(null);
  const frame = useRef(null);
  const animation = useRef(null);
  const clear = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    animation.current?.cancel();
    animation.current = null;
  }, []);

  useImperativeHandle(ref, () => ({
    clear,
    showAt(clientX, clientY) {
      clear();
      if (!enabled || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return;
      // The caller finishes its existing RT capture and recording before scheduling this frame.
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        const node = ripple.current;
        if (!node?.animate) return;
        const translate = `translate(${clientX - config.initialDiameter / 2}px, ${clientY - config.initialDiameter / 2}px)`;
        animation.current = node.animate([
          { transform: `${translate} scale(1)`, opacity: config.opacity },
          { transform: `${translate} scale(${config.maximumDiameter / config.initialDiameter})`, opacity: 0 },
        ], { duration: config.durationMs, easing: "ease-out" });
      });
    },
  }), [enabled, clear]);

  useEffect(() => clear, [enabled, clear]);

  return enabled ? <div className="srt-neutral-touch-overlay" aria-hidden="true">
    <span ref={ripple} className="srt-neutral-touch-ripple" style={{
      width: config.initialDiameter, height: config.initialDiameter,
      border: `${config.borderWidth}px solid ${config.color}`,
    }} />
  </div> : null;
}));

export default SrtTouchFeedback;
