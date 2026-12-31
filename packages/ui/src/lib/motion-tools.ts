/** Whether to hold still: reduced motion is asked for, or it cannot be known. */
function prefersStillness() {
  return (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Calls `onFrame` with 0 to 1 over `duration` milliseconds. For drawing only:
 * frames pause in a hidden tab, so outcomes belong on a timer. Returns a stop.
 */
function tween(duration: number, onFrame: (progress: number) => void) {
  if (duration <= 0) {
    onFrame(1);
    return () => {};
  }
  let frame = 0;
  let start: number | undefined;
  const step = (now: number) => {
    start ??= now;
    const progress = Math.min(1, (now - start) / duration);
    onFrame(progress);
    if (progress < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

/** Animates an element, or does nothing where motion is unwanted or unsupported. */
function play(
  element: Element | null,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation | undefined {
  if (!element || typeof element.animate !== "function" || prefersStillness())
    return undefined;
  return element.animate(keyframes, options);
}

export { play, prefersStillness, tween };
