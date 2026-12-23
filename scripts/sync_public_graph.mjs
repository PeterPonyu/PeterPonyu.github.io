#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pages from './render_pages.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..');
const mirrorPath = path.join(repoRoot, 'public-graph.manifest.json');
const homepagePath = path.join(repoRoot, 'index.html');
const indexPath = path.join(repoRoot, 'resources/index.html');
const lostPath = path.join(repoRoot, '404.html');
const chainPath = path.join(repoRoot, 'assets/chain/chain.json');
const contentPath = path.join(repoRoot, 'content/home.json');
const sitemapPath = path.join(repoRoot, 'sitemap.xml');

const sourceFlagIndex = process.argv.findIndex((argument) => argument === '--source' || argument.startsWith('--source='));
let sourceValue = null;
if (sourceFlagIndex >= 0) {
  sourceValue = process.argv[sourceFlagIndex].startsWith('--source=')
    ? process.argv[sourceFlagIndex].slice('--source='.length)
    : process.argv[sourceFlagIndex + 1];
  if (!sourceValue || sourceValue.startsWith('--')) {
    throw new Error('Usage: node scripts/sync_public_graph.mjs [--source <manifest.json>]');
  }
}

const sourcePath = sourceValue ? path.resolve(process.cwd(), sourceValue) : mirrorPath;
const manifest = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));

const escapeXml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&apos;');

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const isHttpsUrl = (value) => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

assert(manifest.version === '2.0', 'Public graph mirror must use manifest version 2.0.');
assert(manifest.graph && typeof manifest.graph === 'object', 'Manifest must contain graph metadata.');
assert(Array.isArray(manifest.sites), 'Manifest must contain a sites array.');
assert(Array.isArray(manifest.resources), 'Manifest must contain a resources array.');

const siteIds = new Set();
for (const site of manifest.sites) {
  assert(typeof site.id === 'string' && site.id.length > 0, 'Each site must define an id.');
  assert(!siteIds.has(site.id), `Duplicate site id ${site.id}.`);
  siteIds.add(site.id);
  assert(typeof site.name === 'string' && site.name.length > 0, `Site ${site.id} must define a name.`);
  assert(['pages', 'workspace'].includes(site.surface_kind), `Site ${site.id} must define surface_kind.`);
  assert(typeof site.surface_group === 'string' && site.surface_group.length > 0, `Site ${site.id} must define surface_group.`);
  assert(['public', 'local_only', 'landing_only'].includes(site.availability), `Site ${site.id} has invalid availability.`);
  assert(site.canonical_url === null || isHttpsUrl(site.canonical_url), `Site ${site.id} needs an https canonical URL or null.`);
  assert(typeof site.source_repo === 'string' && site.source_repo.length > 0, `Site ${site.id} must define source_repo.`);
  assert(site.deploy_repo === null || typeof site.deploy_repo === 'string', `Site ${site.id} has invalid deploy_repo.`);
  assert(site.visibility && typeof site.visibility === 'object', `Site ${site.id} must define visibility.`);
  assert(typeof site.visibility.homepage === 'string', `Site ${site.id} must define visibility.homepage.`);
  assert(typeof site.visibility.sitemap === 'boolean', `Site ${site.id} must define visibility.sitemap.`);
  assert(site.indexing && typeof site.indexing.mode === 'string', `Site ${site.id} must define indexing.mode.`);

  if (site.availability === 'local_only') {
    assert(site.canonical_url === null, `Local-only site ${site.id} must not define canonical_url.`);
    assert(site.visibility.homepage === 'hidden', `Local-only site ${site.id} must stay hidden on the homepage.`);
    assert(site.visibility.sitemap === false, `Local-only site ${site.id} must stay out of the sitemap.`);
    assert(site.indexing.mode === 'noindex_nofollow', `Local-only site ${site.id} must be noindex_nofollow.`);
  }
  if (site.availability === 'landing_only') {
    assert(site.canonical_url !== null, `Landing-only site ${site.id} needs a reference canonical URL.`);
    assert(site.visibility.homepage === 'hidden', `Landing-only site ${site.id} must stay hidden on the homepage.`);
    assert(site.visibility.sitemap === false, `Landing-only site ${site.id} must stay out of the sitemap.`);
    assert(site.indexing.mode === 'noindex_follow', `Landing-only site ${site.id} must be noindex_follow.`);
  }
  if (site.visibility.homepage !== 'hidden') {
    assert(site.availability === 'public', `Visible homepage site ${site.id} must be public.`);
    assert(site.canonical_url !== null, `Visible homepage site ${site.id} needs a canonical URL.`);
    assert(Number.isInteger(site.visibility.homepage_order), `Visible homepage site ${site.id} needs homepage_order.`);
    assert(typeof site.presentation?.homepage?.summary === 'string' && site.presentation.homepage.summary.length > 0,
      `Visible homepage site ${site.id} needs presentation.homepage.summary.`);
    assert(typeof site.presentation?.homepage?.cta_label === 'string' && site.presentation.homepage.cta_label.length > 0,
      `Visible homepage site ${site.id} needs presentation.homepage.cta_label.`);
  }
  if (site.visibility.homepage === 'hidden' && site.availability !== 'public') {
    assert(typeof site.presentation?.homepage?.boundary_note === 'string' && site.presentation.homepage.boundary_note.length > 0,
      `Hidden non-public site ${site.id} needs a boundary_note.`);
  }
  for (const relatedId of site.related_sites ?? []) {
    assert(siteIds.has(relatedId) || manifest.sites.some((candidate) => candidate.id === relatedId),
      `Site ${site.id} references unknown related site ${relatedId}.`);
  }
}

