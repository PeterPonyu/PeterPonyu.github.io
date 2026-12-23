#!/usr/bin/env node

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  runNegativeFixtureChecks,
  validateHomepageFixture,
  validateIaodePublicFixture,
  validateIaodeReadmeFixture,
  validateMccvaeFixture,
  validateMrnaReadmeFixture,
  validateProfileReadmeFixture,
} from './frontend_quality_fixtures.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '../..');
const reportsRoot = path.join(root, '.omx/reports');
const publicGraphScript = path.join(root, '.github/scripts/check_frontend_public_graph.mjs');
const publicGraphParityScript = path.join(root, '.github/scripts/check_public_graph_parity.mjs');

const SURFACES = {
  homepage: {
    label: 'Homepage',
    url: 'https://peterponyu.github.io/',
    screenshotBase: 'homepage',
  },
  resources: {
    label: 'Index of all records',
    url: 'https://peterponyu.github.io/resources/',
    screenshotBase: 'resources',
  },
  scportal: {
    label: 'SCPortal',
    url: 'https://peterponyu.github.io/scportal/',
    screenshotBase: 'scportal',
  },
  autoselect: {
    label: 'SCPortal AutoSelect',
    url: 'https://peterponyu.github.io/scportal/autoselect/',
    screenshotBase: 'scportal-autoselect',
  },
  liora: {
    label: 'Liora UI',
    url: 'https://peterponyu.github.io/liora-ui/',
    screenshotBase: 'liora',
  },
  mccvae: {
    label: 'MCCVAE',
    url: 'https://peterponyu.github.io/MCCVAE/',
    screenshotBase: 'mccvae',
  },
  iaode: {
    label: 'iAODE',
    url: 'https://peterponyu.github.io/iAODE/',
    screenshotBase: 'iaode',
  },
};

const SCPORTAL_PUBLIC_ROUTE_PATTERNS = Object.freeze({
  datasets: /^\/scportal\/datasets$/i,
  explorer: /^\/scportal\/explorer$/i,
  benchmarks: /^\/scportal\/(?:benchmarks|metrics)$/i,
  models: /^\/scportal\/(?:models|model-catalog|methods)$/i,
});

const MCCVAE_PUBLIC_ROUTE_PATTERNS = Object.freeze({
  models: /^\/MCCVAE\/models$/i,
  datasets: /^\/MCCVAE\/datasets$/i,
  metrics: /^\/MCCVAE\/metrics$/i,
});

const LIORA_PUBLIC_ROUTE_PATTERNS = Object.freeze({
  models: /^\/liora-ui\/models$/i,
  datasets: /^\/liora-ui\/datasets$/i,
  metrics: /^\/liora-ui\/metrics$/i,
});

const V2A_SURFACES = {
  profile: {
    label: 'Profile README',
    sources: {
      readme: {
        label: 'README',
        url: 'https://raw.githubusercontent.com/PeterPonyu/PeterPonyu/main/README.md',
        githubApiUrl: 'https://api.github.com/repos/PeterPonyu/PeterPonyu/readme?ref=main',
        localPath: path.resolve(root, '../PeterPonyu-profile/README.md'),
        preferLocal: false,
        fileName: 'profile-readme.md',
      },
    },
  },
  mrna: {
    label: 'mRNA Intersection',
    sources: {
      readme: {
        label: 'README',
        url: 'https://raw.githubusercontent.com/PeterPonyu/mrnapp-intersection/main/README.md',
        githubApiUrl: 'https://api.github.com/repos/PeterPonyu/mrnapp-intersection/readme?ref=main',
        localPath: path.resolve(root, '../peterponyu-readme-audit/mrnapp-intersection/README.md'),
        preferLocal: false,
        fileName: 'mrna-intersection-readme.md',
      },
    },
  },
  mccvae: {
    label: 'MCCVAE portal',
    sources: {
      page: {
        label: 'Start page',
        url: 'https://peterponyu.github.io/MCCVAE/',
        fileName: 'mccvae.html',
        cacheBust: true,
      },
    },
  },
  iaode: {
    label: 'iAODE public/local-first boundary',
    sources: {
      page: {
        label: 'Public page',
        url: 'https://peterponyu.github.io/iAODE/',
        fileName: 'iaode-public.html',
        cacheBust: true,
      },
      readme: {
        label: 'README',
        url: 'https://raw.githubusercontent.com/PeterPonyu/iAODE/main/README.md',
        githubApiUrl: 'https://api.github.com/repos/PeterPonyu/iAODE/readme?ref=main',
        localPath: path.resolve(root, '../ui-phase23/iAODE/README.md'),
        fileName: 'iaode-readme.md',
      },
    },
  },
};

const VIEWPORTS = {
  desktop: { width: 1440, height: 1200 },
  mobile: { width: 390, height: 1400 },
};

const CHECK_STATUS = {
  pass: 'pass',
  fail: 'fail',
  info: 'info',
};

const args = new Set(process.argv.slice(2));
// --base http://127.0.0.1:8770/ checks a local copy that serves every site under its public address
const ORIGIN = 'https://peterponyu.github.io/';
const baseFlag = process.argv.indexOf('--base');
const base = baseFlag < 0 ? ORIGIN : process.argv[baseFlag + 1];
if (!/^https?:\/\/.+\/$/.test(base ?? '')) throw new Error('--base needs an address that ends with a slash.');
const served = (url) => (url.startsWith(ORIGIN) ? base + url.slice(ORIGIN.length) : url);
const runFixtureSelfTest = args.has('--fixture-self-test') || args.has('--self-test');
const expectedScportalRelease = process.env.EXPECTED_SCPORTAL_RELEASE?.trim() || null;

