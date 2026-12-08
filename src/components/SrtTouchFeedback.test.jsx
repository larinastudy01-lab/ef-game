import React, { createRef, Profiler } from "react";
import { act, render } from "@testing-library/react";
import SrtTouchFeedback from "./SrtTouchFeedback";
import { SRT_TOUCH_FEEDBACK, isSrtTouchFeedbackEnabled } from "../config/srtTouchFeedback";

let animate;
beforeEach(() => {
  jest.useFakeTimers();
  animate = jest.fn(() => ({ cancel: jest.fn() }));
  Element.prototype.animate = animate;
});
afterEach(() => { delete Element.prototype.animate; jest.useRealTimers(); });

test("the isolated switch accepts only explicit 0/1 overrides", () => {
  expect(isSrtTouchFeedbackEnabled("?srtTouchFeedback=0")).toBe(false);
  expect(isSrtTouchFeedbackEnabled("?srtTouchFeedback=1")).toBe(true);
  expect(isSrtTouchFeedbackEnabled("?srtTouchFeedback=wrong")).toBe(isSrtTouchFeedbackEnabled());
});

test("a burst reuses one node, schedules only the latest coordinate and never commits a React render", () => {
  const ref = createRef(), commits = jest.fn();
  const { container, unmount } = render(<Profiler id="feedback" onRender={commits}><SrtTouchFeedback ref={ref} enabled /></Profiler>);
  const count = commits.mock.calls.length;
  for (let n = 0; n < 100; n++) ref.current.showAt(100 + n, 200 + n);
  expect(animate).not.toHaveBeenCalled();
  act(() => jest.advanceTimersByTime(20));
  expect(animate).toHaveBeenCalledTimes(1);
  expect(animate.mock.calls[0]).toEqual([
    [{ transform: "translate(187px, 287px) scale(1)", opacity: 0.45 },
      { transform: `translate(187px, 287px) scale(${40 / 24})`, opacity: 0 }],
    { duration: 150, easing: "ease-out" },
  ]);
  expect(container.querySelectorAll(".srt-neutral-touch-ripple")).toHaveLength(1);
  expect(container.querySelector(".srt-neutral-touch-ripple")).toHaveStyle({ width: "24px", height: "24px", borderWidth: "2px" });
  expect(commits).toHaveBeenCalledTimes(count);
  const animation = animate.mock.results[0].value;
  ref.current.clear();
  expect(animation.cancel).toHaveBeenCalledTimes(1);
  ref.current.showAt(1, 2);
  unmount();
  act(() => jest.advanceTimersByTime(20));
  expect(animate).toHaveBeenCalledTimes(1);
});

test("disabled feedback renders no overlay, and disabling cancels a pending frame", () => {
  const ref = createRef();
  const { container, rerender } = render(<SrtTouchFeedback ref={ref} enabled />);
  ref.current.showAt(10, 20);
  rerender(<SrtTouchFeedback ref={ref} enabled={false} />);
  act(() => jest.advanceTimersByTime(20));
  expect(container).toBeEmptyDOMElement();
  expect(animate).not.toHaveBeenCalled();
  ref.current.showAt(10, 20);
  expect(jest.getTimerCount()).toBe(0);
  expect(SRT_TOUCH_FEEDBACK).toMatchObject({ color: "#FFF8E7", initialDiameter: 24, maximumDiameter: 40 });
});
