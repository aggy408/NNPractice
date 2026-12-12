# Ironvale: game design

> **The numbers here are being re-tuned.** They match version 0.2.0. The balance table in `README.md` and the `CFG` block at the top of the engine in `index.html` are the source of truth.

## The goal
You run a company in a made-up valley. After 12 quarters (turns), the company with the highest **net worth** wins.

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
There are four goods: coal, steel, cloth and glass.

| Good | Normal price | Buyers per quarter | Cost to make one |
|---|---|---|---|
| Coal | $9k | 28, plus 2 for each steel, cloth or glass works | $4k |
| Steel | $20k | 40 | $8k |
| Cloth | $12k | 48 | $5k |
| Glass | $15k | 42 | $6.5k |

- **Many units for sale means a low price. Few means a high price.**
- The price can go as low as half the normal price and as high as one and a half times.
- Steel, cloth and glass works each burn 2 coal a quarter. So more factories push the coal price up.

## The moves

| Move | Cost | What it does |
|---|---|---|
| Build a works (factory) | $300k | Makes 10 units a quarter. Opens 2 quarters later. |
| Lay a line | $130k | Works at once. Your goods ride free on it. Rivals pay you $1.2k a unit. It counts as $100k at the end. |
| Set price | Free | Low, medium or high for one good. Stays until you change it. |
| Buy ads | $60k | Buyers pay you 8% more this quarter and 4% more next. You sell first in a glut. |
| Loan | Free | Borrow or repay $200k. Limit $600k. Interest is 4% a quarter. |
| Poach staff | $80k | One rival makes 30% less next quarter. You make 20% more. |
| Buy shares | 5% of the rival's worth, plus 10% | You own 5% of that rival. Limit 20% each. |

**Price levels**
- **Low:** 15% under the market price. Sells first when there are too many goods.
- **Medium:** the market price.
- **High:** 15% over. Earns more when goods are scarce, sells last in a glut.

## The map
- There are 9 towns joined by 13 roads.
- Two towns are **Exchanges**. Goods must reach one to be sold.
- A plain road costs $2k a unit for each hop.
- Some towns make one good 15% cheaper.
- Each town has only a few building sites. If two companies want the last one, only one gets it.

## Money
- Every company starts with $1,000k and one works.
- Each quarter you pay $40k overhead and $15k for each running works.
- If you run out of cash you are forced to borrow. If you are already at the loan limit, you go bankrupt and are out.

## Shocks and news
Some quarters bring a shock:

| Shock | What happens |
|---|---|
| Boom | One good gets 40% more buyers for 2 quarters. |
| Slump | Every good gets 25% fewer buyers for 2 quarters. |
| Strike | One good's output drops 40% for 1 quarter. |
| Floods | Plain roads cost double for 1 quarter. Lines are fine. |
| Rate rise | Loan interest goes up 2 points for the rest of the game. |

Each quarter shows 2 or 3 headlines. One hints at next quarter's shock. The others hint at what rivals are doing right now. **About 7 in 10 are true.** The report tells you which ones were.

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
- How to use it: a price cutter will crash a good you share, so sell elsewhere. A copier floods last quarter's best good 2 quarters later. A poacher goes for the leader, so do not lead too early.

## Every move has a catch

| Move | Benefit | Catch |
|---|---|---|
| Works | Earns all game. Each extra works of one good makes it 5% cheaper to make (up to 15%). | Too many of one good and a glut hurts more. |
| Line | Free shipping, tolls of $1.2k a unit, counts as $100k at the end. | Earns nothing if no goods use that road. |
| Ads | Buyers pay 8% more now and 4% more next quarter. First to sell in a glut. | Wears off. Only pays if you sell a lot. |
| Poach | You make 20% more next quarter. The rival makes 30% less. | Extra goods are wasted in a glut. |
| Shares | Worth 5% of the rival at the end. | You pay 10% over, so you lose unless they grow. |
| Loan | Cash now. | Interest every quarter. |

## How net worth is counted
Net worth = cash + $200k for each works + $100k for each line + the value of your shares − debt.

- A works costs $300k but only counts as $200k. So it must earn its keep.
- A share is worth 5% of what that rival is worth at the end.
- A bankrupt company is worth $0.

## The debrief
At the end, the game replays your game many times. Each time it swaps one of your moves for a different one and keeps the rest. It then shows the 2 or 3 swaps that would have helped you most.
