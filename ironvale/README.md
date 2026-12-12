# Ironvale: Mills & Lines

An original business strategy game for the browser. You run a company in a made-up
industrial valley for 12 quarters against three computer rivals.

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

## Balance (500 computer-only games each, Normal)
| Player seat | Seat wins | Bramwell | Mimbury | Greaves | Seat finishes last |
|---|---|---|---|---|---|
| Random moves | 0.0% | 32.4% | 33.4% | 34.2% | 94.2% |
| Sensible bot | 28.8% | 23.4% | 23.0% | 24.8% | 18.0% |

Other checks (200 games each):
- The sensible bot wins 70% on Easy, 29% on Normal, 17% on Hard.
- A bot that ignores the rivals (builds its own good, prices by its own sales) wins 2–6%.
- "Build early, then only change prices" wins less often than normal play.
- Win rate by starting good: steel 29%, cloth 26%, coal 26%, glass 20% (400 games).
