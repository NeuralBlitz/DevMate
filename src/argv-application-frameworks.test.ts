import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { externalInvocation } from "./external-command";
const prefixes = ["npx create-remix@latest","npx create-next-app@latest","nuxi init","npm create svelte@latest","npm create astro@latest","npm create qwik@latest","npx degit solidjs/templates/ts","npx create-redwood-app@latest","npm create vike@latest","npm init fastify","npx express-generator","npx koa-generator","npx create-strapi-app@latest","npm create keystone-app@latest","npx nuxi@latest init","npx gatsby new","npx @11ty/eleventy","hugo new site","bundle exec jekyll new","npx create-docusaurus@latest","npx vuepress dev","npx vitepress init","npx storybook@latest init"];
test("Web application scaffolding forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
