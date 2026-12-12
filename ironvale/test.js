// Rules engine tests. Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const E = require('./load-engine.js');

const PASS = [{ t: 'pass' }, { t: 'pass' }];
// Tests use the classic valley so towns are known. Real games shuffle the valley.
const fresh = (seed, good) => E.newGame(seed || 'unit', { playerGood: good || 'steel', classic: true, rounds: 12 });
// A game where no computer player does anything, so one move can be studied alone.
function quiet(s) { const t = JSON.parse(JSON.stringify(s)); t.shocks = []; return t; }
function solo(s, moves, others) {
  const mv = { 0: moves, 1: PASS, 2: PASS, 3: PASS };
  Object.assign(mv, others || {});
  return E.resolve(s, mv);
}

test('setup: four companies, one works each, different goods; rivals get a little more cash on Normal', () => {
  const s = fresh();
  assert.equal(s.companies.length, 4);
  for (const c of s.companies) { assert.equal(c.cash, c.id === 0 ? 1000 : 1050); assert.equal(c.debt, 0); assert.equal(c.works.length, 1); }
  assert.equal(new Set(s.companies.map((c) => c.works[0].good)).size, 4);
  assert.equal(s.companies[0].works[0].good, 'steel');
  assert.equal(E.netWorth(s, 0), 1200);
});

test('same seed and moves give the same game; state is never changed in place', () => {
  const a = fresh('det'), frozen = JSON.stringify(a);
  const b = E.step(a, [{ t: 'loan', dir: 'take' }, { t: 'build', good: 'coal', town: 'cinderby' }]);
  assert.equal(JSON.stringify(a), frozen);
  const c = E.step(fresh('det'), [{ t: 'loan', dir: 'take' }, { t: 'build', good: 'coal', town: 'cinderby' }]);
  assert.deepEqual(b, c);
  assert.notDeepEqual(E.playGame('x1').final, E.playGame('x2').final);
});

test('a standard game lasts 16 quarters, a short one 12, and both end with a ranking', () => {
  const s = E.playGame('full', { 0: 'solid', 1: 'rival', 2: 'rival', 3: 'rival' });
  assert.ok(s.over);
  assert.equal(s.log.length, 16);
  assert.equal(E.gameRounds(s), 16);
  assert.equal(s.final.length, 4);
  assert.ok(s.final[0].net >= s.final[3].net);
  for (const g of E.GOODS) assert.equal(s.priceHist[g].length, 17);
  const short = E.playGame('full', { 0: 'solid', 1: 'rival', 2: 'rival', 3: 'rival' }, { rounds: 'short' });
  assert.equal(short.log.length, 12);
  assert.equal(E.gameRounds(short), 12);
  assert.ok(short.shocks.every((x) => x.round <= 12));
});

test('a works takes 2 rounds to build before it makes anything', () => {
  let s = quiet(fresh());
  s = solo(s, [{ t: 'build', good: 'cloth', town: 'weftbury' }, { t: 'pass' }]);
  assert.equal(s.companies[0].cash < 1000 - 300 + 400, true);
  assert.equal(s.log[0].cos[0].goods.cloth, undefined);
  s = solo(quiet(s), PASS);
  assert.equal(s.log[1].cos[0].goods.cloth, undefined);
  s = solo(quiet(s), PASS);
  assert.equal(s.log[2].cos[0].goods.cloth.made, 10);
});

test('more units for sale pushes the price down, fewer pushes it up', () => {
  const s = quiet(fresh());
  const base = E.marketCalc(s, 1).steel.price;
  const more = E.marketCalc(s, 1, { extra: { steel: 4 } }).steel.price;
  const evenMore = E.marketCalc(s, 1, { extra: { steel: 12 } }).steel.price;
  assert.ok(more < base && evenMore < more);
  assert.ok(evenMore >= E.GOOD.steel.base * E.CFG.priceLo);
  assert.ok(base <= E.GOOD.steel.base * E.CFG.priceHi);
});

test('in a glut the low price sells more units than the high price', () => {
  const s = quiet(fresh());
  s.companies[1].works = [{ good: 'steel', town: 'forgewick', ready: 1 }];
  s.companies[0].works = [{ good: 'steel', town: 'anvilton', ready: 1 }];
  s.companies[2].works = []; s.companies[3].works = [];
  for (let i = 0; i < 6; i++) { s.companies[2].works.push({ good: 'steel', town: 'cinderby', ready: 1 }); }
  s.companies[0].price.steel = 'low'; s.companies[1].price.steel = 'high';
  const m = E.marketCalc(s, 1).steel;
  assert.ok(m.sold[0] > m.sold[1]);
  assert.ok(m.sold[0] <= m.caps[0] + 1e-9);
});

