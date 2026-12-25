# CLAUDE.md

Christmas website (ro/ru/en): visitors answer questions about their childhood and Christmas letters.
Roadmap and open decisions: `PLAN.md`.

## Commands

- `npm run dev`: dev server
- `npm run build`: production build into `build/`, run with `node --env-file=.env build` (it does not load `.env` itself)
- `npm run check`: type check. On a fresh clone run `build` or `dev` first, they generate `src/lib/paraglide`
- `npm run lint` / `npm run format`: Prettier
- `docker compose up -d`: local Postgres (needs `.env`, copy from `.env.example`)
- `npm run db:generate` then `npm run db:migrate`: create and apply migrations

## Conventions

- SvelteKit 3, Svelte 5 runes. SvelteKit config lives in `vite.config.ts`; there is no `svelte.config.js`.
- Import from `#lib/...`, not `$lib/...`.
- All user-facing text goes in `messages/{ro,ru,en}.json`, always all three. Use it as `m.key()` from `#lib/paraglide/messages.js`.
- Romanian is the base locale at `/`; the others are at `/ru` and `/en`.
- Database code stays in `src/lib/server/db`. Use committed migrations, not `db:push`, for anything that reaches production.
- The repository is public: never commit secrets, server addresses or visitor data.
