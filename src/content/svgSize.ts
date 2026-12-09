// A picture's size in its own units, read from its SVG: what a canvas makes
// a PNG of it at (src/ui/boardPng.ts), for the board's picture
// (boardImage.ts) and the rating gauge's (src/ui/gaugeImage.ts). Apart from
// the board's drawing, so the rating page makes the gauge's PNG without it.

/** the SVG's size in its own units, from its viewBox */
export function svgSize(svg: string): { width: number; height: number } {
  const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  return m ? { width: Number(m[1]), height: Number(m[2]) } : { width: 0, height: 0 };
}
