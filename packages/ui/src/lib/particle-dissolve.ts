type ParticleDissolveOptions = {
  /** From 0 to 1: how much of the band is eaten away. 0 draws nothing. */
  strength: number;
  /** Shifts the grains, so they move as the content scrolls. */
  offset?: number;
  /** Side of one grain, in CSS pixels. Not less than 2. */
  grain?: number;
  /** Colour of the loose grains below the edge. Left out, none are drawn. */
  ink?: string;
};

/** A repeatable value from 0 to 1 for one cell of the grid. */
function cell(x: number, y: number) {
  let mixed = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

/**
 * Covers the canvas with grains in its own text colour, few at the top and
 * all at the bottom, so whatever sits beneath appears to break into grains.
 * Draws nothing when the canvas cannot be drawn on.
 */
function particleDissolve(
  canvas: HTMLCanvasElement,
  { strength, offset = 0, grain = 2, ink }: ParticleDissolveOptions,
) {
  const box = canvas.getBoundingClientRect();
  let context: CanvasRenderingContext2D | null;
  try {
    context = canvas.getContext("2d");
  } catch {
    return;
  }
  if (!context || box.width === 0 || box.height === 0) return;

  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(box.width * ratio);
  canvas.height = Math.round(box.height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, box.width, box.height);

  const amount = Math.max(0, Math.min(1, strength));
  if (amount === 0) return;
  const size = Math.max(2, grain);
  const columns = Math.ceil(box.width / size);
  const rows = Math.ceil(box.height / size);
  const shift = Math.round(offset / size);
  const surface = getComputedStyle(canvas).color;

  for (let row = 0; row < rows; row += 1) {
    // Sparse at the top of the band, solid at the bottom.
    const depth = ((row + 1) / rows) ** 1.6 * amount;
    for (let column = 0; column < columns; column += 1) {
      const chance = cell(column, row + shift);
      if (chance < depth) {
        context.fillStyle = surface;
        context.fillRect(column * size, row * size, size, size);
        // A few loose grains of the content's colour, lower down.
        if (ink && depth > 0.35 && cell(column + 7919, row + shift) < 0.05) {
          context.globalAlpha = 0.5 * (1 - depth);
          context.fillStyle = ink;
          context.fillRect(column * size, row * size, size, size);
          context.globalAlpha = 1;
        }
      }
    }
  }
}

export { particleDissolve, type ParticleDissolveOptions };
