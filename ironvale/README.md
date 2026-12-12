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
| Player seat | Seat wins | Bramwell | Mimbury | Greaves | Seat finishes last |
|---|---|---|---|---|---|
| Random moves (300 games) | 0.0% | 34.3% | 30.7% | 35.0% | 96.7% |
| Sensible bot (300 games) | 29.3% | 25.3% | 22.0% | 23.3% | 15.7% |

Other checks (200 games each):
- Difficulty: the sensible bot wins about 71% on Easy, 31% on Normal, 17% on Hard. Run a level with `LEVEL=hard node sim.js 300 solid`.
- A bot that ignores the rivals (builds its own good, prices by its own sales) wins 5%.
- The sensible bot with one move banned: never build 2%, never ads 14%, never price 20%, never line 20%, never shares 22%, never poach 25%, never loan 33%. So every move but loans earns its place.
- Selling works is the one move the bot still uses badly: it wins slightly more often when it never sells.
- Rivals go bankrupt in under 1% of games.
- Win rate by starting good: cloth 28%, steel 27%, glass 23%, coal 22% (300 games).
