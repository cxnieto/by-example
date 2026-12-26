#!/usr/bin/env node
/** Applies a saved recipe to another file: node src/cli.js recipe.json new.csv > fixed.csv */
import { readFileSync } from "node:fs";
import { parse, write } from "./csv.js";
import { run } from "./synth.js";

const [recipePath, file] = process.argv.slice(2);
if (!file) {
  console.error("usage: node src/cli.js recipe.json data.csv > fixed.csv");
  process.exit(2);
}
const recipe = JSON.parse(readFileSync(recipePath, "utf8"));
const rows = parse(readFileSync(file, "utf8")).slice(recipe.header ? 1 : 0);
const out = rows.map((r) => recipe.columns.map((c) => run(c.program, r)));
process.stdout.write(write([recipe.columns.map((c) => c.name), ...out]));
const missing = out.flat().filter((v) => v === null).length;
if (missing) console.error(`${missing} cells do not fit the recipe and were left empty`);
