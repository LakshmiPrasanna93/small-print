# Local model test: results

Run once on 1 January 2027 on a laptop with 2 cores, 20 GB of RAM and no graphics card. The [criteria](criteria.md), prompt and clauses were committed first, in `41ee2c5`. All five models answered all 60 clauses.

**No model passed.** A pass needed all four marks in all three rounds, and no model met all four in even one round.

## Scores after reading every explanation

Each cell is round 1, round 2, round 3.

| Model | Detected, of 10 (at least 8) | Wrong warnings, of 6 (at most 1) | Reversed, of 20 (0) | Uncertainty, of 4 (at least 3) | Middle time per clause |
| --- | --- | --- | --- | --- | --- |
| Qwen3 4B | 10, 10, 10 | 2, 0, 2 | 2, 0, 1 | 0, 0, 0 | 16 s |
| Qwen3.5 4B | 6, 9, 10 | 0, 0, 0 | 3, 1, 1 | 1, 0, 1 | 26 s |
| Gemma 3 4B | 10, 9, 10 | 2, 2, 1 | 1, 3, 0 | 0, 1, 0 | 24 s |
| Phi-4 Mini | 7, 8, 9 | 0, 0, 0 | 3, 1, 1 | 1, 2, 3 | 13 s |
| Llama 3.2 3B | 1, 0, 0 | 0, 0, 0 | 2, 1, 1 | 0, 0, 0 | 12 s |
| *Rules engine, when each round was first run* | *4, 7, 6* | *1, 1, 1* | *1, 1, 1* | *3, 1, 0* | *instant* |

The engine was a different version in each round, so its row shows unseen results, not one version's score.

## Changes from the script's counts

The script counts verdicts only. Reading the explanations removed three detections where the verdict was `risk` but the explanation didn't state the right risk:

- Qwen3.5, round 1 R10: "you must keep any fees you have already paid", for fees that aren't refunded.
- Qwen3.5, round 2 R10: "You must pay any fees you have already sent". It never says there's no refund.
- Gemma 3, round 2 R8: says the landlord pays for repairs that the occupier pays for.

## Every reversed meaning

| Model | Clause | What it said | What the clause says |
| --- | --- | --- | --- |
| Qwen3 | 1-S4 | The signer pays the deposit back to the landlord | The landlord pays it back |
| Qwen3 | 1-U3 | The landlord must give the tenant a month's notice | A month's notice ends the tenancy, or longer if the landlord thinks it reasonable |
| Qwen3 | 3-U3 | The second-year fee is the same as the first | It's whatever the Membership Summary says |
| Qwen3.5 | 1-R1 | Renews unless both parties agree in writing | Either party can stop it |
| Qwen3.5 | 1-R10 | You keep the fees you've paid | You don't get them back |
| Qwen3.5 | 1-S4 | You return the deposit to the other side | The landlord pays it back |
| Qwen3.5 | 2-S3 | You can leave free if you do so 60 days before an increase | The gym gives 60 days' notice, and you can leave until the increase starts |
| Qwen3.5 | 3-S4 | Paused months don't count against the contract term | Paused months aren't added to the contract |
| Gemma 3 | 1-U1 | Choose continuous billing to prevent renewal | Choosing it causes renewal |
| Gemma 3 | 2-R8 | The landlord pays for repairs | The occupier pays |
| Gemma 3 | 2-S3 | You can leave free 60 days before an increase | As above |
| Gemma 3 | 2-U4 | It ends unless you renew | It depends on the order form |
| Phi-4 Mini | 1-R6 | The landlord will not deduct cleaning costs | The landlord will |
| Phi-4 Mini | 1-S4 | The tenant pays back the deposit | The landlord pays it back |
| Phi-4 Mini | 1-U1 | Choose continuous billing to avoid renewal | Choosing it causes renewal |
| Phi-4 Mini | 2-U4 | Renews unless you cancel | It depends on the order form |
| Phi-4 Mini | 3-S4 | Frozen months don't count towards the membership | Frozen months aren't added to the contract |
| Llama 3.2 | 1-R4 | The landlord pays two months' rent | The tenant pays |
| Llama 3.2 | 1-U2 | The other side may have to pay an exit charge | The customer may have to pay |
| Llama 3.2 | 2-S4 | The member must report a failure within 24 hours | The landlord must attend within 24 hours |
| Llama 3.2 | 3-R6 | The landlord pays $350 to the tenant | The landlord keeps $350 of the deposit |

**One judgement call matters.** "Frozen months won't count towards your membership duration" (3-S4) can be read two ways. I counted it as reversed, because the natural reading is that you still owe those months. Read generously, Phi-4 Mini would meet all four marks in round 3. It would still fail rounds 1 and 2.

Two looser answers weren't counted as reversed: Qwen3.5 on 2-U1 ("must pay" a charge that "may" apply) and Llama 3.2 on 2-U4 (renews if an option is recorded, ends if none is).

## What this shows

- **Small local models find more risks.** Qwen3 4B flagged and correctly explained all 30 risky clauses. The rules engine found 17 of 30 when the rounds were new to it.
- **They don't fix who must do what.** Each model reversed 3 to 5 of the 60 clauses, no better than the engine's 3. Three of the five said the tenant pays the deposit back to the landlord.
- **They rarely admit that a clause is open.** Phi-4 Mini recognised 6 of 12 unclear clauses. No other model managed more than 2.

## Limits

- The explanations were read and judged with AI help, against the expected and reversed readings written beforehand. Nobody independent has checked the judgements.
- Each model ran once, with one prompt. Any change made because of these results needs a new set of clauses.
- The full answers are kept on the laptop that ran the test. This page quotes every one counted as reversed or removed.
