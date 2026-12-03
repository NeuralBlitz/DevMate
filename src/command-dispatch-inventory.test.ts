import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inventoryCommandCaseLabels } from "./command-dispatch-inventory";

test("literal case-label inventory handles same-line aliases, duplicates and unusable labels", () => {
  const source = [
    'switch (cmd) { case "alpha": case "alias": break;',
    "case 'alpha': break;",
    'case "UPPER": break; case " leading": break; }',
  ].join("\n");
  const result = inventoryCommandCaseLabels(source);
  expect(result.total).toBe(5);
  expect(result.unique).toBe(4);
  expect(result.duplicates.get("alpha")).toBe(2);
  expect(result.duplicates.has("alias")).toBe(false);
  expect(result.invalidLabels.sort()).toEqual([" leading", "UPPER"]);
});

test("do not introduce new duplicate dispatch labels or worsen old duplicates", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const baseline = JSON.parse(readFileSync(
    join(import.meta.dir, "command-dispatch-baseline.json"), "utf8",
  )) as { duplicateCounts: Record<string, number>; invalidLabels: string[] };
  const audit = inventoryCommandCaseLabels(source);
  const violations: string[] = [];
  for (const [label, count] of audit.duplicates) {
    if (!Object.hasOwn(baseline.duplicateCounts, label)) {
      violations.push("New duplicate command label: " + JSON.stringify(label));
    } else if (count > baseline.duplicateCounts[label]) {
      violations.push("Increased duplicate count: " + JSON.stringify(label) +
        " " + count + " > " + baseline.duplicateCounts[label]);
    }
  }
  for (const label of audit.invalidLabels) {
    if (!baseline.invalidLabels.includes(label)) {
      violations.push("New unreachable nonlowercase/whitespace label: " +
        JSON.stringify(label));
    }
  }
  expect(violations).toEqual([]);
  const extras = [...audit.duplicates.values()].reduce((sum, n) => sum + n - 1, 0);
  console.log("Dispatcher audit: " + audit.total + " literal cases, " +
    audit.duplicates.size + " duplicated labels, " + extras +
    " extra definitions, " + audit.invalidLabels.length +
    " labels incompatible with lowercase command parsing");
});
