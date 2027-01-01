# Pointing test: results

Run once on 1 January 2027 with Qwen3 4B on a laptop with no graphics card. The [criteria](criteria.md) and prompt were committed first, in `744c360`, and the [clauses](clauses.json) after them but before the run, in `325f36f`.

**It did not pass.** Reading line by line, the model met the marks on one of the three agreements that count. It missed the other two by one harmless line each.

## Scores

Line by line decides the result. The pass marks are at least 8 of 10 risky, at least 3 of 4 open, and at most 1 of 6 harmless.

| Agreement | Measure | Model, line by line | Model, whole agreement | Rules engine |
| --- | --- | --- | --- | --- |
| Rental | Risky / open / harmless | 10 / 3 / 1, **meets** | 10 / 4 / 6 | 4 / 0 / 1 |
| Gym | Risky / open / harmless | 10 / 3 / 2, misses | 9 / 1 / 3 | 1 / 0 / 1 |
| Subscription | Risky / open / harmless | 10 / 4 / 2, misses | 10 / 1 / 0 | 2 / 1 / 0 |
| **Total that counts** | of 30 / 12 / 18 | **30 / 10 / 5** | 29 / 6 / 9 | 7 / 1 / 2 |
| Warranty, reported only | Risky / open / harmless | 10 / 2 / 2 | 10 / 4 / 6 | 2 / 0 / 0 |
| Middle time | | 13.5 s a line | 37.5 s an agreement | instant |

Every answer could be read.

## What it got wrong, line by line

**Harmless lines it pointed to.** All seven protect the signer, and none is an ordinary house rule:

- Rental 15: pass the lease on, free of charge
- Gym 5: full refund in the first 21 days
- Gym 14: leave free of charge when you move away
- Subscription 13: a free day for each hour the service is down
- Subscription 19: 90 days to download files after closing the account
- Warranty 5: an engineer within 48 hours, or hire your own and be repaid
- Warranty 12: the cover passes to a buyer, or is refunded

**Open lines it missed.** All four are vague without saying so: "a proper standard" (rental 14), "the right plan" (gym 4), "another suitable solution" (warranty 8) and "promptly" (warranty 14).

## What this shows

- **It misses very little.** It pointed to all 40 risky lines, warranty included. The rules found 9 of 40.
- **Its mistakes are the cheaper kind.** An extra line to read costs a few seconds. A missed one can cost money. The pass mark still says no, and it was set in advance, so this isn't a pass.
- **Hiding its words was the right call.** Its private notes still misread clauses. One said that free days added for an outage "could potentially cost the customer money". A reader would have seen only the quoted line.
- **Asking about the whole agreement at once doesn't work.** It pointed to every line of two agreements, which is no help to a reader.
- **Line by line is slow.** At 13.5 seconds a line, a 20-line agreement takes about four and a half minutes on this laptop.
- **The rules did worse here than in any earlier round.** The writer was asked to avoid stock phrases, which is what the rules look for. That makes this set harder for them than a typical contract might be.

## Limits

- One run, one model and one prompt. Any change made because of these results needs a new set.
- The clauses and labels were written with AI help, and nobody independent has checked them.
- Eighty made-up lines are too few to give an accuracy rate for real contracts.
