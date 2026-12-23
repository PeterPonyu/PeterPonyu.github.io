/* The index: one search field and four filters for the plate and the list. The list stands in the page; this script hides, marks and counts.
   The address keeps the state: ?q= &step= &assay= &organism= &site= */
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const box = $('#q'), said = $('#said'), clear = $('#clear'), plate = $('well-plate'), table = $('.all'), picks = ['assay', 'organism', 'site'].map((i) => $('#' + i)), steps = $$('.steps button');
  const plain = (s) => s.toLowerCase().replace(/[–—]/g, '-');
  const parts = $$('tbody', table).map((body) => ({ step: body.dataset.step, body, rows: $$('tr:not(.part)', body).map((tr) => ({ tr, step: body.dataset.step, own: 'own' in tr.dataset, n: +tr.dataset.n || 1, text: plain([...tr.cells].filter((c) => !c.matches('td:nth-child(n+3):not(.sort)')).map((c) => c.textContent).join(' ') + ' ' + (tr.dataset.t || '')) })) }));
  const rows = parts.flatMap((p) => p.rows), studies = parts.find((p) => p.step === 'data').rows, full = new Set(), state = { q: '', step: '', assay: '', organism: '', site: '' };
  const first = { data: 12, methods: 13 };                                  // so many rows until something is asked for
  const inStep = (r, s) => !s || (s === 'papers' ? r.own || r.step === 'written' || r.step === 'packages' : r.step === s), size = (list) => list.reduce((n, r) => n + r.n, 0);
  const el = (tag, props) => Object.assign(document.createElement(tag), props);

  function draw() {
    const words = plain(state.q).split(/[\s,;]+/).filter(Boolean), sites = state.site.split(' ').filter(Boolean), narrowed = !!(words.length || state.assay || state.organism || state.site);
    const fits = rows.filter((r) => { const d = r.tr.dataset; return (!state.assay || d.a === state.assay) && (!state.organism || d.o === state.organism) && sites.every((s) => d.s.split(' ').includes(s)) && words.every((w) => r.text.includes(w)); });
    const shown = new Set(fits.filter((r) => inStep(r, state.step)));
    for (const p of parts) {
      const mine = p.rows.filter((r) => shown.has(r)), cut = !narrowed && !state.step && !full.has(p.step) && first[p.step] || Infinity; let n = 0, more = $('.more', p.body);
      p.rows.forEach((r) => { r.tr.hidden = !shown.has(r) || ++n > cut; }); p.body.hidden = !mine.length; $('.part b', p.body).textContent = size(mine);
      if (mine.length > cut && !more) {
        more = p.body.insertRow(); more.className = 'more'; const c = more.insertCell(), b = el('button', { type: 'button', className: 'f-btn is-quiet', textContent: `Show all ${mine.length} ${p.step === 'data' ? 'data sets' : 'methods'}` }); c.colSpan = 9; c.append(b);
        b.addEventListener('click', () => { full.add(p.step); draw(); $('a', p.rows[cut].tr)?.focus({ preventScroll: true }); });
      }
      if (more) more.hidden = mine.length <= cut;
    }
    for (const b of steps) { const s = b.dataset.step, n = size(fits.filter((r) => inStep(r, s))); if (s) { $('b', b).textContent = n; b.disabled = !n && s !== state.step; } b.setAttribute('aria-pressed', String(s === state.step)); }
    const asked = narrowed || !!state.step, gse = state.q.trim().match(/^gse\d+$/i)?.[0].toUpperCase();
    document.documentElement.classList.toggle('asked', asked); clear.hidden = !asked; $('.try').hidden = asked; said.parentElement.hidden = !asked; table.hidden = !shown.size;
    const text = Object.entries({ data: ['data set', 'data sets'], simulated: ['simulated run', 'simulated runs'], metrics: ['metric', 'metrics'], methods: ['method', 'methods'], written: ['other publication', 'other publications'], packages: ['package', 'packages'] }).map(([s, w]) => [size([...shown].filter((r) => r.step === s)), w]).filter(([n]) => n).map(([n, w]) => `${n} ${w[+(n !== 1)]}`).join(', ');
    said.replaceChildren(...(shown.size ? [asked ? text : ''] : gse ? [`${gse} is not among the ${studies.length} studies. `, el('a', { href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=' + gse, textContent: 'Open it on GEO' })] : [words.length > 1 ? `No record contains all these words (${words.map((w) => `${w} ${rows.filter((r) => r.text.includes(w)).length}`).join(', ')}).` : 'No record matches.']));
    mark(words, [...shown].filter((r) => !r.tr.hidden).slice(0, 80));
    const keys = [...shown].filter((r) => r.step === 'data').map((r) => r.tr.id); wells(keys.length === studies.length ? undefined : keys, asked);
    const u = new URLSearchParams(Object.entries(state).filter(([, v]) => v)); history.replaceState(null, '', location.pathname + (u.size ? '?' + u : location.hash));
  }

  /* the plate shows the same studies; on a phone the text below the wells makes room */
  let due, dressed; const wells = (...a) => { due = a; if (!plate?.keys) return void setTimeout(() => due === a && wells(...a), 120); if (!dressed) { dressed = true; plate.shadowRoot.append(el('style', { textContent: '@media(max-width:900px){:host(.brief) :is(.key,.say:not(:has(a))){display:none}}' })); } plate.show(a[0]); plate.classList.toggle('brief', a[1]); };
  function mark(words, list) {
    if (!window.Highlight || !CSS.highlights) return; const hits = [];
    if (words.length) for (const r of list) { const walk = document.createTreeWalker(r.tr, NodeFilter.SHOW_TEXT); for (let t; (t = walk.nextNode());) { if (t.parentElement.closest('.out,td>a')) continue; const s = plain(t.data); for (const w of words) for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + w.length)) { const g = new Range(); g.setStart(t, i); g.setEnd(t, i + w.length); hits.push(g); } } }
    CSS.highlights.set('found', new Highlight(...hits));
  }

  /* ---- the controls */
  const sitePick = picks[2], known = [...sitePick.options].map((o) => o.value).filter(Boolean);
  function read(query) {
    const u = new URLSearchParams(query); for (const k in state) state[k] = (u.get(k) || '').trim();
    if (!steps.some((b) => b.dataset.step === state.step)) state.step = /^(code|packages)$/.test(state.step) ? 'papers' : '';
    const two = state.site.split(' '); if (two.length > 1 && two.every((s) => known.includes(s)) && ![...sitePick.options].some((o) => o.value === state.site)) sitePick.add(new Option(two.map((s) => [...sitePick.options].find((o) => o.value === s).text).join(' and '), state.site));
    box.value = state.q; picks.forEach((p) => { p.value = state[p.id]; if (p.selectedIndex < 0) { p.value = ''; state[p.id] = ''; } });
  }
  /* the list begins right below the field, which stands at the top of the window by then */
  const seek = $('.seek'), place = $('.place'), phone = matchMedia('(max-width:640px)'), top = () => scrollY + table.getBoundingClientRect().top - (phone.matches ? 100 : 66), up = () => { if (scrollY > top()) scrollTo(0, top()); };
  let t; box.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { state.q = box.value.trim(); draw(); if (seek.classList.contains('stuck')) up(); }, 60); });
  picks.forEach((p) => p.addEventListener('change', () => { state[p.id] = p.value; draw(); }));
  steps.forEach((b) => b.addEventListener('click', () => { state.step = b.dataset.step; draw(); }));
  clear.addEventListener('click', () => { read(''); draw(); box.focus(); });
  $$('a[href^="?"]').forEach((a) => a.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); read(a.search); draw(); if (a.closest('.shared')) { scrollTo(0, top()); $('a', open()[0])?.focus({ preventScroll: true }); } else box.focus({ preventScroll: true }); }));
  addEventListener('popstate', () => { read(location.search); draw(); });
  new IntersectionObserver(([e]) => { const past = !e.isIntersecting && e.boundingClientRect.top < 0; place.style.height = past ? place.offsetHeight + 'px' : ''; seek.classList.toggle('stuck', past); }).observe(place);

  /* "/" goes to the search, Enter or arrow down from there into the list, arrows from row to row and from link to link */
  const links = (tr) => $$('a[href]', tr), open = () => $$('tbody:not([hidden]) tr:not(.part):not([hidden]):not(.more)', table);
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const on = document.activeElement;
    if (e.key === '/' && !/^(INPUT|SELECT|TEXTAREA)$/.test(on?.tagName)) { e.preventDefault(); box.focus({ preventScroll: true }); box.select(); return; }
    if (on === box) { if (e.key === 'ArrowDown' || e.key === 'Enter') { clearTimeout(t); state.q = box.value.trim(); draw(); const a = open()[0] && links(open()[0])[0]; if (a) { e.preventDefault(); a.focus({ preventScroll: true }); if (a.getBoundingClientRect().bottom > innerHeight - 40) scrollTo(0, top()); } } else if (e.key === 'Escape' && box.value) { e.preventDefault(); box.value = state.q = ''; draw(); } return; }
    const tr = on?.closest?.('.all tbody tr'); if (!tr) return; const list = open(), i = list.indexOf(tr), own = links(tr), j = own.indexOf(on); if (i < 0 || j < 0) return;
    const side = { ArrowRight: 1, ArrowLeft: -1 }[e.key], step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (side) { if (own[j + side]) { e.preventDefault(); own[j + side].focus(); } }
    else if (step) { e.preventDefault(); const next = list[i + step], x = on.getBoundingClientRect().left, far = (a) => Math.abs(a.getBoundingClientRect().left - x); if (next) links(next).reduce((a, b) => far(b) < far(a) ? b : a).focus(); else if (step < 0) box.focus(); }
    else if (e.key === 'Escape') { box.focus({ preventScroll: true }); box.select(); }
  });

  /* a well that is picked on the plate marks its row */
  plate?.addEventListener('well', (e) => { $('tr.on', table)?.classList.remove('on'); document.getElementById(e.detail.accession)?.classList.add('on'); });
  const here = $('.f-nav [aria-current]'), bar = here.parentElement; if (here.offsetLeft + here.offsetWidth > bar.clientWidth) bar.scrollLeft = here.offsetLeft - 11;
  read(location.search); draw();
})();
