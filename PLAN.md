# Plan

## Architecture

Visitor → Cloudflare (DNS, TLS, cache) → nginx on the VPS → SvelteKit Node server → PostgreSQL

- The app and Postgres run in Docker Compose. The app listens on localhost only; Postgres has no public port.
- GitHub Actions builds the image, pushes it to GHCR, then deploys over SSH.

## Phases

1. **Foundation (done).** SvelteKit, three languages, Drizzle, local Postgres.
2. **Flow and design (first version done).** Language, questions, contact and wall. Details of the last page are still to come.
3. **Data (first version done).** One `wish` table.
4. **Before launch.** Moderation for the public wall, final sound, testing on real phones.
5. **Deployment.** Dockerfile, production Compose file, nginx config, CI checks, deploy workflow, migrations on release.
6. **Launch.** Cloudflare Full (strict) TLS, rate limiting, database backups, social preview images, privacy notice.

## Public repository rules

- Secrets live in GitHub Actions secrets and a `.env` on the VPS.
- Deploy runs only on pushes to `main`, never on pull requests from forks.
- Deployment uses a dedicated SSH key and a non-root user.

## Open decisions

- Final design of the wishes page, and whether wishes need approval before they appear.
- What contact details are used for.
- How long are wishes and contact details kept, and who can read the contacts? Childhood stories are personal, so store as little as possible.
- Is the audience adults remembering childhood, or children too? Children's data needs stricter handling.
- Should `/` always open in Romanian, or follow the browser language?
- Domain name.
- Is Docker already on the VPS, and does nginx serve other sites there?
