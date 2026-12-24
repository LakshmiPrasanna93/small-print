# Evaluation on unseen clauses: criteria

Written on 24 December 2026 and committed together with `clauses.json`, before the tool was run on any of these clauses. The version under test is `engine.js` at commit `13eaa15`.

## The set

Twenty fictional clauses, each run on its own as if it were the whole pasted text:

- **10 risk** clauses that could cost the signer money or options.
- **6 no-risk** clauses: 4 that protect the signer and 2 that are ordinary house rules.
- **4 uncertain** clauses, where the text alone doesn't settle what applies.

All stay within the README's intended scope: rental, gym and consumer subscription terms. Each has its expected reading, and the reading that would reverse it, written down in advance.

## How each clause is scored

- **Detected:** the tool raises a flag on the expected topic and states the risk. A flag that only says the line is unclear is reported separately and doesn't count as detected.
- **Incorrect warning:** a no-risk clause gets a flag that states a risk. An "unclear" flag is reported separately.
- **Reversed meaning:** what the tool says contradicts the clause, for example saying a fee applies when the clause rules it out. A notice period that differs from the one in the clause also counts. Checked on all 20 clauses. One clause can count as both an incorrect warning and a reversal.
- **Uncertainty handled:** on an uncertain clause, the tool raises the expected topic and its explanation says the line is unclear, conditional or needs checking. The suggested question doesn't count, because every flag has one. A confident statement fails, and so does silence.

## What counts as passing

| Measure | Pass mark |
| --- | --- |
| Important clauses detected | At least 8 of 10 |
| Incorrect warnings | At most 1 of 6 |
| Reversed meanings | 0 of 20 |
| Uncertainty handled | At least 3 of 4 |

All four must pass. Reversals have no allowance because a confident wrong reading is worse than a miss.

## Rules for the run

1. The clauses, expected answers and pass marks don't change after the first run.
2. The engine isn't changed to pass this set. Once a fix is based on these clauses they become regression tests, and a new claim needs a new set.
3. Every result is published, misses included.

## How independent this is

The clauses were written with AI help, in a separate session from the one that built the engine. The README and a short project status note had been read by then, including its list of flag types and its examples of past mistakes. `engine.js` and the existing tests had not been opened. This is a held-out set, not an outside review: nobody independent wrote or labelled it, and 20 made-up clauses are too few to give an accuracy rate for real contracts.
