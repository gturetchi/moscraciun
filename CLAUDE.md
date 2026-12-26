# CLAUDE.md

Christmas website (ro/ru/en): visitors answer questions about their childhood and Christmas letters.
Roadmap and open decisions: `PLAN.md`.

## Commands

- `npm run dev`: dev server
- `npm run build`: production build into `build/`, run with `node --env-file=.env build` (it does not load `.env` itself; set `ORIGIN` to the public URL or form posts can be rejected)
- `npm run check`: type check. On a fresh clone run `build` or `dev` first, they generate `src/lib/paraglide`
- `npm run lint` / `npm run format`: Prettier
- `npm test`: unit tests (Node's built-in runner)
- `docker compose up -d`: local Postgres on port 5433 (needs `.env`, copy from `.env.example`)
- `npm run db:generate` then `npm run db:migrate`: create and apply migrations

## Conventions

- SvelteKit 3, Svelte 5 runes. SvelteKit config lives in `vite.config.ts`; there is no `svelte.config.js`.
- Import from `#lib/...`, not `$lib/...`.
- All user-facing text goes in `messages/{ro,ru,en}.json`, always all three. Use it as `m.key()` from `#lib/paraglide/messages.js`.
- Romanian is the base locale at `/`; the others are at `/ru` and `/en`.
- Database code stays in `src/lib/server/db`. Use committed migrations, not `db:push`, for anything that reaches production.
- The repository is public: never commit secrets, server addresses or visitor data.
- Design tokens are in `src/app.css`: `--red` (#980001), `--white`, `--black`, `--font-heading` (Cormorant Garamond), `--font-body` (Manrope). Fonts are self-hosted, do not add Google Fonts links.
- Red and black are too close for text (2.3:1 contrast). Put white text on red or black, and red or black text on white.
- Flow: `/` (language) → `/letter` (questions, contact) → `/wishes` (wall). Each text is wrapped in `src/lib/Ink.svelte`; wait for its `ongone` before showing the next one. It hides text behind page-coloured stains (`stains.ts`), so it only works on the plain red background, and animates only opacity, transform and blur to stay at 60 fps.
- `name` and `contact` are private: never return them from a `load`, and never log a raw database error, because Drizzle includes the submitted values in it.
- Sound: `src/lib/Music.svelte` (looping music and its on/off button, shown in `src/lib/Menu.svelte`) and `src/lib/sound.ts` (bell, keystrokes). Browsers block sound until the first tap.
- `+layout.svelte` makes `getLocale()` reactive in the browser, so `m.key()` used in markup updates when the language changes. No reload or `{#key}` needed.
- `/wishes` is a three.js scene (`src/lib/scene/`), loaded only on that page: orbit and flying camera in `letters.ts`, letter flight and endless recycling in `fly.ts`, endless background and snow in `space.ts`, amounts in `setup.ts`. The toys in `src/lib/assets/toys` are reduced copies: gltf-transform `optimize` with meshopt, 512px WebP textures and simplify ratio 0.1. The sweets in `src/lib/assets/sweets` use 1024px textures, to keep the wrappers readable, and ratio 0.12.
- While `/wishes` is open it asks `/wishes/new?after=<id>` for new letters every 20 seconds; `add` in `letters.ts` places each one in front of the visitor.
- The plain list in `/wishes` stays in the page for screen readers, reduced motion and devices without WebGL.
- Deployment: `DEPLOY.md`, `Dockerfile`, `deploy/`, `.github/workflows/deploy.yml`. Pushing to `main` deploys. Migrations in `drizzle/` run when the server starts (`src/hooks.server.ts`).
