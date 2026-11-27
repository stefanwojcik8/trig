// Angles and exact values for the unit circle. Nothing is ever passed to eval or Function.
(function (UT) {
  'use strict';

  const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;
  const minus = s => String(s).replace(/-/g, '−');
  const RAD = Math.PI / 180;

  // ---------- reading an angle ----------
  // "150", "150°", "−45", "5π/6", "5pi/6", "-π", "2π", "π/6", "1/2" (a plain number is in the current unit)
  function parseAngle(text, unit) {
    let s = String(text).trim().toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/pi/g, 'π');
    if (!s) return NaN;
    let deg = false;
    if (s.endsWith('°') || s.endsWith('deg')) { deg = true; s = s.replace(/(°|deg)$/, ''); }
    const num = t => {
      if (t === '' || t === '+') return 1;
      if (t === '-') return -1;
      if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return NaN;
      return parseFloat(t);
    };
    if (s.includes('π')) {
      if (deg) return NaN;
      // aπ/b, aπ, π/b, (aπ)/b, a/bπ
      let m = /^\(?([+-]?[\d.]*)\*?π\)?(?:\/([\d.]+))?$/.exec(s);
      if (m) {
        const a = num(m[1]), b = m[2] === undefined ? 1 : num(m[2]);
        return b ? (a / b) * 180 : NaN;
      }
      m = /^([+-]?[\d.]+)\/([\d.]+)\*?π$/.exec(s);
      if (m) { const b = num(m[2]); return b ? (num(m[1]) / b) * 180 : NaN; }
      return NaN;
    }
    let v;
    const f = /^([+-]?[\d.]+)\/([\d.]+)$/.exec(s);
    if (f) { const b = num(f[2]); v = b ? num(f[1]) / b : NaN; }
    else v = num(s);
    if (!Number.isFinite(v)) return NaN;
    return deg || unit !== 'rad' ? v : v / RAD;
  }

  // ---------- exact values ----------
  const SIN = { 0: '0', 30: '1/2', 45: '√2/2', 60: '√3/2', 90: '1' };
  const TAN = { 0: '0', 30: '√3/3', 45: '1', 60: '√3', 90: null };
  const norm = d => ((d % 360) + 360) % 360;
  // the angle to the nearest part of the x-axis, 0 to 90
  function reference(d) {
    const n = norm(d);
    return n <= 90 ? n : n <= 180 ? 180 - n : n <= 270 ? n - 180 : 360 - n;
  }
  const isExact = d => near(d / 30, Math.round(d / 30)) || near(d / 45, Math.round(d / 45));
  const signOf = v => (Math.abs(v) < 1e-9 ? 0 : Math.sign(v));

  // { cos, sin, tan }: each { v: number, exact: '−√3/2' | null, undefined: bool }
  function values(d) {
    const r = d * RAD, c = Math.cos(r), s = Math.sin(r);
    const exact = isExact(d);
    const ref = Math.round(reference(d));
    const sign = (v, str) => (str === '0' ? '0' : (signOf(v) < 0 ? '−' : '') + str);
    const tanUndef = exact ? ref === 90 : Math.abs(c) < 1e-12;
    return {
      cos: { v: Math.abs(c) < 1e-12 ? 0 : c, exact: exact ? sign(c, SIN[90 - ref]) : null },
      sin: { v: Math.abs(s) < 1e-12 ? 0 : s, exact: exact ? sign(s, SIN[ref]) : null },
      tan: tanUndef ? { v: NaN, exact: null, undefined: true }
        : { v: exact && ref === 0 ? 0 : s / c, exact: exact ? sign(s / c, TAN[ref]) : null }
    };
  }

  // ---------- typesetting ----------
  const frac = (top, bottom) => `<span class="frac"><span>${top}</span><span>${bottom}</span></span>`;
  const root = s => s.replace(/√(\d+)/g, '√<span class="rad">$1</span>');
  // "−√3/2" as maths
  function exactHTML(str) {
    const neg = str.startsWith('−'), body = neg ? str.slice(1) : str;
    const [t, b] = body.split('/');
    return `<span class="mx">${neg ? '−' : ''}${b ? frac(root(t), b) : root(t)}</span>`;
  }
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  // d degrees as a multiple of π, or null if it isn't a multiple of 15°
  function piParts(d) {
    if (!near(d / 15, Math.round(d / 15))) return null;
    let p = Math.round(d / 15), q = 12;
    const g = gcd(p, q) || 1;
    return { p: p / g, q: q / g };
  }
  function radHTML(d) {
    const pq = piParts(d);
    if (!pq) return null;
    const { p, q } = pq;
    if (p === 0) return '<span class="mx">0</span>';
    const sign = p < 0 ? '−' : '', a = Math.abs(p);
    const top = (a === 1 ? '' : a) + 'π';
    return `<span class="mx">${sign}${q === 1 ? top : frac(top, q)}</span>`;
  }
  const degText = d => minus(+d.toFixed(2)) + '°';
  const approx = v => minus(+v.toFixed(3));

  // which quadrant, and which of sin, cos, tan are positive there
  function quadrant(d) {
    const n = norm(d);
    if (near(n % 90, 0) || near(n % 90, 90)) return { q: 0 };
    const q = Math.floor(n / 90) + 1;
    return { q, positive: ['sin, cos and tan are all', 'only sin is', 'only tan is', 'only cos is'][q - 1] };
  }

  UT.Trig = { parseAngle, values, reference, isExact, exactHTML, radHTML, piParts, degText, approx, quadrant, norm, minus, RAD, SIN, TAN };
})(globalThis.UT = globalThis.UT || {});