const ensureDir = (dir) => fs.mkdirSync(dir, { recursive: true });
const writeText = (filePath, content) => {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, content);
};
const relativePath = (filePath) => path.relative(root, filePath).split(path.sep).join('/');
const timestampForDirectory = (date = new Date()) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

const stripHtmlComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');
const stripTags = (html) =>
  stripHtmlComments(html)
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&rarr;|&#x2192;|&RightArrow;/gi, '→')
    .replace(/&amp;/gi, '&')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const normalizeVisibleText = (html) => stripTags(html).toLowerCase();

const getTitle = (html) => {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? stripTags(match[1]) : '';
};

const getLinkHref = (html, rel) => {
  const linkPattern = new RegExp(`<link\\b(?=[^>]*\\brel=["'][^"']*${rel}[^"']*["'])([^>]*)>`, 'i');
  const link = html.match(linkPattern);
  return link?.[1]?.match(/\bhref=["']([^"']+)["']/i)?.[1] ?? '';
};

const getMetaContent = (html, attrName, attrValue) => {
  const metaPattern = new RegExp(`<meta\\b(?=[^>]*\\b${attrName}=["']${attrValue}["'])([^>]*)>`, 'i');
  const meta = html.match(metaPattern);
  return meta?.[1]?.match(/\bcontent=["']([^"']+)["']/i)?.[1] ?? '';
};

const hrefExists = (html, expected) => {
  const escaped = expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\bhref=["'][^"']*${escaped}[^"']*["']`, 'i').test(html) || html.includes(expected);
};

// the strip /assets/chain/chain.js puts links to every single-cell site at the foot of a page
const hasStrip = (html) => /<script\b[^>]*\bsrc=["'][^"']*\/assets\/chain\/chain\.js["']/i.test(html);
const linksTo = (html, url) => hrefExists(html, url) || hrefExists(html, url.slice(ORIGIN.length - 1)) || hasStrip(html);
const privateValue = /(localhost|127\.0\.0\.1|file:\/|\/home\/)/i;

const hrefMatches = (html, pattern) => [...html.matchAll(/\bhref=["']([^"']+)["']/gi)].some((match) => pattern.test(match[1]));

const hrefPaths = (html, baseUrl) =>
  [...html.matchAll(/\bhref=["']([^"']+)["']/gi)]
    .map((match) => {
      try {
        const pathname = new URL(match[1], baseUrl).pathname.replace(/\/+$/g, '');
        return pathname || '/';
      } catch {
        return '';
      }
    })
    .filter(Boolean);

const routePresence = (html, baseUrl, patterns) => {
  const paths = hrefPaths(html, baseUrl);
  return Object.fromEntries(Object.entries(patterns).map(([name, pattern]) => [name, paths.some((hrefPath) => pattern.test(hrefPath))]));
};

const allRoutesPresent = (presence) => Object.values(presence).every(Boolean);
const visibleTextIncludesAny = (visibleText, phrases) => phrases.some((phrase) => visibleText.includes(phrase));
const stripNonVisibleBlocks = (html) => stripHtmlComments(html).replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
const normalizePlainText = (value) => stripNonVisibleBlocks(value).replace(/<[^>]+>/g, ' ').replace(/&rarr;|&#x2192;|&RightArrow;/gi, '→').replace(/&amp;/gi, '&').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

const extractSectionById = (html, id) => {
  const marker = html.search(new RegExp(`<section\\b[^>]*\\bid=["']${id}["']`, 'i'));
  if (marker < 0) return '';
  const close = html.indexOf('</section>', marker);
  if (close < 0) return '';
  return html.slice(marker, close + '</section>'.length);
};

const countForLabel = (html, label) => {
  const visibleHtml = stripNonVisibleBlocks(html);
  const dataCount = visibleHtml.match(new RegExp(`data-quality-count=["']${label.toLowerCase()}["'][^>]*>\\s*([0-9,]+)`, 'i'));
  if (dataCount) return Number.parseInt(dataCount[1].replaceAll(',', ''), 10);

  const visibleText = normalizePlainText(visibleHtml);
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp(`\\b([0-9][0-9,]*)\\s+${escapedLabel.replace(/^datasets$/i, 'data ?sets')}\\b`, 'i'),
  ];
  for (const pattern of patterns) {
    const match = visibleText.match(pattern);
    if (match) return Number.parseInt(match[1].replaceAll(',', ''), 10);
  }
  return 0;
};

const recordCheck = (checks, condition, name, details = undefined) => {
  checks.push({ name, status: condition ? CHECK_STATUS.pass : CHECK_STATUS.fail, ...(details === undefined ? {} : { details }) });
  return condition;
};

const recordInfo = (checks, name, details) => {
  checks.push({ name, status: CHECK_STATUS.info, details });
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchWithRetry = async (url, options, { attempts = 2, timeoutMs = 30_000 } = {}) => {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(750 * attempt);
    }
  }
  throw lastError;
};

const runCommand = (command, argsForCommand, options = {}) =>
  new Promise((resolve) => {
    const child = spawn(command, argsForCommand, {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe'],
      ...options,
    });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('close', (status, signal) => resolve({ status, signal, stdout, stderr }));
    child.on('error', (error) => resolve({ status: 127, signal: null, stdout, stderr: String(error) }));
  });

const findChrome = () => {
  const candidates = ['google-chrome', 'google-chrome-stable', 'chromium-browser', 'chromium'];
  for (const candidate of candidates) {
    const result = spawnSync(candidate, ['--version'], { encoding: 'utf8' });
    if (result.status === 0) {
      return { command: candidate, version: (result.stdout || result.stderr || '').trim() };
    }
  }
  return null;
};

