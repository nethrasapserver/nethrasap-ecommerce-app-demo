#!/usr/bin/env node
/**
 * Dumps the mock NETHRA_DATA catalogue from frontend/src/data/data.js
 * to backend/scripts/seed_data.json so the Python seeder can read it.
 *
 * Run from the repository root:
 *    node frontend/scripts/dump-seed-data.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..");

const { NETHRA_DATA } = await import(resolve(repoRoot, "frontend/src/data/data.js"));

const out = resolve(repoRoot, "backend/scripts/seed_data.json");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(NETHRA_DATA, null, 2));

console.log(
  `✓ wrote ${out}`,
  `\n  ${NETHRA_DATA.categories.length} categories`,
  `\n  ${NETHRA_DATA.products.length} products`,
  `\n  ${Object.keys(NETHRA_DATA.subcategories || {}).length} subcategory groups`,
);
