/**
 * Side-by-side layout for overlapping calendar events within one day.
 * Events are grouped into clusters of transitively-overlapping items; each item gets
 * the first free column in its cluster, and every item in a cluster shares the column count.
 */
export interface Placed<T> {
  item: T;
  column: number;
  columns: number;
}

export function layoutDay<T>(items: T[], range: (item: T) => [number, number]): Placed<T>[] {
  const sorted = [...items].sort((a, b) => range(a)[0] - range(b)[0] || range(b)[1] - range(a)[1]);
  const placed: Placed<T>[] = [];
  let cluster: Placed<T>[] = [];
  let columnEnds: number[] = [];
  let clusterEnd = -Infinity;

  const flush = () => {
    const columns = columnEnds.length || 1;
    cluster.forEach((p) => (p.columns = columns));
    placed.push(...cluster);
    cluster = [];
    columnEnds = [];
  };

  for (const item of sorted) {
    const [start, end] = range(item);
    if (start >= clusterEnd) flush();
    let column = columnEnds.findIndex((colEnd) => colEnd <= start);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(end);
    } else {
      columnEnds[column] = end;
    }
    cluster.push({ item, column, columns: 1 });
    clusterEnd = Math.max(clusterEnd, end);
  }
  flush();
  return placed;
}
