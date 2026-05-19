#!/usr/bin/env node
/* Route smoke test for Nethrasap frontend.
 *
 *   npm run dev   # in another shell
 *   node scripts/smoke.mjs [--host http://localhost:5173]
 *
 * Fetches every route registered in src/App.tsx and asserts HTTP 200.
 * Useful as a final M6 gate before demo handoff.
 */

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_TSX = resolve(__dirname, "..", "src", "App.tsx");

const args = process.argv.slice(2);
const hostFlag = args.indexOf("--host");
const HOST = hostFlag >= 0 ? args[hostFlag + 1] : "http://localhost:5173";

function extractRoutes(src) {
  const routes = new Set();
  // Match: path="/some/route.html" (including the root /)
  const reHtml = /path="([^"]+\.html)"/g;
  let m;
  while ((m = reHtml.exec(src))) routes.add(m[1]);
  // Add the bare root.
  routes.add("/");
  return Array.from(routes).sort();
}

async function probe(url) {
  try {
    const res = await fetch(url, { redirect: "manual" });
    return { url, status: res.status };
  } catch (err) {
    return { url, status: 0, err: err.message };
  }
}

async function main() {
  const src = await readFile(APP_TSX, "utf8");
  const routes = extractRoutes(src);
  console.log(`Probing ${routes.length} routes against ${HOST}…\n`);

  let pass = 0;
  let fail = 0;
  for (const route of routes) {
    const url = HOST + route;
    const { status, err } = await probe(url);
    const ok = status === 200;
    if (ok) pass++; else fail++;
    const mark = ok ? "✓" : "✗";
    const tail = err ? `  ${err}` : "";
    console.log(`${mark} ${String(status).padStart(3)}  ${route}${tail}`);
  }

  console.log(`\n${pass} passed · ${fail} failed · ${routes.length} total`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
