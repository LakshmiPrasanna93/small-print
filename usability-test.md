# Usability test: plain contract or Small Print?

**Status: not run yet.** The results table is empty on purpose and will only hold what real people did.

## Question

Do people find the clauses that could cost them money faster in Small Print than in the same contract as plain text, without misunderstanding them?

## Setup

- **People:** 6 to 8 who have signed a rental, gym or subscription contract. None should have seen Small Print before.
- **Two contracts:** the rental example built into the tool (A) and the gym contract below (B). Both are made up, with 12 numbered lines.
- **Two versions:** plain text at one size, and Small Print.
- **Each person does both**, with a different contract each time. Rotate the four orders so neither practice nor an easier contract favours one version:

| Order | First | Second |
| --- | --- | --- |
| 1 | A, plain | B, Small Print |
| 2 | A, Small Print | B, plain |
| 3 | B, plain | A, Small Print |
| 4 | B, Small Print | A, plain |

## Task

Say: "You're about to sign this. Point out every line you'd want to question first, and tell me when you're done." Start the timer when they see the contract. Stop at five minutes.

Then ask them to explain three of the lines in the answer key in their own words: automatic renewal, the price increase, and notice.

## What to record

| Measure | How |
| --- | --- |
| Costly clauses found | Out of the 6 in the answer key |
| Time to the third costly clause | Seconds, or "not reached" |
| Meaning correct | Out of 3 explanations |
| Other lines picked | Count of lines outside the answer key |

**Answer key**

| Clause | Line in A | Line in B |
| --- | --- | --- |
| Lock-in | 5 | 4 |
| Automatic renewal | 6 | 6 |
| Price increase | 7 | 7 |
| Notice | 8 | 8 |
| Interest on late payment | 4 | 3 |
| Not liable for loss | 12 | 12 |

## What would count as success

Decided before the test: most people reach the third costly clause sooner with Small Print, **and** the total for correct meaning is no lower than with plain text. If people are faster but understand less, the design has failed.

With 6 to 8 people this shows a direction and surfaces problems. It isn't statistical proof.

## Results

| Person | Order | Version | Clauses found (of 6) | Seconds to third clause | Meaning correct (of 3) | Other lines picked |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

## Contract B

```text
GYM MEMBERSHIP AGREEMENT (made-up example)
1. The gym is open from 6 am to 10 pm on weekdays and from 8 am to 6 pm at weekends.
2. The member shall pay a monthly fee of Rs. 2,500 on or before the first of each month.
3. Any delay in payment of the fee shall attract interest at 18% per annum.
4. There shall be a lock-in period of six months from the date of joining.
5. The member shall pay a security deposit of Rs. 2,000 for the locker and key.
6. This membership is for twelve months and shall automatically renew for a further twelve months unless ended by either party.
7. The monthly fee shall increase by 10% on each renewal.
8. After the lock-in period, either party may end this membership by giving one month's written notice.
9. The member shall wear clean indoor shoes and carry a towel on the gym floor.
10. The joining fee of Rs. 1,000 is non-refundable.
11. The gym may change the class timetable without prior notice.
12. The gym shall not be liable for loss or damage to the member's belongings.
```
