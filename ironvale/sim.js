// Balance runs: node sim.js [games] [seat0]
// seat0 is who sits in the player's chair: random (default), solid or rival.
// The three rivals get a fresh random style in every game.
const E = require('./load-engine.js');
const N = +(process.argv[2] || 1000);
const seat0 = process.argv[3] || 'random';
const ai = { 0: seat0, 1: 'rival', 2: 'rival', 3: 'rival' };
const names = [seat0 + ' (player seat)', 'Bramwell', 'Mimbury', 'Greaves'];
const wins = [0, 0, 0, 0], last = [0, 0, 0, 0], net = [0, 0, 0, 0], bust = [0, 0, 0, 0], works = [0, 0, 0, 0];
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const s = E.playGame('sim-' + i, ai, { difficulty: process.env.LEVEL }); // LEVEL=easy or hard to test a level
  const rk = s.final;
  wins[rk[0].id]++; last[rk[3].id]++;
  s.companies.forEach((c) => { net[c.id] += E.netWorth(s, c.id); if (c.bankrupt) bust[c.id]++; works[c.id] += c.works.length; });
}
console.log(N + ' games, ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
console.log('seat'.padEnd(24) + 'win%'.padStart(7) + 'last%'.padStart(7) + 'avg net'.padStart(9) + 'bust%'.padStart(7) + 'works'.padStart(7));
for (let i = 0; i < 4; i++) {
  console.log(names[i].padEnd(24) + (100 * wins[i] / N).toFixed(1).padStart(7) + (100 * last[i] / N).toFixed(1).padStart(7)
    + Math.round(net[i] / N).toString().padStart(9) + (100 * bust[i] / N).toFixed(1).padStart(7) + (works[i] / N).toFixed(1).padStart(7));
}
if (process.argv[4]) {
  const s = E.playGame('sim-7', ai);
  for (const g of E.GOODS) console.log(g, s.priceHist[g].join(' '));
  s.log.forEach((r) => console.log(r.round, r.shock ? r.shock.type : '-', [0,1,2,3].map((i) => r.cos[i] ? r.cos[i].moves.map((m) => (m.ok ? '' : '!') + E.describeMove(m.m)).join(' + ') + ' [' + r.cos[i].profit + '/' + r.cos[i].net + ']' : 'X').join(' | ')));
}
