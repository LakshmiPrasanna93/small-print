# Browser model: results

Run on 2 January 2027, on commit `570fe21`. **It failed, so the hosted page keeps the wording rules alone,** as the [criteria](criteria.md) say. The browser code has been removed. It's still in that commit.

- **It crashed.** About 90 seconds into the first agreement, the browser lost the graphics chip, and Windows logged a graphics error. None of the eight agreements finished, so there are no scores. It wasn't tried again, to avoid disturbing other programs.
- **It was heavy.** Free memory fell to 0.6 GB of 20 GB in an earlier check, and a part took about 30 seconds, against about 20 through Ollama on the same laptop.
- **Its accuracy is unknown.** In a four-line check it passed over "Lost blankets are charged at $90 each", which the same model picked out through Ollama. But in another quick check, Ollama passed over "Lost books are charged at $40 each". A few lines can't show which is better.

## Limits

This was one laptop with Intel graphics built in and a graphics driver from 2022. A newer driver might behave differently. A computer with a separate graphics card may run it well. That hasn't been tested, and visitors would mostly have ordinary computers.
