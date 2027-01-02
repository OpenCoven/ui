type ParticleBurstOptions = {
  /** Where the particles set out from, in canvas pixels. Left out, they gather from around their cells. */
  origin?: { x: number; y: number };
  /** Space kept clear around the area the particles settle on. */
  inset?: number;
  /** Side of one square, in CSS pixels. */
  size?: number;
  /** From 0 to 1: how far the cloud billows on the way. */
  spread?: number;
  /** Length of the whole burst in milliseconds. */
  duration?: number;
};

const limit = 480;

/** A small, repeatable random source, so one burst looks like the next. */
function sequence(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function prefersStillness() {
  return (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function contextOf(canvas: HTMLCanvasElement) {
  try {
    return canvas.getContext("2d");
  } catch {
    return null;
  }
}

/**
 * Draws squares that fly to a grid over the canvas and fade as they land.
 * Uses the canvas's own text colour. Draws nothing when reduced motion is
 * asked for or the canvas cannot be drawn on. Returns a function that stops it.
 */
function particleBurst(
  canvas: HTMLCanvasElement,
  {
    origin,
    inset = 0,
    size = 3,
    spread = 0.5,
    duration = 480,
  }: ParticleBurstOptions = {},
): () => void {
  if (prefersStillness()) return () => {};
  const box = canvas.getBoundingClientRect();
  const width = box.width;
  const height = box.height;
  const context = contextOf(canvas);
  if (!context || width === 0 || height === 0) return () => {};

  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.fillStyle = getComputedStyle(canvas).color;

  const random = sequence(Math.round(width * 31 + height * 17));
  const innerWidth = Math.max(size, width - inset * 2);
  const innerHeight = Math.max(size, height - inset * 2);
  // Widen the grid rather than exceed the limit on a large surface.
  const pitch = Math.max(
    size * 2.5,
    Math.sqrt((innerWidth * innerHeight) / limit),
  );
  const reach = 12 + spread * 36;
  const particles: {
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    wait: number;
    sway: number;
  }[] = [];
  for (let y = pitch / 2; y < innerHeight; y += pitch) {
    for (let x = pitch / 2; x < innerWidth; x += pitch) {
      const toX = inset + x;
      const toY = inset + y;
      const angle = random() * Math.PI * 2;
      particles.push({
        toX,
        toY,
        fromX: origin
          ? origin.x + (random() - 0.5) * 16
          : toX + Math.cos(angle) * reach,
        fromY: origin
          ? origin.y + (random() - 0.5) * 6
          : toY + Math.sin(angle) * reach,
        wait: random() * 0.3,
        sway: (random() - 0.5) * 2 * reach,
      });
    }
  }

  const drawing = context;
  let frame = 0;
  let start = 0;
  const step = (now: number) => {
    if (start === 0) start = now;
    const elapsed = Math.min(1, (now - start) / duration);
    drawing.clearRect(0, 0, width, height);
    for (const particle of particles) {
      const local = Math.min(
        1,
        Math.max(0, (elapsed - particle.wait) / (1 - 0.3)),
      );
      if (local <= 0 || local >= 1) continue;
      const eased = 1 - (1 - local) ** 3;
      // Sideways drift that is widest mid-flight and gone on landing.
      const drift = Math.sin(local * Math.PI) * particle.sway * spread;
      const x = particle.fromX + (particle.toX - particle.fromX) * eased;
      const y = particle.fromY + (particle.toY - particle.fromY) * eased;
      drawing.globalAlpha =
        local < 0.6 ? 0.85 : 0.85 * (1 - (local - 0.6) / 0.4);
      drawing.fillRect(
        Math.round(x + drift - size / 2),
        Math.round(y - size / 2),
        size,
        size,
      );
    }
    drawing.globalAlpha = 1;
    if (elapsed < 1) frame = requestAnimationFrame(step);
    else drawing.clearRect(0, 0, width, height);
  };
  frame = requestAnimationFrame(step);

  return () => {
    cancelAnimationFrame(frame);
    drawing.clearRect(0, 0, width, height);
  };
}

export { particleBurst, prefersStillness, type ParticleBurstOptions };
