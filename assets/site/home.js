/* The opening: a paper under the pointer or in focus tells its title, an area lights its lanes. */
(() => {
  const $$ = (s, e = document) => [...e.querySelectorAll(s)], map = document.querySelector('.map'); if (!map) return;
  const read = map.querySelector('.read'), hint = read.textContent, lanes = $$('.lane', map);
  const tell = (a) => {
    const row = a && document.querySelector(a.hash); if (!row) { read.textContent = hint; return; }
    const b = document.createElement('b'), t = document.createElement('span'); b.textContent = row.querySelector('.in b').textContent; t.append(b, `, ${row.querySelector('.ids span').textContent.replace('Accepted', 'accepted')}. ${row.querySelector('.title').textContent}.`); read.replaceChildren(t);
  };
  $$('.lane li a', map).forEach((a) => { a.addEventListener('pointerenter', () => tell(a)); a.addEventListener('focus', () => tell(a)); });
  map.addEventListener('pointerleave', () => tell()); map.addEventListener('focusout', (e) => { if (!map.contains(e.relatedTarget)) tell(); });
  const light = (area) => { map.classList.toggle('lit', !!area); lanes.forEach((l) => l.classList.toggle('on', l.dataset.area === area)); };
  $$('.areas li[data-area]').forEach((li) => { for (const [on, off] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout']]) { li.addEventListener(on, () => light(li.dataset.area)); li.addEventListener(off, () => light()); } });
})();

/* The records. Six words of the sentence are six steps; each has a drawing in the stage.
   Every drawing is ordinary HTML that keeps the places of its wells (class w). One canvas draws 214 wells, one for each public study,
   and moves them from the places of one drawing to the places of the next. Without this script all six drawings stand below each other. */
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const open = $('.open'), stage = $('#stage'); if (!stage) return;
  const words = $$('.say a'), still = matchMedia('(prefers-reduced-motion:reduce)'), narrow = matchMedia('(max-width:900px)'), id = (a) => a.hash.slice(6);
  const N = $$('.plate .w').length, canvas = stage.insertBefore(document.createElement('canvas'), stage.firstChild), cx = canvas.getContext('2d');
  canvas.setAttribute('aria-hidden', 'true');
  const field = () => ({ x: new Float32Array(N), y: new Float32Array(N), r: new Float32Array(N), q: new Float32Array(N), c: new Float32Array(N * 3), dup: new Uint8Array(N) });
  let now = field(), from = field(), to = field(), wait = new Float32Array(N), cur = '', raf = 0, runs = null, level = 0, want = 0, lit = null;

  /* any CSS colour as three numbers */
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), known = new Map();
  const rgb = (v) => { if (!known.has(v)) { pen.fillStyle = v; pen.fillRect(0, 0, 1, 1); known.set(v, [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3)); } return known.get(v); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const kind = (name) => rgb(getComputedStyle(stage).getPropertyValue('--' + name).trim());

  /* ---- where the wells of a drawing stand, measured from the page */
  function spots(step) {
    const box = stage.getBoundingClientRect(), panel = $('#step-' + step);
    if (step === 'simulated') return runs ? cells(panel, box, level) : [];
    const at = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, r: r.width / 2, q: e.classList.contains('q') ? .27 : 1, c: rgb(getComputedStyle(e).color) }; };
    const out = $$('.w', panel).map(at);
    if (step === 'choice') {                        // dotted curves from every aim to its methods, in the wells that are left
      const lines = $$('.aims li', panel).flatMap((li) => li.dataset.to.split(' ').map((m) => [at($('.w', li)), at($(`.mine li[data-m="${m}"] .w`, panel)), li]));
      const len = lines.map(([a, b]) => Math.hypot(b.x - a.x, b.y - a.y)), all = len.reduce((s, v) => s + v, 0); let left = N - out.length, rest = all;
      lines.forEach(([a, b, li], i) => {
        const n = Math.round(left * len[i] / rest); left -= n; rest -= len[i];
        for (let j = 1; j <= n; j++) { const t = j / (n + 1), u = 1 - t, m = (a.x + b.x) / 2; out.push({ x: u ** 3 * a.x + 3 * u * u * t * m + 3 * u * t * t * m + t ** 3 * b.x, y: u ** 3 * a.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t ** 3 * b.y, r: 2 + 1.2 * t, q: 1, c: mix(a.c, b.c, t), of: li }); }
      });
    }
    return out;
  }
  /* three series of simulated runs, every seventh cell: in a row, or in a square when that makes them larger */
  function cells(panel, box, lv) {
    const b = $('.runs', panel).getBoundingClientRect(), quad = Math.min(b.width / 2, b.height / 2) > Math.min(b.width / 3, b.height), w = b.width / (quad ? 2 : 3), h = b.height / (quad ? 2 : 1);
    $('.draw', panel).classList.toggle('quad', quad);
    const ramp = [kind('sim'), kind('data'), kind('method')], r = Math.max(3.2, Math.min(5.6, Math.min(w, h) * .027)), a = Math.floor(lv), z = Math.min(19, a + 1), k = lv - a, out = []; let i = 0;
    runs.n.forEach((n, s) => {
      const size = Math.min(w / [3.55, 3.2, 2.75][s], h / [2.75, 3.45, 2.75][s]), X = b.left - box.left + w * ((quad ? s % 2 : s) + .5), Y = b.top - box.top + h * ((quad ? s >> 1 : 0) + .5) + (s ? 0 : -.18 * size);
      for (let j = 0; j < n; j++, i++) {
        const g = (l, o) => (runs.xy[(l * N + i) * 2 + o] / 255 - .5) * 2 * runs.scale, t = runs.t[i] / 255;
        out.push({ x: X + (g(a, 0) * (1 - k) + g(z, 0) * k) * size, y: Y - (g(a, 1) * (1 - k) + g(z, 1) * k) * size, r, q: 1, c: t < .5 ? mix(ramp[0], ramp[1], t * 2) : mix(ramp[1], ramp[2], t * 2 - 1) });
      }
    });
    return out;
  }

  /* ---- drawing */
  function paint(f, rest) {
    const W = stage.clientWidth, H = stage.clientHeight, d = devicePixelRatio || 1;
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); }
    cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, H);
    for (let i = 0; i < N; i++) {
      const r = f.r[i]; if (r < .2 || rest && f.dup[i]) continue;
      cx.globalAlpha = rest && lit && f.of && f.of[i] && f.of[i] !== lit ? .16 : 1;
      cx.fillStyle = `rgb(${f.c[i * 3] | 0} ${f.c[i * 3 + 1] | 0} ${f.c[i * 3 + 2] | 0})`; cx.beginPath();
      if (f.q[i] > .97) cx.arc(f.x[i], f.y[i], r, 0, 7); else cx.roundRect(f.x[i] - r, f.y[i] - r, 2 * r, 2 * r, r * (.5 + .5 * f.q[i]) * Math.max(.52, f.q[i]));
      cx.fill();
    }
    cx.globalAlpha = 1;
  }
  const put = (f, i, s, dup) => { f.x[i] = s.x; f.y[i] = s.y; f.r[i] = s.r; f.q[i] = s.q; f.c.set(s.c, i * 3); f.dup[i] = dup; (f.of ||= [])[i] = s.of; };

  /* neighbours stay neighbours: both patterns are walked along the same space-filling curve */
  const curve = (x, y) => { let d = 0; for (let s = 32; s; s >>= 1) { const rx = x & s ? 1 : 0, ry = y & s ? 1 : 0; d += s * s * ((3 * rx) ^ ry); if (!ry) { if (rx) { x = 63 - x; y = 63 - y; } [x, y] = [y, x]; } } return d; };
  function order(n, X, Y) {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < n; i++) { a = Math.min(a, X(i)); b = Math.max(b, X(i)); c = Math.min(c, Y(i)); d = Math.max(d, Y(i)); }
    return Array.from({ length: n }, (_, i) => [curve(Math.round((X(i) - a) / (b - a || 1) * 63), Math.round((Y(i) - c) / (d - c || 1) * 63)), i]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  }
  function aim(target) {
    const p = order(N, (i) => now.x[i], (i) => now.y[i]), t = order(target.length, (i) => target[i].x, (i) => target[i].y); let last = -1;
    p.forEach((who, rank) => { const k = Math.floor(rank * t.length / N); put(to, who, target[t[k]], k === last ? 1 : 0); last = k; wait[who] = rank / N; });
  }
  const copy = (a, b) => { for (const k of ['x', 'y', 'r', 'q', 'c', 'dup']) b[k].set(a[k]); b.of = a.of && [...a.of]; };

  function fly(done) {
    cancelAnimationFrame(raf); copy(now, from);
    const T = 640, S = 230, t0 = performance.now();
    const end = () => { copy(to, now); paint(now, true); done?.(); };
    if (still.matches) return end();
    const tick = (t) => {
      const s = t - t0; if (s >= T + S) return end();
      for (let i = 0; i < N; i++) {
        const u = Math.max(0, Math.min(1, (s - wait[i] * S) / T)), e = u < .5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2, dx = to.x[i] - from.x[i], dy = to.y[i] - from.y[i], bow = Math.sin(Math.PI * e) * (i % 2 ? .1 : -.1);
        now.x[i] = from.x[i] + dx * e - dy * bow; now.y[i] = from.y[i] + dy * e + dx * bow;
        now.r[i] = from.r[i] + (to.r[i] - from.r[i]) * e; now.q[i] = from.q[i] + (to.q[i] - from.q[i]) * e;
        for (let k = i * 3; k < i * 3 + 3; k++) now.c[k] = from.c[k] + (to.c[k] - from.c[k]) * e;
      }
      paint(now, false); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  /* the same drawing again after a change of size, theme or font */
  function settle() { if (!cur) return; cancelAnimationFrame(raf); known.clear(); plateColumns(); const s = spots(cur); if (!s.length) return; aim(s); copy(to, now); paint(now, true); }

  /* as many columns as make the wells largest in the room that the other drawings leave */
  function plateColumns() {
    const p = $('.plate'), d = p.parentElement, set = (c, s) => { p.style.setProperty('--cols', c); p.style.maxWidth = c * s + 'px'; }; set(27, 10);
    const h = d.clientHeight - $('.read', d).offsetHeight - 40, w = d.clientWidth, most = narrow.matches ? 40 : 34; let best = [0, 18];
    for (let c = 10; c <= 27; c++) { const s = Math.min(w / c, h / Math.ceil(N / c), most); if (s > best[0] + .01) best = [s, c]; }
    set(best[1], best[0]);
  }

  /* ---- changing the step */
  const own = (p) => new Map($$('.mine li,.marks tbody tr', p).map((e) => [e.dataset.m, $('span,th a', e)]));
  function go(step, { focus, first } = {}) {
    if (step === cur || !$('#step-' + step)) { if (focus) $('#h-' + step)?.focus(); return; }
    const old = cur ? $('#step-' + cur) : null, panel = $('#step-' + step), before = old && new Map([...own(old)].map(([m, e]) => [m, e.getBoundingClientRect()]));
    cur = step; lit = null; open.dataset.kind = step; known.clear();
    words.forEach((a) => id(a) === step ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    old?.classList.remove('on'); panel.classList.add('on');
    if (!still.matches && old) {
      const names = own(panel), fade = $$('h2,:scope>p,.foot,.read,.dial,.fam h3,.fam p,.fam span,.fam .two a:last-child,.others p,.aims button,.marks thead', panel);
      names.forEach((e, m) => { const b = before.get(m); if (!b) return fade.push(e); const r = e.getBoundingClientRect(); e.style.display = 'inline-block'; e.animate([{ transform: `translate(${b.left - r.left}px,${b.top - r.top}px)` }, { transform: 'none' }], { duration: 680, easing: 'cubic-bezier(.5,0,.2,1)' }); });
      fade.forEach((e) => e.animate([{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }], 460));
    }
    if (step === 'data') plateColumns();
    const s = spots(step), done = step === 'simulated' ? play : null; if (s.length) { if (first) { s.forEach((v, i) => put(to, i, v, 0)); copy(to, now); paint(now, true); done?.(); } else { aim(s); fly(done); } }
    if (focus) $('#h-' + step).focus({ preventScroll: true });
  }

  const jump = (e) => {
    const a = e.currentTarget; e.preventDefault(); clearTimeout(jump.t); history.replaceState(null, '', a.hash);
    go(id(a), { focus: e.detail === 0 });
    if (narrow.matches || stage.getBoundingClientRect().top < -40) stage.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
  };
  words.forEach((a) => {
    a.addEventListener('click', jump); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) go(id(a)); });
    a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(jump.t); jump.t = setTimeout(() => go(id(a)), 110); } });
    a.addEventListener('pointerleave', () => clearTimeout(jump.t));
  });
  $$('.next').forEach((a) => a.addEventListener('click', jump));

  /* ---- 2: the slider over the 20 levels of continuity; it runs once by itself */
  const dial = $('#c'), out = $('.dial output'); let played = false, move = 0;
  const show = () => { out.textContent = runs.levels[Math.round(level)].toFixed(2); if (cur === 'simulated') { cells($('#step-simulated'), stage.getBoundingClientRect(), level).forEach((s, i) => { now.x[i] = s.x; now.y[i] = s.y; now.r[i] = s.r; now.c.set(s.c, i * 3); now.dup[i] = 0; }); paint(now, true); } };
  function play() {
    /* from here on well i is cell i */
    show(); if (played || still.matches) return; played = true; const t0 = performance.now() + 250;
    const run = (t) => { if (cur !== 'simulated' || move === -1) return; level = want = Math.max(0, Math.min(19, (t - t0) / 150)); dial.value = Math.round(level); show(); if (level < 19) requestAnimationFrame(run); };
    move = 0; requestAnimationFrame(run);
  }
  const slide = () => { level += (want - level) * .24; if (Math.abs(want - level) < .01) level = want; show(); if (level !== want) requestAnimationFrame(slide); };
  dial.addEventListener('input', () => { if (!runs) return; const idle = level === want; move = -1; played = true; want = +dial.value; if (still.matches) level = want; if (idle) requestAnimationFrame(slide); });

  /* ---- 1 and 4: pick a well, by pointer or with the arrow keys */
  function choose(box, label, tell) {
    const w = $$('.w', box), read = $('.read', box.parentElement), hint = read.innerHTML; let at = -1, fixed = false;
    box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', label); box.tabIndex = 0;
    w.forEach((e, i) => { e.id = `${box.className}-${i}`; e.setAttribute('role', 'option'); });
    const mark = (i) => { w[at]?.classList.remove('pick'); at = i; if (i < 0) { read.innerHTML = hint; box.removeAttribute('aria-activedescendant'); return; } w[i].classList.add('pick'); box.setAttribute('aria-activedescendant', w[i].id); read.innerHTML = tell(i); };
    box.addEventListener('pointerover', (e) => { const i = w.indexOf(e.target); if (e.pointerType === 'mouse' && !fixed && i >= 0) mark(i); });
    box.addEventListener('pointerleave', () => { if (!fixed) mark(-1); });
    box.addEventListener('click', (e) => { const i = w.indexOf(e.target); if (i < 0) return; if (fixed && i === at) { fixed = false; return; } fixed = true; mark(i); });
    box.addEventListener('keydown', (e) => {
      const y = (i) => Math.round(w[i].getBoundingClientRect().top), step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; let i = at;
      if (step) i = at < 0 ? 0 : at + step; else if (e.key === 'Home') i = 0; else if (e.key === 'End') i = w.length - 1; else if (e.key === 'Escape') { fixed = false; mark(-1); return; }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const s = e.key === 'ArrowDown' ? 1 : -1, x = w[Math.max(0, at)].getBoundingClientRect().left; if (at < 0) i = 0; else { let j = at + s; while (w[j] && y(j) === y(at)) j += s; const row = w[j] && y(j); let best = 1e9; for (; w[j] && y(j) === row; j += s) { const d = Math.abs(w[j].getBoundingClientRect().left - x); if (d < best) { best = d; i = j; } } } }
      else return;
      e.preventDefault(); if (w[i]) { fixed = true; mark(i); }
    });
  }
  const text = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  fetch('assets/chain/chain.json').then((r) => r.json()).then((c) => {
    const num = (k) => +k.replace(/\D/g, '') || 1e12, atac = (k) => /ATAC/.test(c.data[k].kind) && !/RNA/.test(c.data[k].kind), keys = Object.keys(c.data).sort((a, b) => atac(a) - atac(b) || num(a) - num(b));
    const links = (e) => Object.keys(c.sites).filter((s) => e[s]).map((s) => `<a href="${text(e[s])}">${text(c.sites[s][0])}</a>`).join('');
    choose($('.plate'), `${keys.length} public studies, one well each. Arrow keys move between them.`, (i) => { const e = c.data[keys[i]]; return `<span><b>${keys[i]}</b> ${text(e.title)}. ${text(e.organism)}, ${atac(keys[i]) ? 'ATAC' : 'RNA'}.</span>${links(e)}<a href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${keys[i]}">GEO</a>`; });
    const other = $$('.others .w').map((e) => e.dataset.n);
    choose($('.others'), `${other.length} other methods. Arrow keys move between them.`, (i) => `<b>${text(other[i])}</b> ${links(c.methods[other[i]])}`);
  }).catch(() => {});
  $$('.aims li').forEach((li) => { const on = () => { lit = li; if (cur === 'choice') paint(now, true); }, off = () => { lit = null; if (cur === 'choice') paint(now, true); }; li.addEventListener('pointerenter', on); li.addEventListener('pointerleave', off); li.addEventListener('focusin', on); li.addEventListener('focusout', off); });

  /* ---- copy an install command */
  const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${d}</svg>`, sheets = icon('<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5v-3a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>'), tick = icon('<path d="m4.5 12.5 5 5 10-11"/>');
  $$('.pip').forEach((p) => {
    const t = $('code', p).textContent, b = document.createElement('button'); b.type = 'button'; b.innerHTML = sheets; b.setAttribute('aria-label', 'Copy: ' + t); p.append(b);
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(t); } catch { const r = document.createRange(); r.selectNodeContents($('code', p)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return; }
      b.innerHTML = tick; b.setAttribute('aria-label', 'Copied: ' + t); setTimeout(() => { b.innerHTML = sheets; b.setAttribute('aria-label', 'Copy: ' + t); }, 1600);
    });
  });

  /* ---- start */
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  fetch('assets/site/runs.json').then((r) => r.json()).then((d) => { runs = { ...d, xy: bytes(d.xy), t: bytes(d.t) }; if (cur === 'simulated') { aim(spots('simulated')); fly(play); } });
  const hash = location.hash.match(/^#step-(\w+)$/);
  (document.fonts?.ready || Promise.resolve()).then(() => { go(hash && $('#step-' + hash[1]) ? hash[1] : 'data', { first: true }); new ResizeObserver(() => settle()).observe(stage); });
  addEventListener('zf-theme', settle); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => setTimeout(settle));
  addEventListener('hashchange', () => { const h = location.hash.match(/^#step-(\w+)$/); if (h) go(h[1]); });
})();
