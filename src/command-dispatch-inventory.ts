/** Source-level inventory of literal switch-case command labels.
 *
 * This intentionally audits only quoted literal case labels in the dispatcher.
 * It is a maintenance guard, not a full TypeScript parser or proof of reachability.
 */
export interface CommandCaseInventory {
  total: number;
  unique: number;
  counts: Map<string, number>;
  duplicates: Map<string, number>;
  invalidLabels: string[];
}

export function inventoryCommandCaseLabels(source: string): CommandCaseInventory {
  const counts = new Map<string, number>();
  const pattern = /\bcase\s+(["'])(.*?)\1\s*:/g;
  let total = 0;
  for (const match of source.matchAll(pattern)) {
    const label = match[2];
    total += 1;
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  const duplicates = new Map(
    [...counts.entries()].filter(([, count]) => count > 1),
  );
  const invalidLabels = [...counts.keys()].filter(label =>
    label.trim() !== label || label !== label.toLowerCase(),
  );
  return {
    total,
    unique: counts.size,
    counts,
    duplicates,
    invalidLabels,
  };
}
