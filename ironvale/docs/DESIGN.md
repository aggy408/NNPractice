# Ironvale: game design

> **The numbers here are being re-tuned.** They match version 0.2.0. The balance table in `README.md` and the `CFG` block at the top of the engine in `index.html` are the source of truth.

## The goal
You run a company in a made-up valley. After 16 quarters (turns), the company with the highest **net worth** wins. A short game is 12 quarters. The markets grow at the same overall pace either way.

## The two skills it trains
1. **Reading markets.** Seeing where a price is going before it gets there.
2. **Outsmarting rivals.** Guessing what the three computer companies will do, and using it.

## A turn
1. Look at the prices, the map and the news.
2. Pick 2 secret moves. The rivals have already locked in theirs.
3. All moves are shown at once.
4. Goods are made and sold. Bills are paid.
5. You get a report of what everyone did.

## Goods and prices
Each works makes 10 units a quarter. Markets start close to balance: about as many buyers as goods. Buyers grow over the game, at a pace that changes every game. Nobody is told the pace. You read it from the chart.

| Good | Normal price | Cost to make | How its buyers behave | Price swings |
|---|---|---|---|---|
| Coal | $13.2k | $4k | Follows the factories: few buyers of its own, but every steel, cloth and glass works burns 2 coal | Gentle |
| Steel | $17k | $8k | Boom and bust: buyers come in waves | Hard |
| Cloth | $15.5k | $5k | Steady grower | Gentle |
| Glass | $15k | $6.5k | Late bloomer: quiet, then buyers pour in some time mid-game | Medium |

- More goods than buyers pushes the price down. Fewer pushes it up.
- **Buyers shop on price.** When there are not enough buyers for everyone, Low sellers sell first, then Medium, then High. So a rival's price cut in your good takes your sales. About 3 in 10 buyers are loyal and split by size.
- **Buyer anger.** Each quarter at a High price angers your buyers (putting a price up adds 1 more). Each anger point leaves 6% of your goods unsold, up to 30%. A Medium price heals 1 a quarter, Low heals 2, ads heal 2.
- **Luck on the day.** Buyers wander up to 7% a quarter around their curve (never more than 15% off it). Each company's output varies up to 5% a quarter.
- **Skill.** You start skilled at your first good. A new good costs 15% more to make. Each quarter you make a good you get better, down to 15% cheaper as a master. A steel maker cannot make cloth as cheaply as a cloth maker.

## The moves

| Move | Cost | What it does | The catch |
|---|---|---|---|
| Build a works | $300k | Makes 10 units a quarter. Opens 2 quarters later. You can add a bid. | A new good costs more to make. Too many works flood the market. Upkeep rises with each works. |
| Sell a works | +$150k | Closes one running works. Its upkeep stops and the site is free. | It counted as $200k, and it stops earning. |
| Lay a line | $130k | Works at once. Your goods ride free. Rivals pay $1.2k a unit. Counts as $100k at the end. | Earns nothing if no goods use that road. |
| Set price | Free | Low, medium or high for one good. | High angers buyers. Low earns less a unit. |
| Buy ads | $60k | Buyers pay 8% more now and 4% more next quarter. You sell first in a glut. Calms 2 anger. | It wears off. |
| Loan | Free | Borrow or repay $200k. Limit $600k. | 4% interest every quarter. |
| Poach staff | $80k | One rival makes 30% less next quarter. You make 20% more. | Extra goods are wasted in a glut. |
| Buy shares | 5% of the rival's worth, plus 15% | You get a cut of their profit every quarter, and 5% of their worth at the end. At 15% you get a board seat: a true headline about their plans every quarter. | You lose money if they shrink. |

**Bidding for sites.** If more companies want a town than it has free sites in one quarter, it is a bidding war. The highest bids win and pay their bid on top of the $300k. If nobody else wanted the site, your bid costs nothing.

## The map
- There are 9 towns joined by 13 roads.
- Two towns are **Exchanges**. Goods must reach one to be sold.
- A plain road costs $2k a unit for each hop.
- Some towns make one good 30% cheaper. That is worth more than one road hop of shipping, so where you build matters.
- Each town has only a few building sites. If two companies want the last one, only one gets it.

## Money
- You start with $1,000k and one works. Rivals start with a little less or more, by difficulty.
- Each quarter you pay $40k overhead and $15k for each running works.
- If you run out of cash you are forced to borrow. If you are already at the loan limit, you go bankrupt and are out.

## Shocks, politics and news
About 6 in 10 quarters bring one event.

| Event | What happens |
|---|---|
| Boom | One good gets 40% more buyers for 2 quarters. |
| Slump | Every good gets 25% fewer buyers for 2 quarters. |
| Strike | One good's output drops 40% for 1 quarter. |
| Floods | Plain roads cost double for 1 quarter. Lines are fine. |
| Rate rise | Loan interest goes up 2 points for the rest of the game. |
| Shipping lanes cut | One Exchange is closed for 1 quarter. All goods must reach the other one. |
| Civil unrest | Works in one town make half as much for 2 quarters. |
| Sales tax | The council takes 15% of all sales of one good for 2 quarters. |
| Windfall tax | The richest company pays 10% of its cash. |

Each quarter shows up to 4 headlines, worded differently every time:
- one hints at next quarter's event,
- one is a market tip: which good will gain or lose buyers next quarter,
- up to two hint at what rivals are doing right now.

**About 7 in 10 are true** on Normal. The report tells you which ones were.

## Difficulty

| Level | True headlines | Rivals start with | Rivals |
|---|---|---|---|
| Easy | 85% | $900k | Make more mistakes and do not read the market trend. |
| Normal | 70% | $1,050k | Read the trend from the buyers so far, like you. |
| Hard | 55% | $1,250k | Rarely slip and read the market perfectly. |

The same simple bot wins about 70% on Easy, 29% on Normal and 17% on Hard.

## The valley
The roads and the two Exchanges stay put. Every game shuffles which town makes what cheaply and how many sites each town has. Computer players spread out instead of all opening at an Exchange town.

## The rivals and how to read them

Rivals have no fixed roles. Each game, every rival gets a new style: **two things it loves and one it avoids**. No two rivals share a trait in the same game.

| Trait | If it loves it | If it avoids it |
|---|---|---|
| Building | Big builder | Slow to build |
| One good | Sticks to one good | Spreads across goods |
| Rail | Rail lover | Ignores rail |
| Price cuts | Price cutter | Holds prices up |
| Ads | Heavy advertiser | Never advertises |
| Shares | Share buyer | Shuns shares |
| Poaching | Staff poacher | Leaves staff alone |
| Loans | Loves loans | Hates debt |
| Copying | Copies the winner | Goes its own way |

- Styles are hidden during play. The rivals panel shows what each rival has done so far. The final screen shows the true styles.
- Every rival still weighs each move by what it is worth, so it plays sensibly. Its style and its mood that quarter tilt the choice.
- You cannot win by ignoring them. A bot that never looks at rivals wins 2 to 6 games in 100.
- How to use it: a price cutter will take your buyers in a good you share, so match it or sell elsewhere. A copier floods last quarter's best good 2 quarters later. A poacher goes for the leader, so do not lead too early.

## How net worth is counted
Net worth = cash + $200k for each works + $100k for each line + the value of your shares − debt.

- A works costs $300k but only counts as $200k. So it must earn its keep.
- A share is worth 5% of what that rival is worth at the end.
- A bankrupt company is worth $0.

## The debrief
At the end, the game replays your game many times. Each time it swaps one of your moves for a different one and keeps the rest. It then shows the 2 or 3 swaps that would have helped you most.
