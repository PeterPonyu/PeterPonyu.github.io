#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '../..');

const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const manifest = JSON.parse(read('public-graph.manifest.json'));
const chain = JSON.parse(read('assets/chain/chain.json'));
const content = JSON.parse(read('content/home.json'));
const homepage = read('index.html');
const index = read('resources/index.html');
const notFound = read('404.html');
const sitemap = read('sitemap.xml');
const pages = { 'index.html': homepage, 'resources/index.html': index, '404.html': notFound };

const siteById = new Map(manifest.sites.map((site) => [site.id, site]));
const marked = (html, name) => {
  const start = `<!-- ${name}_START -->`;
  const from = html.indexOf(start);
  const to = html.indexOf(`<!-- ${name}_END -->`, from);
  assert(from >= 0 && to >= 0, `The markers of ${name} are missing.`);
  return html.slice(from + start.length, to);
};
const count = (html, pattern) => (html.match(pattern) ?? []).length;
const hasExactHref = (html, url) => html.includes(`href="${url}"`) || html.includes(`href="${url}/"`);
const hasAttribute = (tag, attributeName) => new RegExp(`\\b${attributeName}=["'][^"']+["']`, 'i').test(tag);
const graph = marked(homepage, 'PUBLIC_GRAPH_SITES') + marked(homepage, 'PUBLIC_GRAPH_OTHER');
const row = (id) => graph.match(new RegExp(`<(tr|div)\\b[^>]*\\bdata-site="${id}"[\\s\\S]*?</\\1>`))?.[0] ?? '';

const homepageSite = siteById.get('homepage');
const scportalSite = siteById.get('scportal');
const lioraSite = siteById.get('liora_benchmarks');
const iaodeWorkspaceSite = siteById.get('iaode_workspace');
const mccvaeSite = siteById.get('mccvae');
const atlasSite = siteById.get('scccvgben_atlas');

assert(manifest.version === '2.0', 'Homepage mirror must use public-graph v2.');
assert(homepageSite?.role === 'identity_root', 'Homepage must remain identity_root.');
assert(scportalSite?.role === 'discovery_hub', 'SCPortal must remain discovery_hub.');
assert(lioraSite?.role === 'microsite', 'Liora must remain a microsite.');
assert(iaodeWorkspaceSite?.availability === 'local_only', 'iAODE workspace must remain local_only.');
assert(mccvaeSite?.availability === 'public', 'The MCCVAE portal must be public.');
assert(atlasSite?.canonical_url === 'https://peterponyu.github.io/scCCVGBen/', 'scCCVGBen atlas must remain canonical.');

// the sites of the mirrored list: each visible one has a row with its address, hidden ones have none
for (const site of manifest.sites) {
  if (site.visibility.homepage !== 'hidden' && site.availability === 'public') {
    assert(site.canonical_url && hasExactHref(row(site.id), site.canonical_url), `Homepage graph must render ${site.id}.`);
  } else {
    assert(!row(site.id) && !(site.canonical_url && hasExactHref(graph, site.canonical_url)), `Homepage graph must not render hidden site ${site.id}.`);
  }
}
for (const resource of manifest.resources ?? []) {
  assert(hasExactHref(homepage, resource.public_url), `Homepage must link to resource ${resource.id}.`);
  assert(!homepage.includes('runtime_endpoint'), 'Homepage must not render resource runtime fields.');
}

