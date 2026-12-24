# Second evaluation: results

Run once on 24 December 2026 against the fixed `engine.js` at commit [`1dae522`](https://github.com/LakshmiPrasanna93/small-print/commit/1dae522be151e69c6a13e69053e3bd8f9eb68cf3). The [criteria](criteria.md) and [clauses](clauses.json) were committed first, in [`3844e22`](https://github.com/LakshmiPrasanna93/small-print/commit/3844e2206100f050ab8413659136117e90e1edd0).

**Small Print did not pass.** The fix more than doubled how many risks it finds on new wording, but it met one of the four pass marks.

| Measure | Pass mark | Before the fix, same clauses | After the fix | |
| --- | --- | --- | --- | --- |
| Important clauses detected | At least 8 of 10 | 3 of 10 | 7 of 10 | Fail |
| Incorrect warnings | At most 1 of 6 | 1 of 6 | 1 of 6 | Pass, at the limit |
| Reversed meanings | 0 of 20 | 1 of 20 | 1 of 20 | Fail |
| Uncertainty handled | At least 3 of 4 | 0 of 4 | 1 of 4 | Fail |

The "before" column is the original engine (`13eaa15`) run on this set afterwards for comparison. It wasn't part of the criteria.

## What it got wrong

| Clause | What it says | What the tool did | Verdict |
| --- | --- | --- | --- |
| R1 | Rolls into another twelve months unless you write 45 days before | Found the notice period, not the renewal | Missed |
| R4 | Two months' rent for leaving early | No flag. A bug in the fix: "the keys are returned" was taken to mean money is returned | Missed |
| R5 | Free for 14 days, charged monthly from day 15 | No flag | Missed |
| S2 | Deposit back in full, less the cost of real damage | "Money they hold, and may take from" | Incorrect warning. It's true of the clause, but the clause is there to protect the tenant |
| U2 | "Reasonable notice", with no length given | No flag | Missed |
| U3 | The manager decides refunds case by case | "There may be money to repay" | Reversed: money you might get back is shown as money you might owe. Also not handled as uncertain |
| U4 | Renewal depends on the order form | No flag | Missed |

R2, R3 and R6 to R10 were detected. S1, S4, S5 and S6 raised no flag. S3 raised only an "unclear" flag, which isn't a warning under the criteria. U1 was handled: it pointed to the other document and said the line leaves open when the charge applies. R6 also got a second flag, "Once paid, it's gone", that overstates the clause.

## What this shows

- **The gain in detection is real but partial.** These clauses weren't used to write the fix.
- **The first round's uncertainty pass didn't hold up.** 3 of 4 became 1 of 4. The tool notices phrases such as "may apply", but not a clause that simply leaves the answer to someone else.
- **Adding wording has limits.** Each new set brings phrasing the patterns haven't seen.

The mistakes above were fixed after this run, so this set now counts as regression cases too. The current engine hasn't been evaluated on unseen clauses. That needs a third set, ideally written by someone else.
