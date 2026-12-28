export const line = (x, y, n, dx = 1, dy = 0) => Array.from({ length: n }, (_, i) => [x + i * dx, y + i * dy]);
/** a shallow arc of coins, good for marking a jump */
export const arc = (x, y, n, height = 2) =>
  Array.from({ length: n }, (_, i) => [x + i, y + Math.round(Math.sin(((i + 0.5) / n) * Math.PI) * height)]);
