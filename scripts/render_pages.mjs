/* The parts of index.html, resources/index.html and 404.html that are written from data:
   assets/chain/chain.json (data sets, metrics, methods, sites, steps) and content/home.json (papers, packages, aims).
   scripts/sync_public_graph.mjs puts each part between its two markers. */

const SITE = 'https://peterponyu.github.io/';
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const isAtac = (e) => /ATAC/.test(e.kind) && !/RNA/.test(e.kind);
const q = (s) => encodeURIComponent(s).replace(/%20/g, '+');

/* the studies in the order of <well-plate>: RNA, then ATAC, each by accession number */
export function studies(chain) {
  const num = (k) => +k.replace(/\D/g, '') || 1e12;
  return Object.keys(chain.data).sort((a, b) => isAtac(chain.data[a]) - isAtac(chain.data[b]) || num(a) - num(b))
    .map((id) => ({ id, ...chain.data[id], atac: isAtac(chain.data[id]), on: Object.keys(chain.sites).filter((s) => chain.data[id][s]) }));
}

const question = { Clusters: 'Are the groups of cells clear?', '2-D view': 'Do neighbours stay neighbours, on UMAP and on t-SNE?', 'Latent space': 'What shape do the cells take in it?', 'Run time': 'How long does it take?' };

/* ---- the six drawings of the opening */
export function stage(chain, content) {
  const S = studies(chain), own = content.aims.flatMap((a) => a.methods), paper = Object.fromEntries(content.papers.map((p) => [p.name, p]));
  const others = Object.entries(chain.methods).filter(([, m]) => !m.own), rna = S.filter((s) => !s.atac).length;
  const next = ['data', 'simulated', 'metrics', 'methods', 'choice', 'code'];
  const label = Object.fromEntries(chain.steps.map((s) => [s.id, s.name]));
  const panel = (id, title, text, draw, more) => {
    const n = next[(next.indexOf(id) + 1) % 6];
    return `<section class="state" id="step-${id}" data-kind="${id}" aria-labelledby="h-${id}">
  <h2 id="h-${id}" tabindex="-1">${title}</h2>
  <p>${text}</p>
  <div class="draw draw-${id}">${draw}</div>
  <div class="foot"><p>${more}</p><a class="next" href="#step-${n}" data-kind="${n}">Next: ${esc(label[n].toLowerCase())}</a></div>
</section>`;
  };
  const a = (href, text) => `<a class="f-link" href="${esc(href)}">${esc(text)}</a>`;

  const wells = `<div class="plate" role="img" aria-label="${S.length} wells, one for each public study: ${rna} RNA, ${S.length - rna} ATAC">${S.map((s) => `<i class="w${s.atac ? ' q' : ''} s${s.on.length}"></i>`).join('')}</div>`;

  /* one line per family: its question, then its scores; a score of the 2-D view is measured on two maps and has two wells */
  const names = Object.entries(chain.metrics).map(([, m]) => m), found = (n) => `resources/?q=${q(n)}`;
  const well = (m, text) => `<a href="${found(m.name)}"${text ? '' : ` aria-label="${esc(m.name)}" title="${esc(m.name)}"`}><i class="w"></i>${text || ''}</a>`;
  const metric = (m) => { const [, short, long] = m.name.match(/^(.*?)(?: \((.*)\))?$/); return `<li>${well(m, `<span${long ? ` title="${esc(long)}"` : ''}>${esc(short)}</span>`)}</li>`; };
  const onMaps = (list) => { const by = {}; for (const m of list) (by[m.name.split(', ')[0]] ||= []).push(m); return Object.entries(by).map(([n, v]) => `<li class="two">${v.map((m) => well(m)).join('')}<a href="${found(n)}">${esc(n)}</a></li>`).join(''); };
  const families = [...new Set(names.map((m) => m.family))].map((f) => { const list = names.filter((m) => m.family === f); return `<div class="fam"><h3>${esc(f)} <b>${list.length}</b></h3><p>${question[f] || ''}</p><ul>${f === '2-D view' ? onMaps(list) : list.map(metric).join('')}</ul></div>`; }).join('');

  const groups = [...new Set(others.map(([, m]) => m.group))].map((g) => [g, others.filter(([, m]) => m.group === g).map(([n]) => n)]).sort((x, y) => y[1].length - x[1].length);
  const plural = { 'Graph encoder': 'Graph encoders', 'Regularized VAE': 'Regularized VAEs', 'Deep model': 'Deep models', Classical: 'Classical methods', 'Cell graph': 'Cell graphs', 'Geometric VAE': 'Geometric VAEs', 'For ATAC': 'Made for ATAC' };
  const mine = (link) => `<ul class="mine">${own.map((m) => `<li data-m="${esc(m)}">${link ? `<a href="#${slug(m)}">` : ''}<i class="w"></i><span>${esc(m)}</span>${link ? '</a>' : ''}</li>`).join('')}</ul>`;
  const compared = `<div class="others" role="img" aria-label="${others.length} other methods in ${groups.length} groups">${groups.map(([g, n]) => `<div><p>${esc(plural[g] || g)} <b>${n.length}</b></p><div>${n.map((m) => `<i class="w" data-n="${esc(m)}"></i>`).join('')}</div></div>`).join('')}</div>`;

  let row = 1;
  const aims = `<ul class="aims">${content.aims.map((x) => { const r = row; row += x.methods.length; return `<li style="grid-row:${r}/span ${x.methods.length}" data-to="${x.methods.map(esc).join(' ')}"><button type="button">${esc(x.name)}<i class="w"></i></button></li>`; }).join('')}</ul>`;

  const mark = (href, text) => href ? `<td><a href="${esc(href)}" aria-label="${esc(text)}"><i class="w"></i></a></td>` : '<td></td>';
  const code = `<table class="marks"><thead><tr><td></td><th scope="col">Paper</th><th scope="col">Code</th><th scope="col">Package</th><th scope="col">Site</th></tr></thead><tbody>${own.map((m) => { const p = paper[m]; return `<tr data-m="${esc(m)}"><th scope="row"><a href="#${slug(m)}">${esc(m)}</a></th>${mark(`https://doi.org/${p.doi}`, `${m}, paper`)}${mark(p.repo, `${m}, code`)}${mark(p.pypi, `${m}, package`)}${mark(p.site && SITE + p.site, `${m}, site`)}</tr>`; }).join('')}</tbody></table>`;
  const sites = content.papers.filter((p) => p.site).length, word = ['no', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

  return [
    panel('data', `${S.length} public data sets`, 'One well is one study from GEO: round for RNA, square for ATAC. The darker the well, the more sites show the study.',
      wells + '<p class="read" aria-live="polite">Pick a well to read the study.</p>', a('resources/?step=data', `Search all ${S.length}`)),
    panel('simulated', `${chain.simulated} simulated runs`, 'Each run is 500 cells with a known continuity, from separate groups (0) to one path (1).<span> Drawn here: a linear, a branching and a cyclic series, every seventh cell.</span>',
      '<div class="runs" role="img" aria-label="Cells of three simulated series: a line, a branching path and a ring"></div><div class="dial"><label for="c">Continuity</label><output for="c">0.00</output><input id="c" class="f-slider" type="range" min="0" max="19" value="0"></div>',
      a(`${SITE}iAODE/explorer/explorer/`, 'Open the explorer on iAODE')),
    panel('metrics', `${names.length} metrics`, 'Four families of scores, each with its own question. Pick one to see the sites that explain it.',
      families, a('resources/?step=metrics', 'All metrics')),
    panel('methods', `${names.length && Object.keys(chain.methods).length} methods, ${own.length} of them mine`, `The other ${others.length} are the methods, graph encoders and cell graphs that the papers compare.`,
      compared + mine(true) + '<p class="read" aria-live="polite">Pick a well to read its name.</p>', a('resources/?step=methods', 'All methods')),
    panel('choice', 'Choosing a method', `Five aims lead to the ${own.length} methods. AutoSelect on SCPortal shows, with made-up scores, how the question changes the order.`,
      aims + mine(true), a(`${SITE}scportal/autoselect/`, 'Open SCPortal AutoSelect')),
    panel('code', `${content.papers.length} papers, with code and packages`, `Every mark is a link. ${word[sites] || sites} of the methods have a site of their own.`,
      code, a('#pubs', 'Titles, journals and authors')),
  ].join('\n');
}

/* ---- papers and packages: one row per method, by year; then the packages without an article */
const STEPS = ['data', 'simulated', 'metrics', 'methods', 'choice', 'code'];
const authors = (s) => esc(s).replace(/\p{Lu}[\p{L}-]*, \p{Lu}\.(?:\^.*?\^)?/gu, '<span>$&</span>').replace(/Fu, Z\./, '<b>Fu, Z.</b>').replace(/\^(.*?)\^/g, '<sup>$1</sup>');
const pip = (name) => `<span class="pip"><code>pip install ${esc(name)}</code></span>`;
const plainLink = (href, text, label) => `<a href="${esc(href)}"${label ? ` aria-label="${esc(label)}"` : ''}>${esc(text)}</a>`;

/* the steps to which the sites of a method add records */
export function stepsOf(chain, name) {
  const sites = Object.keys(chain.sites).filter((s) => chain.methods[name]?.[s]);
  return STEPS.filter((id) => id === 'methods' || id === 'code' || sites.some((s) => chain.held[id]?.[s] || chain.steps.find((x) => x.id === id).pages.some(([w]) => w === s)));
}

export function papers(chain, content) {
  const name = Object.fromEntries(chain.steps.map((s) => [s.id, s.name.toLowerCase()]));
  const row = (p) => {
    const adds = stepsOf(chain, p.name);
    return `<article class="paper" id="${slug(p.name)}">
  <div class="what"><h4>${esc(p.name)}</h4><p class="adds">${STEPS.map((id) => `<i data-kind="${id}" class="f-well${adds.includes(id) ? '' : ' is-open'}"></i>`).join('')}<span class="hide">Adds to: ${adds.map((id) => name[id]).join(', ')}</span></p></div>
  <div class="work"><p class="title">${plainLink(`https://doi.org/${p.doi}`, p.title).replace(/sc\w+-seq/g, '<span>$&</span>')}</p><p class="by">${authors(p.authors)}</p></div>
  <div class="in"><p><b>${esc(p.journal)}</b>${p.volume ? ` ${esc(p.volume)}` : ''}</p><p class="ids">${plainLink(`https://doi.org/${p.doi}`, `doi:${p.doi}`)}${p.also.map(([t, h]) => ' ' + plainLink(h, t, `${t}, ${p.name}`)).join('')}</p></div>
  <div class="run">${pip(p.pip)}<p>${plainLink(p.repo, 'Code', `Code of ${p.name}`)}${plainLink(p.pypi, 'PyPI', `${p.name} on PyPI`)}${p.site ? plainLink(SITE + p.site, 'Site', `Site of ${p.name}`) : ''}</p></div>
</article>`;
  };
  const years = [...new Set(content.papers.map((p) => p.year))].sort((a, b) => b - a);
  const group = (title, rows) => `<div class="group"><h3>${title}</h3><div>\n${rows.join('\n')}\n</div></div>`;
  return years.map((y) => group(y, content.papers.filter((p) => p.year === y).map(row))).join('\n');
}

/* the packages without an article are read from the list of sites; one that has no text in content/home.json shows with its name and link */
export function packages(chain, content) {
  const text = Object.fromEntries(content.packages.map((p) => [p.site, p]));
  const rows = Object.entries(chain.sites).filter(([s]) => isPackage(chain, s)).map(([s, [name, path]]) => {
    const p = text[s] || {};
    return `<div class="paper more" id="${slug(name)}">
  <h4>${esc(name)}</h4><p>${esc(p.line || '')}</p>
  <div class="run">${p.pip ? pip(p.pip) : ''}<p>${p.repo ? plainLink(p.repo, 'Code', `Code of ${name}`) : ''}${p.pypi ? plainLink(p.pypi, 'PyPI', `${name} on PyPI`) : ''}${plainLink(SITE + path, 'Site', `Site of ${name}`)}</p></div>
</div>`;
  });
  return `<div class="group"><h3>More<small>packages without an article</small></h3><div>\n${rows.join('\n')}\n</div></div>`;
}
const stepsWith = (chain, s) => chain.steps.filter((x) => x.pages.some(([w]) => w === s)).length;
const recordsOn = (chain, s) => ['data', 'metrics', 'methods'].flatMap((k) => Object.values(chain[k])).filter((e) => e[s]).length;
/* a site without any record and with a page in one step only belongs to a package without an article */
const isPackage = (chain, s) => s !== 'home' && !recordsOn(chain, s) && stepsWith(chain, s) < 2;
/* a site with more than one record, or with pages in several steps, has its own row; the others are pages of one package */
export const recordSites = (chain) => Object.keys(chain.sites).filter((s) => s !== 'home' && (recordsOn(chain, s) > 1 || stepsWith(chain, s) > 1));

/* ---- the sites, one row each, and what each of them shows of the six steps */
export function sites(chain, content, manifest) {
  const noun = { data: 'Data sets', metrics: 'Metrics', methods: 'Methods', choice: 'AutoSelect', code: 'Code' }, unit = { metrics: 'metrics', methods: 'methods' };
  const known = Object.fromEntries(manifest.sites.filter((s) => s.canonical_url).map((s) => [s.canonical_url, s.id])), id = (s) => known[SITE + chain.sites[s][1]] || s;
  const link = (path, text) => `<a href="${SITE + path}"><i class="f-well"></i>${esc(text)}</a>`;
  const cell = (step, s) => {
    const page = chain.steps.find((x) => x.id === step).pages.find(([w]) => w === s), held = chain.held[step]?.[s];
    const path = page ? page[1] : held && Object.values(chain[step]).find((e) => e[s])?.[s]; if (!path) return '<td></td>';
    return `<td data-kind="${step}">${link(path, held ? `${held[0]} ${held[1] || unit[step]}` : step === 'simulated' ? `${chain.simulated} runs` : noun[step])}</td>`;
  };
  const rows = recordSites(chain), rest = Object.keys(chain.sites).filter((s) => s !== 'home' && !rows.includes(s));
  const row = (s) => `<tr data-site="${id(s)}"><th scope="row"><a href="${SITE + chain.sites[s][1]}">${esc(chain.sites[s][0])}</a><span>${esc(content.sites[s] || '')}</span></th>${STEPS.map((x) => cell(x, s)).join('')}</tr>`;
  const last = `<tr class="rest"><th scope="row">Package pages<span>How to install one package and work with it.</span></th>${chain.steps.map((x) => { const own = x.pages.filter(([s]) => rest.includes(s)); return own.length ? `<td data-kind="${x.id}">${own.map(([s, path]) => link(path, chain.sites[s][0])).join('')}</td>` : '<td></td>'; }).join('')}</tr>`;
  return `<table class="chain"><thead><tr><th scope="col">Site</th>${chain.steps.map((s) => `<th scope="col" data-kind="${s.id}">${esc(s.name)}</th>`).join('')}</tr></thead><tbody>
${rows.map(row).join('\n')}
${rest.length ? last : ''}
</tbody></table>`;
}

/* the same sites as a short list, for the page that answers a wrong address */
export const siteList = (chain, content) => recordSites(chain).map((s) => `<li><a href="/${chain.sites[s][1]}">${esc(chain.sites[s][0])}</a> ${esc(content.sites[s] || '')}</li>`).join('\n');

/* visible sites of the public graph that are not single-cell sites */
export function otherSites(chain, content, manifest) {
  const here = new Set(Object.values(chain.sites).map(([, path]) => SITE + path));
  return manifest.sites.filter((s) => s.availability === 'public' && s.visibility.homepage !== 'hidden' && s.canonical_url && !here.has(s.canonical_url))
    .sort((a, b) => a.visibility.homepage_order - b.visibility.homepage_order)
    .map((s) => `<div data-site="${s.id}"><dt><a class="f-link" href="${s.canonical_url}">${esc(s.name)}</a></dt><dd>${esc(content.other?.[s.id] || s.presentation.homepage.summary)}</dd></div>`).join('\n');
}

/* ---- resources/index.html: one table of all records; every site that shows more than one record has a column of wells */
export function index(chain, content) {
  const S = studies(chain), up = '../', cols = Object.keys(chain.sites).filter((s) => recordsOn(chain, s) > 1), n = cols.length;
  const site = (s) => chain.sites[s][0], head = (s) => esc(site(s).replace(/ (Benchmarks|portal)$/, '')), short = (s) => content.short?.[s] || site(s), on = (e) => cols.filter((s) => e[s]).join(' ');
  const wells = (e, name) => cols.map((s) => e[s] ? `<td${e.atac ? ' data-kind="simulated"' : ''}><a href="${up}${esc(e[s])}" aria-label="${esc(name)} on ${esc(site(s))}"><i class="f-well${e.atac ? ' is-square' : ''}"></i><span>${esc(short(s))}</span></a></td>` : '<td></td>').join('');
  const out = (list) => `<p class="out">${list.filter(([, h]) => h).map(([t, h]) => `<a href="${esc(h)}">${esc(t)}</a>`).join('')}</p>`;
  const by = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }), wide = (name) => `<th scope="row" colspan="2">${esc(name)}</th>`, told = (name, line, more = '') => `<th scope="row">${esc(name)}</th><td>${esc(line)}${more}</td>`;

  const data = S.map((s) => `<tr id="${s.id}" data-s="${on(s)}" data-a="${s.atac ? 'atac' : 'rna'}" data-o="${esc(s.organism)}"><th scope="row"><a href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${s.id}">${s.id}</a></th><td>${esc(s.title)}</td><td class="sort"${s.atac ? ' data-kind="simulated"' : ''}><i class="f-well${s.atac ? ' is-square' : ''}"></i>${s.atac ? 'ATAC' : 'RNA'}, ${esc(s.organism)}</td>${wells(s, s.id)}</tr>`);
  const at = chain.steps.find((x) => x.id === 'simulated').pages;
  const runs = content.simulated.map((r) => `<tr data-s="${at.map(([s]) => s).join(' ')}" data-n="${r.runs}">${told(r.name, r.about)}<td class="sort">${r.runs} runs</td><td colspan="${n}">${out(at.map(([s, path]) => [site(s), up + path]))}</td></tr>`);
  const metrics = Object.values(chain.metrics).map((m) => `<tr data-s="${on(m)}">${wide(m.name)}<td class="sort">${esc(m.family)}</td>${wells(m, m.name)}</tr>`);
  const own = [...content.papers].sort((a, b) => by(a.name, b.name)).map((p) => {
    const m = chain.methods[p.name], page = Object.keys(chain.sites).find((s) => m[s] && !cols.includes(s));
    return `<tr data-s="${on(m)}" data-own data-t="${esc(`${p.title} ${p.journal} ${p.doi}`)}" id="${slug(p.name)}">${told(p.name, p.line, out([['Paper', m.own.paper], ['Code', m.own.repo], ['Package', m.own.package], ['Manual', m.own.docs], ['Site', page && up + m[page]]]))}<td class="sort">Zeyu Fu, ${p.year}</td>${wells(m, p.name)}</tr>`;
  });
  const others = Object.entries(chain.methods).filter(([, m]) => !m.own).sort(([a], [b]) => by(a, b)).map(([name, m]) => `<tr data-s="${on(m)}">${wide(name)}<td class="sort">${esc(m.group)}</td>${wells(m, name)}</tr>`);
  const more = Object.entries(chain.sites).filter(([s]) => isPackage(chain, s)).map(([s, [name, path]]) => { const p = content.packages.find((x) => x.site === s) || {}; return `<tr data-s="">${told(name, p.line || '', out([['Code', p.repo], ['Package', p.pypi], ['Site', up + path]]))}<td class="sort">Package</td><td colspan="${n}"></td></tr>`; });

  const sum = content.simulated.reduce((k, r) => k + r.runs, 0); if (sum !== chain.simulated) throw new Error(`content/home.json lists ${sum} simulated runs, chain.json ${chain.simulated}.`);
  const part = (id, name, count, rows) => `<tbody data-step="${id}" data-kind="${id === 'packages' ? 'code' : id}"><tr class="part"><th scope="rowgroup" colspan="${3 + n}"><h2>${name} <b>${count}</b></h2></th></tr>\n${rows.join('\n')}\n</tbody>`;
  const organisms = [...S.reduce((m, s) => m.set(s.organism, (m.get(s.organism) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
  /* two sites with the same studies count as one here */
  const both = (a, b) => S.filter((s) => s[a] && s[b]).length, one = cols.filter((a, i) => !cols.slice(0, i).some((b) => both(a, b) === both(a, a) && both(a, b) === both(b, b)));
  const name = (s) => esc(content.shared?.[s] || head(s)), most = Math.max(...one.map((a) => both(a, a))), some = S.filter((s) => one.filter((a) => s[a]).length > 1).length;
  return {
    INDEX_TABLE: `<table class="all"><thead><tr><th scope="col">Record</th><th scope="col">Title</th><th scope="col">Kind</th>${cols.map((s) => `<th scope="col"><a href="${up}${chain.sites[s][1]}">${head(s)}</a></th>`).join('')}</tr></thead>
${[part('data', 'Data sets', S.length, data), part('simulated', 'Simulated trajectories', chain.simulated, runs), part('metrics', 'Metrics', metrics.length, metrics), part('methods', 'Methods', own.length + others.length, [...own, ...others]), part('packages', 'Further packages', more.length, more)].join('\n')}
</table>`,
    INDEX_ORGANISMS: organisms.map(([o, k]) => `<option value="${esc(o)}">${esc(o)} (${k})</option>`).join(''),
    INDEX_SITES: cols.map((s) => `<option value="${s}">${esc(site(s))}</option>`).join(''),
    INDEX_SHARED: `<p>${some} of the ${S.length} studies are on two or more sites. A study is one GEO series; a site can list several data sets from it.${one.length < cols.length ? ' The two scCCVGBen sites show the same studies and count as one.' : ''} Pick a number to list the studies.</p></div>
<table class="shared"><thead><tr><td></td>${one.map((s) => `<th scope="col"><span>${name(s)}</span></th>`).join('')}</tr></thead><tbody>
${one.map((a) => `<tr><th scope="row">${name(a)}</th>${one.map((b) => { const k = both(a, b); return `<td${a === b ? ' class="own"' : ''} style="--part:${Math.round(k / most * 100)}%">${k ? `<a href="?step=data&amp;site=${a === b ? a : `${a}+${b}`}" aria-label="${k} studies on ${name(a)}${a === b ? '' : ` and ${name(b)}`}">${k}</a>` : '0'}</td>`; }).join('')}</tr>`).join('\n')}
</tbody></table>`,
  };
}
