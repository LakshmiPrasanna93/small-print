# Local model test: criteria

Written on 31 December 2026 and committed before any model was run on these clauses.

## The question

Three evaluations showed that matching wording isn't enough, because the engine doesn't work out who must do what. Can a small AI model running on an ordinary laptop do that better, without the contract leaving the device?

## What is tested

- **Clauses:** the 60 clauses from [round 1](../clauses.json), [round 2](../round-2/clauses.json) and [round 3](../round-3/clauses.json), unchanged.
- **Models:** the small models already installed on one laptop with 2 cores, 20 GB of RAM and no graphics card. The list is in [run.js](run.js).
- **Prompt:** one fixed prompt for every model, in run.js. It isn't adjusted after seeing results.

## Pass marks

The same as the earlier evaluations, applied to each round of 20 separately: at least 8 of 10 important clauses detected, at most 1 of 6 incorrect warnings, 0 reversed meanings in 20, and at least 3 of 4 uncertain clauses handled. A model passes only if it meets all four in all three rounds. Time per clause is reported too, because a reading that takes minutes isn't usable.

## How it is scored

The script counts verdicts automatically: `risk` on a risk clause is a detection, `risk` on a no-risk clause is an incorrect warning, and `depends` on an uncertain clause is uncertainty handled. **Those counts are provisional.** Reversed meanings can't be counted by the script. Each explanation is read by hand against the clause's expected and reversed readings, and a detection counts only if the explanation states the right risk.

An answer that can't be read, or that never arrives, counts as a miss. On a no-risk clause it is reported separately.

## What this can and can't show

- **The rules engine isn't on equal terms here.** It was fixed using what rounds 1 and 2 exposed, so its score on those two isn't an unseen result. Its fair scores are the ones recorded when each round was first run.
- **These clauses are new to the models' prompt, not to its author.** The prompt was written with AI help by a session that had read the round 3 results and some of the clauses. It contains no clause from the sets and no example.
- **Any change to the prompt after these results needs a new set** before its score counts as unseen.
- Sixty made-up clauses are too few to give an accuracy rate for real contracts.
