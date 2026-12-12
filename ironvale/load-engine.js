// Pulls the rules engine out of index.html so Node can run it without a browser.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const m = html.match(/<script id="engine">([\s\S]*?)<\/script>/);
if (!m) throw new Error('engine script not found in index.html');
const box = {};
vm.runInNewContext(m[1], box);
module.exports = box.Engine;
