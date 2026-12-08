// Presentation only: never included in Trial records or used by timing/scoring.
// Compare the same assessment with ?srtTouchFeedback=1 and ?srtTouchFeedback=0.
// REACT_APP_SRT_NEUTRAL_TOUCH_FEEDBACK=false changes the build's default.
export const SRT_TOUCH_FEEDBACK = Object.freeze({
  initialDiameter: 24, maximumDiameter: 40, borderWidth: 2,
  color: "#FFF8E7", opacity: 0.45, durationMs: 150,
});

export function isSrtTouchFeedbackEnabled(search = "") {
  const override = new URLSearchParams(search).get("srtTouchFeedback");
  if (override === "0") return false;
  if (override === "1") return true;
  return process.env.REACT_APP_SRT_NEUTRAL_TOUCH_FEEDBACK !== "false";
}
