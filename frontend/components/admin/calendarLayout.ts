export interface Span {
  id: string;
  start: number;
  end: number;
}

/** Puts spans that overlap side by side: each gets a lane and the number of lanes around it. */
export function lanes(spans: Span[]): Map<string, { lane: number; of: number }> {
  const result = new Map<string, { lane: number; of: number }>();
  const sorted = [...spans].sort((a, b) => a.start - b.start || b.end - a.end);
  let group: { span: Span; lane: number }[] = [];
  let groupEnd = -Infinity;

  const close = () => {
    const of = Math.max(0, ...group.map((g) => g.lane + 1));
    group.forEach((g) => result.set(g.span.id, { lane: g.lane, of }));
    group = [];
  };

  for (const span of sorted) {
    if (span.start >= groupEnd) {
      close();
      groupEnd = -Infinity;
    }
    const taken = new Set(group.filter((g) => g.span.end > span.start).map((g) => g.lane));
    let lane = 0;
    while (taken.has(lane)) lane++;
    group.push({ span, lane });
    groupEnd = Math.max(groupEnd, span.end);
  }
  close();
  return result;
}
