import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseDate, parseNumber } from "../src/atoms.js";
import { parse, write } from "../src/csv.js";
import { describe } from "../src/describe.js";
import { fill, run } from "../src/synth.js";

const solve = (rows, wanted, shown) => fill(shown.map((i) => [rows[i], wanted[i]]), rows).values;

test("names are swapped and capitalized from one example", () => {
  const rows = [["NIETO, ana"], ["pérez, LUIS"], ["o'brien, sarah"]], wanted = ["Ana Nieto", "Luis Pérez", "Sarah O'brien"];
  assert.deepEqual(solve(rows, wanted, [0]).slice(0, 2), wanted.slice(0, 2));
});
test("dates in different formats become one", () => {
  const rows = [["2026-03-07"], ["12 Apr 2026"], ["May 3, 2026"]], wanted = ["07/03/2026", "12/04/2026", "03/05/2026"];
  assert.deepEqual(solve(rows, wanted, [0]), wanted);
});
test("a missing part makes a second case", () => {
  const rows = [["Ana", "Nieto"], ["Eva", ""], ["Luis", "Rojas"], ["Wei", ""]], wanted = ["Nieto, Ana", "Eva", "Rojas, Luis", "Wei"];
  assert.deepEqual(solve(rows, wanted, [0, 1]), wanted);
});
test("cells where two rules disagree are pointed out", () => {
  const { doubts } = fill([[["Ana Nieto"], "Nieto"]], [["Ana Nieto"], ["Ana María Nieto"]]);
  assert.deepEqual(doubts[0].row, 1);
  assert.deepEqual(new Set(doubts[0].options), new Set(["Nieto", "María", "María Nieto"]));
});
test("impossible examples give no program", () => assert.equal(fill([[["a"], "x9"], [["a"], "y7"]], [["a"]]).program, null));
test("numbers with either decimal mark", () => assert.deepEqual(["1,240.5", "1.240,50", "12,000", "(35)", "$ 7"].map(parseNumber), [1240.5, 1240.5, 12000, -35, 7]));
test("dates that do not exist are not dates", () => assert.equal(parseDate("2026-13-40", "mdy"), null));
test("quotes, separators and line breaks survive", () => {
  const rows = [["a", 'say "hi"'], ["x\ny", "1,2"]];
  assert.deepEqual(parse(write(rows)), rows);
  assert.deepEqual(parse("a;b\n1,5;2"), [["a", "b"], ["1,5", "2"]]);
  assert.deepEqual(parse("just a line\nand, another"), [["just a line"], ["and, another"]]);
});
test("a program can be saved, read in words and used from the terminal", () => {
  const { program } = fill([[["Ana Nieto"], "A. NIETO"]], [["Ana Nieto"], ["Eva Rojas"]]);
  assert.match(describe(program, ["Name"])[0], /Name.*capitals/);
  const folder = mkdtempSync(join(tmpdir(), "by-example-"));
  writeFileSync(join(folder, "r.json"), JSON.stringify({ header: true, columns: [{ name: "Short", program }] }));
  writeFileSync(join(folder, "d.csv"), "Name\nLuis Chen\n");
  const out = execFileSync(process.execPath, [new URL("../src/cli.js", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1"), join(folder, "r.json"), join(folder, "d.csv")], { encoding: "utf8" });
  assert.equal(out, "Short\r\nL. CHEN\r\n");
  assert.equal(run(JSON.parse(JSON.stringify(program)), ["Luis Chen"]), "L. CHEN");
});
test("thousands with points, and days that a month does not have", () => {
  assert.equal(parseNumber("1.250.000"), 1250000);
  assert.deepEqual(["2026-02-30", "31/04/2026", "29/02/2025"].map((d) => parseDate(d, "dmy")), [null, null, null]);
  assert.equal(parseDate("29/02/2028", "dmy").d, 29);
});