test('loans: limit of $600k and interest every round', () => {
  let s = quiet(fresh());
  s = solo(s, [{ t: 'loan', dir: 'take' }, { t: 'loan', dir: 'take' }]);
  assert.equal(s.companies[0].debt, 400);
  assert.equal(s.log[0].cos[0].interest, 12); // 3% of $400k
  s = solo(quiet(s), [{ t: 'loan', dir: 'take' }, { t: 'loan', dir: 'take' }]);
  assert.equal(s.companies[0].debt, 600);
  assert.equal(s.log[1].cos[0].moves[1].ok, false);
  s = solo(quiet(s), [{ t: 'loan', dir: 'repay' }, { t: 'pass' }]);
  assert.equal(s.companies[0].debt, 400);
});

test('rate rise shock adds 2 points for the rest of the game', () => {
  const s = fresh(); s.shocks = [{ round: 3, type: 'rate' }];
  assert.equal(E.conditions(s, 2).rate, 0.03);
  assert.ok(Math.abs(E.conditions(s, 3).rate - 0.05) < 1e-9);
  assert.ok(Math.abs(E.conditions(s, 12).rate - 0.05) < 1e-9);
});

test('boom, slump, strike and flood change the right things for the right time', () => {
  const s = fresh();
  s.shocks = [{ round: 2, type: 'boom', good: 'glass' }, { round: 5, type: 'slump' }, { round: 8, type: 'strike', good: 'coal' }, { round: 9, type: 'flood' }];
  assert.equal(E.conditions(s, 2).demand.glass, 1.4);
  assert.equal(E.conditions(s, 3).demand.glass, 1.4);
  assert.equal(E.conditions(s, 4).demand.glass, 1);
  assert.equal(E.conditions(s, 6).demand.steel, 0.75);
  assert.equal(E.conditions(s, 8).output.coal, 0.6);
  assert.equal(E.conditions(s, 9).output.coal, 1);
  assert.equal(E.conditions(s, 9).cart, 2);
});

test('out of cash and credit means bankrupt and out', () => {
  let s = quiet(fresh());
  s.companies[0].cash = 5; s.companies[0].debt = 600; s.companies[0].works = [];
  s = solo(s, PASS);
  assert.ok(s.companies[0].bankrupt);
  assert.equal(E.netWorth(s, 0), 0);
  assert.ok(s.over); // the human is out, so the game stops
  assert.equal(s.final[3].id, 0);
});

test('a company short of cash is forced to borrow before it goes bust', () => {
  let s = quiet(fresh());
  s.companies[0].cash = 5; s.companies[0].works = [];
  s = solo(s, PASS);
  assert.equal(s.companies[0].bankrupt, false);
  assert.equal(s.companies[0].debt, 200);
});

test('poaching cuts the rival output next round only', () => {
  let s = quiet(fresh());
  s = solo(s, [{ t: 'poach', target: 1 }, { t: 'pass' }]);
  const g = s.companies[1].works[0].good;
  assert.equal(s.log[0].cos[1].goods[g].made, 10);
  s = solo(quiet(s), PASS);
  assert.equal(s.log[1].cos[1].goods[g].made, 7);
  s = solo(quiet(s), PASS);
  assert.equal(s.log[2].cos[1].goods[g].made, 10);
});

test('shares cost 5% of the rival plus a 15% premium, and count toward net worth', () => {
  let s = quiet(fresh());
  const price = E.sharePrice(s, 2);
  assert.equal(price, 72); // 5% of $1,250k, plus 15%
  s = solo(s, [{ t: 'shares', target: 2 }, { t: 'pass' }]);
  assert.equal(s.companies[0].shares[2], 0.05);
  assert.equal(E.netWorth(s, 0), Math.round(E.book(s, 0) + 0.05 * E.book(s, 2)));
  for (let i = 0; i < 4; i++) s = solo(quiet(s), [{ t: 'shares', target: 2 }, { t: 'pass' }]);
  assert.equal(s.companies[0].shares[2], 0.2); // capped at 20%
});

