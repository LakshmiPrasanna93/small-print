# Third evaluation: results

Run once on 24 December 2026 against `engine.js` at commit `843a650`, the version live in the demo. The [criteria](criteria.md) and [clauses](clauses.json) were committed first, in [`a3e88f9`](https://github.com/LakshmiPrasanna93/small-print/commit/a3e88f945f73a67a2a6a43cb9aa241bee3bf7a3c).

**Small Print did not pass.** It met one of the four pass marks.

| Measure | Pass mark | Original engine, same clauses | Current engine | |
| --- | --- | --- | --- | --- |
| Important clauses detected | At least 8 of 10 | 3 of 10 | 6 of 10 | Fail |
| Incorrect warnings | At most 1 of 6 | 1 of 6 | 1 of 6 | Pass, at the limit |
| Reversed meanings | 0 of 20 | 1 of 20 | 1 of 20 | Fail |
| Uncertainty handled | At least 3 of 4 | 0 of 4 | 0 of 4 | Fail |

The original engine (`13eaa15`) was run on this set for comparison. It isn't part of the criteria.

## Clause by clause

| Clause | What it says | What the tool did | Verdict |
| --- | --- | --- | --- |
| R1 | Extended for another quarter unless the key is back | Renews by itself | Detected |
| R2 | Can't leave before 31 August next year | No flag | Missed |
| R3 | Rent rises by at least 8% a year | The price can go up | Detected |
| R4 | 80% of what's left if cancelled before the 24th payment | No flag | Missed |
| R5 | £1 week becomes £64 a month | Recurring charge after a trial | Detected |
| R6 | $350 kept from every deposit | Deposit: they may take from it | Detected |
| R7 | £25 and interest on a failed payment | Late payment | Detected |
| R8 | Customer pays for call-outs, parts and labour | No flag | Missed |
| R9 | Features removed without telling you | They can act without asking you | Detected |
| R10 | Holding fee kept if the tenancy falls through | No flag | Missed |
| S1 | Leave within 30 days and get everything back | No flag | Correct |
| S2 | Ends by itself | No flag | Correct |
| S3 | Landlord must give 48 hours' notice before entering | "How far ahead you must say you're leaving" | Incorrect warning and reversed meaning |
| S4 | Freeze for free when ill | No flag | Correct |
| S5 | Pool rules | No flag | Correct |
| S6 | Bicycles and the street door | No flag | Correct |
| U1 | "Fair use", with no limit given | No flag | Missed |
| U2 | Who pays for a blocked drain depends on the cause | No flag | Missed |
| U3 | Second-year fee is in another document | No flag | Missed |
| U4 | Subletting needs consent, with no grounds given | No flag | Missed |

**One judgement call.** S3 counts as a reversal because it presents a duty on the landlord as a duty on the tenant.

## What this shows

- **The detection gain holds up.** The current engine found twice as many risks as the original on clauses neither had seen.
- **Uncertain clauses are beyond it.** It recognises particular phrases for "it depends", and none of these four used them.
- **More wording is unlikely to be enough.** Two rounds of fixes still left it short on each new set, because it matches words and doesn't work out who must do what.

The engine has changed since this run: it now also quotes the exception or condition in a line. These results describe the version before that change.
