# Small Print

Paste a rental agreement, gym contract or terms of service. The clauses that tend to cost people money grow, and the rest stays small.

[Try it](https://lakshmiprasanna93.github.io/small-print/)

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

## What it can't do

**This isn't legal advice.** It looks for common English wording, so it can miss a clause written in an unusual way, and it doesn't know the law where you live. "Nothing stood out" doesn't mean the contract is safe. For anything big, ask someone qualified.

## Run it

Open `index.html`. For the 10 tests, with Node 18 or later:

```bash
node --test
```

Each clause is one entry in `engine.js`, with its pattern, its meaning and its question. The example agreement is made up.

## What I'd add next

- Comparing a renewal with last year's contract
- Reading PDFs
