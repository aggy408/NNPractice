# Ironvale: Mills & Lines

An original business strategy game for the browser. You run a company in a made-up
industrial valley for 16 quarters (or a short game of 12) against three computer rivals.

## Play
Open `index.html` in any browser. No install, no server. The game saves itself, so a refresh is safe.

## Files
- `index.html` — the whole game. The rules engine is the `<script id="engine">` block (pure functions, no screen code).
- `test.js` — engine tests: `node --test`
- `sim.js` — computer-only balance runs: `node sim.js 1000 random` (or `solid`)
- `load-engine.js` — lets Node load the engine out of `index.html`

## Rivals
The three rivals get a new style every game: two things each one loves and one it avoids
(building, one good, rail, price cuts, ads, shares, poaching, loans, copying the winner).
Styles are hidden during play and shown on the final screen.

## Balance (computer-only games, 16 quarters, Normal unless stated)
- Random moves in the player seat win under 1% (200 games).
- The sensible bot wins about 75% on Easy, 37% on Normal, 16% on Hard (200 games each). Run a level with `LEVEL=hard node sim.js 300 solid`.
- A bot that ignores the rivals wins 7% (200 games).
- A bot that builds early and then only changes prices wins 3% and goes bankrupt in 13% of games (150 games).
- The sensible bot with one move banned (200 games, measured before the last small tuning): never build 2%, never ads 14%, never price 20%, never line 20%, never shares 22%, never poach 25%.
- Loans and selling a works are neutral for the bot: it wins about as often without them. They are safety valves, not engines.
- Rivals go bankrupt in about 1–2% of games.
- Win rate by starting good: glass 29%, coal 26%, cloth 24%, steel 20% (300 games).
