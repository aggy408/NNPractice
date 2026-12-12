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

## Balance (1,000 computer-only games each)
| Player seat | Seat wins | Bramwell | Mimbury | Greaves | Seat finishes last |
|---|---|---|---|---|---|
| Random moves | 0.0% | 33.5% | 34.7% | 31.8% | 97.5% |
| Sensible bot | 31.7% | 23.6% | 23.1% | 21.6% | 17.0% |
