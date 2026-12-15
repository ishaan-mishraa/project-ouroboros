# Ouroboros

A daily record of what governments say and do, checked for places where it conflicts.

Ouroboros reads news feeds from different sides, turns each article into short claims ("Russia says it is open to peace"), and looks for earlier claims that cannot both hold. Conflicts are drawn on a snake biting its own tail: each actor is a stretch of its body, disputes cross the ring, and self-contradictions loop back to where they started.

| Conflict | Meaning |
| --- | --- |
| Reversal | An actor contradicts its own earlier position |
| Say–do gap | An actor's actions contradict its words |
| Dispute | Two actors make claims that cannot both hold |

## How it works

```mermaid
flowchart LR
    A[15 RSS feeds] --> B[Extract claims<br/>Gemini, structured output]
    B --> C[Embed<br/>768 dimensions]
    C --> D[(Supabase<br/>Postgres + pgvector)]
    D --> E[Closest earlier claims<br/>on the same topic]
    E --> F[Judge each pair<br/>Gemini]
    F --> D
    D --> G[Next.js on Vercel]
```

Vector search alone finds claims about the same thing, not claims that disagree. "We will attack" and "we will not attack" sit close together. So search only proposes pairs, and a second model call decides. A pair needs at least one statement: two actions are two events, not a contradiction. An actor is compared with itself only across two days or more, because closer claims are usually two outlets covering one event.

Safeguards:

- A quote is kept only if those exact words appear in quotation marks in the source.
- The conflict type is set by code from who spoke and whether it was a statement or an action. The model only answers whether the two collide.
- A conflict is published only when two separate readings agree. The second one is told to look for a way both claims can be true.
- Verdicts below 0.7 confidence are stored as "no conflict" and not shown.
- Every judged pair is stored, so no pair is paid for twice.
- `npm run eval` scores the judge on 20 hand-labelled pairs, most of the negatives chosen to be confusing.

## Built for free plans

| Limit | What the app does |
| --- | --- |
| Vercel Hobby runs a cron job once a day | One run reads up to 80 new articles, taking turns between feeds |
| Gemini free quota is small | Work is batched: about 8 to 12 generation calls per run |
| Supabase free plan has 500 MB | `halfvec` embeddings (about 3 KB per claim), no vector index, and year-old claims without a conflict are deleted |
| Supabase pauses idle projects | The daily run keeps the project active |
| Anyone can use the check form | 5 checks a day per visitor and 100 in total, counted in Postgres. Nothing typed is stored, and the counter table cannot pass 101 rows a day |

There is no vector index on purpose. At a few thousand claims an exact scan inside one topic is fast and never misses a neighbour.

## Run it

```bash
npm install
npm run dev
```

Without keys the app shows `data/sample.json`: real headlines from 14–15 December 2026, labelled by hand.

For live data, create a Supabase project, run the files in `supabase/migrations` in order, copy `.env.example` to `.env.local`, fill it in, then start a run:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/collect
```

| Command | Does |
| --- | --- |
| `npm test` | Unit tests, plus the real migration in an in-memory Postgres |
| `npm run eval` | Scores the judge on labelled pairs (needs a Gemini key) |
| `npx tsx scripts/feeds.ts` | Shows what each feed returns now |

## Security

The browser never talks to the database. The public key can read claims and conflicts, enforced by row level security and column grants, and nothing else. Writes need the server's secret key. `/api/collect` needs `CRON_SECRET`. Statements typed into the check form are not stored.

## Limits

It reads headlines and summaries, not full articles. Claims are what an outlet reported, and both the outlet and the model can be wrong. A conflict does not say who is right.

Built by [Ishaan Mishra](https://ishaanm.dev).