const fetchSurface = async (surfaceKey, surface, reportDir) => {
  const url = `${served(surface.url)}${surface.url.includes('?') ? '&' : '?'}v=frontend-quality-${Date.now()}-${surfaceKey}`;
  const response = await fetchWithRetry(url, {
    redirect: 'follow',
    headers: { 'user-agent': 'frontend-quality-v1/1.0 (+https://peterponyu.github.io/)' },
  });
  const html = await response.text();
  const headers = Object.fromEntries(response.headers.entries());
  const htmlPath = path.join(reportDir, `${surface.screenshotBase}.html`);
  writeText(htmlPath, html);
  return { surfaceKey, status: response.status, url: response.url, requestedUrl: surface.url, headers, html, htmlPath };
};

const checkCanonicalOrOg = (html, expectedUrl) => {
  const canonical = getLinkHref(html, 'canonical');
  const ogUrl = getMetaContent(html, 'property', 'og:url');
  return { canonical, ogUrl, ok: canonical === expectedUrl || ogUrl === expectedUrl };
};

const checkHomepage = ({ html, status, headers }) => {
  const checks = [];
  const title = getTitle(html);
  const canonical = getLinkHref(html, 'canonical');
  const mistakes = validateHomepageFixture(html);

  recordCheck(checks, status === 200, 'http_200', { status });
  recordCheck(checks, title.includes('Zeyu Fu'), 'title_contains_zeyu_fu', { title });
  recordCheck(checks, canonical === SURFACES.homepage.url, 'canonical_url', { canonical });
  recordCheck(checks, mistakes.length === 0, 'papers_sites_and_links_complete', mistakes);
  recordCheck(checks, extractSectionById(html, 'pubs') !== '' && extractSectionById(html, 'contact') !== '', 'contains_papers_and_contact');
  recordCheck(checks, /<a\b[^>]*\bhref="#main-content"/i.test(html) && /<main\b[^>]*\bid="main-content"/i.test(html), 'contains_skip_link_and_main_landmark');
  recordCheck(checks, !privateValue.test(html), 'homepage_private_runtime_values_absent');
  recordInfo(checks, 'headers', {
    lastModified: headers['last-modified'] ?? null,
    cacheControl: headers['cache-control'] ?? null,
  });

  return { title, canonical, checks };
};

const checkResources = ({ html, status, headers }) => {
  const checks = [];
  const title = getTitle(html);
  const { canonical, ogUrl, ok } = checkCanonicalOrOg(html, SURFACES.resources.url);
  const chain = JSON.parse(fs.readFileSync(path.join(root, 'assets/chain/chain.json'), 'utf8'));
  const rows = (html.match(/<tr id="GSE\d+"/g) ?? []).length;

  recordCheck(checks, status === 200, 'http_200', { status });
  recordCheck(checks, ok, 'canonical_or_og_url_points_to_resources', { canonical, ogUrl });
  recordCheck(checks, rows === Object.keys(chain.data).length, 'lists_every_study_without_javascript', { rows });
  recordCheck(checks, /<input\b[^>]*\btype="search"[^>]*\baria-label=/i.test(html), 'contains_labelled_search_field');
  recordCheck(checks, hrefMatches(html, /^\.\.\/$/), 'contains_homepage_link');
  recordCheck(checks, !privateValue.test(html), 'resources_private_runtime_values_absent');
  recordInfo(checks, 'headers', {
    lastModified: headers['last-modified'] ?? null,
    cacheControl: headers['cache-control'] ?? null,
  });

  return { title, canonical, ogUrl, checks };
};

const checkScportal = ({ html, status, headers }) => {
  const checks = [];
  const title = getTitle(html);
  const { canonical, ogUrl, ok } = checkCanonicalOrOg(html, SURFACES.scportal.url);
  const routes = routePresence(html, SURFACES.scportal.url, SCPORTAL_PUBLIC_ROUTE_PATTERNS);

  recordCheck(checks, status === 200, 'http_200', { status });
  recordCheck(checks, /SCPortal/i.test(title), 'title_contains_scportal', { title });
  recordCheck(checks, ok, 'canonical_or_og_url_points_to_scportal', { canonical, ogUrl });
  recordCheck(checks, hrefExists(html, SURFACES.homepage.url), 'contains_homepage_link');
  recordCheck(checks, linksTo(html, SURFACES.liora.url), 'contains_liora_link');
  recordCheck(checks, linksTo(html, 'https://peterponyu.github.io/scCCVGBen/'), 'contains_scccvgben_atlas_link');
  recordCheck(checks, linksTo(html, SURFACES.autoselect.url), 'contains_autoselect_link');
  recordCheck(checks, !html.includes('https://github.com/PeterPonyu/model-router'), 'private_repository_link_absent');
  const release = getMetaContent(html, 'name', 'scportal-release');
  recordCheck(checks, Boolean(release), 'release_marker_present', { release });
  if (expectedScportalRelease) {
    recordCheck(checks, release === expectedScportalRelease, 'release_marker_matches_expected', {
      expected: expectedScportalRelease,
      actual: release,
    });
  }
  recordCheck(checks, allRoutesPresent(routes), 'contains_scportal_public_task_routes', routes);
  recordInfo(checks, 'headers', {
    lastModified: headers['last-modified'] ?? null,
    cacheControl: headers['cache-control'] ?? null,
  });

  return { title, canonical, ogUrl, checks };
};