const resourceIds = new Set();
for (const resource of manifest.resources) {
  assert(typeof resource.id === 'string' && resource.id.length > 0, 'Each resource must define an id.');
  assert(!resourceIds.has(resource.id), `Duplicate resource id ${resource.id}.`);
  resourceIds.add(resource.id);
  assert(typeof resource.name === 'string' && resource.name.length > 0, `Resource ${resource.id} must define a name.`);
  assert(resource.availability === 'local_only', `Resource ${resource.id} must be local_only.`);
  assert(resource.runtime_endpoint === null, `Resource ${resource.id} must not expose a runtime endpoint.`);
  assert(typeof resource.public_url === 'string' && isHttpsUrl(resource.public_url), `Resource ${resource.id} needs an https public_url.`);
  assert(!/(localhost|127\.0\.0\.1|file:|\/home\/)/i.test(resource.public_url), `Resource ${resource.id} contains a private URL.`);
  for (const relatedId of resource.related_sites ?? []) {
    assert(siteIds.has(relatedId), `Resource ${resource.id} references unknown site ${relatedId}.`);
  }
}

const visibleSites = manifest.sites
  .filter((site) => site.availability === 'public' && site.visibility.homepage !== 'hidden' && site.canonical_url !== null)
  .sort((a, b) => a.visibility.homepage_order - b.visibility.homepage_order);

const chain = JSON.parse(fs.readFileSync(chainPath, 'utf8'));
const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));

// put a part between its markers; the page keeps everything else as it was written by hand
const fill = (html, name, body, inline = false) => {
  const start = `<!-- ${name}_START -->`, end = `<!-- ${name}_END -->`;
  const from = html.indexOf(start), to = html.indexOf(end, from + start.length);
  assert(from >= 0 && to >= 0, `The page is missing the ${name} markers.`);
  return html.slice(0, from + start.length) + (inline ? body : `\n${body}\n`) + html.slice(to);
};

const { papers } = content;
const software = papers.filter((paper) => paper.pip && paper.pypi);
let homepage = fs.readFileSync(homepagePath, 'utf8');
const placed = content.areas.flatMap((area) => area.themes.flatMap((theme) => theme.papers));
assert(placed.length === papers.length && papers.every((paper) => placed.includes(paper.name)), 'Every paper of content/home.json stands in one theme.');
homepage = fill(homepage, 'HOMEPAGE_PUBLICATION_COUNT', papers.length, true);
homepage = fill(homepage, 'HOMEPAGE_MAP_COUNT', papers.length, true);
homepage = fill(homepage, 'HOMEPAGE_SOFTWARE_COUNT', software.length, true);
homepage = fill(homepage, 'HOMEPAGE_SITE_COUNT', pages.recordSites(chain).length, true);
homepage = fill(homepage, 'RESEARCH_AREAS', pages.areas(content));
homepage = fill(homepage, 'PUBLICATION_MAP', pages.map(content));
homepage = fill(homepage, 'STAGE', pages.stage(chain, content));
homepage = fill(homepage, 'PUBLICATION_LIST', pages.papers(content));
homepage = fill(homepage, 'PACKAGE_LIST', pages.packages(chain, content));
homepage = fill(homepage, 'PUBLIC_GRAPH_SITES', pages.sites(chain, content, manifest));
homepage = fill(homepage, 'PUBLIC_GRAPH_OTHER', pages.otherSites(chain, content, manifest));

let index = fs.readFileSync(indexPath, 'utf8');
for (const [name, body] of Object.entries(pages.index(chain, content))) index = fill(index, name, body, /ORGANISMS|SITES/.test(name));

const lost = fill(fs.readFileSync(lostPath, 'utf8'), 'SITE_LIST', pages.siteList(chain, content));

for (const site of visibleSites) {
  assert(homepage.includes(`data-site="${site.id}"`) && homepage.includes(`href="${site.canonical_url}"`), `The home page does not show the public site ${site.id}.`);
}

const resourcesUrl = 'https://peterponyu.github.io/resources/';
const sitemapSites = manifest.sites.filter(
  (site) => site.availability === 'public' && site.canonical_url !== null && site.visibility.sitemap === true && site.indexing.mode === 'index_follow',
);
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<!-- Generated from public-graph.manifest.json. -->',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...sitemapSites.map((site) => site.canonical_url), resourcesUrl].map((url) => `  <url>\n    <loc>${escapeXml(url)}</loc>\n  </url>`),
  '</urlset>',
  '',
].join('\n');

fs.writeFileSync(homepagePath, homepage);
fs.writeFileSync(indexPath, index);
fs.writeFileSync(lostPath, lost);
fs.writeFileSync(mirrorPath, `${JSON.stringify(manifest, null, 2)}\n`);
fs.writeFileSync(sitemapPath, sitemap);

console.log(`Wrote index.html, resources/index.html and 404.html: ${papers.length} papers, ${software.length} packages, ${visibleSites.length} sites of the public graph (${path.relative(repoRoot, sourcePath)}).`);
