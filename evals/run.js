/** Microsoft's PROSE benchmark: 354 text transformations. Even ones were used while building, odd ones were not. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fill } from "../src/synth.js";

const here = dirname(fileURLToPath(import.meta.url)), cache = process.env.PROSE ?? join(here, "../.cache/prose-benchmarks");
if (!existsSync(cache)) {
  mkdirSync(dirname(cache), { recursive: true });
  execFileSync("git", ["clone", "-q", "--depth", "1", "https://github.com/microsoft/prose-benchmarks", cache]);
}
const which = process.argv[2] ?? "all", limit = 5;
const folder = join(cache, "Transformation.Text");
const tasks = readdirSync(folder).sort().map((name, i) => ({ name, half: i % 2 ? "held-out" : "development" })).filter((t) => which === "all" || t.half === which);
const results = [];
for (const { name, half } of tasks) {
  const spec = JSON.parse(readFileSync(join(folder, name, "spec.json"), "utf8")).Examples;
  const unique = [...new Map(spec.map((e) => [JSON.stringify(e.Input), e])).values()];
  const rows = unique.map((e) => e.Input.map((c) => c ?? "")), wanted = unique.map((e) => e.Output ?? "");
  const examples = [0], start = performance.now();
  let solved = null, first = null, warned = null;
  for (let n = 1; n <= limit; n++) {
    const { values, doubts } = fill(examples.map((i) => [rows[i], wanted[i]]), rows);
    const wrong = rows.findIndex((_, i) => values[i] !== wanted[i]);
    if (n === 1 && wrong >= 0) warned = doubts.some((d) => values[d.row] !== wanted[d.row]);
    if (n === 1) first = values.filter((v, i) => v === wanted[i]).length / rows.length;
    if (wrong < 0) {
      solved = n;
      break;
    }
    if (examples.includes(wrong)) break;
    examples.push(wrong);
  }
  results.push({ name, half, rows: rows.length, solved, first, warned, ms: Math.round(performance.now() - start) });
  if (process.env.VERBOSE) console.log(results.at(-1));
}
const share = (list, n) => list.filter((r) => r.solved && r.solved <= n).length;
const summary = {};
for (const half of ["development", "held-out"]) {
  const list = results.filter((r) => r.half === half);
  if (!list.length) continue;
  const failed = list.filter((r) => r.warned !== null), ms = list.map((r) => r.ms).sort((a, b) => a - b);
  summary[half] = { tasks: list.length, "1 example": share(list, 1), "2 examples": share(list, 2), "3 examples": share(list, 3), "5 examples": share(list, 5), warned: `${failed.filter((r) => r.warned).length} of ${failed.length}`, medianMs: ms[ms.length >> 1], maxMs: ms.at(-1) };
}
console.log(JSON.stringify(summary, null, 1));
if (which === "all") writeFileSync(join(here, "results.json"), JSON.stringify({ summary, results }, null, 1));