const checkAutoselect = ({ html, status, headers }) => {
  const checks = [];
  const title = getTitle(html);
  const { canonical, ogUrl, ok } = checkCanonicalOrOg(html, SURFACES.autoselect.url);
  const visibleText = normalizeVisibleText(html);
  recordCheck(checks, status === 200, 'http_200', { status });
  recordCheck(checks, /AutoSelect/i.test(title), 'title_contains_autoselect', { title });
  recordCheck(checks, ok, 'canonical_or_og_url_points_to_autoselect', { canonical, ogUrl });
  recordCheck(checks, /synthetic|invented|made[- ]up|demonstration/i.test(visibleText), 'says_that_the_scores_are_not_measured');
  recordCheck(checks, !html.includes('https://github.com/PeterPonyu/model-router'), 'private_repository_link_absent');
  recordCheck(checks, hrefExists(html, SURFACES.homepage.url), 'contains_homepage_link');
  recordCheck(checks, linksTo(html, SURFACES.scportal.url), 'contains_scportal_link');
  recordCheck(checks, !privateValue.test(html), 'autoselect_private_runtime_values_absent');
  recordInfo(checks, 'headers', {
    lastModified: headers['last-modified'] ?? null,
    cacheControl: headers['cache-control'] ?? null,
  });
  return { title, canonical, ogUrl, checks };
};

const checkLiora = ({ html, status, headers }) => {
  const checks = [];
  const title = getTitle(html);
  const { canonical, ogUrl, ok } = checkCanonicalOrOg(html, SURFACES.liora.url);
  const routes = routePresence(html, SURFACES.liora.url, LIORA_PUBLIC_ROUTE_PATTERNS);
  const counts = {
    models: countForLabel(html, 'Models'),
    datasets: countForLabel(html, 'Datasets'),
    metrics: countForLabel(html, 'Metrics'),
  };

  recordCheck(checks, status === 200, 'http_200', { status });
  recordCheck(checks, title.includes('LAIOR'), 'title_contains_laior', { title });
  recordCheck(checks, ok, 'canonical_or_og_url_points_to_liora_ui', { canonical, ogUrl });
  recordCheck(checks, hrefExists(html, SURFACES.homepage.url), 'contains_homepage_link');
  recordCheck(checks, linksTo(html, SURFACES.scportal.url), 'contains_scportal_link');
  recordCheck(checks, allRoutesPresent(routes), 'contains_liora_model_dataset_metric_routes', routes);
  recordCheck(checks, counts.models > 0 && counts.datasets > 0 && counts.metrics > 0, 'rendered_model_dataset_metric_counts_nonzero', counts);
  recordInfo(checks, 'headers', {
    lastModified: headers['last-modified'] ?? null,
    cacheControl: headers['cache-control'] ?? null,
  });

  return { title, canonical, ogUrl, counts, checks };
};

const checkMccvae = ({ html, status, headers }) => {
  const checks = [];
  const title = getTitle(html);
  const { canonical, ogUrl, ok } = checkCanonicalOrOg(html, SURFACES.mccvae.url);
  const robots = getMetaContent(html, 'name', 'robots');
  const visibleText = normalizeVisibleText(html);
  const routes = routePresence(html, SURFACES.mccvae.url, MCCVAE_PUBLIC_ROUTE_PATTERNS);
  const localToolPromotion = visibleTextIncludesAny(visibleText, ['start training', 'training ui', 'upload data']);

  recordCheck(checks, status === 200, 'http_200', { status });
  recordCheck(checks, /MCCVAE/i.test(title), 'title_contains_mccvae', { title });
  recordCheck(checks, ok, 'canonical_or_og_url_points_to_mccvae', { canonical, ogUrl });
  recordCheck(checks, !robots.toLowerCase().includes('noindex'), 'robots_allow_indexing', { robots });
  recordCheck(checks, hrefExists(html, SURFACES.homepage.url), 'contains_homepage_link');
  recordCheck(checks, linksTo(html, SURFACES.scportal.url), 'contains_scportal_link');
  recordCheck(checks, html.includes('https://github.com/PeterPonyu/MCCVAE'), 'contains_mccvae_source_link');
  recordCheck(checks, allRoutesPresent(routes), 'contains_mccvae_portal_routes', routes);
  recordCheck(checks, !localToolPromotion, 'does_not_promote_local_training_tool');
  recordInfo(checks, 'headers', {
    lastModified: headers['last-modified'] ?? null,
    cacheControl: headers['cache-control'] ?? null,
  });

  return { title, canonical, ogUrl, robots, checks };
};

const checkIaode = ({ html, status, headers }) => {
  const checks = [];
  const title = getTitle(html);
  const visibleText = normalizeVisibleText(html);
  const localWorkspacePromotion = visibleTextIncludesAny(visibleText, [
    'training ui',
    'localhost',
    'start_training_ui',
    'start training ui',
    'local workspace',
    'workspace ui',
    'upload your data',
    'monitor training progress',
  ]);

  recordCheck(checks, status === 200, 'http_200', { status });
  recordCheck(checks, /iAODE/i.test(title), 'title_contains_iaode', { title });
  recordCheck(checks, hrefMatches(html, /(?:^|\/)datasets\/?$/i), 'contains_public_datasets_route');
  recordCheck(checks, hrefMatches(html, /(?:^|\/)explorer\/?$/i), 'contains_public_explorer_route');
  recordCheck(checks, html.includes('https://github.com/PeterPonyu/iAODE'), 'contains_iaode_repository_link');
  recordCheck(checks, !localWorkspacePromotion, 'does_not_promote_local_workspace_or_training_ui');
  recordInfo(checks, 'headers', {
    lastModified: headers['last-modified'] ?? null,
    cacheControl: headers['cache-control'] ?? null,
  });

  return { title, checks };
};

const slugCheckName = (message) =>
  message
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'contract_failure';

const sourceUrlWithCacheBust = (source, surfaceKey, sourceKey) => {
  if (!source.cacheBust) return served(source.url);
  const separator = source.url.includes('?') ? '&' : '?';
  return `${served(source.url)}${separator}v=frontend-quality-v2a-${Date.now()}-${surfaceKey}-${sourceKey}`;
};

