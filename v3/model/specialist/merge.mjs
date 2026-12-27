// From research/round-9 next/tree/parser.mjs.
export function merge(spans) {
  const merged = [];
  for (const {start,end} of spans.sort((a,b) => a.start-b.start)) {
    const last = merged.at(-1);
    if (last && last.end >= start) last.end = Math.max(last.end, end);
    else if (end > start) merged.push({start,end});
  }
  return merged;
}
