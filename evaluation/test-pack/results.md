# Test pack: results

Run on 2 January 2027. The [criteria](criteria.md) were committed in `874cb15`, before the laptop version was run.

**Neither version passed.** The laptop version met two of its three marks. The rules explained fewer than half of the core risks.

## Laptop version

| Checks pointed to | Core | Pass mark | | Extended, reported only |
| --- | --- | --- | --- | --- |
| Risky | 21 of 23 | At least 19 | Met | 19 of 20 |
| Uncertain | 7 of 8 | At least 6 | Met | 4 of 4 |
| No risk | 5 of 17 | At most 2 | **Missed** | 1 of 8 |

It picked out 93 of 212 parts. Of those, 36 aren't labelled in the pack, and 11 of the 36 are only titles or headings, which can't be worth reading closely. Every part got a readable answer.

**Missed:**

- Pausing a gym membership doesn't extend the expiry date (the same clause in two agreements).
- Electricity above an allowance that's set out in another document.
- A freelance designer hands over all rights even if the invoice isn't paid.

**Pointed to for no reason (labelled checks only):**

- The deposit comes back within ten days, and the owner needs consent to inspect (the same two clauses in two leases).
- The gym membership ends unless you sign again.
- The freelance designer keeps their own templates.

**A likely cause for the designer's contract:** the prompt assumes the reader is the customer, tenant or member. In that contract the reader is the supplier, and the model got two of four checks wrong, both about who owns the work.

## Rules (the public demo)

| | Core | Extended |
| --- | --- | --- |
| Risks explained correctly | 11 of 23 | 2 of 20 |
| Uncertain clauses recognised | 0 of 8 | 0 of 4 |
| No-risk clauses given a wrong warning | 3 of 17 | 0 of 8 |
| Reversed meanings | 3 | 0 |

**Reversed meanings:**

- The owner must give a month's notice. The demo says it's how far ahead *you* must say you're leaving, and its date calculator offers that as your deadline.
- The gym membership ends unless the member signs again. The demo says you're signed up again if you do nothing, next to a second note calling it unclear.
- The residence pays for washing machine repairs. The demo says something going wrong may be your problem.

## The same yardstick for both

Counting only whether a check was highlighted at all, whatever was said about it:

| Core checks highlighted | Laptop version | Rules |
| --- | --- | --- |
| Risky, of 23 | 21 | 12 |
| Uncertain, of 8 | 7 | 0 |
| No risk, of 17 (lower is better) | 5 | 8 |

## Limits

- The rules' explanations were judged with AI help, and nobody independent has checked them.
- Some clauses appear in two agreements on purpose, so there are fewer distinct clauses than checks.
- Only the plain text files were tested, not the PDFs.
- The run stopped after 13 agreements when the laptop was nearly out of battery, and was resumed. Finished agreements weren't run again.

## Rerun after the fixes

Run on 2 January 2027, on commit `972424d`. **The fixes were made using this pack, so this only shows that the known cases changed.** The fair check is on [unseen agreements](../unseen-agreements/results.md).

| Laptop version | First run | Rerun |
| --- | --- | --- |
| Core risky | 21 of 23 | 21 of 23 |
| Core uncertain | 7 of 8 | 7 of 8 |
| Core no risk (limit 2) | 5 of 17 | 5 of 17 |
| Extended risky | 19 of 20 | 20 of 20 |
| Extended uncertain | 4 of 4 | 4 of 4 |
| Extended no risk | 1 of 8 | 1 of 8 |
| Parts picked out | 93 of 212 | 86 of 212 |

It still doesn't pass. Nine titles and headings it used to pick are now skipped, and choosing "freelancer" fixed the missed risk in the designer's contract. The core scores didn't change.

| Rules, core | First run | Rerun |
| --- | --- | --- |
| Risks explained correctly | 11 of 23 | 11 of 23 |
| Uncertain clauses recognised | 0 of 8 | 0 of 8 |
| No-risk clauses given a wrong warning | 3 of 17 | 0 of 17 |
| Reversed meanings | 3 | 0 |

The three reversed meanings are fixed. The rules still miss more than half of the risks.
