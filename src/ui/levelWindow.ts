const ROW = 5;

/** Levels shown on the menu: the row before the current one, the current row and the row after. */
export function levelWindow(current: number): number[] {
  const currentRow = Math.floor((current - 1) / ROW);
  const first = Math.max(0, currentRow - 1) * ROW + 1;
  return Array.from({ length: 3 * ROW }, (_, i) => first + i);
}
