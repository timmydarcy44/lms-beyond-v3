export type LaidEvent<T> = T & {
  col: number;
  colCount: number;
};

/** Place les événements qui se chevauchent côte à côte. */
export function layoutOverlaps<T extends { id: string; startMin: number; endMin: number }>(items: T[]): LaidEvent<T>[] {
  const sorted = [...items].sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);
  const groups: T[][] = [];
  let current: T[] = [];
  let currentEnd = -1;
  for (const item of sorted) {
    if (!current.length || item.startMin < currentEnd) {
      current.push(item);
      currentEnd = Math.max(currentEnd, item.endMin);
    } else {
      groups.push(current);
      current = [item];
      currentEnd = item.endMin;
    }
  }
  if (current.length) groups.push(current);

  const result: LaidEvent<T>[] = [];
  for (const group of groups) {
    const columns: T[][] = [];
    for (const item of group) {
      const index = columns.findIndex((column) => {
        const last = column[column.length - 1];
        return last && last.endMin <= item.startMin;
      });
      if (index === -1) columns.push([item]);
      else columns[index].push(item);
    }
    const colCount = Math.max(1, columns.length);
    columns.forEach((column, col) => {
      for (const item of column) result.push({ ...item, col, colCount });
    });
  }
  return result;
}
