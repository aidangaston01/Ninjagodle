/* ============================================================================
 *  NINJAGO-DLE API  ·  zero-dependency Node.js REST server
 *  ---------------------------------------------------------------------------
 *  Run:            node ninjago-api.js
 *  Custom port:    PORT=8080 node ninjago-api.js
 *  Daily timezone: DAILY_TZ=UTC node ninjago-api.js   (default America/Chicago)
 *
 *  No external packages. Uses only Node's built-in http / crypto / url.
 * ========================================================================== */
"use strict";
const http   = require("http");
const crypto = require("crypto");
const fs     = require("fs");
const path   = require("path");

/* Static website (the HTML games) lives in ./docs — same folder GitHub Pages serves. */
const SITE_DIR = path.join(__dirname, "docs");
const MIME = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8",
               ".json":"application/json; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg",
               ".svg":"image/svg+xml", ".ico":"image/x-icon", ".webp":"image/webp", ".txt":"text/plain; charset=utf-8" };

/* Serve a file from SITE_DIR. Returns false if there is no such file. */
function serveStatic(res, pathname){
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return false; }
  if (rel === "/" || rel === "") rel = "/index.html";
  const file = path.normalize(path.join(SITE_DIR, rel));
  if (!file.startsWith(SITE_DIR + path.sep)) return false;          // block ../ traversal
  let stat;
  try { stat = fs.statSync(file); } catch { return false; }
  if (!stat.isFile()) return false;
  res.writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
                       "Content-Length": stat.size, "Cache-Control": "public, max-age=300" });
  fs.createReadStream(file).pipe(res);
  return true;
}

const PORT      = process.env.PORT      || 3000;
const DAILY_TZ  = process.env.DAILY_TZ  || "America/Chicago";
const VERSION   = "1.0.0";

/* ----------------------------------------------------------------------------
 *  ROSTER — identical data + keys to the Ninjago-dle front-end
 *  d = debut season (0 = pilot)
 * -------------------------------------------------------------------------- */