// the counts in the headings are the counts of the rows below them
const number = (name) => Number(marked(homepage, name));
const paperRows = marked(homepage, 'PUBLICATION_LIST').split('<article class="paper"').slice(1);
assert(number('HOMEPAGE_PUBLICATION_COUNT') === content.papers.length && paperRows.length === content.papers.length, 'The number of papers and the rows of the list differ.');
assert(number('HOMEPAGE_SOFTWARE_COUNT') === paperRows.filter((html) => html.includes('<code>pip install ')).length, 'The number of packages and the install commands differ.');
assert(number('HOMEPAGE_SITE_COUNT') === count(marked(homepage, 'PUBLIC_GRAPH_SITES'), /<tr data-site=/g), 'The number of sites and the rows of the table differ.');
const themes = content.areas.flatMap((area) => area.themes), placed = themes.flatMap((theme) => theme.papers), map = marked(homepage, 'PUBLICATION_MAP');
assert(number('HOMEPAGE_MAP_COUNT') === content.papers.length, 'The number of papers above the map and the rows of the list differ.');
assert(chain.publications === content.papers.length, 'chain.json states another number of publications; the strip on the other sites shows it.');
assert(placed.length === content.papers.length && new Set(placed).size === placed.length, 'Every paper must stand in one theme.');
assert(count(map, /<li class="lane"/g) === themes.length && count(marked(homepage, 'PUBLICATION_LIST'), /<section class="group"/g) === themes.length, 'The map and the list must show every theme.');
for (const [place, name] of placed.entries()) {
  const paper = content.papers.find((entry) => entry.name === name), own = chain.methods[name]?.own;
  assert(paper, `The themes name an unknown paper: ${name}.`);
  assert(paper.doi || paper.status === 'accepted', `${name} needs its DOI, or the status accepted.`);
  if (own) assert(own.paper === `https://doi.org/${paper.doi}` && own.repo === paper.repo && own.package === paper.pypi, `content/home.json and chain.json differ for ${name}.`);
  const html = paperRows[place] ?? '', id = html.match(/^ id="([^"]+)"/)?.[1];
  assert(html.includes(`<h4>${name}</h4>`) && map.includes(`href="#${id}"`), `The map and the list must show ${name} in the same order.`);
  const links = [paper.doi && `https://doi.org/${paper.doi}`, paper.repo, paper.pypi, paper.archive, paper.site && `https://peterponyu.github.io/${paper.site}`];
  for (const url of links.filter(Boolean)) assert(hasExactHref(html, url), `The row of ${name} must link to ${url}.`);
}
for (const [name, method] of Object.entries(chain.methods)) if (method.own) assert(placed.includes(name), `The list of papers must show the method ${name}.`);

