# Ironvale: how the code is built

The whole game is one file, `index.html`. You open it by double-clicking. There is no build step and nothing to install.

## Files

| File | What it is |
|---|---|
| `index.html` | The game: styles, markup, rules engine and screen code. |
| `load-engine.js` | Lets Node pull the rules engine out of `index.html`. |
| `test.js` | Rules engine tests. |
| `sim.js` | Plays many computer-only games to check balance. |
| `playtest.js` | Plays a full game in a real browser with Playwright. |
| `docs/` | Design, architecture and roadmap notes. |

## The two scripts inside index.html

**`<script id="engine">`: the rules**
- Pure functions only. A function takes a state and returns a new one.
- It never touches the page, browser storage or the clock.
- It puts one object on the global scope: `Engine`.

**`<script id="ui">`: the screen**
- Draws the state and listens for clicks.
- It calls `Engine.step(state, moves)` to play a quarter.
- It saves the game to `localStorage` under the key `ironvale-save-v1`.
- It never changes a rule or a number.

Keeping them apart is what lets tests and balance runs play thousands of games with no browser.

## The state
One plain object holds the whole game. It can be turned into JSON and back.

| Field | Meaning |
|---|---|
| `seed` | The string all randomness comes from. |
| `round` | The quarter about to be played, 1 to 12. |
| `companies` | Four entries. Each has cash, debt, works, price settings, ads, shares and bankrupt flag. Company 0 is the player. |
| `lines` | Which company owns the line on each road. |
| `shocks` | The shock for each quarter, rolled when the game starts. |
| `priceHist` | Past prices for each good. |
| `pending` | The rivals' locked moves and the news for the current quarter. |
| `log` | One report for each finished quarter. |
| `over`, `final` | Set when the game ends, with the ranking. |

## Randomness
- There is no `Math.random()` in the engine.
- Every random choice calls `rng(seed, tag, round, ...)`. The inputs are hashed into a starting number for a small random generator.
- So a random choice depends only on the seed and what it is for, not on what ran before it.
- **Same seed and same moves always give the same game.** That is what makes tests, balance runs and the debrief possible.
- The screen code picks the seed for a new game.

## A quarter in code
1. `prepare(state)` makes the rivals choose their moves and writes the news. This happens before the player picks, so rivals never see the player's current move.
2. `step(state, playerMoves)` joins the player's moves with the locked rival moves and calls `resolve`.
3. `resolve` applies loans first, then other moves in a seeded order. It then runs the market, shipping, bills, forced loans and bankruptcy, and writes the report.

## The debrief
- The screen keeps a snapshot of the state at the start of every quarter, plus the moves the player made.
- `Engine.debriefRound` takes one quarter, swaps one of the player's two moves for another legal move, and replays to the end using the player's real later moves.
- Rivals react to the change, because their moves are worked out again from the new state.
- The swap with the biggest gain in final net worth is that quarter's lesson. The screen shows the top few.

## Running the checks
From the `ironvale` folder:

| Command | What it does |
|---|---|
| `npm test` | Runs the rules engine tests. |
| `npm run sim` | 1,000 games with a random player in the human seat. |
| `npm run sim:solid` | 1,000 games with a sensible bot in the human seat. |
| `npm run playtest` | Plays a full game in Chromium. |

- There are no dependencies to install for the game, the tests or the balance runs. They need only Node 22 or newer.
- **Playwright is needed only for `npm run playtest`.** It is not listed in `package.json`, so install it yourself if you want to run that script.

## Rules for contributors
1. The engine never touches the DOM, storage or the clock.
2. The screen code never changes rules or numbers.
3. All randomness goes through the seeded `rng`.
4. Every rule change needs a test.
5. Every rule change needs a 1,000-game balance run, and the table in `README.md` must be updated.
6. Balance targets: no rival wins more than 40% of games against a random player, and the random player finishes last most of the time.
7. Old saved games must still load.
8. The game stays one `index.html` that works offline.