const ROSTER = [
  {n:"Kai",            side:"Ninja",  el:"Fire",      g:"Male",   sp:"Human",      d:0,  c:"Red"},
  {n:"Jay",            side:"Ninja",  el:"Lightning", g:"Male",   sp:"Human",      d:0,  c:"Blue"},
  {n:"Cole",           side:"Ninja",  el:"Earth",     g:"Male",   sp:"Human",      d:0,  c:"Black"},
  {n:"Zane",           side:"Ninja",  el:"Ice",       g:"Male",   sp:"Nindroid",   d:0,  c:"White"},
  {n:"Nya",            side:"Ninja",  el:"Water",     g:"Female", sp:"Human",      d:0,  c:"Red"},
  {n:"Lloyd",          side:"Ninja",  el:"Energy",    g:"Male",   sp:"Human",      d:1,  c:"Green"},
  {n:"Master Wu",      side:"Mentor", el:"None",      g:"Male",   sp:"Human",      d:0,  c:"White"},
  {n:"Garmadon",       side:"Villain",el:"None",      g:"Male",   sp:"Human",      d:0,  c:"Black"},
  {n:"Misako",         side:"Ally",   el:"None",      g:"Female", sp:"Human",      d:2,  c:"Brown"},
  {n:"Dr. Julien",     side:"Ally",   el:"None",      g:"Male",   sp:"Human",      d:1,  c:"White"},
  {n:"P.I.X.A.L.",     side:"Ally",   el:"None",      g:"Female", sp:"Nindroid",   d:3,  c:"Silver"},
  {n:"Cyrus Borg",     side:"Ally",   el:"None",      g:"Male",   sp:"Human",      d:3,  c:"Teal"},
  {n:"Dareth",         side:"Ally",   el:"None",      g:"Male",   sp:"Human",      d:2,  c:"Brown"},
  {n:"Skylor",         side:"Ally",   el:"Amber",     g:"Female", sp:"Human",      d:4,  c:"Orange"},
  {n:"Ronin",          side:"Ally",   el:"None",      g:"Male",   sp:"Human",      d:5,  c:"Gray"},
  {n:"Faith",          side:"Ally",   el:"None",      g:"Female", sp:"Human",      d:9,  c:"Gray"},
  {n:"Firstbourne",    side:"Ally",   el:"None",      g:"Female", sp:"Dragon",     d:9,  c:"Red"},
  {n:"Karlof",         side:"Ally",   el:"Metal",     g:"Male",   sp:"Human",      d:4,  c:"Gray"},
  {n:"Griffin Turner", side:"Ally",   el:"Speed",     g:"Male",   sp:"Human",      d:4,  c:"Yellow"},
  {n:"Neuro",          side:"Ally",   el:"Mind",      g:"Male",   sp:"Human",      d:4,  c:"Purple"},
  {n:"Tox",            side:"Ally",   el:"Poison",    g:"Female", sp:"Human",      d:4,  c:"Green"},
  {n:"Shade",          side:"Ally",   el:"Shadow",    g:"Male",   sp:"Human",      d:4,  c:"Black"},
  {n:"Bolobo",         side:"Ally",   el:"Nature",    g:"Male",   sp:"Human",      d:4,  c:"Green"},
  {n:"Samukai",        side:"Villain",el:"None",      g:"Male",   sp:"Skeleton",   d:0,  c:"Red"},
  {n:"Kruncha",        side:"Villain",el:"None",      g:"Male",   sp:"Skeleton",   d:0,  c:"White"},
  {n:"Pythor",         side:"Villain",el:"None",      g:"Male",   sp:"Serpentine", d:1,  c:"Purple"},
  {n:"Skales",         side:"Villain",el:"None",      g:"Male",   sp:"Serpentine", d:1,  c:"Blue"},
  {n:"Great Devourer", side:"Villain",el:"None",      g:"None",   sp:"Serpentine", d:1,  c:"Green"},
  {n:"The Overlord",   side:"Villain",el:"None",      g:"Male",   sp:"Spirit",     d:2,  c:"Purple"},
  {n:"General Kozu",   side:"Villain",el:"None",      g:"Male",   sp:"Stone",      d:2,  c:"Red"},
  {n:"General Cryptor",side:"Villain",el:"None",      g:"Male",   sp:"Nindroid",   d:3,  c:"Gray"},
  {n:"Master Chen",    side:"Villain",el:"None",      g:"Male",   sp:"Human",      d:4,  c:"Red"},
  {n:"Clouse",         side:"Villain",el:"None",      g:"Male",   sp:"Human",      d:4,  c:"Purple"},
  {n:"Morro",          side:"Villain",el:"Wind",      g:"Male",   sp:"Ghost",      d:5,  c:"Green"},
  {n:"The Preeminent", side:"Villain",el:"None",      g:"None",   sp:"Ghost",      d:5,  c:"Black"},
  {n:"Bansha",         side:"Villain",el:"None",      g:"Female", sp:"Ghost",      d:5,  c:"Green"},
  {n:"Master Yang",    side:"Villain",el:"None",      g:"Male",   sp:"Ghost",      d:6,  c:"Purple"},
  {n:"Nadakhan",       side:"Villain",el:"None",      g:"Male",   sp:"Djinn",      d:6,  c:"Red"},
  {n:"Dogshank",       side:"Villain",el:"None",      g:"Female", sp:"Human",      d:6,  c:"Teal"},
  {n:"Acronix",        side:"Villain",el:"Time",      g:"Male",   sp:"Human",      d:7,  c:"Purple"},
  {n:"Krux",           side:"Villain",el:"Time",      g:"Male",   sp:"Human",      d:7,  c:"Red"},
  {n:"General Machia", side:"Villain",el:"None",      g:"Female", sp:"Vermillion", d:7,  c:"Green"},
  {n:"Harumi",         side:"Villain",el:"None",      g:"Female", sp:"Human",      d:8,  c:"Red"},
  {n:"Mr. E",          side:"Villain",el:"None",      g:"Male",   sp:"Nindroid",   d:8,  c:"Black"},
  {n:"Ultra Violet",   side:"Villain",el:"None",      g:"Female", sp:"Human",      d:8,  c:"Purple"},
  {n:"Killow",         side:"Villain",el:"None",      g:"Male",   sp:"Human",      d:8,  c:"Purple"},
  {n:"Iron Baron",     side:"Villain",el:"None",      g:"Male",   sp:"Human",      d:9,  c:"Green"},
  {n:"Jet Jack",       side:"Villain",el:"None",      g:"Female", sp:"Human",      d:9,  c:"Green"},
  {n:"The Colossus",   side:"Villain",el:"None",      g:"None",   sp:"Stone",      d:9,  c:"Gray"},
  {n:"The Omega",      side:"Villain",el:"None",      g:"Male",   sp:"Oni",        d:10, c:"Purple"}
];