test('two companies cannot take the same last site; the loser keeps the money', () => {
  let s = quiet(fresh());
  const mv = [{ t: 'build', good: 'glass', town: 'varnsey' }, { t: 'pass' }];
  s = solo(s, mv, { 1: mv });
  const ok = [s.log[0].cos[0].moves[0].ok, s.log[0].cos[1].moves[0].ok];
  assert.equal(ok.filter(Boolean).length, 1);
  const loser = ok[0] ? 1 : 0;
  assert.equal(s.companies[loser].works.length, 1);
});

test('lines: owner ships free, rivals pay the owner a toll, bare roads cost cartage', () => {
  let s = quiet(fresh('lines', 'steel')); // steel starts in Anvilton, 2 hops from an Exchange
  assert.equal(Math.round(E.route(s, 0, 'anvilton', 1).cost), 4);
  s.lines[2] = 1; s.lines[0] = 1; // rival owns Sootholm-Anvilton and Highmarket-Sootholm
  assert.ok(Math.abs(E.route(s, 0, 'anvilton', 1).cost - 2.4) < 0.01);
  assert.ok(E.route(s, 1, 'anvilton', 1).cost < 0.01);
  const after = solo(s, PASS);
  assert.ok(after.log[0].cos[1].tolls > 0);
  assert.equal(after.log[0].cos[0].ship, 24); // 10 units x 2 hops x $1.2k toll
  assert.ok(after.log[0].cos[1].tolls >= 24);
});

test('illegal moves are refused and cost nothing', () => {
  let s = quiet(fresh());
  s.companies[0].cash = 100;
  s = solo(s, [{ t: 'build', good: 'coal', town: 'cinderby' }, { t: 'poach', target: 0 }]);
  assert.equal(s.log[0].cos[0].moves[0].ok, false);
  assert.equal(s.log[0].cos[0].moves[1].ok, false);
  assert.equal(s.companies[0].works.length, 1);
  for (const m of E.legalMoves(fresh(), 0)) assert.ok(E.describeMove(m).length > 0);
});

test('about 70% of headlines are true, and each round shows 2 to 4', () => {
  let n = 0, t = 0;
  for (let i = 0; i < 60; i++) {
    const s = E.playGame('news-' + i);
    for (const r of s.log) { assert.ok(r.news.length >= 2 && r.news.length <= 4); for (const h of r.news) { n++; if (h.truth) t++; } }
  }
  assert.ok(t / n > 0.64 && t / n < 0.76, 'truth rate ' + t / n);
});

test('computer players lock in moves before the human picks', () => {
  const s = fresh('lock');
  const a = E.step(s, PASS), b = E.step(s, [{ t: 'poach', target: 1 }, { t: 'ads', good: 'steel' }]);
  for (const id of [1, 2, 3]) assert.deepEqual(a.log[0].cos[id].moves.map((m) => m.m), b.log[0].cos[id].moves.map((m) => m.m));
});

test('rivals get a new style every game, and no two rivals share a trait', () => {
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const s = fresh('style-' + i);
    const all = [];
    for (const id of [1, 2, 3]) {
      const T = s.traits[id];
      assert.equal(T.love.length, 2);
      all.push(T.love[0], T.love[1], T.hate);
      assert.ok(E.traitText(s, id).length > 0);
    }
    assert.equal(new Set(all).size, 9);
    seen.add(E.traitText(s, 1));
  }
  assert.ok(seen.size > 20, 'styles should vary between games, got ' + seen.size);
});

test('a style shows in how a rival plays: rail lovers lay more lines than rail avoiders', () => {
  let love = 0, loveN = 0, hate = 0, hateN = 0;
  for (let i = 0; i < 80; i++) {
    const s = E.playGame('rail-' + i);
    for (const id of [1, 2, 3]) {
      let n = 0;
      for (const e in s.lines) if (s.lines[e] === id) n++;
      if (s.traits[id].love.includes('railman')) { love += n; loveN++; }
      if (s.traits[id].hate === 'railman') { hate += n; hateN++; }
    }
  }
  assert.ok(loveN > 5 && hateN > 5);
  assert.ok(love / loveN > hate / hateN + 0.5, love / loveN + ' vs ' + hate / hateN);
});

