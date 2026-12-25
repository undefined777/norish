import type { SQLWrapper } from "drizzle-orm";
import { sql } from "drizzle-orm";

import { searchWords } from "@norish/shared/lib/search-terms";

// The simple PostgreSQL parser treats a whole run of Han characters as one word.
// Delimit only the requested terms, so 鸡蛋 matches 番茄炒鸡蛋. Keep the original
// source for display, and use the same boundaries for rank, matches and snippets.
export const HAN_BOUNDARY = "\uE002";

export function recipeSearchText(search: string) {
  // Only literal Han characters enter the bound pattern, never regex operators.
  const terms = searchWords(search).filter((word) => /^\p{Script=Han}+$/u.test(word));
  const pattern = [...new Set(terms)].sort((a, b) => b.length - a.length).join("|");

  return (source: SQLWrapper) =>
    pattern
      ? sql`regexp_replace(${source}, ${pattern}, ${HAN_BOUNDARY + "\\&" + HAN_BOUNDARY}, 'g')`
      : sql`${source}`;
}
