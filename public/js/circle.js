// The unit circle: drag P around, see cos θ, sin θ and tan θ as lengths, exact values and symmetry.
(function (UT) {
  'use strict';
  const T = UT.Trig, $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const V = 1.9;                       // the plane shows −1.9 to 1.9 each way
  const EXACT = [];                    // multiples of 30° and 45°, for snapping
  for (let d = -720; d <= 1080; d += 15) if (T.isExact(d)) EXACT.push(d);

  let theta = 30, shown = 30;          // the angle, and the angle drawn right now (they differ while gliding)
  let unit = 'deg', ghost = null;
  const SYM_HINT = 'Pick one to see where P goes and how sin, cos and tan change. The dashed radius shows where P started.';

  // ---------- drawing ----------
  let W = 0, scale = 1, dpr = 1;
  function resize() {
    const r = cv.getBoundingClientRect();
    dpr = window.devicePixelRatio || 1;
    W = r.width;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.width * dpr);
    scale = W / (2 * V);
    draw();
  }
  const X = x => W / 2 + x * scale, Y = y => W / 2 - y * scale;
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke(); }
  function label(text, x, y, color, opts = {}) {
    ctx.fillStyle = color;
    ctx.font = `${opts.italic === false ? '' : 'italic '}${opts.size || 17}px "STIX Two Text", "Times New Roman", serif`;
    ctx.textAlign = opts.align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, X(x), Y(y));
  }
  const clip = v => Math.max(-V, Math.min(V, v));

  function draw() {
    if (!W) return;
    const C = {
      grid: css('--grid'), axis: css('--axis'), ink: css('--ink'), muted: css('--muted'), panel: css('--panel'),
      cos: css('--e1'), sin: css('--e2'), tan: css('--tan'), arc: css('--edge'), ghost: css('--ghost'), soft: css('--soft')
    };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = C.panel; ctx.fillRect(0, 0, W, W);
    ctx.lineCap = 'round';

    // grid every 0.5 and axes
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (let g = -1.5; g <= 1.5; g += 0.5) { line(g, -V, g, V); line(-V, g, V, g); }
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1.5;
    line(-V, 0, V, 0); line(0, -V, 0, V);
    [-1, 1].forEach(t => {
      line(t, -0.04, t, 0.04); line(-0.04, t, 0.04, t);
      label(T.minus(t), t + (t > 0 ? 0.07 : -0.08), -0.1, C.muted, { size: 14, italic: false });
      label(T.minus(t), -0.1, t + (t > 0 ? 0.07 : -0.07), C.muted, { size: 14, italic: false });
    });
    label('x', V - 0.08, -0.1, C.muted, { size: 16 });
    label('y', 0.1, V - 0.08, C.muted, { size: 16 });

    const show = { tan: $('showTan').checked, astc: $('showAstc').checked };
    const r = shown * T.RAD, c = Math.cos(r), s = Math.sin(r);
    const quad = T.quadrant(shown).q;

    // ASTC
    if (show.astc) {
      [['A', 1, 1, 1], ['S', -1, 1, 2], ['T', -1, -1, 3], ['C', 1, -1, 4]].forEach(([t, sx, sy, q]) => {
        label(t, sx * 1.5, sy * 1.5, q === quad ? C.ink : C.ghost, { size: q === quad ? 34 : 26, italic: false });
      });
    }

    // the circle
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(X(0), Y(0), scale, 0, 2 * Math.PI); ctx.stroke();

    // where P started, before a symmetry move
    if (ghost !== null) {
      const gr = ghost * T.RAD;
      ctx.setLineDash([6, 5]); ctx.strokeStyle = C.ghost; ctx.lineWidth = 2;
      line(0, 0, Math.cos(gr), Math.sin(gr)); ctx.setLineDash([]);
      ctx.fillStyle = C.ghost; ctx.beginPath(); ctx.arc(X(Math.cos(gr)), Y(Math.sin(gr)), 5, 0, 2 * Math.PI); ctx.fill();
      label('θ', Math.cos(gr) * 1.14, Math.sin(gr) * 1.14, C.ghost, { size: 16 });
    }

    // tan θ: the line OP meets x = 1
    if (show.tan) {
      ctx.setLineDash([3, 5]); ctx.strokeStyle = C.tan; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5;
      line(1, -V, 1, V); ctx.globalAlpha = 1; ctx.setLineDash([]);
      if (Math.abs(c) > 1e-6) {
        const t = s / c, ty = clip(t);
        // extend OP until it reaches x = 1 (or the edge)
        const k = Math.abs(t) <= V ? 1 / c : Math.abs(ty / s);
        ctx.setLineDash([7, 6]); ctx.strokeStyle = C.tan; ctx.lineWidth = 2;
        line(0, 0, c * k, s * k); ctx.setLineDash([]);
        ctx.lineWidth = 5; line(1, 0, 1, ty);
        if (Math.abs(ty) > 0.08) label('tan θ', 1.08, ty / 2, C.tan, { align: 'left' });
        if (Math.abs(t) <= V) { ctx.fillStyle = C.tan; ctx.beginPath(); ctx.arc(X(1), Y(t), 4.5, 0, 2 * Math.PI); ctx.fill(); }
      }
    }

    // the angle: an arc from the positive x-axis, spiralling out for each extra turn
    if (Math.abs(shown) > 0.5) {
      ctx.strokeStyle = C.arc; ctx.lineWidth = 2.5;
      ctx.beginPath();
      const steps = Math.max(8, Math.ceil(Math.abs(shown) / 3));
      for (let i = 0; i <= steps; i++) {
        const a = (shown * i / steps) * T.RAD, rr = 0.22 + 0.05 * Math.abs(a) / (2 * Math.PI);
        const px = X(rr * Math.cos(a)), py = Y(rr * Math.sin(a));
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
      // arrowhead
      const end = shown * T.RAD, rr = 0.22 + 0.05 * Math.abs(end) / (2 * Math.PI), dir = Math.sign(shown);
      const ex = rr * Math.cos(end), ey = rr * Math.sin(end);
      const tx = -Math.sin(end) * dir, ty = Math.cos(end) * dir;   // direction of travel
      ctx.fillStyle = C.arc; ctx.beginPath();
      ctx.moveTo(X(ex + tx * 0.07), Y(ey + ty * 0.07));
      ctx.lineTo(X(ex - tx * 0.02 + Math.cos(end) * 0.04), Y(ey - ty * 0.02 + Math.sin(end) * 0.04));
      ctx.lineTo(X(ex - tx * 0.02 - Math.cos(end) * 0.04), Y(ey - ty * 0.02 - Math.sin(end) * 0.04));
      ctx.fill();
      if (Math.abs(shown) > 14) {
        const m = (Math.abs(shown) > 360 ? T.norm(shown) / 2 : shown / 2) * T.RAD;
        label('θ', (rr + 0.14) * Math.cos(m), (rr + 0.14) * Math.sin(m), C.arc, { size: 18 });
      }
    }

    // cos θ across (red), sin θ up (blue), and the radius
    ctx.lineWidth = 5;
    ctx.strokeStyle = C.cos; if (Math.abs(c) > 1e-6) line(0, 0, c, 0);
    ctx.strokeStyle = C.sin; if (Math.abs(s) > 1e-6) line(c, 0, c, s);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; line(0, 0, c, s);
    if (Math.abs(c) > 0.12) label('cos θ', c / 2, s >= 0 ? -0.13 : 0.13, C.cos);
    // sin θ goes outside the triangle, unless the tan θ line is in the way there
    const inside = show.tan && c > 0.55;
    const side = (c >= 0) !== inside ? 1 : -1;
    if (Math.abs(s) > 0.12) label('sin θ', c + side * 0.08, s / 2, C.sin, { align: side > 0 ? 'left' : 'right' });

    // P
    ctx.fillStyle = C.ink; ctx.strokeStyle = C.panel; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(X(c), Y(s), 9, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    if (show.tan && c > 0.5) label('P', c - 0.02, s + (s >= 0 ? 0.17 : -0.17), C.ink, { size: 19 });
    else label('P', c * 1.17, s * 1.17 + (Math.abs(s) < 0.2 ? 0.08 : 0), C.ink, { size: 19 });
  }

  // ---------- gliding ----------
  let anim = null;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function glide(to, dur = 650) {
    cancelAnimationFrame(anim);
    const from = shown, t0 = performance.now();
    if (dur <= 0 || from === to) { shown = to; draw(); return; }
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      shown = from + (to - from) * ease(k);
      draw();
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  // ---------- setting the angle ----------
  const snapOn = () => $('snap').checked;
  const snapTo = d => EXACT.reduce((best, e) => (Math.abs(e - d) < Math.abs(best - d) ? e : best), EXACT[0]);
  const tidy = d => Math.round(d * 1e6) / 1e6;

  function setAngle(d, opts = {}) {
    if (!Number.isFinite(d)) return;
    d = tidy(opts.snap ? snapTo(d) : d);
    if (!opts.keepGhost && ghost !== null) { ghost = null; $('symNote').textContent = SYM_HINT; }
    theta = d;
    glide(d, opts.dur === undefined ? 650 : opts.dur);
    refresh(opts.fromInput);
  }

  // ---------- the panel ----------
  const angleHTML = (d, u) => {
    const deg = `<span class="mx">${T.degText(d)}</span>`;
    const rad = T.radHTML(d) || `<span class="mx">${T.approx(d * T.RAD)}</span>`;
    const eqRad = T.radHTML(d) ? '=' : '≈';
    return u === 'rad' ? `<i>θ</i> ${eqRad} ${rad} = ${deg}` : `<i>θ</i> = ${deg} ${eqRad} ${rad}`;
  };
  const angleShort = (d, u) => (u === 'rad' ? T.radHTML(d) || `<span class="mx">${T.approx(d * T.RAD)}</span>` : `<span class="mx">${T.degText(d)}</span>`);
  const angleText = (d, u) => {
    if (u !== 'rad') return T.degText(d);
    const pq = T.piParts(d);
    if (!pq) return T.approx(d * T.RAD);
    if (pq.p === 0) return '0';
    const a = Math.abs(pq.p);
    return (pq.p < 0 ? '−' : '') + (a === 1 ? '' : a) + 'π' + (pq.q === 1 ? '' : '/' + pq.q);
  };

  function valueCell(v) {
    if (v.undefined) return { main: 'undefined', approx: '' };
    if (v.exact) {
      const isRoot = v.exact.includes('√');
      return { main: T.exactHTML(v.exact), approx: isRoot ? '≈ ' + T.approx(v.v) : '' };
    }
    return { main: `<span class="mx">${T.approx(v.v)}</span>`, approx: '(rounded)' };
  }

  function refresh(fromInput) {
    const d = theta, vals = T.values(d);
    $('angleBig').innerHTML = angleHTML(d, unit);
    $('slider').value = Math.max(-360, Math.min(360, Math.round(d)));
    if (!fromInput) { $('angIn').value = angleText(d, unit); $('angIn').classList.remove('bad'); }

    const rows = [['cos', vals.cos], ['sin', vals.sin], ['tan', vals.tan]].map(([k, v]) => {
      const cell = valueCell(v);
      return `<span class="k k-${k}"><span>${k} <i>θ</i> =</span></span><span><span>${cell.main}</span></span><span class="approx">${cell.approx}</span>`;
    }).join('');
    const pc = vals.cos.exact ? T.exactHTML(vals.cos.exact) : `<span class="mx">${T.approx(vals.cos.v)}</span>`;
    const ps = vals.sin.exact ? T.exactHTML(vals.sin.exact) : `<span class="mx">${T.approx(vals.sin.v)}</span>`;
    $('vals').innerHTML = rows + `<span class="k"><span>P =</span></span><span><span class="nw">(${pc}, ${ps})</span></span><span></span>`;

    const q = T.quadrant(d), ref = T.reference(d);
    let note = q.q ? `P is in quadrant ${q.q}, so ${q.positive} positive. Reference angle: ${angleShort(ref, unit)}.`
      : 'P is on an axis, so one of cos θ and sin θ is 0.';
    const n = T.norm(d);
    if (!(d >= 0 && d < 360) && Math.abs(n - d) > 1e-9) note += ` Same point as ${angleShort(n, unit)}.`;
    $('quadNote').innerHTML = note;
    cv.setAttribute('aria-label', `Unit circle with θ = ${angleText(d, unit)}, cos θ = ${T.approx(vals.cos.v)}, sin θ = ${T.approx(vals.sin.v)}`);

    markTable();
  }

  // ---------- symmetry ----------
  const SYM = [
    { key: 'pi-', deg: d => 180 - d, rad: 'π − θ', degL: '180° − θ', rule: ['sin', 'same'], text: 'sin stays the same; cos and tan change sign' },
    { key: 'pi+', deg: d => 180 + d, rad: 'π + θ', degL: '180° + θ', rule: ['tan', 'same'], text: 'tan stays the same; sin and cos change sign' },
    { key: '2pi-', deg: d => 360 - d, rad: '2π − θ', degL: '360° − θ', rule: ['cos', 'same'], text: 'cos stays the same; sin and tan change sign' },
    { key: 'neg', deg: d => -d, rad: '−θ', degL: '−θ', rule: ['cos', 'same'], text: 'cos stays the same; sin and tan change sign (it is the same point as 360° − θ)' }
  ];
  function buildSym() {
    $('sym').innerHTML = SYM.map(s => `<button type="button" class="ghost" data-sym="${s.key}">${unit === 'rad' ? s.rad : s.degL}</button>`).join('');
  }
  $('sym').addEventListener('click', e => {
    const b = e.target.closest('button[data-sym]');
    if (!b) return;
    const s = SYM.find(x => x.key === b.dataset.sym);
    const base = ghost !== null ? ghost : theta;
    const to = s.deg(base);
    ghost = base;
    setAngle(to, { keepGhost: true, dur: 900 });
    const label = unit === 'rad' ? s.rad.replace('θ', `(${angleText(base, unit)})`) : s.degL.replace('θ', T.degText(base));
    $('symNote').innerHTML = `From θ = ${angleShort(base, unit)} to ${label.replace('−(', '− (')} = ${angleShort(to, unit)}: ${s.text}.`;
  });

  // ---------- exact values table ----------
  const COLS = [0, 30, 45, 60, 90];
  function buildTable() {
    const head = COLS.map(d => `<th scope="col"><button type="button" data-ang="${d}" aria-pressed="false">${angleShort(d, unit)}</button></th>`).join('');
    const row = k => `<tr><th scope="row" class="k-${k}">${k} <i>θ</i></th>` + COLS.map(d => {
      const v = T.values(d)[k];
      return `<td>${v.undefined ? '<span class="small">undefined</span>' : T.exactHTML(v.exact)}</td>`;
    }).join('') + '</tr>';
    $('exact').innerHTML = `<thead><tr><th scope="col"><i>θ</i></th>${head}</tr></thead><tbody>${row('sin')}${row('cos')}${row('tan')}</tbody>`;
    markTable();
  }
  function markTable() {
    document.querySelectorAll('#exact button[data-ang]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.ang - theta) < 1e-9)));
  }
  $('exact').addEventListener('click', e => {
    const b = e.target.closest('button[data-ang]');
    if (b) setAngle(+b.dataset.ang);
  });

  // ---------- inputs ----------
  $('slider').addEventListener('input', e => setAngle(+e.target.value, { snap: snapOn(), dur: 120 }));
  $('angIn').addEventListener('input', e => {
    const d = T.parseAngle(e.target.value, unit);
    e.target.classList.toggle('bad', !Number.isFinite(d) && e.target.value.trim() !== '');
    if (Number.isFinite(d) && Math.abs(d) <= 3600) setAngle(d, { fromInput: true, dur: 400 });
  });
  $('angIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); refresh(); } });
  $('angIn').addEventListener('blur', () => refresh());
  document.querySelectorAll('input[name=unit]').forEach(r => r.addEventListener('change', e => {
    unit = e.target.value;
    buildTable(); buildSym(); refresh();
    if (ghost !== null) $('symNote').textContent = SYM_HINT;
  }));
  ['showTan', 'showAstc'].forEach(id => $(id).addEventListener('change', draw));
  $('snap').addEventListener('change', () => { if (snapOn()) setAngle(theta, { snap: true }); });

  // dragging P: the angle follows the pointer and keeps counting past a full turn
  let dragging = false;
  function fromPointer(e) {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / scale, y = -(e.clientY - r.top - r.width / 2) / scale;
    if (Math.hypot(x, y) < 0.15) return;
    let a = Math.atan2(y, x) / T.RAD;
    a += 360 * Math.round((theta - a) / 360);
    setAngle(a, { snap: snapOn(), dur: 0 });
  }
  cv.addEventListener('pointerdown', e => { dragging = true; cv.setPointerCapture(e.pointerId); fromPointer(e); });
  cv.addEventListener('pointermove', e => { if (dragging) fromPointer(e); });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { dragging = false; }));
  cv.addEventListener('keydown', e => {
    const big = e.key === 'PageUp' || e.key === 'PageDown';
    const dir = e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp' ? 1
      : e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    if (snapOn()) {
      // next exact angle in that direction (Page keys jump to the next multiple of 90°)
      const list = big ? EXACT.filter(d => d % 90 === 0) : EXACT;
      const next = dir > 0 ? list.find(d => d > theta + 1e-9) : [...list].reverse().find(d => d < theta - 1e-9);
      if (next !== undefined) setAngle(next, { dur: 250 });
    } else setAngle(theta + dir * (big ? 15 : 1), { dur: 120 });
  });

  window.addEventListener('resize', resize);
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

  buildTable();
  buildSym();
  refresh();
  resize();
  shown = 0; glide(theta, 900);
})(globalThis.UT);
