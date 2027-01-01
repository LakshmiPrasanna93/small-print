# Pointing test: criteria

Written on 1 January 2027 and committed with the prompt, before the clauses for it existed.

## The question

In the [local model test](../local-model/results.md), Qwen3 4B found every risky clause but explained some of them backwards. Is it more useful if it only points to the lines worth reading, and the tool shows those lines in the contract's own words?

**Nothing the model writes is shown.** It only answers yes or no for a line, and the script quotes the line from the original. So it can't show a reversed meaning. It can still point to the wrong line or miss one, and that's what this test measures. In the line-by-line version the model drafts a short private note before it answers. The note is kept for checking and isn't part of the result.

## The set

Four fictional agreements of 20 lines each, written for this test: rental, gym, subscription, and home warranty and repair services. Each has 10 risky lines, 6 harmless lines and 4 lines that leave something important open, in mixed order.

- The first three are in Small Print's intended scope, and **only these decide the result.**
- The warranty agreement is a known gap in the rules, so it's reported separately.

A line is worth pointing to if it's risky or leaves something open. Earlier tests asked for different treatment of the two, but a pointer makes no claim that could be too confident.

## Two ways of asking

1. **Line by line**, one line per question. This is the one that decides the result.
2. **Whole agreement at once**, with numbered lines. It's faster and closer to real use, and reported for comparison.

The current rules engine is run on the same lines. Any flag counts as pointing, including one that says the line is unclear. These lines are new to both.

## Pass marks

For each of the three agreements, the same proportions as before. All must be met:

| Measure | Pass mark |
| --- | --- |
| Risky lines pointed to | At least 8 of 10 |
| Open lines pointed to | At least 3 of 4 |
| Harmless lines pointed to | At most 1 of 6 |

An answer that can't be read counts as not pointing. On a harmless line it's reported separately.

## Rules for the run

The clauses, labels, prompt and pass marks don't change after the first run. Every result is published, misses included. Eighty made-up lines are too few to give an accuracy rate for real contracts.

**How independent this is.** The prompt was written by an AI session that had read the earlier clauses and results. The new clauses are written with AI help in a separate session that is asked not to open this repository. Nobody independent labels them. Before writing, that session had seen one line about this project, which mentions a "negation fix". It was shown past results only after the file was saved, and it hasn't changed the file since.
