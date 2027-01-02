# Small Print

Paste a rental agreement, gym contract or terms of service. The clauses that tend to cost people money grow, and the rest stays small.

[Try it](https://lakshmiprasanna93.github.io/small-print/)

## The problem

Since getting my own home, I end up reading one document after another, from vendor contracts to guarantee and warranty certificates for different products and services. I don't want to lose out on a service because I missed something in the small print, or be let down on what I was promised.

A contract gives every clause the same weight on the page. The line about keeping the garden tidy looks just like the line that signs you up for another eleven months. People are asked to sign before they know which lines deserve their time.

**Why a summary isn't enough.** A summary replaces the contract with someone else's version of it. You sign the original, so you still need to find the exact line, check its wording and raise it with the other side. A summary can also drop a condition or get a clause wrong, and you can't see that without going back to the full text.

**Why size and questions instead.** Making a clause bigger tells you where to look while keeping the original words in front of you, so you can catch the tool when it's wrong. A question gives you something to do next, because the moment before signing is when you can still ask for a change.

**How I'd know it works.** People should find the costly clauses faster than in the plain contract, and understand them at least as well. Speed alone isn't a win if they come away with the wrong meaning. The [usability test plan](usability-test.md) compares the two versions. It hasn't been run yet, so there are no results to report.

## How it was made

| | |
|---|---|
| **My contribution** | The problem comes from my own paperwork. I caught it reading clauses backwards, and asked for the evaluation on unseen clauses. |
| **Development** | AI-assisted, under my direction. |
| **AI in the product** | **None in the demo.** It matches wording with rules. The separate [laptop version](#on-your-own-laptop) uses a small AI model that runs on your computer. In both, your contract stays on your device. |
| **Evidence and docs** | [Three evaluations on unseen clauses](#evaluation-on-unseen-clauses), none passed · [usability test plan](usability-test.md), not run yet · regression tests. No PRD. |

## What it finds

Twenty-one types of keyword-based flag, including:

- Contracts that renew by themselves
- Lock-in periods and charges for leaving early
- Prices that can go up
- "At any time", "without notice" and "sole discretion"
- Deposits, late fees and money you won't get back
- Repairs that are on you
- Trial-to-paid billing and additional fees
- Other selected patterns, including repayment, intellectual property, data deletion and references to external terms. These are exploratory flags, not full coverage of employment or business contracts.

For each one you get what it means in plain words, and a question to ask before you sign. It also suggests possible gaps to verify in the pasted text; a missing pattern is not proof that the contract omits a term.

If it recognises a single explicit calendar notice period, it quotes the original wording and asks you to confirm that it applies to you. Enter the verified end or renewal date for a **calendar estimate**, not a legal deadline. If the wording is ambiguous or includes unsupported units (e.g. business days or hours), the calculator abstains.

## Choices I made

- **Size shows importance.** Contracts hide things by making everything look the same, so this does the opposite.
- **Every flag comes with a question.** Knowing a clause is bad doesn't help much if you don't know what to say about it.
- **Conditions are quoted, not interpreted.** "You must pay two months' rent for leaving early unless the keys are returned" isn't only a charge. The tool quotes "unless the keys are returned" and makes the question about that: what counts, who decides and what proof you'd need. It uses the contract's own words, because the exact wording decides whether you pay.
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

## Persona and edge-case regression

The initial synthetic live-prototype challenge surfaced a deadline extraction bug, missed risks, misleading missing-clause messages and weak handling of unusual inputs. In particular, the calculator chose 12 months from a renewal clause even though the notice period was 60 days.

The revised version links durations to explicit notice wording, abstains on conflicting or unsupported durations, asks for confirmation of the applicable provision, and displays the original clause. It warns about possible incomplete or unsupported inputs, distinguishes uncertain wording, and broadens selected risk patterns. It still does not recover arbitrary OCR errors, translate documents, understand every paraphrase or resolve contradictory terms.

The original 17 tests and 27 new regression checks cover the seven synthetic personas, fifteen edge cases, UI controller safeguards, and two misreadings found in review: a deposit that is "never fully refundable" described as refundable, and "forty-five days" read as five. The seven persona fixtures now highlight all 27 selected risk-bearing lines (previously 16/27 in the live-prototype challenge). This is a **development regression result**, not accuracy measured on a separate held-out dataset, legal validity, or human usability. The UI-controller tests use a fake DOM, so they don't cover browser layout.

## Evaluation on unseen clauses

The regression tests only show that known cases still work. So I also set pass marks, had 20 new fictional clauses written, committed both, and only then ran the tool on them, once. I've done this three times with different clauses, and fixed the tool after each of the first two.

**It hasn't passed.** All four marks are needed.

| Measure | Pass mark | Round 1, original engine | Round 2, after the first fix | Round 3, after the second fix |
| --- | --- | --- | --- | --- |
| Important clauses detected | At least 8 of 10 | 4 of 10 | 7 of 10 | 6 of 10 |
| Incorrect warnings | At most 1 of 6 | 1 of 6 | 1 of 6 | 1 of 6 |
| Reversed meanings | 0 of 20 | 1 of 20 | 1 of 20 | 1 of 20 |
| Uncertainty handled | At least 3 of 4 | 3 of 4 | 1 of 4 | 0 of 4 |

- **What got better.** Each round uses different clauses, so the fair comparison is on the same set. On the round 3 clauses, the original engine finds 3 of 10 risks and the version tested finds 6.
- **What didn't.** It misses clauses that leave the answer open, such as "subject to fair use". It also told a tenant they must give notice when the clause said the landlord must.
- **What I take from it.** Adding more wording helps, but each new set brings phrasing it hasn't seen. Passing probably needs something that works out who must do what, not a longer list of patterns.

**The latest version hasn't passed either.** On [whole agreements it hadn't seen](evaluation/unseen-agreements/results.md), written in plain wording, the rules explained only 4 of 24 core risks. They gave no wrong warnings and read nothing backwards. The tenant's notice mistake above is fixed.

The clauses were written with AI help, in sessions that hadn't opened the engine. That makes them held-out, not an outside review, and 20 clauses is too few to give an accuracy rate.

Round 1: [criteria](evaluation/criteria.md), [clauses](evaluation/clauses.json), [results](evaluation/results.md). Round 2: [criteria](evaluation/round-2/criteria.md), [clauses](evaluation/round-2/clauses.json), [results](evaluation/round-2/results.md). Round 3: [criteria](evaluation/round-3/criteria.md), [clauses](evaluation/round-3/clauses.json), [results](evaluation/round-3/results.md).

### Trying a local AI model

I also ran the same 60 clauses through five small AI models on my laptop, so no contract text left the device. **None passed.** The best at finding risks, Qwen3 4B, caught all 30, where the rules had found 17 when each round was new. But every model read 3 to 5 clauses backwards, such as saying the tenant pays the deposit back to the landlord, and most didn't notice when a clause leaves something open. [Criteria](evaluation/local-model/criteria.md), [results](evaluation/local-model/results.md).

Then I asked Qwen3 4B only to point to the lines worth reading, and quoted them from the contract instead of showing anything it wrote. On 60 new lines it found all 30 risky ones, where the rules found 7. **It still didn't pass**, because it also pointed to 5 of 18 harmless lines and the marks allow one per agreement. The new lines avoid stock phrases, which makes them harder for the rules. The demo still uses rules only, and the model is in a separate [laptop version](#on-your-own-laptop). [Criteria](evaluation/pointing/criteria.md), [results](evaluation/pointing/results.md).

## What it can't do

**This isn't legal advice.** It looks for common English wording, so it can miss a clause written in an unusual way, and it doesn't know the law where you live. "No recognised risk patterns matched" does not mean the contract is safe. The intended scope is common English rental, gym and consumer subscription terms; other categories are exploratory. It does not read external documents.

**Warranties and vendor contracts are still a gap.** They're part of why I built this, but the first version covers rental, gym and subscription terms. In a quick check with made-up lines, it flagged 1 of 12 typical warranty conditions and 3 of 12 vendor contract lines. It misses wording such as "the warranty is void if repaired by anyone else" and "any change in design will be charged extra".

For anything big, ask someone qualified.

## Run it

Open `index.html`. For the tests, with Node 20.3 or later:

```bash
node --test
```

Each clause is one entry in `engine.js`, with its pattern, its meaning, its question and the topic used when the line is unclear. Less standard wordings for the same clause sit in `ALSO`, just below. The example agreement is made up.

## On your own laptop

The laptop version asks Qwen3 4B, running in [Ollama](https://ollama.com), which lines are worth reading closely. It makes those lines bigger and shows only the contract's own words, because the model sometimes explains clauses backwards.

1. Install Node 20.3 or later and Ollama, then run `ollama pull qwen3:4b`.
2. On Windows, open `local/Start Small Print.cmd`. Anywhere else, run `node local/server.js`.

- **It's slow.** Allow about 14 seconds a line on a laptop without a graphics card. Lines appear as they're read, and you can stop at any time.
- **It hasn't passed my tests.** It rarely misses a risky line, but it also picks out some harmless ones. On [rental, membership and subscription agreements it hadn't seen](evaluation/unseen-agreements/results.md) it picked out all 24 risky clauses and 7 of 24 harmless ones, where my limit was 4. On [an earlier set of 20](evaluation/test-pack/results.md) it picked out 21 of 23 risky checks and 5 of 17 harmless ones. I accepted that here, because an extra line to read costs less than a missed one.
- **It reads each part on its own,** so it can't notice when two clauses conflict.
- **Nothing is saved or uploaded.** The page only answers to your own computer.

## What I'd add next

- A way to read who must do what, tested on a fresh set written by someone else
- Warranty and vendor contract wording: what voids the cover, what's excluded, and what you must do to claim
- Comparing a renewal with last year's contract
- Reading PDFs