test('ads lift the price you get this quarter and next, then wear off', () => {
  let s = quiet(fresh());
  const lift = (st, i) => st.log[i].cos[0].goods.steel.price / st.log[i].prices.steel.after;
  s = solo(s, [{ t: 'ads', good: 'steel' }, { t: 'pass' }]);
  assert.ok(Math.abs(lift(s, 0) - 1.08) < 0.02);
  s = solo(quiet(s), PASS);
  assert.ok(Math.abs(lift(s, 1) - 1.04) < 0.02);
  s = solo(quiet(s), PASS);
  assert.ok(Math.abs(lift(s, 2) - 1) < 0.02);
});

test('skill: your home good is cheaper to make than a new one, and practice makes it cheaper', () => {
  let s = quiet(fresh()); // the player starts as a steel maker
  const me = s.companies[0];
  assert.equal(E.skillName(me, 'steel'), 'Skilled');
  assert.equal(E.skillName(me, 'cloth'), 'New to it');
  assert.ok(Math.abs(E.skillMult(me, 'steel') - 1) < 1e-9);
  assert.ok(Math.abs(E.skillMult(me, 'cloth') - 1.15) < 1e-9);
  // a cloth works in the same town costs a steel maker more to run than it costs a cloth maker
  const clothCo = s.companies.find((c) => c.works[0].good === 'cloth');
  const town = clothCo.works[0].town;
  me.works = [{ good: 'cloth', town, ready: 1 }];
  const r = solo(s, PASS).log[0];
  assert.ok(Math.abs(r.cos[0].prod / r.cos[clothCo.id].prod - 1.15) < 0.02, r.cos[0].prod + ' vs ' + r.cos[clothCo.id].prod);
  // practice: 6 quarters of making steel takes a skilled maker to master
  s = quiet(fresh());
  for (let i = 0; i < 6; i++) s = solo(quiet(s), PASS);
  assert.equal(E.skillName(s.companies[0], 'steel'), 'Master');
  assert.ok(Math.abs(E.skillMult(s.companies[0], 'steel') - 0.85) < 1e-9);
  assert.equal(E.skillName(s.companies[0], 'glass'), 'New to it');
});

test('bidding war: the higher bid wins the last site and pays it; a lone bidder pays nothing extra', () => {
  let s = quiet(fresh()); // Varnsey has 1 site
  let r = E.resolve(s, { 0: [{ t: 'build', good: 'steel', town: 'varnsey', bid: 50 }, { t: 'pass' }], 1: [{ t: 'build', good: 'coal', town: 'varnsey', bid: 100 }, { t: 'pass' }], 2: PASS, 3: PASS });
  assert.equal(r.log[0].cos[1].moves[0].ok, true);
  assert.equal(r.log[0].cos[1].moves[0].paid, 100);
  assert.equal(r.log[0].cos[1].capex, 400);
  assert.equal(r.log[0].cos[0].moves[0].ok, false);
  assert.match(r.log[0].cos[0].moves[0].why, /outbid/);
  assert.equal(r.log[0].cos[0].capex, 0);
  // nobody else wants it: the bid is not charged
  r = solo(s, [{ t: 'build', good: 'steel', town: 'varnsey', bid: 100 }, { t: 'pass' }]);
  assert.equal(r.log[0].cos[0].moves[0].ok, true);
  assert.equal(r.log[0].cos[0].capex, 300);
  // two bidders, three free sites: no war
  r = E.resolve(s, { 0: [{ t: 'build', good: 'steel', town: 'weftbury', bid: 50 }, { t: 'pass' }], 1: [{ t: 'build', good: 'coal', town: 'weftbury', bid: 100 }, { t: 'pass' }], 2: PASS, 3: PASS });
  assert.equal(r.log[0].cos[0].capex, 300);
  assert.equal(r.log[0].cos[1].capex, 300);
});

test('a different valley each game: cheap goods and site counts move, starts stay fair', () => {
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const s = E.newGame('valley-' + i);
    const v = s.valley;
    seen.add(JSON.stringify(v.spec));
    assert.notEqual(v.spec.highmarket && v.spec.highmarket === v.spec.varnsey, true);
    for (const t of E.TOWNS) { assert.ok(E.townSlots(s, t.id) >= 1 && E.townSlots(s, t.id) <= 4); assert.ok(E.freeSlots(s, t.id) >= 0); }
    for (const c of s.companies) {
      const w = c.works[0];
      assert.equal(E.townSpec(s, w.town), w.good); // everyone starts in a town that makes their good cheaply
      assert.equal(E.TOWN[w.town].exchange, false); // and nobody starts on an Exchange
    }
  }
  assert.ok(seen.size > 30);
  assert.equal(fresh().valley, null);
});