const fetchV2ASource = async (surfaceKey, sourceKey, source, reportDir) => {
  let status = null;
  let finalUrl = source.url;
  let headers = {};
  let text = '';
  let origin = 'remote';
  let error = null;

  if (source.preferLocal !== false && source.localPath && fs.existsSync(source.localPath)) {
    origin = 'local';
    finalUrl = source.localPath;
    text = fs.readFileSync(source.localPath, 'utf8');
  } else {
    const remoteAttempts = [
      { url: sourceUrlWithCacheBust(source, surfaceKey, sourceKey), transform: 'text' },
      ...(source.githubApiUrl ? [{ url: source.githubApiUrl, transform: 'githubContentsBase64' }] : []),
    ];
    for (const attempt of remoteAttempts) {
      try {
        const response = await fetchWithRetry(attempt.url, {
          redirect: 'follow',
          headers: { 'user-agent': 'frontend-quality-v2a/1.0 (+https://peterponyu.github.io/)' },
        });
        status = response.status;
        finalUrl = response.url;
        headers = Object.fromEntries(response.headers.entries());
        if (response.status !== 200) throw new Error(`HTTP ${response.status} fetching ${attempt.url}`);
        if (attempt.transform === 'githubContentsBase64') {
          const payload = await response.json();
          text = Buffer.from(String(payload.content ?? '').replace(/\s+/g, ''), 'base64').toString('utf8');
        } else {
          text = await response.text();
        }
        error = null;
        break;
      } catch (fetchError) {
        error = fetchError.stack || String(fetchError);
      }
    }
  }

  const outputPath = path.join(reportDir, source.fileName);
  writeText(outputPath, text);
  return {
    key: sourceKey,
    label: source.label,
    origin,
    status,
    url: source.url,
    finalUrl,
    localPath: source.localPath ?? null,
    path: relativePath(outputPath),
    bytes: Buffer.byteLength(text),
    headers,
    text,
    error,
    available: !error && text.length > 0 && (origin === 'local' || status === 200),
  };
};

const validationChecks = (messages) => {
  if (messages.length === 0) {
    return [{ name: 'v2a_contract_checks', status: CHECK_STATUS.pass }];
  }
  return messages.map((message) => ({
    name: slugCheckName(message),
    status: CHECK_STATUS.fail,
    details: message,
  }));
};

const checkV2ASurface = (surfaceKey, fetchedSources) => {
  const checks = [];
  for (const source of Object.values(fetchedSources)) {
    recordCheck(checks, source.available, `${source.key}_source_available`, {
      origin: source.origin,
      status: source.status,
      path: source.path,
      url: source.url,
      ...(source.error ? { error: source.error } : {}),
    });
  }

  const missingSources = Object.values(fetchedSources).filter((source) => !source.available);
  if (missingSources.length > 0) {
    checks.push({
      name: 'v2a_contract_checks_skipped_source_unavailable',
      status: CHECK_STATUS.info,
      details: missingSources.map((source) => ({ key: source.key, error: source.error ?? null, status: source.status })),
    });
    const primary = fetchedSources.page ?? fetchedSources.readme ?? Object.values(fetchedSources)[0];
    return {
      label: V2A_SURFACES[surfaceKey].label,
      title: primary?.text ? getTitle(primary.text) || V2A_SURFACES[surfaceKey].label : V2A_SURFACES[surfaceKey].label,
      url: primary?.url ?? '',
      sources: Object.fromEntries(
        Object.entries(fetchedSources).map(([sourceKey, source]) => [
          sourceKey,
          {
            label: source.label,
            origin: source.origin,
            status: source.status,
            url: source.url,
            finalUrl: source.finalUrl,
            localPath: source.localPath,
            path: source.path,
            bytes: source.bytes,
            error: source.error,
          },
        ]),
      ),
      checks,
    };
  }

  const validationFailures = [];
  if (surfaceKey === 'profile') {
    const readme = fetchedSources.readme?.text ?? '';
    validationFailures.push(...validateProfileReadmeFixture(readme));
  } else if (surfaceKey === 'mrna') {
    const readme = fetchedSources.readme?.text ?? '';
    validationFailures.push(...validateMrnaReadmeFixture(readme));
  } else if (surfaceKey === 'mccvae') {
    validationFailures.push(...validateMccvaeFixture(fetchedSources.page?.text ?? ''));
  } else if (surfaceKey === 'iaode') {
    validationFailures.push(...validateIaodePublicFixture(fetchedSources.page?.text ?? ''));
    validationFailures.push(...validateIaodeReadmeFixture(fetchedSources.readme?.text ?? ''));
  }

  checks.push(...validationChecks(validationFailures));
  const primary = fetchedSources.page ?? fetchedSources.readme ?? Object.values(fetchedSources)[0];
  return {
    label: V2A_SURFACES[surfaceKey].label,
    title: primary?.text ? getTitle(primary.text) || V2A_SURFACES[surfaceKey].label : V2A_SURFACES[surfaceKey].label,
    url: primary?.url ?? '',
    sources: Object.fromEntries(
      Object.entries(fetchedSources).map(([sourceKey, source]) => [
        sourceKey,
        {
          label: source.label,
          origin: source.origin,
          status: source.status,
          url: source.url,
          finalUrl: source.finalUrl,
          localPath: source.localPath,
          path: source.path,
          bytes: source.bytes,
          error: source.error,
        },
      ]),
    ),
    checks,
  };
};

