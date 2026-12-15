# Ouroboros

**Finds where governments contradict each other, and themselves.**

[ouroboros.ishaanm.dev](https://ouroboros.ishaanm.dev)

[![The Ouroboros home page: a snake biting its tail, with lines joining countries whose claims conflict](docs/screenshot.png)](https://ouroboros.ishaanm.dev)

Every morning Ouroboros reads 15 news feeds from different sides, turns each article into short claims ("There is only one aggressor in the war in Ukraine"), and looks for claims that cannot both be true.

Each conflict is a line inside a snake eating its own tail. A country is a stretch of the body, and the more it has said lately, the longer its stretch.

| Conflict | Meaning |
| --- | --- |
| Dispute | Two actors make claims that cannot both be true |
| Reversal | An actor contradicts its own earlier position |
| Say–do gap | An actor's actions contradict its words |

## What you can do

- **Explore the ring.** Choose a line to read both sides, with a link to each source.
- **Filter conflicts** by type or topic, or step through them one by one.
- **Open a country** to see everything on record for it, grouped by topic.
- **Check a statement.** Paste something an official said and see what it clashes with.

## How it works

```mermaid
flowchart LR
    A[15 news feeds] --> B[Extract claims]
    B --> C[(Postgres<br/>+ pgvector)]
    C --> D[Find close claims<br/>on the same topic]
    D --> E[Judge:<br/>do they conflict?]
    E -->|yes| F[Second reading:<br/>can both be true?]
    F -->|still a conflict| G[Publish]
```

Vector search finds claims about the same thing, not claims that disagree. "We will attack" and "we will not attack" sit almost on top of each other. So search only proposes pairs, and a language model decides.

Each step keeps the model in check:

- **Claims keep their limits.** Details such as "plans to" or "in the first part of the swap" stay in, and an outlet's loaded words are not put in a speaker's mouth.
- **Quotes are verified.** A quote is kept only if those exact words appear in quotation marks in the source.
- **The closest pairs are judged first**, and at least one side must be something an actor said.
- **An actor is compared with itself only across two days or more**, so two outlets covering one event are not mistaken for a change of position.
- **Every conflict gets a second reading**, told to look for a way both claims can be true. It is published only if both readings agree.
- **Code decides the type of conflict**, from who spoke and whether it was a statement or an action. The model only answers whether two claims collide.
- **Nothing is judged twice.** Every verdict is stored, including "no conflict".

## Built for free plans

| Limit | What the app does |
| --- | --- |
| Vercel Hobby runs a cron job once a day | One run reads up to 80 new articles, taking turns between feeds |
| Gemini's free quota is small | Work is sent in batches, usually 8 to 12 generation calls a run, with a backup model for busy periods |
| Supabase's free plan holds 500 MB | Half-precision embeddings, no vector index, and claims over a year old are deleted unless they are part of a conflict |
| Anyone can use the check form | 5 checks a day per visitor and 100 in total. Nothing typed is stored |

There is no vector index on purpose. With a few thousand claims, an exact scan inside one topic is fast and never misses a match.

## Stack

| Part | Tools |
| --- | --- |
| App | Next.js 16, React 19, TypeScript, plain CSS, custom SVG |
| Data | Supabase (Postgres, pgvector, row level security) |
| AI | Gemini API with structured output, Gemini embeddings |
| Hosting | Vercel, with a daily cron job |
| Tests | Vitest, with the real migrations running in an in-memory Postgres |

## Run it

```bash
npm install
npm run dev
```

No keys are needed. Without them the app shows sample data: real headlines from 14–15 December 2026, labelled by hand.

For live data:

1. Create a Supabase project and run the files in `supabase/migrations` in order.
2. Copy `.env.example` to `.env.local` and fill it in.
3. Start the app, then start a run:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/collect
```

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Address of the database |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Reading claims and conflicts |
| `SUPABASE_SECRET_KEY` | Writing. Server only |
| `GEMINI_API_KEY` | Extracting, embedding and judging claims. Server only |
| `CRON_SECRET` | Starting a run. Server only |
| `GEMINI_MODEL` | Optional. A different Gemini model |

| Command | Does |
| --- | --- |
| `npm test` | Runs all tests. No keys needed |
| `npm run eval` | Scores the judge on 20 labelled pairs. Needs a Gemini key |
| `npx tsx scripts/feeds.ts` | Shows what each feed returns right now |

## Where things are

| Path | Holds |
| --- | --- |
| `lib/collect.ts` | The daily run, from feeds to published conflicts |
| `lib/gemini.ts` | Prompts, output schemas and the quote check |
| `lib/confirm.ts` | The second reading |
| `lib/ring.ts` | Geometry of the snake |
| `supabase/migrations` | Tables, access rules and the query that picks pairs |

## Security

- The browser never talks to the database.
- The public key can read claims, conflicts and run totals, and nothing else. Row level security and column grants enforce it, and tests cover it.
- Writing needs a secret key that stays on the server.
- A run starts only with `CRON_SECRET`.

## Limits

- It reads headlines and summaries, not full articles.
- A claim is what an outlet reported. The outlet can be wrong, and so can the model.
- A conflict does not say who is right.
- The feeds are in English, so some countries are heard mostly through others.

Built by [Ishaan Mishra](https://ishaanm.dev).