test('markets start near balance, and buyers grow over the game', () => {
  for (let i = 0; i < 20; i++) {
    const s = quiet(fresh('bal-' + i));
    const m = E.marketCalc(s, 1);
    for (const g of E.GOODS) {
      const ratio = m[g].D / m[g].S;
      assert.ok(ratio > 0.85 && ratio < 1.65, g + ' starts at ' + ratio);
    }
    assert.ok(E.demandBase(s, 'cloth', 12) > 2 * E.demandBase(s, 'cloth', 1));
    assert.ok(E.demandBase(s, 'coal', 12) > 1.5 * E.demandBase(s, 'coal', 1));
  }
});

test('each good behaves differently, and every game has its own curves', () => {
  assert.ok(E.GOOD.steel.elastic > E.GOOD.cloth.elastic);
  const a = fresh('curve-a'), b = fresh('curve-b');
  assert.notEqual(E.demandBase(a, 'steel', 8), E.demandBase(b, 'steel', 8));
  // glass is quiet early, then takes off
  let early = 0, late = 0;
  for (let i = 0; i < 20; i++) { const s = fresh('glass-' + i); early += E.demandBase(s, 'glass', 4) - E.demandBase(s, 'glass', 1); late += E.demandBase(s, 'glass', 12) - E.demandBase(s, 'glass', 8); }
  assert.ok(late > 3 * early, early + ' then ' + late);
});

test('upkeep rises with every extra works', () => {
  assert.equal(E.upkeepFor(1), 15);
  assert.equal(E.upkeepFor(2), 38);
  assert.equal(E.upkeepFor(4), 108);
  let s = quiet(fresh());
  assert.equal(solo(s, PASS).log[0].cos[0].upkeep, 15);
  s.companies[0].works.push({ good: 'steel', town: 'anvilton', ready: 1 }, { good: 'cloth', town: 'loomstead', ready: 1 });
  assert.equal(solo(s, PASS).log[0].cos[0].upkeep, E.upkeepFor(3));
});

test('shipping lanes cut: a closed Exchange sends goods to the other one', () => {
  const s = fresh('block', 'glass'); // glass starts in Glazebrook, 1 hop from Varnsey
  s.shocks = [{ round: 1, type: 'blockade', town: 'varnsey' }];
  assert.equal(E.route(s, 0, 'glazebrook', 1).to, 'varnsey');
  const far = E.route(s, 0, 'glazebrook', 1, null, 'varnsey');
  assert.equal(far.to, 'highmarket');
  assert.ok(far.cost > E.route(s, 0, 'glazebrook', 1).cost);
  const open = solo(quiet(s), PASS).log[0].cos[0].ship;
  assert.ok(solo(s, PASS).log[0].cos[0].ship > open);
  assert.equal(E.conditions(s, 2).closed, null);
});

test('civil unrest halves the works in one town for 2 quarters', () => {
  const s = fresh('unrest', 'steel');
  s.shocks = [{ round: 1, type: 'unrest', town: 'anvilton' }];
  assert.equal(solo(s, PASS).log[0].cos[0].goods.steel.made, 5);
  assert.equal(E.conditions(s, 2).town.anvilton, 0.5);
  assert.equal(E.conditions(s, 3).town.anvilton, undefined);
});

test('a sales tax takes 15% of that good; a windfall tax takes 10% of the richest cash', () => {
  let s = fresh('tax', 'steel');
  s.shocks = [{ round: 1, type: 'tariff', good: 'steel' }];
  let r = solo(s, PASS).log[0];
  assert.ok(Math.abs(r.cos[0].tax - 0.15 * r.cos[0].rev) <= 1);
  assert.equal(r.cos[1].tax, 0);
  s = fresh('tax', 'steel');
  s.shocks = [{ round: 1, type: 'windfall' }];
  s.companies[2].cash = 2000;
  r = solo(s, PASS).log[0];
  assert.equal(r.cos[2].tax, 200);
  assert.equal(r.cos[0].tax, 0);
});