const runV2AQualityAudit = async (reportDir) => {
  const results = {};
  for (const [surfaceKey, surface] of Object.entries(V2A_SURFACES)) {
    const fetchedSources = {};
    for (const [sourceKey, source] of Object.entries(surface.sources)) {
      fetchedSources[sourceKey] = await fetchV2ASource(surfaceKey, sourceKey, source, reportDir);
    }
    results[surfaceKey] = checkV2ASurface(surfaceKey, fetchedSources);
  }
  return results;
};

const checkerBySurface = {
  homepage: checkHomepage,
  resources: checkResources,
  scportal: checkScportal,
  autoselect: checkAutoselect,
  liora: checkLiora,
  mccvae: checkMccvae,
  iaode: checkIaode,
};

const captureScreenshot = async ({ chrome, surfaceKey, surface, viewportName, viewport, reportDir }) => {
  const screenshotFile = path.join(reportDir, `${surface.screenshotBase}-${viewportName}.png`);
  const argsForChrome = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--run-all-compositor-stages-before-draw',
    '--virtual-time-budget=5000',
    `--window-size=${viewport.width},${viewport.height}`,
    `--screenshot=${screenshotFile}`,
    served(surface.url),
  ];
  const result = await runCommand(chrome.command, argsForChrome);
  const exists = fs.existsSync(screenshotFile);
  const bytes = exists ? fs.statSync(screenshotFile).size : 0;
  return {
    surface: surfaceKey,
    viewport: viewportName,
    width: viewport.width,
    height: viewport.height,
    path: relativePath(screenshotFile),
    ok: result.status === 0 && bytes > 0,
    bytes,
    command: `${chrome.command} ${argsForChrome.join(' ')}`,
    stderr: result.stderr.trim().slice(0, 2000),
  };
};

const dumpDom = async ({ chrome, surfaceKey, surface, reportDir }) => {
  const domFile = path.join(reportDir, `${surface.screenshotBase}-dom.html`);
  const argsForChrome = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--dump-dom',
    '--virtual-time-budget=5000',
    `--window-size=${VIEWPORTS.desktop.width},${VIEWPORTS.desktop.height}`,
    served(surface.url),
  ];
  const result = await runCommand(chrome.command, argsForChrome);
  if (result.stdout) writeText(domFile, result.stdout);
  return {
    surface: surfaceKey,
    path: relativePath(domFile),
    ok: result.status === 0 && fs.existsSync(domFile) && fs.statSync(domFile).size > 0,
    bytes: fs.existsSync(domFile) ? fs.statSync(domFile).size : 0,
    command: `${chrome.command} ${argsForChrome.join(' ')}`,
    stderr: result.stderr.trim().slice(0, 2000),
  };
};

