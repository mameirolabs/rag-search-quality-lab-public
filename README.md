# RAG Search Quality Lab

> Not every search result is good evidence. This is a small local lab for inspecting retrieval/search results before they enter an LLM/RAG pipeline.

<p align="center">
  <img src="./docs/screenshot.png" alt="RAG Search Quality Lab comparing retrieval results across Brave, Serper, Tavily, and Exa" width="1000" />
</p>

RAG Search Quality Lab is an early-stage Next.js experiment for looking at the quality of search results as evidence, not just as links.

The basic idea is simple: before retrieved pages get stuffed into an LLM context window, inspect whether they are relevant, fresh enough, source-worthy, non-duplicative, citation-ready, and free from obvious SEO/GEO sludge.

This is not a benchmark, leaderboard, or vendor ranking tool. It is a local developer lab for asking better questions about retrieval output.

## What It Does

- Runs a query against a selected search provider.
- Shows the raw search results returned by that provider.
- Applies lightweight heuristic scoring across evidence-quality dimensions.
- Splits results into retained evidence and removed results.
- Exports structured evidence data for later inspection.
- Lets saved runs be compared side by side in the comparison view.
- Supports offline comparison of multiple saved runs.
- Supports a live multi-provider run page for comparing 2 to 5 providers sequentially.

## Why This Exists

A lot of RAG quality problems start before generation.

The model may be asked to answer from sources that are stale, duplicated, weakly related, citation-hostile, or mostly written to rank in search. Traditional retrieval metrics can miss that because a result can be "about" the query without being good evidence for a grounded answer.

This project is a small place to poke at those failure modes.

## Current Pages

- `/lab` - run one query against one provider and inspect the result analysis.
- `/compare` - paste saved benchmark-run JSON from `/lab` and compare 2 to 5 runs offline.
- `/run` - run one query through 2 to 5 providers sequentially, then compare the returned benchmark runs.
- `/methodology` - notes on the current scoring dimensions.
- `/examples` - sample queries and usage patterns.

## Providers

The mock provider works with no API keys and is the easiest way to try the app locally.

Currently documented public/common providers:

- Mock
- Brave Search
- Serper
- Tavily
- Exa

Real provider calls are made server-side through `/api/analyze`. API keys should stay in `.env.local`; do not expose provider secrets with `NEXT_PUBLIC_*`.

See [docs/providers.md](./docs/providers.md) for concise provider setup.

## Run Locally

Prerequisites: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

If Turbopack causes issues in your environment, try `npm run dev:webpack`.

Open [http://localhost:3000](http://localhost:3000), then go to `/lab`.

Use the `mock` provider first. It does not require any API keys.

## Optional Real Provider Setup

Create `.env.local` only if you want to call real providers:

```bash
BRAVE_API_KEY=
SERPER_API_KEY=
TAVILY_API_KEY=
EXA_API_KEY=
```

Then restart the dev server and select the provider in the UI.

More detail: [docs/providers.md](./docs/providers.md)

## Production Build

```bash
npm run build
npm start
```

## Comparison Notes

The comparison views are useful for local inspection, but they should not be read as proof that one provider is generally better than another.

Some metrics are scored as "higher is better", some as "lower is better", and result counts are informational only. The scoring is heuristic and intentionally rough while the project is still evolving.

## Status

This is early and intentionally small. The UI is practical, the scoring model is still experimental, and the best use right now is hands-on inspection of retrieval output.

Feedback, issues, weird examples, and suggestions are welcome.

## License

This project is released under the MIT License.
