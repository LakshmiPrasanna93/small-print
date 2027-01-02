# Second look: how a fix is chosen

Written on 2 January 2027, before either version was run.

The laptop version picks out too many harmless lines. This tries a second question, asked only about lines already picked out, in two wordings (`helps` and `worst`, in [prompts.js](../../local/prompts.js)). A line stays picked out unless the answer is a clear no.

**This is tuning, not a test.** It uses lines whose results are already known: the 80 lines of the [pointing test](../pointing/results.md) and the labelled checks of the [test pack](../test-pack/results.md). Whatever comes out needs agreements the model hasn't been tuned on.

A wording is used only if, across both sets, it:

- lets go of at most 1 risky line,
- lets go of at most 2 uncertain lines, and
- lets go of at least half of the harmless lines.

If both qualify, the one that keeps more risky lines wins, then the one that lets go of more harmless lines. If neither does, no second question is added.
