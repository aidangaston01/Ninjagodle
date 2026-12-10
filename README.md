# Ninjago Games

Fan-made Ninjago games: a season quiz and **Ninjago-dle**, a daily character-guessing game.

- `docs/`: the website (plain HTML, no build step). GitHub Pages serves this folder.
- `ninjago-api.js`: optional REST API. It also serves the `docs/` website, so one Node deploy gives you both.

## Publish the website (GitHub Pages, free)
1. Merge this branch into `main`.
2. On GitHub, open the repo → **Settings → Pages**.
3. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to **main**, folder to **/docs**, then click **Save**.
4. After a minute or two the site is live at `https://aidangaston01.github.io/Ninjagodle/`.

Every later push to `main` updates the site automatically.

---

# Ninjago-dle API

A zero-dependency Node.js REST backend for the Ninjago guessing game. The roster,
the daily puzzle, and all guess-scoring live on the server, so any client (the
HTML game, a phone app, a Discord bot) can share one source of truth.

## Run it
```bash
node ninjago-api.js            # http://localhost:3000
PORT=8080 node ninjago-api.js  # custom port
DAILY_TZ=UTC node ninjago-api.js   # change daily-reset timezone (default America/Chicago)
```
No `npm install` needed — it uses only Node's built-in modules. Open `/` for the
website, `/api/docs` for live API docs, or `GET /api` for a machine-readable route list.

## Endpoints
| Method | Path | Purpose |
|--------|------|---------|
| GET  | `/api/docs`             | Human-readable API docs page |
| GET  | `/api/health`           | Liveness + version |
| GET  | `/api/schema`           | Column definitions, status colours, arrow meanings |
| GET  | `/api/characters`       | Full roster (50 characters) |
| GET  | `/api/characters/:name` | One character (name ignores case & punctuation) |
| GET  | `/api/daily`            | Today's puzzle number & date (never the answer) |
| POST | `/api/games`            | Start a game — body `{"mode":"daily"|"endless"}` |
| GET  | `/api/games/:id`        | Game state + guess history |
| POST | `/api/games/:id/guess`  | Submit a guess — body `{"guess":"Kai"}` |
| GET  | `/api/games/:id/hint`   | One progressive hint |
| POST | `/api/games/:id/answer` | Give up and reveal the answer |

## Guess scoring
Each guess returns one entry per column with a `status`:
- `match` — exact (green)
- `partial` — close (gold): same for Element when both sides are elemental, or Debut within one season
- `miss` — no match (gray)

Debut also returns an `arrow`: `up` = the answer is a later season, `down` = earlier.

## Example
```bash
GID=$(curl -s -X POST localhost:3000/api/games -d '{"mode":"daily"}' | jq -r .gameId)
curl -s -X POST localhost:3000/api/games/$GID/guess -d '{"guess":"Morro"}'
```

## Deploy free (fastest path)
1. This repo already has `ninjago-api.js`, `package.json` and the `docs/` website.
2. On **render.com** → New → Web Service → point at the repo.
3. Build command: *(blank)* · Start command: `node ninjago-api.js`.
Render sets `PORT` automatically; the server already reads it. The Render URL serves the
website at `/` and the API under `/api`. Railway and Fly.io
work the same way. For a quick public URL from your own machine without deploying:
`npx localtunnel --port 3000`.

## Notes
- Game state is in-memory (fine for one process). To run multiple instances or
  survive restarts, store `GAMES` in Redis — the structure is a plain map keyed by `gameId`.
- The roster lives in the `ROSTER` array at the top; edit one line to change a trait.