test('selling a works pays $150k, frees the site and stops its upkeep', () => {
  let s = quiet(fresh());
  s.companies[0].works.push({ good: 'cloth', town: 'loomstead', ready: 1 });
  const cash = s.companies[0].cash, free = E.freeSlots(s, 'loomstead'), net = E.netWorth(s, 0);
  assert.ok(E.legalMoves(s, 0).some((m) => m.t === 'sell' && m.good === 'cloth'));
  const keep = solo(s, PASS);
  const sold = solo(s, [{ t: 'sell', good: 'cloth', town: 'loomstead' }, { t: 'pass' }]);
  assert.equal(sold.companies[0].works.length, 1);
  assert.equal(E.freeSlots(sold, 'loomstead'), free + 1);
  assert.equal(sold.log[0].cos[0].upkeep, E.upkeepFor(1));
  assert.equal(sold.log[0].cos[0].goods.cloth, undefined); // nothing made this quarter
  assert.ok(sold.companies[0].cash > keep.companies[0].cash + 100); // the $150k, less what the works would have earned
  assert.equal(keep.companies[0].works.length, 2);
  // a works still being built cannot be sold
  s = quiet(fresh());
  s = solo(s, [{ t: 'build', good: 'glass', town: 'weftbury' }, { t: 'pass' }]);
  const r = solo(quiet(s), [{ t: 'sell', good: 'glass', town: 'weftbury' }, { t: 'pass' }]);
  assert.equal(r.log[1].cos[0].moves[0].ok, false);
});

test('buyers shop on price: a rival who undercuts you takes your sales when goods outnumber buyers', () => {
  const s = quiet(fresh());
  s.companies[0].works = [{ good: 'steel', town: 'anvilton', ready: 1 }, { good: 'steel', town: 'anvilton', ready: 1 }];
  s.companies[1].works = [{ good: 'steel', town: 'forgewick', ready: 1 }, { good: 'steel', town: 'forgewick', ready: 1 }];
  s.companies[2].works = []; s.companies[3].works = [];
  const even = E.marketCalc(s, 1).steel; // 40 for sale, far fewer buyers
  assert.ok(Math.abs(even.sold[0] - even.sold[1]) < 0.01);
  s.companies[1].price.steel = 'low';
  const cut = E.marketCalc(s, 1).steel;
  assert.ok(cut.sold[1] > even.sold[1] * 1.2, 'the cutter sells more');
  assert.ok(cut.sold[0] < even.sold[0] * 0.8, 'you sell less');
  assert.ok(cut.sold[0] > 0, 'loyal buyers stay');
  assert.ok(Math.abs(cut.sold[0] + cut.sold[1] - Math.min(cut.D, cut.S)) < 0.01);
});

test('a high price angers buyers: sales fall quarter after quarter, a fair price wins them back', () => {
  let s = quiet(fresh());
  s = solo(s, [{ t: 'price', good: 'steel', level: 'high' }, { t: 'pass' }]);
  assert.equal(s.companies[0].anger.steel, 2); // 1 for the rise, 1 for the quarter at High
  const sold = [s.log[0].cos[0].goods.steel.sold / s.log[0].cos[0].goods.steel.made];
  for (let i = 1; i < 4; i++) { s = solo(quiet(s), PASS); sold.push(s.log[i].cos[0].goods.steel.sold / s.log[i].cos[0].goods.steel.made); }
  assert.ok(sold[3] < sold[1] && sold[1] < sold[0], sold.join(' '));
  assert.equal(s.companies[0].anger.steel, 5);
  assert.ok(sold[3] < 0.8);
  s = solo(quiet(s), [{ t: 'price', good: 'steel', level: 'low' }, { t: 'ads', good: 'steel' }]);
  assert.equal(s.companies[0].anger.steel, 1); // ads calm 2, a quarter at Low calms 2
});

test('shares pay a dividend out of the rival cash, and 15% buys true inside news', () => {
  let s = quiet(fresh());
  s.companies[0].shares = { 2: 0.1 };
  const r = solo(s, PASS).log[0];
  assert.ok(r.cos[2].profit > 0);
  assert.ok(r.cos[0].div > 0);
  assert.ok(Math.abs(r.cos[0].div - r.cos[2].divPaid) <= 1);
  assert.ok(Math.abs(r.cos[0].div - 0.1 * 0.5 * (r.cos[2].profit + r.cos[2].divPaid)) <= 1);
  let inside = 0, rounds = 0;
  for (let i = 0; i < 10; i++) {
    let g = fresh('seat-' + i);
    g.companies[0].shares = { 1: 0.15 };
    g = E.step(g, PASS);
    while (!g.over && !g.companies[1].bankrupt && g.round < 8) {
      rounds++;
      const n = g.pending.news.find((x) => x.who === 1);
      assert.ok(n && n.inside && n.truth, 'board seat gives a true headline every quarter');
      inside++;
      g = E.step(g, PASS);
    }
  }
  assert.ok(inside === rounds && rounds > 20);
});

