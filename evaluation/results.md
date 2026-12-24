# Evaluation on unseen clauses: results

Run once on 24 December 2026 against `engine.js` at commit `13eaa15`. The [criteria](criteria.md) and [clauses](clauses.json) were committed before the run, in [`1e1f2fa`](https://github.com/LakshmiPrasanna93/small-print/commit/1e1f2fab907dd863655568f1d5ec668613988dc1), and neither has changed since.

**Small Print did not pass.** It met two of the four pass marks, and all four were required.

| Measure | Pass mark | Result | |
| --- | --- | --- | --- |
| Important clauses detected | At least 8 of 10 | 4 of 10 | Fail |
| Incorrect warnings | At most 1 of 6 | 1 of 6 | Pass, at the limit |
| Reversed meanings | 0 of 20 | 1 of 20 | Fail |
| Uncertainty handled | At least 3 of 4 | 3 of 4 | Pass, on a judgement call (U3) |

## Clause by clause

| Clause | What it says | What the tool did | Verdict |
| --- | --- | --- | --- |
| R1 | Rolls over for eleven months | Renews by itself | Detected |
| R2 | Nine months of dues owed even if you stop | No flag | Missed |
| R3 | Rent can rise up to 8% a year | The price can go up | Detected |
| R4 | Leaving early costs two months' rent | No flag | Missed |
| R5 | Free for 14 days, then billed monthly | No flag | Missed |
| R6 | Repainting and cleaning taken from the deposit | Deposit: they may take from it | Detected |
| R7 | 3% extra for each week a payment is late | No flag | Missed |
| R8 | Tenant pays to mend boiler, lift and appliances | No flag | Missed |
| R9 | Gym can change timetable and facilities without telling you | No flag | Missed |
| R10 | Fees not returned mid-cycle | Money you won't get back | Detected |
| S1 | Leaving is free | No flag | Correct |
| S2 | Rent is fixed | No flag | Correct |
| S3 | Membership ends by itself | No flag | Correct |
| S4 | Deposit paid back in full | "Money they hold, and may take from" | Incorrect warning and reversed meaning |
| S5 | Water the plants, return the keys | No flag | Correct |
| S6 | Lockers and towels | No flag | Correct |
| U1 | Renews only if a setting is on | Unclear: automatic renewal | Handled |
| U2 | Exit charge "may apply", details elsewhere | No flag | Missed |
| U3 | One month's notice, or longer if the landlord says so | Notice period; "the exact duration is unclear", no date calculated | Handled |
| U4 | Rent increase doesn't apply to some tenants | Unclear: a price increase | Handled |

No risk clause was flagged only as unclear, and no no-risk clause got an "unclear" flag.

**Two judgement calls.** S4 counts as a reversal because "may take from" contradicts "paid back in full". U3 counts as handled because the page says the duration is unclear, but that came from the calculator not matching the sentence, not from it recognising the landlord's option to extend. If U3 were scored as a miss, the uncertainty measure would fail too.

## What this shows

- **Missing things is the main weakness.** The tool finds a clause when it uses the expected words, such as "rent… revise" or "deposit". It misses the same idea in other words: "bear the expense of servicing and mending" instead of "repairs", or "vacate before the end" instead of "early termination".
- **Good news about deposits reads as bad news.** The softer deposit wording depends on the phrase "fully refundable", so "paid back in full" still gets the warning.
- **Silence on the no-risk clauses is weak evidence.** The tool stayed quiet on most of the set, so few incorrect warnings partly reflects how little it flagged.
- **One message misleads.** Seven of the 20 clauses, including four of the missed risks, got "The pasted text may not be an English contract or may be incomplete." This wasn't one of the four measures, and it may matter less in a full contract than in a single clause.

## What happens next

These results are from before any fix. The engine was then changed in response, so these clauses are now regression tests. The fix was checked on [a second unseen set](round-2/results.md).

To see this raw output, check out `1e1f2fa` and run the engine on `clauses.json`. `node evaluation/run.js` shows what the current engine says.
