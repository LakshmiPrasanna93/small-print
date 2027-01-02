# Browser model: criteria

Written on 2 January 2027, before the model was run in a browser.

## Why

Small Print is now one app. Hosted on a website, it can run Qwen3 4B inside the reader's browser instead of through Ollama. It's the same model with the same question, but it's compressed differently and run by different software, so the scores from Ollama can't be assumed to carry over.

## The set

The eight [unseen agreements](../unseen-agreements/criteria.md), the same way: whole agreements, with the reader's role chosen. Nothing was tuned on them, but their Ollama results are already known, so this is a comparison and not a new unseen test.

## What decides whether it's offered

The hosted page offers the AI reading only if, on the six core agreements:

- at least 20 of 24 risky clauses are picked out,
- at least 9 of 12 uncertain clauses are picked out, and
- no more than 2 of the 60 core clauses get an unreadable answer.

Harmless clauses picked out are reported against the same limit as before, 4 of 24. Ollama's version missed that limit with 7, and the page says so, so missing it doesn't block the offer. More than 10 of 24 does.

If any of these fails, the hosted page keeps the wording rules alone. Time per part is reported.

## Changed before the run

A four-line check with made-up lines, none from the set, showed that the browser's answers start with an empty `<think></think>`, so none could be read. That's now skipped. The question, the settings and the model are the same.
