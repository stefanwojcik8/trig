// node tests/run.js — checks the maths and the safety rules. No dependencies.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) pass++; else { fail++; console.log('FAIL', name); } };
const near = (a, b) => Math.abs(a - b) < 1e-9;

const ctx = {}; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'public/js/trig.js'), 'utf8'), ctx);
const T = ctx.UT.Trig;

// ---- reading angles ----
const P = (s, u = 'deg') => T.parseAngle(s, u);
check('150', P('150') === 150);
check('−45°', P('−45°') === -45);
check('5π/6', near(P('5π/6'), 150));
check('5pi/6', near(P('5pi/6'), 150));
check('−π', near(P('-π'), -180));
check('2π', near(P('2π'), 360));
check('π/6', near(P('π/6'), 30));
check('(3π)/4', near(P('(3π)/4'), 135));
check('1/2 in radians', near(P('1/2', 'rad'), 0.5 * 180 / Math.PI));
check('a plain number in radians mode', near(P('1', 'rad'), 180 / Math.PI));
check('30° in radians mode is still degrees', P('30°', 'rad') === 30);
for (const bad of ['', 'abc', '5π°', '1/0', 'alert(1)', '3..2', 'π/']) check(`rejects ${JSON.stringify(bad)}`, Number.isNaN(P(bad)));

// ---- exact values match the real values ----
const toNum = s => {
  if (s === null) return null;
  const neg = s.startsWith('−'), b = neg ? s.slice(1) : s;
  const [t, d] = b.split('/');
  const top = t.startsWith('√') ? Math.sqrt(+t.slice(1)) : t.includes('√') ? +t.split('√')[0] * Math.sqrt(+t.split('√')[1]) : +t;
  return (neg ? -1 : 1) * top / (d ? +d : 1);
};
let exactOk = true, count = 0;
for (let d = -720; d <= 720; d += 15) {
  if (!T.isExact(d)) continue;
  count++;
  const v = T.values(d), r = d * Math.PI / 180;
  if (!near(toNum(v.sin.exact), Math.sin(r)) || !near(toNum(v.cos.exact), Math.cos(r))) { exactOk = false; console.log('bad sin/cos', d, v.sin.exact, v.cos.exact); }
  if (Math.abs(Math.cos(r)) < 1e-9) { if (!v.tan.undefined) { exactOk = false; console.log('tan should be undefined', d); } }
  else if (!near(toNum(v.tan.exact), Math.tan(r))) { exactOk = false; console.log('bad tan', d, v.tan.exact); }
}
check(`exact values right at all ${count} exact angles from −720° to 720°`, exactOk);
check('no exact value for 20°', T.values(20).sin.exact === null && !T.isExact(20));
check('sin 150° = 1/2', T.values(150).sin.exact === '1/2');
check('cos 150° = −√3/2', T.values(150).cos.exact === '−√3/2');
check('tan 315° = −1', T.values(315).tan.exact === '−1');
check('sin 180° = 0 (no −0)', T.values(180).sin.exact === '0' && T.values(-180).sin.exact === '0');

// ---- reference angles, quadrants and radians ----
check('reference of 150° is 30°', T.reference(150) === 30);
check('reference of 210° is 30°', T.reference(210) === 30);
check('reference of −30° is 30°', T.reference(-30) === 30);
check('quadrants', T.quadrant(30).q === 1 && T.quadrant(150).q === 2 && T.quadrant(200).q === 3 && T.quadrant(-30).q === 4 && T.quadrant(90).q === 0);
const strip = h => h.replace(/<[^>]+>/g, '');
check('150° is 5π/6', strip(T.radHTML(150)) === '5π6');
check('−180° is −π', strip(T.radHTML(-180)) === '−π');
check('360° is 2π', strip(T.radHTML(360)) === '2π');
check('20° has no exact radian form', T.radHTML(20) === null);
check('minus signs are real minus signs', T.degText(-45) === '−45°' && T.approx(-0.5) === '−0.5');

// ---- safety: no eval/Function, no network calls, no inline scripts ----
const files = [];
const walk = dir => { for (const f of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, f.name); f.isDirectory() ? walk(p) : files.push(p); } };
walk(path.join(root, 'public'));
for (const f of files.filter(f => /\.(js|html)$/.test(f))) {
  const src = fs.readFileSync(f, 'utf8'), rel = path.relative(root, f);
  check(`${rel}: no eval or Function`, !/\beval\s*\(|new\s+Function|\bFunction\s*\(/.test(src));
  check(`${rel}: no fetch or XHR`, !/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/.test(src));
  if (f.endsWith('.html')) {
    check(`${rel}: no inline scripts`, !/<script(?![^>]*\bsrc=)[^>]*>/.test(src));
    check(`${rel}: no inline event handlers`, !/\son[a-z]+\s*=/.test(src));
    const urls = src.match(/https?:\/\/[^"'\s)]+/g) || [];
    check(`${rel}: only Google Fonts`, urls.every(u => /^https:\/\/fonts\.(googleapis|gstatic)\.com/.test(u)));
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