/* The six scored columns, with public-facing names. */
const COLUMNS = [
  {key:"side", field:"side",        label:"Side",         type:"category"},
  {key:"el",   field:"element",     label:"Element",      type:"category", partialRule:"both non-None count as partial"},
  {key:"g",    field:"gender",      label:"Gender",       type:"category"},
  {key:"sp",   field:"species",     label:"Species",      type:"category"},
  {key:"d",    field:"debutSeason", label:"Debut Season", type:"ordinal", arrows:true, partialRule:"within one season counts as partial"},
  {key:"c",    field:"color",       label:"Color",        type:"category"}
];

/* ----------------------------------------------------------------------------
 *  Helpers
 * -------------------------------------------------------------------------- */
const seasonLabel = d => d === 0 ? "Pilot" : "S" + d;
const normalize   = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

function findCharacter(name){
  const q = normalize(name);
  return ROSTER.find(r => normalize(r.n) === q) || null;
}

/* Public shape of a character (readable field names, no internal keys). */
function publicChar(ch){
  return {
    name: ch.n, side: ch.side,
    element: ch.el, gender: ch.g, species: ch.sp,
    debut: seasonLabel(ch.d), debutSeason: ch.d, color: ch.c
  };
}

/* FNV-1a — same hash the front-end uses, so the daily answer matches. */
function fnv1a(str){
  let h = 2166136261;
  for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function dateKey(tz){
  // YYYY-MM-DD in the given IANA timezone
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year:"numeric", month:"2-digit", day:"2-digit" }).format(new Date());
}
function puzzleNumber(key){
  const epoch = Date.UTC(2026,0,1);
  const [y,m,d] = key.split("-").map(Number);
  return Math.floor((Date.UTC(y, m-1, d) - epoch) / 86400000) + 1;
}
function dailyCharacter(key){ return ROSTER[ fnv1a("ninjadle" + key) % ROSTER.length ]; }

/* ----------------------------------------------------------------------------
 *  Core scoring — one guess vs. the hidden target. Mirrors the game exactly.
 *  Returns per-column verdicts WITHOUT leaking the target's values.
 * -------------------------------------------------------------------------- */
function scoreGuess(guess, target){
  const row = COLUMNS.map(col => {
    const k = col.key, gv = guess[k], tv = target[k];
    let status = "miss", arrow = null;

    if (k === "d"){
      if (gv === tv) status = "match";
      else { status = Math.abs(gv - tv) === 1 ? "partial" : "miss"; arrow = tv > gv ? "up" : "down"; }
      return { field: col.field, label: col.label, value: seasonLabel(gv), status, arrow };
    }
    if (k === "el"){
      if (gv === tv) status = "match";
      else if (gv !== "None" && tv !== "None") status = "partial";
      return { field: col.field, label: col.label, value: gv, status, arrow };
    }
    if (gv === tv) status = "match";
    return { field: col.field, label: col.label, value: gv, status, arrow };
  });
  const solved = row.every(c => c.status === "match");
  return { row, solved };
}

/* Progressive hint — reveals one more trait each time it's asked. */
function hintFor(target, step){
  const facts = [
    "Side: " + target.side,
    "Debuts in " + seasonLabel(target.d),
    "Species: " + target.sp,
    target.el === "None" ? "Has no elemental power" : "Elemental power: " + target.el,
    "Associated colour: " + target.c
  ];
  return facts[Math.min(step, facts.length - 1)];
}

/* ----------------------------------------------------------------------------
 *  In-memory game store (fine for a single process; swap for Redis to scale).
 * -------------------------------------------------------------------------- */
const GAMES = new Map();
const GAME_TTL_MS = 6 * 60 * 60 * 1000;           // 6 hours

