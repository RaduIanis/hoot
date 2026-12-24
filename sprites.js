// Pixel sprites, 16x16. '.' is transparent.
export const PALETTE = {
  O: "#2A1A4A",
  B: "#F5D9A8",
  b: "#D9B079",
  W: "#FFFBF2",
  E: "#2A1A4A",
  Y: "#FFB84D",
  K: "#F58B3C",
  S: "#E2A56A",
  h: "#523A8F",
  g: "#7BE0AD",
};

export const SPRITES = {
  egg: [
    "................",
    "......OOOO......",
    ".....OBBBBO.....",
    "....OBBBBBBO....",
    "....OBBSBBWO....",
    "...OBBSBBBBSO...",
    "...OBBBBBBBBO...",
    "...OBBBSBBBSO...",
    "...OBBBBBBBBO...",
    "...OBBSBBBBBO...",
    "....OBBSBBBO....",
    "....OBBBBBBO....",
    ".....OBBBBO.....",
    "......OOOO......",
    "................",
    "................",
  ],
  chick: [
    "................",
    "................",
    "................",
    "......OOOO......",
    ".....OBBBBO.....",
    "....OBBBBBBO....",
    "....OBEBBEBO....",
    "....OBBKBBBO....",
    "....OBBBBBBO....",
    "...OOOOOOOOOO...",
    "...OSSSSSSSSO...",
    "...OBBSSSSBBO...",
    "...OBBBBBBBBO...",
    "....OOOOOOOO....",
    "................",
    "................",
  ],
  owl: [
    "..OO........OO..",
    ".OBBO......OBBO.",
    ".OBBBOOOOOOBBBO.",
    ".OBBBBBBBBBBBBO.",
    ".OBBBBBBBBBBBBO.",
    ".OBBEEBBBBEEBBO.",
    ".OBBEYBBBBYEBBO.",
    ".OBBEEBBBBEEBBO.",
    ".OBBBBKKKKBBBBO.",
    ".OBBBBKKKKBBBBO.",
    ".OBBBBBBBBBBBBO.",
    ".OBBBWWWWWWBBBO.",
    ".OBBBWWWWWWBBBO.",
    "..OBBBBBBBBBBO..",
    "...OOOOOOOOOO...",
    "..OKKO....OKKO..",
  ],
  hat: [
    "...OOOOOOOOOO...",
    "..OhhhhhhhhhhO..",
    ".OhhhhhhhhhhhhO.",
    "..OOOOOOOOOOOO..",
    "............OO..",
    "............O...",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
};

// Draw a sprite on a 2D canvas context. opts: scale, blink, palette override.
export function drawSprite(ctx, rows, x, y, scale, opts = {}) {
  const palette = { ...PALETTE, ...(opts.palette || {}) };
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      let ch = row[c];
      if (ch === ".") continue;
      if (opts.blink && ch === "E") ch = "B"; // closed eyelid
      if (opts.blink && ch === "Y") ch = "B";
      ctx.fillStyle = palette[ch] || "#ff00ff";
      ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
    }
  }
}
