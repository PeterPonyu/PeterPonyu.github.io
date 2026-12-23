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
    nav{--ink:#0f141b;--soft:#465160;--line:#d5dce4;--back:#f2f5f8;--data:#2262d6;--simulated:#0a9488;--metrics:#c28400;--methods:#8443c9;--choice:#e0591a;--code:#bf2560;--g:#fff;
      font:400 16px/1.4 Atkinson,Fill,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:var(--ink);background:var(--back);padding:38px clamp(18px,4vw,40px) 42px;-webkit-text-size-adjust:100%}
    nav.dark{--ink:#f0f3f7;--soft:#b0bac7;--line:#2c3643;--back:#161c25;--data:#4a8cf2;--simulated:#17a594;--metrics:#c98f1c;--methods:#a06ee8;--choice:#f0702c;--code:#d1438f;--g:#0d1116}
    .in{max-width:1240px;margin:0 auto}
    .top{display:flex;flex-wrap:wrap;gap:6px 26px;align-items:baseline;margin:0 0 24px}
    h2{font-size:22px;line-height:1.15;font-weight:700;letter-spacing:-.015em;margin:0;flex:1 1 auto}
    a{color:inherit;text-decoration:underline;text-decoration-color:transparent;text-decoration-thickness:2px;text-underline-offset:.2em}
    a:hover{text-decoration-color:var(--k,var(--ink))}
    .top a,.also a{text-decoration-color:var(--k,var(--ink))}
    a:focus-visible{outline:3px solid var(--k,var(--ink));outline-offset:2px;border-radius:3px}
    .also{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:baseline;background:var(--g);border-left:4px solid var(--k);border-radius:0 8px 8px 0;padding:13px 18px;margin:0 0 26px}
    .also a{padding:4px 0}
    ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:26px 22px}
    li{border-top:4px solid var(--k);padding-top:11px}
    li b{display:block;font-weight:700;font-size:17px;line-height:1.2}
    li strong{display:block;font-weight:700;font-size:30px;line-height:1;letter-spacing:-.02em;margin:0 0 5px;font-variant-numeric:tabular-nums}
    li span{display:block;color:var(--soft);font-size:14.5px;line-height:1.35;margin:4px 0 10px}
    li a{--p:5px;position:relative;display:block;font-size:15.5px;line-height:1.25;padding:var(--p) 0 var(--p) 17px}
    li a::before{content:"";position:absolute;left:0;top:calc(var(--p) + .625em - 4.5px);width:9px;height:9px;border-radius:50%;box-shadow:inset 0 0 0 1.6px var(--k)}
    li a.mine{font-weight:700}
    li a.mine::before{background:var(--k)}
    li a[aria-current]{text-decoration-color:var(--k)}
    i{font-style:normal;color:var(--soft);font-weight:400;font-size:14.5px}
    li a i{margin-left:.45em;white-space:nowrap}li a i::before{content:"("}li a i::after{content:")"}
    @media(max-width:1000px){ol{grid-template-columns:repeat(3,minmax(0,1fr))}}
    @media(max-width:620px){ol{grid-template-columns:repeat(2,minmax(0,1fr))}li a{--p:9px}}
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
    // the home page has the empty address, with which every address begins: it counts for its own pages only
    const at = page(), site = Object.keys(c.sites).filter((s) => c.sites[s][1] ? at.startsWith(c.sites[s][1]) : /^(resources\/)?$/.test(at))[0], front = site ? c.sites[site][1] : at;
    // is this the page of one data set, metric or method? The front page of a site is not: it covers several steps
    let kind, key;
    if (at !== front) for (const k of Object.keys(kinds)) for (const [name, pages] of Object.entries(c[k])) {
      if (pages[site] && plain(pages[site]) === at && !c.steps.some((s) => s.pages.some((p) => plain(p[1]) === at))) { kind = k; key = name; }
    }
    // the open step: the one whose page address begins like this address
    let step = kind, long = 0;
    if (!kind) for (const s of c.steps) for (const [, path] of s.pages) if (path && !path.startsWith('http') && at.startsWith(plain(path)) && plain(path).length > long && plain(path) !== front) { step = s.id; long = plain(path).length; }
    let also = '';
    if (kind) {
      const e = c[kind][key], others = Object.keys(c.sites).filter((s) => e[s] && s !== site);
      const more = kind === 'data' ? link('https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=' + key, 'GEO') : '';
      if (others.length) also = `<div class="also" style="--k:var(--${kind})"><b>${esc(e.name || key)}</b><span>This ${kinds[kind]} is also shown here:</span>${others.map((s) => link(e[s], c.sites[s][0])).join('')}${more}</div>`;
    }
    const total = {data: Object.keys(c.data).length, simulated: c.simulated, metrics: Object.keys(c.metrics).length, methods: Object.keys(c.methods).length, code: Object.values(c.methods).filter((m) => m.own).length};
    box.innerHTML = `<style>${css}</style><nav class="${dark() ? 'dark' : ''}" aria-label="How the public sites connect"><div class="in">
      <div class="top"><h2>From the data to the code: one set of public records on every site</h2>${link('resources/', 'Search all data sets, metrics and methods')}</div>${also}
      <ol>${c.steps.map((s) => `<li style="--k:var(--${s.id})"${s.id === step ? ' class="on"' : ''}><strong>${total[s.id] || '?'}</strong><b>${esc(s.name)}</b><span>${esc(s.about || s.note)}</span>${s.pages.map(([w, path, name, note]) =>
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