const geometryForHomepage = (html) => ({
  papers: (html.match(/<article class="paper"/g) ?? []).length,
  sites: (html.match(/\bdata-site="/g) ?? []).length,
  mistakes: validateHomepageFixture(html),
});

const geometryForResources = (html) => ({
  studies: (html.match(/<tr id="GSE\d+"/g) ?? []).length,
  shownAtFirst: (html.match(/<tr id="GSE\d+"(?![^>]*\bhidden)/g) ?? []).length,
});

const geometryForScportal = (html) => ({
  hasHomepageLink: hrefExists(html, SURFACES.homepage.url),
  hasLioraLink: linksTo(html, SURFACES.liora.url),
  hasAutoselectLink: linksTo(html, SURFACES.autoselect.url),
  hasAtlasLink: linksTo(html, 'https://peterponyu.github.io/scCCVGBen/'),
  routes: routePresence(html, SURFACES.scportal.url, SCPORTAL_PUBLIC_ROUTE_PATTERNS),
});

const geometryForAutoselect = (html) => ({
  hasHomepageLink: hrefExists(html, SURFACES.homepage.url),
  hasScportalLink: linksTo(html, SURFACES.scportal.url),
});

const geometryForLiora = (html) => ({
  routes: routePresence(html, SURFACES.liora.url, LIORA_PUBLIC_ROUTE_PATTERNS),
  counts: {
    models: countForLabel(html, 'Models'),
    datasets: countForLabel(html, 'Datasets'),
    metrics: countForLabel(html, 'Metrics'),
  },
  hasHomepageLink: hrefExists(html, SURFACES.homepage.url),
  hasScportalLink: linksTo(html, SURFACES.scportal.url),
});

const geometryForMccvae = (html) => ({
  routes: routePresence(html, SURFACES.mccvae.url, MCCVAE_PUBLIC_ROUTE_PATTERNS),
  robotsNoindex: getMetaContent(html, 'name', 'robots').toLowerCase().includes('noindex'),
  hasHomepageLink: hrefExists(html, SURFACES.homepage.url),
  hasScportalLink: linksTo(html, SURFACES.scportal.url),
  hasSourceLink: html.includes('https://github.com/PeterPonyu/MCCVAE'),
});

const geometryForIaode = (html) => {
  const visibleText = normalizeVisibleText(html);
  return {
    hasDatasetsRoute: hrefMatches(html, /(?:^|\/)datasets\/?$/i),
    hasExplorerRoute: hrefMatches(html, /(?:^|\/)explorer\/?$/i),
    hasSourceLink: html.includes('https://github.com/PeterPonyu/iAODE'),
    promotesLocalWorkspace: visibleTextIncludesAny(visibleText, [
      'training ui',
      'localhost',
      'start_training_ui',
      'start training ui',
      'local workspace',
      'workspace ui',
    ]),
  };
};

const geometryBySurface = {
  homepage: geometryForHomepage,
  resources: geometryForResources,
  scportal: geometryForScportal,
  autoselect: geometryForAutoselect,
  liora: geometryForLiora,
  mccvae: geometryForMccvae,
  iaode: geometryForIaode,
};

const runPublicGraphAudit = async () => {
  const parity = await runCommand(process.execPath, [
    publicGraphParityScript,
    '--source',
    path.join(root, 'public-graph.manifest.upstream.json'),
    '--mirror',
    path.join(root, 'public-graph.manifest.json'),
    '--ref',
    path.join(root, 'public-graph.source-ref.json'),
  ]);
  const graph = await runCommand(process.execPath, [publicGraphScript]);
  const result = {
    status: parity.status === 0 && graph.status === 0 ? 0 : (graph.status || parity.status),
    stdout: [parity.stdout, graph.stdout].filter(Boolean).join('\n'),
    stderr: [parity.stderr, graph.stderr].filter(Boolean).join('\n'),
  };
  return {
    ok: result.status === 0,
    command: `node ${relativePath(publicGraphParityScript)} && node ${relativePath(publicGraphScript)}`,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim(),
  };
};

const buildSummaryMarkdown = ({ timestamp, reportDir, chrome, publicGraphAudit, surfaces, v2aSurfaces, screenshots, failures }) => {
  const lines = [
    '# Frontend Quality V2-A Report',
    '',
    `- Timestamp: \`${timestamp}\``,
    `- Overall: **${failures.length === 0 ? 'PASS' : 'FAIL'}**`,
    `- Report directory: \`${relativePath(reportDir)}\``,
    `- Chrome: \`${chrome?.version ?? 'not-found'}\``,
    `- Public graph audit: **${publicGraphAudit.ok ? 'PASS' : 'FAIL'}**`,
    '',
    '## Surfaces',
    '',
    '| Surface | URL | Title | Result | HTML | DOM dump | Geometry |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];

  for (const [surfaceKey, result] of Object.entries(surfaces)) {
    const allChecksPass = result.checks.every((check) => check.status !== CHECK_STATUS.fail);
    lines.push(
      `| ${surfaceKey} | ${result.requestedUrl} | ${result.title.replaceAll('|', '\\|')} | ${allChecksPass ? 'PASS' : 'FAIL'} | \`${relativePath(result.htmlPath)}\` | \`${relativePath(result.domDump.path)}\` | desktop: ${relativePath(result.geometry.desktop.path)}<br>mobile: ${relativePath(result.geometry.mobile.path)} |`,
    );
  }

  lines.push('', '## V2-A Cross-Surface Documents', '');
  lines.push('| Surface | URL | Result | Sources |');
  lines.push('| --- | --- | --- | --- |');
  for (const [surfaceKey, result] of Object.entries(v2aSurfaces)) {
    const allChecksPass = result.checks.every((check) => check.status !== CHECK_STATUS.fail);
    const sources = Object.entries(result.sources)
      .map(([sourceKey, source]) => `${sourceKey}: \`${source.path}\` (${source.origin}${source.status === null ? '' : ` ${source.status}`})`)
      .join('<br>');
    lines.push(`| ${surfaceKey} | ${result.url} | ${allChecksPass ? 'PASS' : 'FAIL'} | ${sources} |`);
  }

  lines.push('', '## Checks', '');
  for (const [surfaceKey, result] of Object.entries(surfaces)) {
    lines.push(`### ${surfaceKey}`, '');
    for (const check of result.checks) {
      const prefix = check.status === CHECK_STATUS.pass ? '✅' : check.status === CHECK_STATUS.fail ? '❌' : 'ℹ️';
      lines.push(`- ${prefix} \`${check.name}\`${check.details ? ` — \`${JSON.stringify(check.details)}\`` : ''}`);
    }
    lines.push('');
  }

  lines.push('## V2-A Document Checks', '');
  for (const [surfaceKey, result] of Object.entries(v2aSurfaces)) {
    lines.push(`### ${surfaceKey}`, '');
    for (const check of result.checks) {
      const prefix = check.status === CHECK_STATUS.pass ? '✅' : check.status === CHECK_STATUS.fail ? '❌' : 'ℹ️';
      lines.push(`- ${prefix} \`${check.name}\`${check.details ? ` — \`${JSON.stringify(check.details)}\`` : ''}`);
    }
    lines.push('');
  }

  lines.push('## Screenshots', '');
  for (const screenshot of screenshots) {
    lines.push(`- ${screenshot.ok ? '✅' : '❌'} \`${screenshot.surface}-${screenshot.viewport}\` (${screenshot.width}x${screenshot.height}, ${screenshot.bytes} bytes): \`${screenshot.path}\``);
  }

  lines.push('', '## Failures', '');
  if (failures.length === 0) {
    lines.push('- None.');
  } else {
    for (const failure of failures) lines.push(`- ${failure}`);
  }

  lines.push('', '## Chrome command conventions', '');
  lines.push('- Uses installed Chrome/Chromium directly; the gate intentionally does not add Playwright.');
  lines.push('- Desktop screenshots use `1440x1200`.');
  lines.push('- Mobile screenshots use `390x1400`.');

  return `${lines.join('\n')}\n`;
};

const main = async () => {
  ensureDir(reportsRoot);
  const timestamp = timestampForDirectory();
  const reportDir = path.join(reportsRoot, `frontend-quality-${timestamp}`);
  ensureDir(reportDir);

  if (runFixtureSelfTest) {
    const fixtureResults = runNegativeFixtureChecks();
    const result = {
      ok: fixtureResults.ok,
      timestamp,
      mode: 'fixture-self-test',
      reportDir: relativePath(reportDir),
      failures: fixtureResults.failures,
      cases: fixtureResults.cases,
    };
    writeText(path.join(reportDir, 'result.json'), JSON.stringify(result, null, 2));
    writeText(
      path.join(reportDir, 'summary.md'),
      [
        '# Frontend Quality Fixture Self-Test',
        '',
        `- Timestamp: \`${timestamp}\``,
        `- Overall: **${fixtureResults.ok ? 'PASS' : 'FAIL'}**`,
        '',
        '## Cases',
        '',
        ...fixtureResults.cases.map((fixtureCase) => `- ${fixtureCase.ok ? '✅' : '❌'} \`${fixtureCase.id}\``),
      ].join('\n'),
    );
    if (!fixtureResults.ok) {
      console.error(JSON.stringify(fixtureResults.failures, null, 2));
      process.exit(1);
    }
    console.log('Frontend quality fixture self-test passed.');
    return;
  }

  const chrome = findChrome();
  if (!chrome) {
    throw new Error('No Chrome/Chromium executable found for screenshot capture.');
  }

  const publicGraphAudit = await runPublicGraphAudit();
  const v2aSurfaces = await runV2AQualityAudit(reportDir);

  const fetchResults = Object.fromEntries(
    await Promise.all(
      Object.entries(SURFACES).map(async ([surfaceKey, surface]) => [surfaceKey, await fetchSurface(surfaceKey, surface, reportDir)]),
    ),
  );

  const surfaces = {};
  const failures = [];

  for (const [surfaceKey, result] of Object.entries(v2aSurfaces)) {
    for (const check of result.checks) {
      if (check.status === CHECK_STATUS.fail) {
        failures.push(`${surfaceKey}: ${check.name}`);
      }
    }
  }

  for (const [surfaceKey, fetchResult] of Object.entries(fetchResults)) {
    const checker = checkerBySurface[surfaceKey];
    const checked = checker(fetchResult);
    const domDump = await dumpDom({ chrome, surfaceKey, surface: SURFACES[surfaceKey], reportDir });
    const desktopGeometry = geometryBySurface[surfaceKey](domDump.ok ? fs.readFileSync(path.join(root, domDump.path), 'utf8') : fetchResult.html);
    const mobileGeometry = desktopGeometry;
    const desktopGeometryPath = path.join(reportDir, `${SURFACES[surfaceKey].screenshotBase}-desktop-geometry.json`);
    const mobileGeometryPath = path.join(reportDir, `${SURFACES[surfaceKey].screenshotBase}-mobile-geometry.json`);
    writeText(desktopGeometryPath, JSON.stringify(desktopGeometry, null, 2));
    writeText(mobileGeometryPath, JSON.stringify(mobileGeometry, null, 2));

    const checks = [...checked.checks];
    if (!publicGraphAudit.ok) {
      checks.push({ name: 'public_graph_audit', status: CHECK_STATUS.fail, details: publicGraphAudit.stderr || publicGraphAudit.stdout });
    } else {
      checks.push({ name: 'public_graph_audit', status: CHECK_STATUS.pass });
    }
    if (!domDump.ok) {
      checks.push({ name: 'dom_dump_available', status: CHECK_STATUS.fail, details: domDump.stderr });
    } else {
      checks.push({ name: 'dom_dump_available', status: CHECK_STATUS.pass, details: { path: domDump.path } });
    }

    surfaces[surfaceKey] = {
      ...fetchResult,
      ...checked,
      checks,
      domDump,
      geometry: {
        desktop: { path: relativePath(desktopGeometryPath), ...desktopGeometry },
        mobile: { path: relativePath(mobileGeometryPath), ...mobileGeometry },
      },
    };

    for (const check of checks) {
      if (check.status === CHECK_STATUS.fail) {
        failures.push(`${surfaceKey}: ${check.name}`);
      }
    }
  }

  const screenshots = [];
  for (const [surfaceKey, surface] of Object.entries(SURFACES)) {
    for (const [viewportName, viewport] of Object.entries(VIEWPORTS)) {
      screenshots.push(await captureScreenshot({ chrome, surfaceKey, surface, viewportName, viewport, reportDir }));
    }
  }

  for (const screenshot of screenshots) {
    if (!screenshot.ok) failures.push(`${screenshot.surface}-${screenshot.viewport}: screenshot`);
  }

  const result = {
    ok: failures.length === 0,
    timestamp,
    reportDir: relativePath(reportDir),
    chrome: chrome.version,
    publicGraph: publicGraphAudit.ok,
    surfaces: Object.fromEntries(
      Object.entries(surfaces).map(([surfaceKey, surface]) => [
        surfaceKey,
        {
          ok: surface.checks.every((check) => check.status !== CHECK_STATUS.fail),
          url: surface.requestedUrl,
          title: surface.title,
          htmlPath: relativePath(surface.htmlPath),
          domDumpPath: surface.domDump.path,
          geometry: surface.geometry,
          checks: surface.checks,
        },
      ]),
    ),
    v2aSurfaces: Object.fromEntries(
      Object.entries(v2aSurfaces).map(([surfaceKey, surface]) => [
        surfaceKey,
        {
          ok: surface.checks.every((check) => check.status !== CHECK_STATUS.fail),
          label: surface.label,
          url: surface.url,
          title: surface.title,
          sources: surface.sources,
          checks: surface.checks,
        },
      ]),
    ),
    screenshots,
    failures,
  };

  writeText(path.join(reportDir, 'result.json'), JSON.stringify(result, null, 2));
  writeText(path.join(reportDir, 'summary.md'), buildSummaryMarkdown({ timestamp, reportDir, chrome, publicGraphAudit, surfaces, v2aSurfaces, screenshots, failures }));

  if (failures.length > 0) {
    console.error(`Frontend quality gate failed with ${failures.length} failure(s).`);
    process.exit(1);
  }

  console.log('Frontend quality gate passed.');
};

main().catch((error) => {
  console.error(error.stack || String(error));
  process.exit(1);
});
