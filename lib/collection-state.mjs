/** An empty collection and a filter hiding its rows need different actions. */
export function emptyState({ total, visible }) {
  if (visible > 0) return null;
  return total > 0 ? 'no-matches' : 'empty';
}
