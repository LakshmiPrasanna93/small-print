# Small Print

Paste a rental agreement, gym contract or terms of service. The clauses that tend to cost people money grow, and the rest stays small.

[Try it](https://lakshmiprasanna93.github.io/small-print/)

## The problem

A contract gives every clause the same weight on the page. The line about keeping the garden tidy looks just like the line that signs you up for another eleven months. People are asked to sign before they know which lines deserve their time.

**Why a summary isn't enough.** A summary replaces the contract with someone else's version of it. You sign the original, so you still need to find the exact line, check its wording and raise it with the other side. A summary can also drop a condition or get a clause wrong, and you can't see that without going back to the full text.

**Why size and questions instead.** Making a clause bigger tells you where to look while keeping the original words in front of you, so you can catch the tool when it's wrong. A question gives you something to do next, because the moment before signing is when you can still ask for a change.

**How I'd know it works.** People should find the costly clauses faster than in the plain contract, and understand them at least as well. Speed alone isn't a win if they come away with the wrong meaning. The [usability test plan](usability-test.md) compares the two versions. It hasn't been run yet, so there are no results to report.

## What it finds

Thirteen kinds of clause, including:

- Contracts that renew by themselves
- Lock-in periods and charges for leaving early
- Prices that can go up
- "At any time", "without notice" and "sole discretion"
- Deposits, late fees and money you won't get back
- Repairs that are on you

For each one you get what it means in plain words, and a question to ask before you sign. It also points out what the contract doesn't mention, such as how to leave.

If there's a notice period, enter the end date and it works out **the last day you can give notice**.

## Choices I made

- **Size shows importance.** Contracts hide things by making everything look the same, so this does the opposite.
- **Every flag comes with a question.** Knowing a clause is bad doesn't help much if you don't know what to say about it.
- **Your contract stays on your device.** Nothing is uploaded, because contracts are full of names, addresses and amounts.

## Where it got it wrong

I tested it with made-up clauses and found it was reading some sentences backwards:

| Clause | What it used to say | What it says now |
| --- | --- | --- |
| This agreement will not automatically renew. | If you do nothing, you're signed up again. | This line mentions automatic renewal, but it may be ruling it out or limiting it. Read the exact words before relying on it. |
| No early termination fee applies. | There's a price for ending it before time. | This line mentions a charge for leaving early, but it may be ruling it out or limiting it. Read the exact words before relying on it. |

It was matching the words "automatically renew" and ignoring the "not". Now, when a negative seems to apply to a clause, the tool marks the line as unclear and shows it less prominently. It doesn't claim the opposite, because "will not renew unless…" isn't a clean no. Both sentences are now regression tests, along with a negated example for every kind of clause.

**Still open.** It looks for negative words near a clause, and doesn't understand the sentence. So it can still:

- Miss a negation that's worded unusually or sits in a different sentence, such as "Clause 6 does not apply."
- Mark a real cost as unclear, such as "Failing to cancel will not stop this agreement from automatically renewing."

## What it can't do

**This isn't legal advice.** It looks for common English wording, so it can miss a clause written in an unusual way, and it doesn't know the law where you live. "Nothing stood out" doesn't mean the contract is safe. For anything big, ask someone qualified.

## Run it

Open `index.html`. For the 17 tests, with Node 18 or later:

```bash
node --test
```

Each clause is one entry in `engine.js`, with its pattern, its meaning, its question and the topic used when the line is unclear. The example agreement is made up.

## What I'd add next

- Comparing a renewal with last year's contract
- Reading PDFs