function createGame(mode){
  const key   = dateKey(DAILY_TZ);
  const target = mode === "daily" ? dailyCharacter(key) : ROSTER[crypto.randomInt(ROSTER.length)];
  const id = crypto.randomBytes(9).toString("base64url");
  const game = { id, mode, target, guesses: [], solved: false, createdAt: Date.now(),
                 date: mode === "daily" ? key : null,
                 puzzle: mode === "daily" ? puzzleNumber(key) : null };
  GAMES.set(id, game);
  return game;
}
function publicGame(game){
  return {
    gameId: game.id, mode: game.mode, date: game.date, puzzle: game.puzzle,
    totalCharacters: ROSTER.length, maxGuesses: null, unlimited: true,
    guesses: game.guesses.length, solved: game.solved,
    history: game.guesses.map(h => ({ guess: h.guess, solved: h.solved, result: h.result })),
    answer: game.solved ? publicChar(game.target) : null       // only revealed once solved
  };
}
// periodic cleanup; unref so it never keeps the process (or tests) alive
setInterval(() => {
  const now = Date.now();
  for (const [id, g] of GAMES) if (now - g.createdAt > GAME_TTL_MS) GAMES.delete(id);
}, 30 * 60 * 1000).unref();

/* ----------------------------------------------------------------------------
 *  Tiny HTTP plumbing
 * -------------------------------------------------------------------------- */
function send(res, status, body, type){
  const payload = type ? body : JSON.stringify(body, null, 2);
  res.writeHead(status, {
    "Content-Type": type || "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store"
  });
  res.end(payload);
}
const ok  = (res, body)            => send(res, 200, body);
const err = (res, status, message) => send(res, status, { error: message, status });

function readBody(req){
  return new Promise((resolve) => {
    let data = ""; let tooBig = false;
    req.on("data", c => { data += c; if (data.length > 1e6){ tooBig = true; req.destroy(); } });
    req.on("end", () => {
      if (tooBig) return resolve({ _error: "Body too large" });
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch { resolve({ _error: "Invalid JSON body" }); }
    });
    req.on("error", () => resolve({ _error: "Read error" }));
  });
}

/* ----------------------------------------------------------------------------
 *  Router
 * -------------------------------------------------------------------------- */
