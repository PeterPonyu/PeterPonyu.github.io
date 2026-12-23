/* The strip at the foot of every public site: the steps that link the sites, where the open page sits,
   and the other pages that show the same data set, metric or method. The index is chain.json, next to this file.
   Each site loads it with one line: <script src="/assets/chain/chain.js" defer></script>
   It draws inside its own shadow root, so no site's style changes it, and it stores and sends nothing.
   A page that shows the steps itself has an element with the attribute data-public-chain; the strip stays away there. */
(() => {
  if (window.publicChain) return;
  window.publicChain = true;
  const here = document.currentScript && document.currentScript.src || 'https://peterponyu.github.io/assets/chain/chain.js';
  const top = new URL('/', here).href, index = new URL('chain.json', here).href;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const link = (path, text, note) => `<a href="${esc(/^https?:/.test(path) ? path : top + path)}">${esc(text)}${note ? `<i>${esc(note)}</i>` : ''}</a>`;
  const kinds = {data: 'data set', metrics: 'metric', methods: 'method'};

  const css = `
    :host{all:initial;display:block;position:relative;z-index:1}
    :host([hidden]){display:none}
    nav{--ink:#1f2937;--soft:#5b6675;--line:#d9dee6;--back:#f7f8fa;--on:#0f766e;--tint:#e6f3f1;font:400 13px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:var(--ink);background:var(--back);border-top:1px solid var(--line);padding:22px 20px 24px}
    nav.dark{--ink:#e5e9f0;--soft:#a3adbd;--line:#2b3546;--back:#0f1622;--on:#5ed0c0;--tint:#14302f}
    .in{max-width:1200px;margin:0 auto}
    .top{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:baseline;margin:0 0 14px}
    h2{font-size:15px;font-weight:650;margin:0}
    .top p{margin:0;color:var(--soft);flex:1 1 280px}
    a{color:inherit;text-decoration:none;border-bottom:1px solid var(--line);transition:border-color .15s,color .15s}
    a:hover,a:focus-visible{color:var(--on);border-color:var(--on);outline:none}
    a:focus-visible{box-shadow:0 0 0 2px var(--on);border-radius:2px}
    .also{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;background:var(--tint);border-radius:8px;padding:9px 14px;margin:0 0 14px}
    .also b{font-weight:650}
    ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:0 18px}
    li{position:relative;border-top:2px solid var(--line);padding-top:12px}
    li::before{content:"";position:absolute;top:-6px;left:0;width:10px;height:10px;border-radius:50%;background:var(--back);border:2px solid var(--soft);box-sizing:border-box}
    li.on{border-color:var(--on)}
    li.on::before{background:var(--on);border-color:var(--on)}
    li b{display:block;font-weight:650}
    li.on b{color:var(--on)}
    li span{display:block;color:var(--soft);font-size:12px;margin:1px 0 7px;min-height:2.9em}
    li a{display:table;margin:0 0 4px;font-size:12.5px}
    li a.mine{font-weight:650}
    li a[aria-current]{color:var(--on);border-color:transparent}
    i{font-style:normal;color:var(--soft);font-size:12px;margin-left:5px}
    @media(max-width:900px){ol{grid-template-columns:repeat(3,minmax(0,1fr));gap:20px 18px}}
    @media(max-width:560px){ol{grid-template-columns:repeat(2,minmax(0,1fr))}li span{min-height:0}}
    @media(prefers-reduced-motion:reduce){a{transition:none}}
    @media print{:host{display:none}}`;

  // any CSS colour to its brightness, by painting one pixel
  const pen = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
  const dark = () => {
    for (const el of [document.body, document.documentElement]) {
      pen.clearRect(0, 0, 1, 1); pen.fillStyle = getComputedStyle(el).backgroundColor; pen.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
      if (a > 127) return .299 * r + .587 * g + .114 * b < 128;
    }
    return false;
  };

  const page = () => decodeURIComponent(location.pathname).replace(/^\//, '').replace(/index\.html$/, '').replace(/([^/])$/, '$1/');
  const plain = (path) => path.split('?')[0];

  function draw(c, box) {
    const at = page(), site = Object.keys(c.sites).filter((s) => at.startsWith(c.sites[s][1])).sort((a, b) => c.sites[b][1].length - c.sites[a][1].length)[0];
    // is this the page of one data set, metric or method? The front page of a site is not: it covers several steps
    let kind, key;
    if (at !== c.sites[site][1]) for (const k of Object.keys(kinds)) for (const [name, pages] of Object.entries(c[k])) {
      if (pages[site] && plain(pages[site]) === at && !c.steps.some((s) => s.pages.some((p) => plain(p[1]) === at))) { kind = k; key = name; }
    }
    // the open step: the one whose page address begins like this address
    let step = kind, long = 0;
    if (!kind) for (const s of c.steps) for (const [, path] of s.pages) if (path && !path.startsWith('http') && at.startsWith(plain(path)) && plain(path).length > long && plain(path) !== c.sites[site][1]) { step = s.id; long = plain(path).length; }
    let also = '';
    if (kind) {
      const e = c[kind][key], others = Object.keys(c.sites).filter((s) => e[s] && s !== site);
      const more = kind === 'data' ? link('https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=' + key, 'GEO') : '';
      if (others.length) also = `<div class="also"><b>${esc(e.name || key)}</b><span>This ${kinds[kind]} is also shown here:</span>${others.map((s) => link(e[s], c.sites[s][0])).join('')}${more}</div>`;
    }
    box.innerHTML = `<style>${css}</style><nav class="${dark() ? 'dark' : ''}" aria-label="How the public sites connect"><div class="in">
      <div class="top"><h2>How the public sites connect</h2><p>${esc(c.text)}</p>${link('resources/', 'Search all data sets, metrics and methods')}</div>${also}
      <ol>${c.steps.map((s) => `<li class="${s.id === step ? 'on' : ''}"><b>${esc(s.name)}</b><span>${esc(s.note)}</span>${s.pages.map(([w, path, name, note]) =>
        link(path, name || c.sites[w][0], note).replace('<a ', `<a ${w === site ? 'class="mine" ' : ''}${plain(path) === at ? 'aria-current="page" ' : ''}`)).join('')}</li>`).join('')}</ol></div></nav>`;
  }

  async function start() {
    let c;
    try { c = await (await fetch(index)).json(); } catch { return; }      // without the index the site stays as it is
    const host = document.createElement('div'), box = host.attachShadow({mode: 'open'});
    host.id = 'public-chain';
    document.body.append(host);
    let last;
    // the sites change pages and themes without loading again
    const look = () => {
      const own = !!document.querySelector('[data-public-chain]'), now = location.pathname + dark() + own;
      if (now !== last) { last = now; host.hidden = own; if (!own) draw(c, box); }
      if (!host.isConnected) document.body.append(host);
    };
    look(); setInterval(look, 800);
  }
  const ready = () => setTimeout(start, 300);                              // after the site's own scripts have taken over the page
  document.readyState === 'complete' ? ready() : addEventListener('load', ready);
})();
