/*
  A lightweight fuzzy match: an exact case insensitive substring always
  matches, and failing that, every character of the query has to appear
  in the target in order, though not necessarily next to each other. Good
  enough to forgive a missed letter or a partial name without pulling in a
  dedicated search library for one input box.
*/
export function fuzzyMatch(query: string, target: string): boolean {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;

  const normalizedTarget = target.toLowerCase();
  if (normalizedTarget.includes(normalizedQuery)) return true;

  let queryIndex = 0;
  for (let i = 0; i < normalizedTarget.length && queryIndex < normalizedQuery.length; i += 1) {
    if (normalizedTarget[i] === normalizedQuery[queryIndex]) {
      queryIndex += 1;
    }
  }
  return queryIndex === normalizedQuery.length;
}
