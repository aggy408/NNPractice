// Plays the real game in a real browser and checks the screen.
// Run: node playtest.js [screenshot-folder]
// Needs Playwright with Chromium. Exits with code 1 if any check fails.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const URL = 'file://' + path.join(__dirname, 'index.html');
const SHOTS = process.argv[2] ? path.resolve(process.argv[2]) : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const LAPTOPS = [[1440, 800], [1280, 680]];
const problems = [];
const ok = (cond, what) => { console.log((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) problems.push(what); };

async function newPage(browser, w, h, extra) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }, extra || {}));
  const pg = await ctx.newPage();
  pg.errs = [];
  pg.on('console', (m) => { if (m.type() === 'error') pg.errs.push(m.text()); });
  pg.on('pageerror', (e) => pg.errs.push('PAGEERROR ' + e.message));
  return pg;
}
const shot = async (pg, name) => { if (SHOTS) { await pg.waitForTimeout(700); await pg.screenshot({ path: path.join(SHOTS, name + '.png') }); } };

// Nothing may scroll or be cut off on a laptop screen.
async function fit(pg, tag) {
  const r = await pg.evaluate(() => {
    const out = [];
    if (document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth) out.push('page scrolls');
    document.querySelectorAll('#markets,#map,#rivals,#dock,.mv,header,.mk,.rv,.opts,.types,.mvh,.endbox').forEach((p) => {
      if (p.scrollHeight > p.clientHeight + 1) out.push((p.id || p.className) + ' cut off by ' + (p.scrollHeight - p.clientHeight) + 'px');
      if (p.scrollWidth > p.clientWidth + 1) out.push((p.id || p.className) + ' too wide by ' + (p.scrollWidth - p.clientWidth) + 'px');
    });
    const d = document.getElementById('dock').getBoundingClientRect(); if (d.bottom > innerHeight + 1) out.push('dock below screen');
    const tb = document.getElementById('tbox');
    if (tb) {
      const q = tb.getBoundingClientRect(); if (q.left < 0 || q.top < 0 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) out.push('tutorial box off screen');
      const hole = document.querySelector('.thole').getBoundingClientRect();
      const overlap = Math.max(0, Math.min(q.right, hole.right) - Math.max(q.left, hole.left)) * Math.max(0, Math.min(q.bottom, hole.bottom) - Math.max(q.top, hole.top));
      if (overlap > 400 && hole.width * hole.height < innerWidth * innerHeight * 0.6) out.push('tutorial box covers the spotlight');
    }
    return Array.from(new Set(out));
  });
  ok(!r.length, 'fits ' + tag + (r.length ? ': ' + r.join('; ') : ''));
}
// Text in the page (not the drawn map) must be at least 12px.
async function textSize(pg, tag) {
  const small = await pg.evaluate(() => {
    const bad = {};
    document.querySelectorAll('body *').forEach((el) => {
      if (el.closest('svg') || !el.offsetParent) return;
      const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own) return;
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 11.99) bad[(el.className || el.tagName) + ' ' + px + 'px'] = 1;
    });
    return Object.keys(bad);
  });
  ok(!small.length, 'text is 12px or more, ' + tag + (small.length ? ': ' + small.slice(0, 8).join(', ') : ''));
}
const slot = (i) => `.mv[data-slot="${i}"]`;
async function setMove(pg, i, t, a, b) {
  await pg.click(`${slot(i)} [data-type="${t}"]`);
  for (const [k, v] of [['a', a], ['b', b]]) {
    if (v === undefined) continue;
    if (await pg.$(`${slot(i)} button[data-${k}="${v}"]`)) await pg.click(`${slot(i)} button[data-${k}="${v}"]`);
    else await pg.selectOption(`${slot(i)} select[data-k="${k}"]`, String(v));
  }
}
async function endQuarter(pg) {
  await pg.click('#bEnd');
  await pg.waitForSelector('.reveal');
  await pg.click('button[data-act="report"]');
  await pg.waitForSelector('button[data-act="next"]');
  await pg.click('button[data-act="next"]');
}

