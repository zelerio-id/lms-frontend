/** Whether every word of `query` appears somewhere in `texts`, ignoring case. An empty query matches. */
export function matchesSearch(query: string, texts: readonly (string | null | undefined)[]): boolean {
  const text = texts.filter(Boolean).join(' ').toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}
