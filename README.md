# Ouroboros

**Finds where governments contradict each other, and themselves.**

[ouroboros.ishaanm.dev](https://ouroboros.ishaanm.dev)

[![The Ouroboros home page: a snake biting its tail, with lines joining countries whose claims conflict](docs/screenshot.png)](https://ouroboros.ishaanm.dev)

Every morning Ouroboros goes through the headlines of 18 news and government sources from different sides, turns the relevant ones into short claims ("There is only one aggressor in the war in Ukraine"), and looks for claims that cannot both be true. Each conflict is a line inside a snake eating its own tail.

| Conflict | Meaning |
| --- | --- |
| Dispute | Two actors make claims that cannot both be true |
| Reversal | An actor contradicts its own earlier position |
| Say–do gap | An actor's actions contradict its words |

Choose a line to read both sides with their sources, open a country to see its full record, or paste in a statement to see what it clashes with. You can also search the record, put two countries side by side, guess who said what in a short quiz, follow new conflicts by RSS, and compare two documents, such as a tender and its contract, and see where they disagree, with page numbers.

## How it works

```mermaid
flowchart LR
    A[18 news and<br/>government sources] --> B[Extract claims]
    H[A year of official<br/>statements] --> B
    B --> C[(Postgres<br/>+ pgvector)]
    C --> D[Find close claims<br/>on the same topic]
    D --> E[Judge:<br/>do they conflict?]
    E -->|yes| F[Second reading:<br/>can both be true?]
    F -->|still a conflict| G[Publish]
```

Vector search finds claims about the same thing, not claims that disagree. "We will attack" and "we will not attack" sit almost on top of each other. So search only proposes pairs, and a language model decides.

- **Every conflict is read twice.** The second reading looks for a way both claims can be true. A conflict is published only if both readings agree.
- **Quotes are verified.** A quote is kept only if those exact words appear in quotation marks in the source.
- **Reversals need time.** An actor is compared with itself only across two days or more, so two outlets covering one event do not look like a change of position.
- **It has a memory.** Each run also reads further back through official statements from London, Washington and Moscow, up to a year.
- **One argument, one line.** Repeated clashes between the same two actors on the same topic are told as one story.
- **Code decides the type of conflict**, from who spoke and whether it was a statement or an action. The model only answers whether two claims collide.

It reads headlines and summaries, so context can be missing, and a conflict does not say who is right. Every claim links to its source.

## Built with

Next.js, React and TypeScript, Supabase (Postgres and pgvector), the Gemini API, and Vercel.

## Run it

```bash
npm install
npm run dev
```

Without keys the app shows sample data from real headlines. For live data, run the files in `supabase/migrations` on a Supabase project, copy `.env.example` to `.env.local`, and fill in:

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Address of the database |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Reading claims and conflicts |
| `SUPABASE_SECRET_KEY` | Writing, on the server only |
| `GEMINI_API_KEY` | Extracting, matching and judging claims |
| `CRON_SECRET` | Starting the daily run |

Then start a run:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/collect
```

`npm run label` asks you to judge real pairs without seeing the model's answer, then scores the model against yours.

`npm test` runs the tests, including the database migrations in an in-memory Postgres.

The daily run is in `lib/collect.ts`, the prompts are in `lib/gemini.ts`, document comparison is in `lib/compare.ts`, and the snake is drawn in `lib/ring.ts`.

UN voting data: [Bailey, Strezhnev and Voeten](https://doi.org/10.7910/DVN/LEJUQZ), CC0. UK statements: GOV.UK, Open Government Licence. Kremlin transcripts: kremlin.ru, CC BY 4.0.

---

Built by [Ishaan Mishra](https://ishaanm.dev)
