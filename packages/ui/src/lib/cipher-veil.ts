type CipherVeilOptions = {
  /** Colour of the veil itself: the surface the content sits on. */
  surface: string;
  /** Colour of the characters at the rim of the opening. */
  rim: string;
  /** Height of one character cell, in CSS pixels. */
  cell?: number;
  /** Where the veil opens, in canvas pixels. Left out, it is closed. */
  opening?: { x: number; y: number; radius: number };
  /** Changing it re-rolls a share of the characters. */
  tick?: number;
};

const glyphs = "01ABCDEF23456789#%&$*+=<>/\\";
const limit = 6000;

/** A repeatable value from 0 to 1 for one cell of the grid. */
function roll(x: number, y: number, salt = 0) {
  let mixed =
    Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt, 69069);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

/**
 * Covers the canvas with a grid of cipher characters in its own text colour
 * over an opaque surface, and cuts a round opening with a ragged rim of whole
 * cells. Draws nothing when the canvas cannot be drawn on.
 */
function cipherVeil(
  canvas: HTMLCanvasElement,
  { surface, rim, cell = 12, opening, tick = 0 }: CipherVeilOptions,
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

  // Larger cells rather than more than the limit on a big surface.
  let height = Math.max(8, cell);
  while (
    Math.ceil(box.width / (height * 0.62)) * Math.ceil(box.height / height) >
    limit
  )
    height += 2;
  const width = height * 0.62;
  const columns = Math.ceil(box.width / width);
  const rows = Math.ceil(box.height / height);
  const ink = getComputedStyle(canvas).color;

  context.globalAlpha = 1;
  context.fillStyle = surface;
  context.fillRect(0, 0, box.width, box.height);
  context.font = `${Math.round(height * 0.8)}px ui-monospace, "SF Mono", Menlo, monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";

  const band = opening ? Math.max(height * 2, opening.radius * 0.25) : 0;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = column * width;
      const y = row * height;
      let atRim = false;
      if (opening) {
        const distance = Math.hypot(
          x + width / 2 - opening.x,
          y + height / 2 - opening.y,
        );
        const depth = (opening.radius - distance) / band;
        // Open inside; at the rim, more cells open the further in they sit.
        if (depth >= 1 || (depth > 0 && roll(column, row, 7) < depth)) {
          context.clearRect(x, y, width + 0.5, height + 0.5);
          continue;
        }
        atRim = depth > 0;
      }
      // A share of the cells re-roll on each tick; the rest hold still.
      const restless = roll(column, row, 3) < 0.12;
      const pick = roll(column, row, restless ? tick + 11 : 11);
      context.globalAlpha = atRim ? 1 : 0.35 + roll(column, row, 5) * 0.5;
      context.fillStyle = atRim ? rim : ink;
      context.fillText(
        glyphs[Math.floor(pick * glyphs.length)]!,
        x + width / 2,
        y + height / 2,
      );
    }
  }
  context.globalAlpha = 1;
}

export { cipherVeil, type CipherVeilOptions };
