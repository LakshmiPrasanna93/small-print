# Second evaluation: criteria

Committed on 24 December 2026, before the tool was run on any of these clauses. The version under test is `engine.js` at commit `1dae522`, which was already pushed.

The mix, the scoring rules, the pass marks and the rules for the run are the same as in the [first evaluation](../criteria.md): at least 8 of 10 important clauses detected, at most 1 of 6 incorrect warnings, 0 reversed meanings in 20, and at least 3 of 4 uncertain clauses handled. All four must pass.

**How independent this is.** The clauses were written with AI help in a separate session that was told not to open this repository, the live demo or the first evaluation. The person or session changing the engine didn't open the file until the engine was committed. It is a held-out set, not an outside review, and 20 made-up clauses are too few to give an accuracy rate for real contracts.
