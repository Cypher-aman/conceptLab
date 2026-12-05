# StackUnfold

An interactive computer science curriculum with searchable lessons, a knowledge map and simulations.

Requires Node.js 24. Run `npm ci`, then `npm run dev`. Run `npm run validate` to check registry and lesson references, or `npm run build` to validate, type-check and generate the static site in `dist/`.

For Vercel use the Vite preset, `npm run build` and output directory `dist`. Lesson and section links use hash routes so direct links work on a static host.

For lesson contributions, start with [AGENTS.md](AGENTS.md) and the [publishing guide](docs/publishing-guide.md).
