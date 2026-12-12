// Rules engine tests. Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const E = require('./load-engine.js');

const PASS = [{ t: 'pass' }, { t: 'pass' }];
const fresh = (seed, good) => E.newGame(seed || 'unit', { playerGood: good || 'steel' });
// A game where no computer player does anything, so one move can be studied alone.
function quiet(s) { const t = JSON.parse(JSON.stringify(s)); t.shocks = []; return t; }
function solo(s, moves, others) {
  const mv = { 0: moves, 1: PASS, 2: PASS, 3: PASS };
  Object.assign(mv, others || {});
  return E.resolve(s, mv);
}

test('setup: four companies, $1,000k, one works each, different goods', () => {
  const s = fresh();
  assert.equal(s.companies.length, 4);
  for (const c of s.companies) { assert.equal(c.cash, 1000); assert.equal(c.debt, 0); assert.equal(c.works.length, 1); }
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

test('a game lasts 12 rounds and ends with a ranking', () => {
  const s = E.playGame('full', { 0: 'solid', 1: 'rival', 2: 'rival', 3: 'rival' });
  assert.ok(s.over);
  assert.equal(s.log.length, 12);
  assert.equal(s.final.length, 4);
  assert.ok(s.final[0].net >= s.final[3].net);
  for (const g of E.GOODS) assert.equal(s.priceHist[g].length, 13);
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
  const more = E.marketCalc(s, 1, { extra: { steel: 60 } }).steel.price;
  const evenMore = E.marketCalc(s, 1, { extra: { steel: 120 } }).steel.price;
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
  assert.equal(s.log[0].cos[0].interest, 16);
  s = solo(quiet(s), [{ t: 'loan', dir: 'take' }, { t: 'loan', dir: 'take' }]);
  assert.equal(s.companies[0].debt, 600);
  assert.equal(s.log[1].cos[0].moves[1].ok, false);
  s = solo(quiet(s), [{ t: 'loan', dir: 'repay' }, { t: 'pass' }]);
  assert.equal(s.companies[0].debt, 400);
});

test('rate rise shock adds 2 points for the rest of the game', () => {
  const s = fresh(); s.shocks = [{ round: 3, type: 'rate' }];
  assert.equal(E.conditions(s, 2).rate, 0.04);
  assert.ok(Math.abs(E.conditions(s, 3).rate - 0.06) < 1e-9);
  assert.ok(Math.abs(E.conditions(s, 12).rate - 0.06) < 1e-9);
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

test('shares cost 5% of the rival plus a 10% premium, and count toward net worth', () => {
  let s = quiet(fresh());
  const price = E.sharePrice(s, 2);
  assert.equal(price, 66); // 5% of $1,200k, plus 10%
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

test('about 70% of headlines are true, and each round shows 2 or 3', () => {
  let n = 0, t = 0;
  for (let i = 0; i < 60; i++) {
    const s = E.playGame('news-' + i);
    for (const r of s.log) { assert.ok(r.news.length >= 2 && r.news.length <= 3); for (const h of r.news) { n++; if (h.truth) t++; } }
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
  const base = solo(s, PASS).log[0].cos[0].goods.steel.price;
  s = solo(s, [{ t: 'ads', good: 'steel' }, { t: 'pass' }]);
  assert.ok(Math.abs(s.log[0].cos[0].goods.steel.price / base - 1.08) < 0.01);
  s = solo(quiet(s), PASS);
  assert.ok(Math.abs(s.log[1].cos[0].goods.steel.price / base - 1.04) < 0.01);
  s = solo(quiet(s), PASS);
  assert.ok(Math.abs(s.log[2].cos[0].goods.steel.price / base - 1) < 0.01);
});

test('know-how: a second works of the same good makes both cheaper to run', () => {
  assert.equal(E.knowHow(1), 0);
  assert.equal(E.knowHow(2), 0.05);
  assert.equal(E.knowHow(9), 0.15);
  let s = quiet(fresh());
  const one = solo(s, PASS).log[0].cos[0].prod;
  s.companies[0].works.push({ good: 'steel', town: 'anvilton', ready: 1 });
  const two = solo(s, PASS).log[0].cos[0].prod;
  assert.ok(Math.abs(two - 2 * one * 0.95) <= 1, one + ' -> ' + two);
});

test('debrief finds a better move than doing nothing all game', () => {
  const snaps = [], actual = [];
  let s = fresh('debrief');
  while (!s.over) { snaps.push(s); actual.push(PASS); s = E.step(s, PASS); }
  const d = E.debriefRound(snaps, actual, 1, E.netWorth(s, 0));
  assert.ok(d && d.gain > 0);
  assert.equal(d.round, 1);
});
