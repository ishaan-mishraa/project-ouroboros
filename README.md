# Ouroboros

**Finds where governments contradict each other, and themselves.**

[ouroboros.ishaanm.dev](https://ouroboros.ishaanm.dev)

[![The Ouroboros home page: a snake biting its tail, with lines joining countries whose claims conflict](docs/screenshot.png)](https://ouroboros.ishaanm.dev)

Every morning Ouroboros goes through the headlines of 18 news and government sources from different sides, turns the relevant ones into short claims ("There is only one aggressor in the war in Ukraine"), and looks for claims that cannot both be true. Each conflict is a line inside a snake eating its own tail.

| Between two actors | Within one actor |
| --- | --- |
| **Two versions**: different accounts of the same thing | **Change of mind**: the opposite of what it said before |
| **Blame**: each holds the other side responsible | **Shift**: its position has moved a clear step |
| **Standoff**: one demands what the other refuses | **Says one, does another**: actions contradict words |
| **Opposite sides**: they want opposite things | **Missed promise**: it did not deliver, or not in time |

Each conflict is put as one question with two answers. See them on the ring or on a world map, read both sides with their sources, open a country to see its full record, or paste in a statement to see what it clashes with. You can also search the record, put two countries side by side, with how alike they have voted at the UN since 1946, and follow new conflicts by RSS.

**[Then and now](https://ouroboros.ishaanm.dev/then-and-now)** does the same across 78 years of speeches at the UN: what a country said then, and what it said years later. India in 1974: "We have no intention of making nuclear weapons." Every quote is checked word for word against the UN General Debate Corpus.

**[How would you vote at the UN?](https://ouroboros.ishaanm.dev/vote)** puts 12 real resolutions to you, shows how all 193 members voted, and finds the country that votes like you. Nothing is saved.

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
- **One question, two answers.** A pair counts as a conflict only if the model can name the question both claims answer, and the answers differ. Code then checks that the kind of conflict fits who spoke.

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

The daily run is in `lib/collect.ts`, the prompts are in `lib/gemini.ts`, the snake is drawn in `lib/ring.ts` and the map in `lib/world.ts`. `scripts/check-speeches.ts` checks the Then and now quotes against the corpus.

UN speeches: [Jankin, Baturo and Dasandi](https://doi.org/10.7910/DVN/0TJX8Y), CC0. Map: [Natural Earth](https://www.naturalearthdata.com), public domain. UN voting data: [Bailey, Strezhnev and Voeten](https://doi.org/10.7910/DVN/LEJUQZ), CC0. UK statements: GOV.UK, Open Government Licence. Kremlin transcripts: kremlin.ru, CC BY 4.0.

---

Built by [Ishaan Mishra](https://ishaanm.dev)