test('difficulty changes the news, the rivals and their cash', () => {
  const e = E.newGame('lvl', { difficulty: 'easy' }), n = E.newGame('lvl'), h = E.newGame('lvl', { difficulty: 'hard' });
  assert.ok(E.newsTruth(e) > E.newsTruth(n) && E.newsTruth(n) > E.newsTruth(h));
  assert.ok(e.companies[1].cash < n.companies[1].cash && n.companies[1].cash < h.companies[1].cash);
  assert.equal(e.companies[0].cash, h.companies[0].cash);
  const wins = {};
  for (const lvl of ['easy', 'hard']) {
    wins[lvl] = 0;
    for (let i = 0; i < 60; i++) if (E.playGame('lv-' + i, { 0: 'solid', 1: 'rival', 2: 'rival', 3: 'rival' }, { difficulty: lvl }).final[0].id === 0) wins[lvl]++;
  }
  assert.ok(wins.easy > wins.hard + 6, 'easy ' + wins.easy + ' vs hard ' + wins.hard);
});

test('buyers wander a little each quarter, and a longer game stretches the same curve', () => {
  const s = fresh('drift');
  let big = 0;
  for (let q = 1; q <= 12; q++) for (const g of E.GOODS) {
    const d = E.drift(s, g, q);
    assert.ok(Math.abs(d) <= 0.15 + 1e-9);
    if (q > 1) big = Math.max(big, Math.abs(d - E.drift(s, g, q - 1)));
  }
  assert.ok(big > 0.02 && big < 0.12, 'largest step ' + big);
  // same seed, 16 quarters: the last quarter sits on the same point of the curve as quarter 12 of a short game
  const a = E.newGame('len', { rounds: 12 }), b = E.newGame('len', { rounds: 16 });
  const clean = (st, g, q) => E.demandBase(st, g, q) / (1 + E.drift(st, g, q));
  for (const g of E.GOODS) assert.ok(Math.abs(clean(a, g, 12) - clean(b, g, 16)) < 0.01);
});

test('each company has slightly good or bad quarters; tests and previews stay exact', () => {
  let s = E.newGame('jit', { playerGood: 'steel' });
  assert.equal(s.jitter, 0.05);
  s.shocks = [];
  const made = [];
  for (let i = 0; i < 6; i++) { s = E.resolve(s, { 0: PASS, 1: PASS, 2: PASS, 3: PASS }); made.push(s.log[i].cos[0].goods.steel.made); }
  assert.ok(made.every((x) => x >= 9.5 - 1e-9 && x <= 10.5 + 1e-9), made.join(' '));
  assert.ok(new Set(made).size > 2, made.join(' '));
  assert.equal(E.marketCalc(s, s.round).steel.caps[0], 10); // a preview shows the plain number
  assert.equal(fresh().jitter, 0);
});

test('a cheap town makes its good 30% cheaper', () => {
  const s = fresh();
  assert.ok(Math.abs(E.prodCost('steel', 'anvilton', s) / E.prodCost('steel', 'loomstead', s) - 0.7) < 1e-9);
});

test('the pick order is shown before the quarter and is the order used', () => {
  const s = fresh('order');
  assert.equal(s.pending.order.length, 4);
  assert.deepEqual(s.pending.order.slice().sort(), [0, 1, 2, 3]);
  // two equal bids for one last site: the earlier company in the order gets it
  const a = s.pending.order[0], b = s.pending.order[1];
  const mv = { 0: PASS, 1: PASS, 2: PASS, 3: PASS };
  mv[a] = [{ t: 'build', good: 'coal', town: 'varnsey', bid: 50 }, { t: 'pass' }];
  mv[b] = [{ t: 'build', good: 'coal', town: 'varnsey', bid: 50 }, { t: 'pass' }];
  const r = E.resolve(quiet(s), mv).log[0];
  assert.equal(r.cos[a].moves[0].ok, true);
  assert.equal(r.cos[b].moves[0].ok, false);
});

