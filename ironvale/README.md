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

## Balance (1,000 computer-only games each)
| Player seat | Seat wins | Cutter | Copycat | Raider | Seat finishes last |
|---|---|---|---|---|---|
| Random moves | 0.0% | 32.2% | 37.1% | 30.7% | 96.5% |
| Sensible bot | 37.4% | 20.0% | 24.5% | 18.1% | 7.9% |