const server = http.createServer(async (req, res) => {
  const url    = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const parts  = url.pathname.replace(/\/+$/,"").split("/").filter(Boolean); // e.g. ["api","games","ID","guess"]
  const method = req.method;

  if (method === "OPTIONS") return send(res, 204, "", "text/plain");

  try {
    // ---- website (./docs) — anything outside /api ---------------------------
    if (parts[0] !== "api"){
      if ((method === "GET" || method === "HEAD") && serveStatic(res, url.pathname)) return;
      if (parts.length === 0) return send(res, 200, DOCS_HTML, "text/html; charset=utf-8"); // no site folder: show API docs
      return err(res, 404, "Not found. See /api/docs for API docs.");
    }
    const seg = parts.slice(1);

    // ---- GET /api -----------------------------------------------------------
    if (seg.length === 0) return ok(res, apiIndex());

    // ---- GET /api/docs  (human-readable docs page) -------------------------
    if (seg[0] === "docs" && method === "GET") return send(res, 200, DOCS_HTML, "text/html; charset=utf-8");

    // ---- GET /api/health ----------------------------------------------------
    if (seg[0] === "health" && method === "GET")
      return ok(res, { status: "ok", version: VERSION, time: new Date().toISOString(), dailyTimezone: DAILY_TZ, activeGames: GAMES.size });

    // ---- GET /api/schema ----------------------------------------------------
    if (seg[0] === "schema" && method === "GET")
      return ok(res, {
        columns: COLUMNS.map(c => ({ field: c.field, label: c.label, type: c.type, arrows: !!c.arrows, partialRule: c.partialRule || null })),
        statuses: { match: "exact match (green)", partial: "close / related (gold)", miss: "no match (gray)" },
        arrows: { up: "the answer debuts in a later season", down: "the answer debuts in an earlier season", null: "not applicable" }
      });

    // ---- GET /api/characters  &  /api/characters/:name ----------------------
    if (seg[0] === "characters" && method === "GET"){
      if (seg[1]){
        const ch = findCharacter(decodeURIComponent(seg[1]));
        return ch ? ok(res, publicChar(ch)) : err(res, 404, `No character named "${decodeURIComponent(seg[1])}".`);
      }
      return ok(res, { count: ROSTER.length, characters: ROSTER.map(publicChar) });
    }

    // ---- GET /api/daily  (metadata only, never the answer) ------------------
    if (seg[0] === "daily" && method === "GET"){
      const key = url.searchParams.get("date") || dateKey(DAILY_TZ);
      return ok(res, { date: key, puzzle: puzzleNumber(key), timezone: DAILY_TZ, totalCharacters: ROSTER.length,
                       note: "Create a game with POST /api/games {\"mode\":\"daily\"} to play, then guess." });
    }

    // ---- POST /api/games ----------------------------------------------------
    if (seg[0] === "games" && seg.length === 1 && method === "POST"){
      const body = await readBody(req);
      if (body._error) return err(res, 400, body._error);
      const mode = (body.mode || "daily").toLowerCase();
      if (mode !== "daily" && mode !== "endless") return err(res, 400, 'mode must be "daily" or "endless".');
      return send(res, 201, publicGame(createGame(mode)));
    }

    // ---- /api/games/:id  (+ /guess, /hint, /answer) -------------------------
    if (seg[0] === "games" && seg[1]){
      const game = GAMES.get(seg[1]);
      if (!game) return err(res, 404, "Game not found or expired. Start a new one with POST /api/games.");

      // GET /api/games/:id
      if (seg.length === 2 && method === "GET") return ok(res, publicGame(game));

      // POST /api/games/:id/guess
      if (seg[2] === "guess" && method === "POST"){
        if (game.solved) return err(res, 409, "This game is already solved.");
        const body = await readBody(req);
        if (body._error) return err(res, 400, body._error);
        const ch = findCharacter(body.guess);
        if (!ch) return err(res, 404, `Unknown character "${body.guess}". GET /api/characters for valid names.`);
        if (game.guesses.some(h => h.guess === ch.n)) return err(res, 409, `Already guessed "${ch.n}".`);

        const { row, solved } = scoreGuess(ch, game.target);
        game.guesses.push({ guess: ch.n, result: row, solved });
        if (solved) game.solved = true;

        return ok(res, {
          gameId: game.id, guess: ch.n, guessNumber: game.guesses.length,
          result: row, solved, won: solved,
          answer: solved ? publicChar(game.target) : null
        });
      }

      // GET /api/games/:id/hint
      if (seg[2] === "hint" && method === "GET"){
        if (game.solved) return err(res, 409, "Game already solved — no hint needed.");
        return ok(res, { gameId: game.id, hint: hintFor(game.target, game.guesses.length), basedOnGuesses: game.guesses.length });
      }

      // POST /api/games/:id/answer  (give up / reveal)
      if (seg[2] === "answer" && method === "POST"){
        game.solved = true;
        return ok(res, { gameId: game.id, revealed: true, answer: publicChar(game.target), guesses: game.guesses.length });
      }

      return err(res, 405, `Unsupported ${method} on /${parts.join("/")}.`);
    }

    return err(res, 404, "Unknown endpoint. See /api/docs for API docs.");
  } catch (e){
    return err(res, 500, "Internal error: " + e.message);
  }
});

/* API index (machine-readable list of routes). */
function apiIndex(){
  return {
    name: "Ninjago-dle API", version: VERSION, dailyTimezone: DAILY_TZ,
    endpoints: [
      { method:"GET",  path:"/api/docs",               desc:"Human-readable API docs page." },
      { method:"GET",  path:"/api/health",             desc:"Liveness + version." },
      { method:"GET",  path:"/api/schema",             desc:"Column definitions, statuses, arrow meanings." },
      { method:"GET",  path:"/api/characters",         desc:"Full roster." },
      { method:"GET",  path:"/api/characters/:name",   desc:"One character (name is case/punctuation-insensitive)." },
      { method:"GET",  path:"/api/daily",              desc:"Today's puzzle number & date (no answer). Optional ?date=YYYY-MM-DD." },
      { method:"POST", path:"/api/games",              desc:'Start a game. Body {"mode":"daily"|"endless"}. Returns gameId.' },
      { method:"GET",  path:"/api/games/:id",          desc:"Game state + guess history (answer only once solved)." },
      { method:"POST", path:"/api/games/:id/guess",    desc:'Submit a guess. Body {"guess":"Kai"}. Returns scored row.' },
      { method:"GET",  path:"/api/games/:id/hint",     desc:"One progressive hint." },
      { method:"POST", path:"/api/games/:id/answer",   desc:"Give up and reveal the answer." }
    ]
  };
}