test('daily seed, skill scores and the share line', () => {
  assert.equal(E.dailySeed('2026-12-12'), 'daily-2026-12-12');
  let s = E.newGame(E.dailySeed('2026-12-12'), { daily: '2026-12-12', difficulty: 'hard', rounds: 'short' });
  while (!s.over) s = E.step(s, E.pendingAdvice ? [] : [{ t: 'price', good: s.companies[0].works[0] ? s.companies[0].works[0].good : 'coal', level: 'med' }, { t: 'pass' }]);
  const sc = E.skillScores(s);
  assert.ok(sc.market.total >= 10 && sc.market.right <= sc.market.total);
  assert.ok(sc.rivals.right <= sc.rivals.total);
  assert.ok(sc.notes.market.length > 10 && sc.notes.rivals.length > 10);
  const line = E.shareLine(s);
  assert.match(line, /Daily valley 2026-12-12 · Hard · 12 quarters/);
  assert.match(line, /of 4 · net worth \$/);
  assert.match(line, /Market calls \d+\/\d+ · Rival calls \d+\/\d+/);
  assert.match(E.shareLine(E.playGame('rnd', { 0: 'solid', 1: 'rival', 2: 'rival', 3: 'rival' })), /Random valley · Normal · 16 quarters/);
  // a failed build because a rival took the site counts against rival calls
  let g = quiet(fresh());
  g = E.resolve(g, { 0: [{ t: 'build', good: 'steel', town: 'varnsey' }, { t: 'pass' }], 1: [{ t: 'build', good: 'coal', town: 'varnsey', bid: 50 }, { t: 'pass' }], 2: PASS, 3: PASS });
  const lost = E.skillScores(g).rivals;
  assert.equal(lost.total - lost.right, 1);
});

test('plumbing for the screen: typed notes, rumour targets, lost bids, no peeking at the future', () => {
  const s = fresh();
  s.shocks = [{ round: 1, type: 'unrest', town: 'anvilton' }, { round: 1, type: 'tariff', good: 'steel' }];
  const next = solo(s, PASS);
  const notes = E.activeNotes(next);
  assert.deepEqual(notes.map((n) => n.type), ['unrest', 'tariff']);
  assert.equal(notes[0].town, 'anvilton');
  assert.equal(notes[1].good, 'steel');
  assert.ok(notes.every((n) => n.text.length > 10));
  // a true rumour names what it is about
  let seen = 0;
  for (let i = 0; i < 30 && !seen; i++) {
    const g = E.newGame('rum-' + i);
    const n = g.pending.news.find((x) => x.kind === 'shock');
    if (n.truth && n.shock && (n.shock.town || n.shock.good)) { const real = g.shocks.find((x) => x.round === 2); assert.equal(n.shock.type, real.type); seen++; }
  }
  assert.equal(seen, 1);
  // a lost bid is flagged
  const r = E.resolve(quiet(fresh()), { 0: [{ t: 'build', good: 'steel', town: 'varnsey' }, { t: 'pass' }], 1: [{ t: 'build', good: 'coal', town: 'varnsey', bid: 50 }, { t: 'pass' }], 2: PASS, 3: PASS }).log[0];
  assert.equal(r.cos[0].moves[0].lost, true);
  assert.equal(r.cos[0].moves[0].fought, true);
  assert.equal(r.cos[1].moves[0].lost, undefined);
  // the forecast the screen can call is the trend guess, whatever it asks for
  const g = E.newGame('peek', { difficulty: 'hard' });
  assert.equal(E.forecast(g, 'cloth', 9, 'true'), E.forecast(g, 'cloth', 9));
  assert.notEqual(E.forecast(g, 'cloth', 9), E.demandBase(g, 'cloth', 9));
});

test('the debrief says why, with numbers from the replay', () => {
  const snaps = [], actual = [];
  let s = fresh('why');
  while (!s.over) { snaps.push(s); actual.push(PASS); s = E.step(s, PASS); }
  const d = E.debriefRound(snaps, actual, 2, E.netWorth(s, 0));
  assert.ok(d && d.gain > 0);
  assert.ok(d.why && d.why.length > 30 && /\d/.test(d.why), d.why);
  assert.equal(d.end, undefined);
});

test('debrief finds a better move than doing nothing all game', () => {
  const snaps = [], actual = [];
  let s = fresh('debrief');
  while (!s.over) { snaps.push(s); actual.push(PASS); s = E.step(s, PASS); }
  const d = E.debriefRound(snaps, actual, 1, E.netWorth(s, 0));
  assert.ok(d && d.gain > 0);
  assert.equal(d.round, 1);
});
