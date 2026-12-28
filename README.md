# by-example

Fix a messy file by typing the first results the way you want them. It works out the rule, fills in the rest and marks the cells it is not sure about.

![Three result columns filled from one typed row each; doubtful cells are yellow](docs/screen.png)

```
"NIETO, Ana maria"      ->  Ana Maria Nieto      you type this one
"de León, josé"         ->  José De León         it writes the others
12 Apr 2026 9:30        ->  12/04/2026
1,240.5                 ->  $1,240.50
```

**[Try it](https://christian-nieto.vercel.app/by-example/index.html).** Everything runs in the page. There is no server, no AI model and no upload, so it works with files you should not send anywhere.

## Use it

Needs Node 20+ only to serve the files:

```powershell
git clone https://github.com/cxnieto/by-example
cd by-example
npm start
```

Open a CSV, type a result, press Enter. If yellow cells appear, pick the right answer for one of them: that is usually the second example it needs. The rule is shown in words so you can check it.

Ctrl+Z undoes and Ctrl+Y does it again, also for a file opened by mistake.

**Save recipe** keeps the rule. Next month, use it on the new file without opening the page:

```powershell
node src/cli.js recipe.json december.csv > fixed.csv
```

## How it works

1. **Pieces.** From the rows with a result, it lists thousands of small pieces: the second word, what is between brackets, the month of the date, the amount with two decimals, and so on.
2. **Search.** It looks for the cheapest chain of pieces that builds *every* typed result at the same time. Each state is one position in each result, so a piece that only fits one of them is dropped at once.
3. **Cases.** If no single chain is good, it splits the rows ("if Last name is empty…") and learns each side.
4. **Doubts.** It keeps the runners-up. Where close rules give different answers, the cell turns yellow.

The idea of learning from examples is from [FlashFill](https://www.microsoft.com/en-us/research/publication/automating-string-processing-spreadsheets-using-input-output-examples/) (Gulwani, 2011), which Excel has for one column. This search is mine and much simpler. The additions are the doubts, the rule in words and the recipe.

## Does it guess right?

`npm run eval` uses the 354 text tasks of Microsoft's [PROSE benchmark](https://github.com/microsoft/prose-benchmarks). A task counts only if **every** row is right. After a mistake, the first wrong row becomes the next example.

| Tasks solved | 1 example | 2 | 3 | 5 |
|---|---:|---:|---:|---:|
| The half I looked at while building (177) | 53 | 110 | 134 | 151 |
| **The half I did not look at (177)** | **54** | **106** | **138** | **149** (84%) |

When the first guess was wrong on some row of the second half, a yellow cell warned about at least one of the wrong rows in 108 of 123 tasks. In the others nothing was marked, so look at the result before you use it. The usual task takes 12 ms and the slowest took 2.2 s.

The two halves have tasks of the same families, so real files will be harder than this.

## Limits

- One result comes from one row. It does not add rows up, look things up in another table or remove duplicates.
- It cannot learn facts: from "Panama" it will not write "PA" for every country unless the letters are there.
- Dates and numbers follow English and Spanish habits. For 03/04/2026 it tries both orders and marks the doubt.
- The page shows 200 rows. The download has all of them.
