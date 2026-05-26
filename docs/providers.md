# Provider Setup

RAG Search Quality Lab can run entirely with the mock provider. Real provider setup is optional.

All real provider API calls go through the server-side `/api/analyze` route. Keep keys in `.env.local`; do not create `NEXT_PUBLIC_*` provider keys.

## Mock

No setup required.

Use this first when trying the app locally. It returns deterministic sample results so you can inspect the lab UI without external network calls or provider accounts.

## Brave Search

Add:

```bash
BRAVE_API_KEY=your_key_here
```

Then restart the dev server and select `brave` in the UI.

## Serper

Add:

```bash
SERPER_API_KEY=your_key_here
```

Then restart the dev server and select `serper` in the UI.

## Tavily

Add:

```bash
TAVILY_API_KEY=your_key_here
```

Then restart the dev server and select `tavily` in the UI.

## Exa

Add:

```bash
EXA_API_KEY=your_key_here
```

Then restart the dev server and select `exa` in the UI.

## Local Env Example

```bash
BRAVE_API_KEY=
SERPER_API_KEY=
TAVILY_API_KEY=
EXA_API_KEY=
```

`.env.local` is ignored by git and should stay local to your machine.