(async () => {
  const browser = await chromium.launch();

  // ---------- 1. start screen, tutorial, full game on a laptop ----------
  let pg = await newPage(browser, 1440, 800);
  await pg.goto(URL);
  await pg.waitForSelector('.modal[role="dialog"]');
  ok(await pg.$('svg.mini') !== null, 'start screen shows the valley before you choose');
  await pg.click('[data-diff="hard"]');
  await pg.click('[data-mode="random"]');
  await pg.click('[data-mode="random"]');
  ok(await pg.getAttribute('[data-diff="hard"]', 'aria-pressed') === 'true', 'difficulty picker keeps the choice');
  await pg.click('[data-mode="daily"]');
  await shot(pg, 'start');
  await pg.click('[data-diff="normal"]');
  await pg.click('button[data-start="steel"]');
  ok(/Normal/.test(await pg.textContent('#hLevel')) && /Daily/.test(await pg.textContent('#hLevel')), 'top bar shows level and daily valley');

  // tutorial: learn by doing
  let steps = 0, didBuild = false, didEnd = false;
  for (;;) {
    await pg.waitForSelector('#tbox'); steps++;
    await pg.waitForTimeout(350);
    for (const [w, h] of LAPTOPS) { await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(350); await fit(pg, `tutorial step ${steps} at ${w}x${h}`); }
    await pg.setViewportSize({ width: 1440, height: 800 }); await pg.waitForTimeout(350);
    if (steps === 5) await shot(pg, 'tutorial-do');
    const title = await pg.textContent('#tbox h4');
    if (/plan a works/.test(title)) {
      await pg.click('[data-town="cinderby"] circle', { force: true });
      didBuild = /Cinderby/.test((await pg.$$eval('.mv .sum', (x) => x.map((e) => e.textContent))).join('|'));
      continue;
    }
    if (/end the quarter/.test(title)) {
      await endQuarter(pg); didEnd = true;
      continue;
    }
    if (steps === 3) { await pg.click('[data-t="back"]'); await pg.click('[data-t="next"]'); }
    const label = await pg.textContent('[data-t="next"]');
    await pg.click('[data-t="next"]');
    if (label === 'Start playing') break;
  }
  ok(steps <= 8, 'tutorial has ' + steps + ' steps (8 or fewer)');
  ok(didBuild, 'tutorial: clicking a town planned a works');
  ok(didEnd && /Quarter 2/.test(await pg.textContent('#hTrack .lab')), 'tutorial: ending the quarter moved the game on');
  await pg.reload();
  ok(!(await pg.$('#tbox')), 'tutorial does not come back after a reload');
  // the one-off tips have their own test below; keep them out of the way of this long game
  await pg.evaluate(() => localStorage.setItem('ironvale-tutorial-v1', 'done|*')); await pg.reload();
  await pg.click('#bTut'); await pg.waitForSelector('#tbox'); await pg.click('[data-t="skip"]');
  ok(!(await pg.$('#tbox')), 'tutorial can be replayed and skipped');

  // quarter 2 by keyboard only
  await pg.focus('[data-town="weftbury"]'); await pg.keyboard.press('Enter');
  await pg.focus('[data-edge="0"]'); await pg.keyboard.press('Enter');
  const kbPicks = (await pg.$$eval('.mv .sum', (x) => x.map((e) => e.textContent))).join(' | ');
  ok(/Weftbury/.test(kbPicks) && /Lay line/.test(kbPicks), 'keyboard: map town and road set moves (' + kbPicks + ')');
  await pg.focus('#bEnd'); await pg.keyboard.press('Enter');
  await pg.waitForSelector('.reveal');
  const t0 = Date.now();
  await pg.waitForFunction(() => { const f = document.querySelector('.reveal .foot'); return f && getComputedStyle(f).opacity === '1'; });
  ok(Date.now() - t0 < 3000, 'reveal finishes in under 3 seconds (' + (Date.now() - t0) + ' ms)');
  ok(await pg.evaluate(() => document.activeElement && document.activeElement.dataset.act === 'report'), 'focus lands on the report button');
  await pg.keyboard.press('Tab'); await pg.keyboard.press('Tab');
  ok(await pg.evaluate(() => !!document.activeElement.closest('.modal')), 'Tab stays inside the dialog');
  await pg.keyboard.press('Escape');
  await pg.waitForSelector('button[data-act="next"]');
  ok(true, 'Esc skips the reveal');
  await pg.keyboard.press('Enter');
  ok(/Quarter 3/.test(await pg.textContent('#hTrack .lab')), 'keyboard: whole quarter played without the mouse');

  // quarters 3-12 with a mix of moves
  const plan = [
    [['price', 'steel', 'high'], ['loan', 'take']],
    [['build', 'cloth'], ['BID', 100]],
    [['ads', 'steel'], ['price', 'steel', 'med']],
    [['poach', 1], ['shares', 2]],
    [['build', 'steel'], ['MAPEDGE', 2]],
    [['price', 'steel', 'low'], ['shares', 3]],
    [['loan', 'repay'], ['shares', 2]],
    [['shares', 1], ['shares', 3]],
    [['shares', 2], ['sell']],
    [['shares', 1], ['shares', 2]],
  ];
  let sawLedger = false, sawBid = false, sawSell = false;
  const ROUNDS = await pg.evaluate(() => Engine.gameRounds(JSON.parse(localStorage.getItem('ironvale-save-v1')).state));
  for (let r = 3; r <= ROUNDS; r++) { // plays to the end of the game, whatever its length
    for (let i = 0; i < 2; i++) {
      const p = (plan[r - 3] || [['pass'], ['pass']])[i];
      try {
        await pg.click(slot(i) + ' .mvh');
        if (p[0] === 'MAPEDGE') await pg.click(`[data-edge="${p[1]}"]`, { force: true });
        else if (p[0] === 'BID') { // a bid on the build in the other card: the cost on the card must go up by the bid
          await pg.selectOption(`${slot(0)} select[data-k="bid"]`, String(p[1]));
          sawBid = /400k/.test(await pg.textContent(`${slot(0)} .cost`)) && /Bid/.test(await pg.textContent(`${slot(0)} .ctx`));
        } else await setMove(pg, i, ...p);
        if (p[0] === 'sell') sawSell = /^Sell /.test(await pg.textContent(`${slot(i)} .sum`)) && /\+\$150k/.test(await pg.textContent(`${slot(i)} .cost`));
      } catch (e) { console.log('     (Q' + r + ' move ' + (i + 1) + ' not available: ' + p.join(' ') + ')'); }
    }
    if (r === 3 || r === 7 || r === 11) {
      for (const [w, h] of LAPTOPS) {
        await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(300); await fit(pg, `quarter ${r} at ${w}x${h}`);
        const side = await pg.evaluate(() => {
          const ul = document.querySelector('#news ul').getBoundingClientRect(), li = Array.from(document.querySelectorAll('#news li'));
          const cut = li.filter((x) => x.getBoundingClientRect().bottom > ul.bottom + 1).length;
          const svg = document.querySelector('#map svg.board'), k = svg.getScreenCTM().a;
          let min = 99; svg.querySelectorAll('text').forEach((t) => { min = Math.min(min, parseFloat(getComputedStyle(t).fontSize) * k); });
          return { n: li.length, cut, fade: document.getElementById('news').classList.contains('more'), mapText: min };
        });
        ok(side.cut === 0 || side.fade, `news at ${w}x${h}: ${side.n} lines, ` + (side.cut ? side.cut + ' below the fold with a "more" fade (scrolls inside the panel)' : 'all in view'));
        ok(side.mapText >= 10.9, `map labels at ${w}x${h} are at least 11px on screen (smallest ${side.mapText.toFixed(1)}px)`);
        if (r === 7) await textSize(pg, `${w}x${h}`); if (r === 7 && w === 1280) await shot(pg, 'laptop-small');
      }
      await pg.setViewportSize({ width: 1440, height: 800 });
    }
    if (r === 7) { await pg.waitForTimeout(900); await shot(pg, 'laptop-main'); }
    if (r === 5) { await pg.reload(); ok(/Quarter 5/.test(await pg.textContent('#hTrack .lab')) && !/Pick a move/.test(await pg.textContent(slot(0) + ' .sum')), 'refresh mid-quarter keeps the quarter and the chosen move'); }
    await pg.click('#bEnd');
    await pg.waitForSelector('.reveal');
    if (r === 4) { await pg.click('.reveal h2'); await shot(pg, 'reveal'); }
    await pg.click('button[data-act="report"]');
    if (await pg.$('.ledger .tot')) sawLedger = true;
    if (r === 9) { await shot(pg, 'report'); await pg.reload(); ok(/Quarter 9 report/.test(await pg.textContent('.modal h2')), 'refresh on the report keeps it'); }
    await pg.click('button[data-act="next"]');
  }
  ok(sawBid, 'a bid on a build raises the cost on the card and the card explains bidding');
  ok(sawSell, 'a works can be put up for sale and the card shows the cash');
  ok(sawLedger, 'the report shows the money in / money out books');
  await pg.waitForFunction(() => !document.getElementById('dbProg'), null, { timeout: 120000 });
  ok(await pg.$$eval('.dial', (d) => d.length) === 2, 'debrief shows the two skill scores');
  ok(/Best so far/.test(await pg.textContent('.dials')), 'best score so far is shown');
  await pg.click('button[data-act="copy"]');
  await pg.waitForSelector('.shareline');
  ok(/Copied/.test(await pg.textContent('button[data-act="copy"]')) && /Ironvale/.test(await pg.textContent('.shareline')), 'copy result shows "Copied" and the result line');
  await shot(pg, 'debrief');
  console.log('     final: ' + (await pg.textContent('.modal h2')) + ' | ' + (await pg.textContent('.shareline')).replace(/\n/g, ' / '));
  await pg.reload();
  ok(/You (win|finished)/.test(await pg.textContent('.modal h2')), 'refresh on the final screen keeps it');
  await pg.click('button[data-act="board"]');
  for (const [w, h] of LAPTOPS) { await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(300); await fit(pg, `game over at ${w}x${h}`); }
  await pg.click('#bHelp'); await pg.waitForSelector('.modal'); await pg.keyboard.press('Escape');
  ok(!(await pg.$('.modal')), 'Esc closes the rules');
  await pg.click('#bNew'); await pg.click('[data-mode="random"]'); await pg.click('button[data-start="glass"]');
  ok(/Quarter 1/.test(await pg.textContent('#hTrack .lab')) && !(await pg.$('#tbox')), 'new game starts, tutorial not repeated');
  ok(!pg.errs.length, 'no console errors on laptop' + (pg.errs.length ? ': ' + pg.errs.slice(0, 3).join(' | ') : ''));

  // ---------- 2. a save made by the old version still loads ----------
  const oldSave = await pg.evaluate(() => {
    const g = JSON.parse(localStorage.getItem('ironvale-save-v1'));
    delete g.active; delete g.meta; delete g.setup; delete g.copied; delete g.back;
    delete g.state.difficulty; delete g.state.valley; delete g.state.wobble; if (g.state.pending) delete g.state.pending.order;
    return JSON.stringify(g);
  });
  await pg.close();
  pg = await newPage(browser, 1440, 800);
  await pg.addInitScript((sv) => { if (!localStorage.getItem('ironvale-save-v1')) { localStorage.setItem('ironvale-save-v1', sv); localStorage.setItem('ironvale-tutorial-v1', 'done'); } }, oldSave);
  await pg.goto(URL);
  await pg.waitForSelector('#bEnd');
  ok(/Quarter 1/.test(await pg.textContent('#hTrack .lab')), 'old-shape save loads');
  await pg.click('[data-town="sootholm"] circle', { force: true });
  await endQuarter(pg);
  ok(/Quarter 2/.test(await pg.textContent('#hTrack .lab')) && !pg.errs.length, 'old-shape save plays on with no errors' + (pg.errs.length ? ': ' + pg.errs[0] : ''));
  await pg.close();

  // ---------- 2b. a save from before the rules changed gets a friendly fresh start ----------
  pg = await newPage(browser, 1440, 800);
  await pg.addInitScript(() => { if (!localStorage.getItem('ironvale-save-v1')) localStorage.setItem('ironvale-save-v1', JSON.stringify({ view: 'play', state: { v: 1, round: 4, companies: [] }, picks: [], snaps: [], actual: [] })); });
  await pg.goto(URL);
  await pg.waitForSelector('.modal');
  ok(/new rules/.test((await pg.textContent('.notice').catch(() => '')) || '') && !pg.errs.length, 'a save from the old rules gives a plain "fresh start" notice, no errors');
  await pg.close();

  // ---------- 2c. one-off tips ----------
  pg = await newPage(browser, 1280, 680);
  await pg.addInitScript(() => { if (!localStorage.getItem('ironvale-tutorial-v1')) localStorage.setItem('ironvale-tutorial-v1', 'done'); });
  await pg.goto(URL);
  await pg.click('button[data-start="coal"]');
  ok(!(await pg.$('#tipbox')), 'no tip until something new comes up');
  await pg.click(`${slot(0)} [data-type="build"]`);
  await pg.waitForSelector('#tipbox');
  ok(/Bidding/.test(await pg.textContent('#tipbox h5')), 'first build shows the bidding tip');
  await pg.waitForTimeout(450); // let it settle
  const tb = await pg.evaluate(() => { const q = document.getElementById('tipbox').getBoundingClientRect(), d = document.querySelector('.mv.active').getBoundingClientRect(); return { on: q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight, clear: q.bottom <= d.top || q.top >= d.bottom }; });
  ok(tb.on && tb.clear, 'the tip is on screen and does not cover the controls it talks about');
  await pg.click('[data-tip]');
  await pg.selectOption(`${slot(0)} select[data-k="b"]`, { index: 0 }); await pg.click(`${slot(0)} button[data-a="glass"]`);
  await pg.waitForSelector('#tipbox');
  ok(/Skill/.test(await pg.textContent('#tipbox h5')), 'building a new good shows the skill tip');
  await pg.keyboard.press('Escape');
  ok(!(await pg.$('#tipbox')), 'Esc closes a tip');
  await pg.reload();
  await pg.click(`${slot(0)} [data-type="build"]`); await pg.waitForTimeout(200);
  ok(!(await pg.$('#tipbox')), 'tips already seen do not come back');
  await pg.click(`${slot(1)} [data-type="sell"]`); await pg.waitForSelector('#tipbox');
  ok(/Selling/.test(await pg.textContent('#tipbox h5')), 'first sell shows the selling tip');
  await pg.click('[data-tip]');
  await pg.click(`${slot(1)} [data-type="pass"]`);
  await pg.click(`${slot(0)} [data-type="price"]`); await pg.click(`${slot(0)} button[data-b="high"]`);
  await endQuarter(pg); await pg.click(`${slot(0)} [data-type="pass"]`); await endQuarter(pg);
  await pg.waitForSelector('#tipbox');
  ok(/Angry/.test(await pg.textContent('#tipbox h5')) && await pg.$('.mk.angry .anger') !== null, 'a High price brings the buyer anger meter and its tip');
  await shot(pg, 'tip-anger');
  await pg.click('[data-tip]');
  await pg.click(`${slot(0)} [data-type="shares"]`); await endQuarter(pg);
  await pg.waitForSelector('#tipbox');
  ok(/Shares pay/.test(await pg.textContent('#tipbox h5')) && await pg.$('.rv .stake') !== null, 'owning shares shows your stake on the rival card and the dividend tip');
  ok(!pg.errs.length, 'no console errors with tips' + (pg.errs.length ? ': ' + pg.errs.slice(0, 3).join(' | ') : ''));
  await pg.close();

  // ---------- 3. phone ----------
  pg = await newPage(browser, 390, 844, { hasTouch: true, isMobile: true });
  await pg.goto(URL);
  await pg.waitForSelector('.modal');
  await shot(pg, 'phone-start');
  await pg.tap('button[data-start="cloth"]');
  await pg.waitForSelector('#tbox'); await pg.tap('[data-t="skip"]');
  const ph = await pg.evaluate(() => {
    const end = document.getElementById('bEnd').getBoundingClientRect(), map = document.getElementById('map').getBoundingClientRect(), mk = document.getElementById('markets').getBoundingClientRect();
    const smallTargets = Array.from(document.querySelectorAll('.tb, .ob, #bEnd, .hbtn button, .mv select')).filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5).length;
    return { sideways: document.documentElement.scrollWidth > innerWidth + 1, scrolls: document.documentElement.scrollHeight > innerHeight, endVisible: end.top >= 0 && end.bottom <= innerHeight + 1, mapFirst: map.top < mk.top, smallTargets };
  });
  ok(!ph.sideways, 'phone: page does not scroll sideways');
  ok(ph.scrolls && ph.mapFirst, 'phone: one scrolling column with the map first');
  ok(ph.endVisible, 'phone: End quarter bar stays on screen');
  ok(ph.smallTargets === 0, 'phone: touch targets are 44px or taller' + (ph.smallTargets ? ' (' + ph.smallTargets + ' too small)' : ''));
  await textSize(pg, 'phone');
  await shot(pg, 'phone-main');
  await pg.tap('[data-town="weftbury"] circle', { force: true });
  await pg.evaluate(() => scrollTo(0, 500)); await shot(pg, 'phone-dock');
  await pg.tap('#bEnd'); await pg.waitForSelector('.reveal'); await pg.tap('button[data-act="report"]'); await shot(pg, 'phone-report'); await pg.tap('button[data-act="next"]');
  ok(/Quarter 2/.test(await pg.textContent('#hTrack .lab')), 'phone: a quarter can be played by touch');
  ok(!pg.errs.length, 'no console errors on phone' + (pg.errs.length ? ': ' + pg.errs.slice(0, 3).join(' | ') : ''));
  await browser.close();

  console.log(problems.length ? '\n' + problems.length + ' problem(s):\n - ' + problems.join('\n - ') : '\nAll checks passed.');
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