/* Minimal styled docs page served at / */
const DOCS_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ninjago-dle API</title>
<style>
 body{margin:0;background:#0b0e13;color:#eaf0f6;font:15px/1.6 system-ui,Segoe UI,Roboto,sans-serif}
 .wrap{max-width:820px;margin:0 auto;padding:40px 20px 60px}
 h1{font-size:40px;margin:0 0 4px;background:linear-gradient(180deg,#ffd97a,#e8b23a 60%,#a9781f);-webkit-background-clip:text;background-clip:text;color:transparent}
 p.lead{color:#9aa7b6;margin:0 0 26px}
 h2{font-size:15px;letter-spacing:.08em;text-transform:uppercase;color:#e8b23a;margin:30px 0 10px}
 .ep{border:1px solid rgba(233,178,58,.22);border-radius:10px;padding:12px 14px;margin:8px 0;background:#161d29}
 .m{display:inline-block;font-weight:700;font-size:12px;padding:2px 8px;border-radius:6px;margin-right:8px}
 .get{background:#1c3a27;color:#6fe39a}.post{background:#3a3014;color:#ffd97a}
 code{font-family:ui-monospace,Menlo,Consolas,monospace}
 .path{color:#ffd97a}
 .desc{color:#9aa7b6;display:block;margin-top:4px;font-size:13.5px}
 pre{background:#0f141d;border:1px solid rgba(233,178,58,.22);border-radius:10px;padding:14px;overflow:auto;font-size:13px;color:#d6dee8}
 a{color:#ffd97a}
</style></head><body><div class="wrap">
 <h1>Ninjago-dle API</h1>
 <p class="lead">A REST backend for the Ninjago character guessing game — roster, daily puzzle, and server-side guess scoring. Seasons 1–10. No key required.</p>
 <h2>Endpoints</h2>
 <div class="ep"><span class="m get">GET</span><code class="path">/api/health</code><span class="desc">Liveness + version.</span></div>
 <div class="ep"><span class="m get">GET</span><code class="path">/api/schema</code><span class="desc">Column definitions, status colours, arrow meanings.</span></div>
 <div class="ep"><span class="m get">GET</span><code class="path">/api/characters</code><span class="desc">Full roster (${ROSTER.length} characters).</span></div>
 <div class="ep"><span class="m get">GET</span><code class="path">/api/characters/:name</code><span class="desc">One character; name ignores case &amp; punctuation (<code>pixal</code> → P.I.X.A.L.).</span></div>
 <div class="ep"><span class="m get">GET</span><code class="path">/api/daily</code><span class="desc">Today's puzzle number &amp; date — never the answer.</span></div>
 <div class="ep"><span class="m post">POST</span><code class="path">/api/games</code><span class="desc">Start a game. Body <code>{"mode":"daily"|"endless"}</code>.</span></div>
 <div class="ep"><span class="m get">GET</span><code class="path">/api/games/:id</code><span class="desc">Game state + guess history.</span></div>
 <div class="ep"><span class="m post">POST</span><code class="path">/api/games/:id/guess</code><span class="desc">Submit a guess. Body <code>{"guess":"Kai"}</code>.</span></div>
 <div class="ep"><span class="m get">GET</span><code class="path">/api/games/:id/hint</code><span class="desc">One progressive hint.</span></div>
 <div class="ep"><span class="m post">POST</span><code class="path">/api/games/:id/answer</code><span class="desc">Give up and reveal the answer.</span></div>
 <h2>Quick start</h2>
<pre># 1 · start today's daily game
curl -s -X POST localhost:${PORT}/api/games -d '{"mode":"daily"}'
# → { "gameId": "AbC123...", ... }

# 2 · make a guess
curl -s -X POST localhost:${PORT}/api/games/AbC123.../guess -d '{"guess":"Morro"}'
# → { "result":[ {"field":"side","status":"match"}, ... ], "solved":false }

# 3 · keep guessing until "solved": true</pre>
 <p class="lead">Full machine-readable route list: <a href="/api">/api</a></p>
</div></body></html>`;

if (require.main === module){
  server.listen(PORT, () => {
    console.log(`Ninjago-dle v${VERSION} listening on http://localhost:${PORT}`);
    console.log(`Website: http://localhost:${PORT}/   ·   API docs: http://localhost:${PORT}/api/docs   ·   Daily TZ: ${DAILY_TZ}`);
  });
}

module.exports = { server, scoreGuess, findCharacter, dailyCharacter, ROSTER }; // for tests