// the index shows every record of chain.json with every address of it
const rows = marked(index, 'INDEX_TABLE');
for (const [accession, entry] of Object.entries(chain.data)) assert(rows.includes(`<tr id="${accession}"`) && rows.includes(`acc=${accession}"`), `The index must list ${accession} (${entry.kind}).`);
assert(count(rows, /<tr id="GSE/g) === Object.keys(chain.data).length, 'The index must list every study once.');
for (const kind of ['data', 'metrics', 'methods']) {
  for (const [name, entry] of Object.entries(chain[kind])) {
    for (const site of Object.keys(chain.sites)) if (entry[site]) assert(rows.includes(`href="../${entry[site].replaceAll('&', '&amp;')}"`), `The index must link ${name} to ${chain.sites[site][0]}.`);
    for (const url of Object.values(entry.own ?? {})) assert(hasExactHref(rows, url), `The index must link ${name} to ${url}.`);
  }
}
for (const [site, [name, address]] of Object.entries(chain.sites)) if (site !== 'home') assert(hasExactHref(homepage, `https://peterponyu.github.io/${address}`), `Homepage must link to ${name}.`);

assert(
  homepage.includes('href="https://peterponyu.github.io/"') ||
    homepage.includes('href="https://peterponyu.github.io"'),
  'Homepage must keep canonical self-linking.',
);
assert(homepage.includes('https://peterponyu.github.io/scportal/'), 'Homepage must link to SCPortal.');
assert(homepage.includes('https://peterponyu.github.io/liora-ui/'), 'Homepage must link to Liora UI.');
assert(homepage.includes('https://peterponyu.github.io/scCCVGBen/'), 'Homepage must link to the scCCVGBen atlas.');
assert(!homepage.includes('https://github.com/PeterPonyu/model-router'), 'Homepage must not link to a private repository.');
assert(!homepage.includes('href="https://peterponyu.github.io/iAODE/frontend/"'), 'Homepage must not link to iAODE Workspace.');

assert(sitemap.includes('https://peterponyu.github.io/'), 'Sitemap must include homepage.');
assert(sitemap.includes('https://peterponyu.github.io/scportal/'), 'Sitemap must include SCPortal.');
assert(sitemap.includes('https://peterponyu.github.io/liora-ui/'), 'Sitemap must include Liora UI.');
assert(sitemap.includes('https://peterponyu.github.io/iAODE/'), 'Sitemap must include iAODE Pages.');
assert(sitemap.includes('https://peterponyu.github.io/scCCVGBen/'), 'Sitemap must include the scCCVGBen atlas.');
assert(!sitemap.includes('https://peterponyu.github.io/iAODE/frontend/'), 'Sitemap must exclude iAODE workspace.');
assert(sitemap.includes('https://peterponyu.github.io/MCCVAE/'), 'Sitemap must include the MCCVAE portal.');
assert(sitemap.includes('https://peterponyu.github.io/resources/'), 'Sitemap must include the index of public resources.');
assert(homepage.includes('href="resources/"'), 'Homepage must link to the index of public resources.');
for (const [name, html] of Object.entries({ ...pages, 'sitemap.xml': sitemap })) {
  assert(!/(localhost|127\.0\.0\.1|file:\/|\/home\/)/i.test(html), `${name} must not expose private runtime URLs or paths.`);
  assert(!html.includes('https://github.com/PeterPonyu/model-router'), `${name} must not link to a private repository.`);
}

// addresses inside the home page that other pages and bookmarks use
for (const id of ['pubs', 'soft', 'records', 'apps', 'about', 'contact', 'journey', 'focus', 'routes', 'edit-maps', 'ai-usage']) {
  assert(count(homepage, new RegExp(`\\bid="${id}"`, 'g')) === 1, `Homepage must keep the address #${id}.`);
}

const css = read('assets/family/family.css') + read('assets/site/home.css') + read('assets/site/resources.css');
assert(css.includes('@media(prefers-reduced-motion:reduce)'), 'The styles must stop motion for visitors who ask for it.');
assert(read('assets/site/home.js').includes("matchMedia('(prefers-reduced-motion:reduce)')"), 'The drawing must observe prefers-reduced-motion.');
for (const [name, html] of Object.entries(pages)) {
  const mains = html.match(/<main\b[^>]*>/gi) ?? [];
  assert(mains.length === 1 && /\bid="main-content"/.test(mains[0]), `${name} must have one main landmark with the id main-content.`);
  assert(html.includes('class="f-skip" href="#main-content"'), `${name} must keep the link to the content.`);
  assert(count(html, /<h1\b/gi) === 1, `${name} must have one h1.`);
  const theme = html.match(/<button\b[^>]*data-theme-toggle[^>]*>/i)?.[0] ?? '';
  assert(hasAttribute(theme, 'aria-label'), `${name} must keep the light and dark button with its label.`);
  // fonts, styles, scripts and pictures come from this site only
  const loaded = [...html.matchAll(/<(?:script|img|source|iframe|link)\b[^>]*>/gi)].map(([tag]) => tag).filter((tag) => !/^<link\b/i.test(tag) || /\brel="(?:stylesheet|preload|icon|modulepreload|preconnect|dns-prefetch)"/i.test(tag));
  for (const tag of loaded) assert(!/\b(?:src|href)="(?:https?:)?\/\/(?!peterponyu\.github\.io\/)/i.test(tag), `${name} must not load anything from another host: ${tag}`);
}
assert(!/@import|url\(["']?(?:https?:)?\/\//i.test(css), 'The styles must not load anything from another host.');

console.log('Frontend public-graph audit passed.');
