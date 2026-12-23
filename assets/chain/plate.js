/* <well-plate site="iaode"></well-plate>
   The public studies behind the single-cell sites, one well per study, in the same place on every site:
   RNA first (round wells), then ATAC (square wells), each by accession number. Filled wells are the studies this site uses;
   without the attribute site every well is filled, and the shade says on how many sites the study appears.
   Pick a well to read the study and open its page on any site. Data: chain.json, next to this file.
   For the page around it: plate.show(['GSE115571', ...]) dims the other wells, plate.show() shows all; the event "well" tells which study was picked. */
(() => {
  if (customElements.get('well-plate')) return;
  const src = document.currentScript && document.currentScript.src || 'https://peterponyu.github.io/assets/chain/plate.js';
  const top = new URL('/', src).href, index = new URL('chain.json', src).href;
  let data; const load = () => data ||= fetch(index).then((r) => r.json());
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = `
    :host{display:block;color:var(--ink,#0f141b);font:400 1rem/1.45 var(--sans,system-ui,sans-serif)}
    svg{display:block;width:100%;height:auto;cursor:pointer;touch-action:manipulation;border-radius:4px}
    svg:focus-visible{outline:3px solid var(--ink,#0f141b);outline-offset:6px}
    .w{--c:var(--data,#2262d6);fill:var(--paper,#fff);stroke:var(--strong,#8894a3);stroke-width:1.3;transition:opacity .15s,transform .12s;transform-box:fill-box;transform-origin:center}
    .w.a{--c:var(--sim,#0a9488)}
    .w.on{fill:var(--c);stroke:none}
    .w.off{opacity:.16}
    .box:has(.off) .w.on:not(.off){fill-opacity:1!important}          /* found wells in full colour, whatever the number of sites */
    .w.pick{stroke:var(--ink,#0f141b);stroke-width:2.6;transform:scale(1.18)}
    .blank{fill:none;stroke:var(--line,#d5dce4);stroke-width:1}
    @media(hover:hover){.w:hover{transform:scale(1.18)}}
    @media(prefers-reduced-motion:no-preference){.go .w{animation:in .42s cubic-bezier(.2,.8,.3,1.2) backwards;animation-delay:calc(var(--d)*13ms)}@keyframes in{from{transform:scale(0)}}}
    .key{display:flex;flex-wrap:wrap;gap:4px 20px;margin:14px 0 0;font-size:.95rem}
    .key span{display:inline-flex;align-items:center;gap:8px}
    .key i{width:12px;height:12px;border-radius:50%;background:var(--data,#2262d6);box-sizing:border-box}
    .key i.a{border-radius:3px;background:var(--sim,#0a9488)}
    .key i.o{background:none;border:1.5px solid var(--strong,#8894a3)}
    .say{min-height:4.6em;margin:10px 0 0;padding-top:10px;border-top:1px solid var(--line,#d5dce4)}
    .say b{font-weight:700}.say p{margin:0}
    .say a{color:inherit;text-decoration:underline;text-decoration-color:var(--data,#2262d6);text-decoration-thickness:2px;text-underline-offset:.2em;margin-right:14px;display:inline-block;padding:3px 0}
    .say a:hover{background:var(--data-g,#e7effc)}
    a:focus-visible{outline:3px solid var(--data,#2262d6);outline-offset:2px;border-radius:3px}`;
  customElements.define('well-plate', class extends HTMLElement {
    static observedAttributes = ['site'];
    async connectedCallback() {
      if (this.root) return;
      this.root = this.attachShadow({ mode: 'open' });
      let c; try { c = await load(); } catch { this.root.innerHTML = '<slot></slot>'; return; }
      this.c = c;
      const num = (k) => +k.replace(/\D/g, '') || 1e12, atac = (e) => /ATAC/.test(e.kind) && !/RNA/.test(e.kind);
      this.keys = Object.keys(c.data).sort((a, b) => atac(c.data[a]) - atac(c.data[b]) || num(a) - num(b));
      this.atac = atac;
      this.root.innerHTML = `<style>${css}</style><div class="box"></div><div class="key"></div><div class="say" aria-live="polite"></div>`;
      this.draw(true);
      new ResizeObserver(() => { const n = this.columns(); if (n !== this.n) this.draw(); }).observe(this);
      const box = this.root.querySelector('.box');
      box.addEventListener('click', (e) => { const w = e.target.closest('.w'); if (w) this.pick(+w.dataset.i); });
      box.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: this.n, ArrowUp: -this.n, Home: -1e9, End: 1e9 }[e.key];
        if (step === undefined) return; e.preventDefault();
        this.pick(Math.max(0, Math.min(this.keys.length - 1, (this.at ?? -1) + (this.at === undefined ? 1 : step))));
      });
    }
    attributeChangedCallback() { if (this.c) this.draw(); }
    on(k) { const s = this.getAttribute('site'); return s ? !!this.c.data[k][s] : true; }
    columns() {                                  // full rows, wells between about 16 and 34 px
      const w = this.clientWidth || 900, n = this.keys.length, fit = [36, 27, 24, 18, 12].filter((c) => w / c >= 16.5 && Math.ceil(n / c) * c - n < 8);
      return fit[0] || Math.max(8, Math.floor(w / 24));
    }
    draw(first) {
      const n = this.n = this.columns(), N = this.keys.length, rows = Math.ceil(N / n), s = 28, r = 10.4, W = n * s, H = rows * s, used = this.keys.filter((k) => this.on(k)).length, all = !this.getAttribute('site');
      const pages = (e) => Object.keys(this.c.sites).filter((x) => e[x]).length, most = Math.max(...this.keys.map((k) => pages(this.c.data[k])));
      let out = '';
      for (let i = 0; i < rows * n; i++) {
        const x = (i % n) * s + s / 2, y = Math.floor(i / n) * s + s / 2, k = this.keys[i];
        if (!k) { out += `<circle class="blank" cx="${x}" cy="${y}" r="${r}"/>`; continue; }
        const e = this.c.data[k], a = this.atac(e), on = this.on(k), style = `--d:${i % n + Math.floor(i / n)}${all ? `;fill-opacity:${(.3 + .7 * (pages(e) - 1) / Math.max(1, most - 1)).toFixed(2)}` : ''}`;
        const cls = `w${a ? ' a' : ''}${on ? ' on' : ''}`;
        out += a ? `<rect class="${cls}" data-i="${i}" id="w${i}" role="option" aria-label="${k}" style="${style}" x="${x - 9.4}" y="${y - 9.4}" width="18.8" height="18.8" rx="4"/>` : `<circle class="${cls}" data-i="${i}" id="w${i}" role="option" aria-label="${k}" style="${style}" cx="${x}" cy="${y}" r="${r}"/>`;
      }
      const name = this.getAttribute('site') && this.c.sites[this.getAttribute('site')][0], count = (f) => this.keys.filter((k) => f(k)).length;
      this.root.querySelector('.box').innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="${first ? 'go' : ''}" tabindex="0" role="listbox" aria-label="${N} public studies, one well each. Arrow keys move between them.">${out}</svg>`;
      const A = count((k) => this.atac(this.c.data[k]) && this.on(k)), R = used - A;
      this.root.querySelector('.key').innerHTML = `${R ? `<span><i></i>${R} RNA studies</span>` : ''}${A ? `<span><i class="a"></i>${A} ATAC studies</span>` : ''}${used < N ? `<span><i class="o"></i>${N - used} more on the other sites</span>` : '<span>The darker the well, the more sites show the study</span>'}`;
      if (this.at === undefined) this.root.querySelector('.say').innerHTML = `<p>${esc(this.getAttribute('note') || (name && used < N ? `${N} public studies, one well each. ${name} uses the ${used} filled ones. Pick a well to read the study and open it on any site.` : `${N} public studies, one well each. Pick a well to read the study and open it on any site.`))}</p>`;
      else this.mark();
      if (this.only) this.show(this.only);
    }
    mark() {
      const svg = this.root.querySelector('svg'); svg.querySelector('.pick')?.classList.remove('pick');
      const w = svg.querySelector(`#w${this.at}`); w.classList.add('pick'); svg.setAttribute('aria-activedescendant', 'w' + this.at);
    }
    pick(i) {
      this.at = i; this.mark(); const k = this.keys[i], e = this.c.data[k];
      const links = Object.keys(this.c.sites).filter((s) => e[s]).map((s) => `<a href="${esc(top + e[s])}">${esc(this.c.sites[s][0])}</a>`).join('');
      this.root.querySelector('.say').innerHTML = `<p><b>${k}</b> ${esc(e.title)}. ${esc(e.organism)}, ${this.atac(e) ? 'ATAC' : 'RNA'}.</p><p>${links}<a href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${k}">GEO</a></p>`;
      this.dispatchEvent(new CustomEvent('well', { detail: { accession: k, ...e }, bubbles: true, composed: true }));
    }
    show(keys) {
      this.only = keys; const want = keys && new Set(keys);
      this.root.querySelectorAll('.w').forEach((w) => w.classList.toggle('off', !!want && !want.has(this.keys[w.dataset.i])));
    }
  });
})();
