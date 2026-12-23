#!/usr/bin/env node

const SCPORTAL_URL = 'https://peterponyu.github.io/scportal/';
const LIORA_URL = 'https://peterponyu.github.io/liora-ui/';
const SCCCVGBEN_ATLAS_URL = 'https://peterponyu.github.io/scCCVGBen/';
const MCCVAE_URL = 'https://peterponyu.github.io/MCCVAE/';
const PRIVATE_ROUTER_URL = 'https://github.com/PeterPonyu/model-router';
const HOMEPAGE_SITES = Object.freeze({
  SCPortal: SCPORTAL_URL,
  'LAIOR Benchmarks': LIORA_URL,
  iAODE: 'https://peterponyu.github.io/iAODE/',
  'the MCCVAE portal': MCCVAE_URL,
  'the scCCVGBen cards': 'https://peterponyu.github.io/scccvgben-next/',
  'the scCCVGBen atlas': SCCCVGBEN_ATLAS_URL,
  GAHIB: 'https://peterponyu.github.io/gahib-site/',
});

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

const positiveFixtures = Object.freeze({
  homepage: `<!doctype html>
<html>
<head>
  <title>Zeyu Fu</title>
  <link rel="canonical" href="https://peterponyu.github.io/">
</head>
<body>
  <section id="pubs">
    <h2><!-- HOMEPAGE_PUBLICATION_COUNT_START -->3<!-- HOMEPAGE_PUBLICATION_COUNT_END --> publications</h2>
    <article class="paper" id="mccvae"><a href="https://doi.org/10.1016/j.bspc.2026.110376">Islands and bridges</a><code>pip install mccvae</code><a href="https://pypi.org/project/mccvae/">PyPI</a></article>
    <article class="paper" id="gahib"><a href="https://doi.org/10.3389/fgene.2026.1863100">GAHIB</a><code>pip install gahib</code><a href="https://pypi.org/project/gahib/">PyPI</a></article>
    <article class="paper" id="count-decoders">Calibration gains<span>Accepted, not online yet</span></article>
  </section>
  <section id="apps">
    <h2>The sites</h2>
    <table>
      <tr data-site="scportal"><th><a href="https://peterponyu.github.io/scportal/">SCPortal</a></th></tr>
      <tr data-site="iaode_pages"><th><a href="https://peterponyu.github.io/iAODE/">iAODE</a></th></tr>
      <tr data-site="liora_benchmarks"><th><a href="https://peterponyu.github.io/liora-ui/">LAIOR Benchmarks</a></th></tr>
      <tr data-site="mccvae"><th><a href="https://peterponyu.github.io/MCCVAE/">MCCVAE portal</a></th></tr>
      <tr data-site="scccvgben"><th><a href="https://peterponyu.github.io/scccvgben-next/">scCCVGBen cards</a></th></tr>
      <tr data-site="scccvgben_atlas"><th><a href="https://peterponyu.github.io/scCCVGBen/">scCCVGBen atlas</a></th></tr>
      <tr data-site="gahib_site"><th><a href="https://peterponyu.github.io/gahib-site/">GAHIB</a></th></tr>
    </table>
    <a href="resources/">Index of all records</a>
  </section>
</body>
</html>`,
  scportal: `<!doctype html>
<html>
<head><title>SCPortal Discovery Hub</title></head>
<body>
  <main>
    <h1>SCPortal</h1>
    <a href="https://peterponyu.github.io/">Homepage</a>
    <a href="https://peterponyu.github.io/liora-ui/">LAIOR Benchmarks</a>
    <nav aria-label="Public SCPortal task routes">
      <a href="/scportal/datasets">Datasets</a>
      <a href="/scportal/explorer">Continuity Explorer</a>
      <a href="/scportal/benchmarks">Benchmarks</a>
      <a href="/scportal/models">Models</a>
    </nav>
  </main>
</body>
</html>`,
  liora: `<!doctype html>
<html>
<head><title>LAIOR Benchmarks</title></head>
<body>
  <main>
    <h1>LAIOR Benchmarks</h1>
    <a href="https://peterponyu.github.io/">Homepage</a>
    <a href="https://peterponyu.github.io/scportal/">SCPortal</a>
    <nav aria-label="LAIOR benchmark routes">
      <a href="/liora-ui/models/">Models</a>
      <a href="/liora-ui/datasets/">Datasets</a>
      <a href="/liora-ui/metrics/">Metrics</a>
    </nav>
    <dl class="benchmark-counts">
      <dt>Models</dt><dd data-quality-count="models">23</dd>
      <dt>Datasets</dt><dd data-quality-count="datasets">66</dd>
      <dt>Metrics</dt><dd data-quality-count="metrics">24</dd>
    </dl>
  </main>
</body>
</html>`,
  mccvae: `<!doctype html>
<html>
<head>
  <title>MCCVAE portal - Single-Cell Analysis</title>
  <link rel="canonical" href="https://peterponyu.github.io/MCCVAE/">
</head>
<body>
  <main>
    <nav aria-label="MCCVAE portal routes">
      <a href="/MCCVAE/datasets">Datasets</a>
      <a href="/MCCVAE/models">Models</a>
      <a href="/MCCVAE/metrics">Metrics</a>
    </nav>
    <h1>MCCVAE portal</h1>
    <a href="https://peterponyu.github.io/">Homepage</a>
    <a href="https://peterponyu.github.io/scportal/">SCPortal</a>
    <a href="https://github.com/PeterPonyu/MCCVAE">Open Repository</a>
  </main>
</body>
</html>`,
  iaode: `<!doctype html>
<html>
<head><title>iAODE</title></head>
<body>
  <main>
    <h1>iAODE</h1>
    <a href="https://peterponyu.github.io/">Zeyu Fu</a>
    <a href="./datasets/">Data sets</a>
    <a href="./explorer/">Explorer</a>
    <a href="https://github.com/PeterPonyu/iAODE">Code on GitHub</a>
  </main>
</body>
</html>`,
  profileReadme: `# Zeyu Fu

[peterponyu.github.io](https://peterponyu.github.io/)

AI for Science, Science for AI

## Selected publications

**Fu, Z.**, Chen, C., Zhang, K. (2026).
Islands and bridges: Momentum contrastive coupling unifies discrete and continuous structure in single-cell omics.
***Biomedical Signal Processing and Control***, 122, 110376.
[DOI](https://doi.org/10.1016/j.bspc.2026.110376) [Code](https://github.com/PeterPonyu/MCCVAE)

[ORCID](https://orcid.org/0009-0001-8329-0108) [Scopus](https://www.scopus.com/authid/detail.uri?authorId=59315299200)
`,
  mrnaReadme: `# mRNA Intersection

Browse precomputed mRNA-seq analysis results.

[Zeyu Fu](https://peterponyu.github.io/) [Site](https://peterponyu.github.io/mrnapp-intersection/)
`,
});

const negativeCases = Object.freeze([
  {
    id: 'homepage-paper-row-removed',
    expectedFailure: 'Homepage must list as many papers as its heading says.',
    mutate: (fixtures) => ({
      ...fixtures,
      homepage: fixtures.homepage.replace(/<article class="paper" id="gahib">[\s\S]*?<\/article>/, ''),
    }),
  },
  {
    id: 'homepage-doi-removed',
    expectedFailure: 'Every paper on the homepage must link to its DOI or say that it is accepted.',
    mutate: (fixtures) => ({
      ...fixtures,
      homepage: fixtures.homepage.replace('https://doi.org/10.3389/fgene.2026.1863100', '#'),
    }),
  },
  {
    id: 'homepage-install-command-removed',
    expectedFailure: 'Every paper with a package must show its install command.',
    mutate: (fixtures) => ({
      ...fixtures,
      homepage: fixtures.homepage.replace('<code>pip install gahib</code>', ''),
    }),
  },
  {
    id: 'homepage-index-link-removed',
    expectedFailure: 'Homepage must link to the index of all records.',
    mutate: (fixtures) => ({
      ...fixtures,
      homepage: fixtures.homepage.replace('href="resources/"', 'href="#"'),
    }),
  },
  {
    id: 'homepage-atlas-link-removed',
    expectedFailure: 'Homepage must link to the scCCVGBen atlas.',
    mutate: (fixtures) => ({
      ...fixtures,
      homepage: fixtures.homepage.replaceAll(SCCCVGBEN_ATLAS_URL, 'https://example.com/atlas/'),
    }),
  },
  {
    id: 'homepage-private-repository-linked',
    expectedFailure: 'Homepage must not link to a private repository.',
    mutate: (fixtures) => ({
      ...fixtures,
      homepage: fixtures.homepage.replace('</table>', `</table><a href="${PRIVATE_ROUTER_URL}">Model Router</a>`),
    }),
  },
  {
    id: 'homepage-private-address-shown',
    expectedFailure: 'Homepage must not expose private runtime URLs or paths.',
    mutate: (fixtures) => ({
      ...fixtures,
      homepage: fixtures.homepage.replace('</table>', '</table><a href="http://localhost:3000/">Preview</a>'),
    }),
  },
  {
    id: 'homepage-mccvae-portal-removed',
    expectedFailure: 'Homepage must link to the MCCVAE portal.',
    mutate: (fixtures) => ({
      ...fixtures,
      homepage: fixtures.homepage.replaceAll(MCCVAE_URL, 'https://example.com/mccvae/'),
    }),
  },
  {
    id: 'scportal-liora-link-removed',
    expectedFailure: 'SCPortal must link to Liora/LAIOR.',
    mutate: (fixtures) => ({
      ...fixtures,
      scportal: fixtures.scportal.replace(
        /\n    <a href="https:\/\/peterponyu\.github\.io\/liora-ui\/">LAIOR Benchmarks<\/a>/,
        '',
      ),
    }),
  },
  {
    id: 'scportal-model-route-removed',
    expectedFailure: 'SCPortal must link to datasets, explorer, benchmarks, and models public routes.',
    mutate: (fixtures) => ({
      ...fixtures,
      scportal: fixtures.scportal.replace(/\n      <a href="\/scportal\/models">Models<\/a>/, ''),
    }),
  },
  {
    id: 'liora-metric-route-removed',
    expectedFailure: 'Liora must link to model, dataset, and metric routes.',
    mutate: (fixtures) => ({
      ...fixtures,
      liora: fixtures.liora.replace(/\n      <a href="\/liora-ui\/metrics\/">Metrics<\/a>/, ''),
    }),
  },
  {
    id: 'liora-zero-dataset-count',
    expectedFailure: 'Liora datasets count must be nonzero.',
    mutate: (fixtures) => ({
      ...fixtures,
      liora: fixtures.liora.replace('data-quality-count="datasets">66', 'data-quality-count="datasets">0'),
    }),
  },
  {
    id: 'liora-visible-counts-removed-but-hydration-kept',
    expectedFailure: 'Liora models count must be present.',
    mutate: (fixtures) => ({
      ...fixtures,
      liora: fixtures.liora.replace(/<dl class="benchmark-counts">[\s\S]*?<\/dl>/, '<script>self.__next_f = ["23 Models 66 Datasets 24 Metrics"];</script>'),
    }),
  },
  {
    id: 'homepage-visible-iaode-workspace-promoted',
    expectedFailure: 'Homepage must not promote iAODE Workspace as a visible app destination.',
    mutate: (fixtures) => ({
      ...fixtures,
      homepage: fixtures.homepage.replace(
        '</table>',
        '</table><a href="https://peterponyu.github.io/iAODE/frontend/">iAODE Workspace</a>',
      ),
    }),
  },
  {
    id: 'mccvae-metric-route-removed',
    expectedFailure: 'MCCVAE must link to its model, dataset, and metric pages.',
    mutate: (fixtures) => ({
      ...fixtures,
      mccvae: fixtures.mccvae.replace('\n      <a href="/MCCVAE/metrics">Metrics</a>', ''),
    }),
  },
  {
    id: 'mccvae-hidden-from-search',
    expectedFailure: 'The MCCVAE portal must allow indexing.',
    mutate: (fixtures) => ({
      ...fixtures,
      mccvae: fixtures.mccvae.replace('</head>', '<meta name="robots" content="noindex, follow"></head>'),
    }),
  },
  {
    id: 'iaode-local-workspace-promoted',
    expectedFailure: 'iAODE public page must not promote local workspace/training UI.',
    mutate: (fixtures) => ({
      ...fixtures,
      iaode: fixtures.iaode.replace('</main>', '<a href="http://localhost:8000/ui">Training UI</a></main>'),
    }),
  },
  {
    id: 'profile-homepage-link-removed',
    expectedFailure: 'Profile README must link to the canonical homepage.',
    mutate: (fixtures) => ({
      ...fixtures,
      profileReadme: fixtures.profileReadme.replaceAll('https://peterponyu.github.io/', 'https://example.com/'),
    }),
  },
  {
    id: 'profile-mcc-paper-removed',
    expectedFailure: 'Profile README must link to the published MCCVAE paper and its code.',
    mutate: (fixtures) => ({
      ...fixtures,
      profileReadme: fixtures.profileReadme
        .replace('10.1016/j.bspc.2026.110376', '10.0000/removed')
        .replace('https://github.com/PeterPonyu/MCCVAE', 'https://github.com/PeterPonyu/removed'),
    }),
  },
  {
    id: 'profile-current-focus-removed',
    expectedFailure: 'Profile README must name both lines of work.',
    mutate: (fixtures) => ({
      ...fixtures,
      profileReadme: fixtures.profileReadme.replace('AI for Science, Science for AI', ''),
    }),
  },
  {
    id: 'profile-publications-heading-removed',
    expectedFailure: 'Profile README must keep a section with publications.',
    mutate: (fixtures) => ({
      ...fixtures,
      profileReadme: fixtures.profileReadme.replace('## Selected publications', '## More'),
    }),
  },
  {
    id: 'profile-identity-links-removed',
    expectedFailure: 'Profile README must link to ORCID and Scopus.',
    mutate: (fixtures) => ({
      ...fixtures,
      profileReadme: fixtures.profileReadme.replace('https://orcid.org/0009-0001-8329-0108', '#'),
    }),
  },
  {
    id: 'mrna-homepage-link-removed',
    expectedFailure: 'mRNA README must link to the homepage.',
    mutate: (fixtures) => ({
      ...fixtures,
      mrnaReadme: fixtures.mrnaReadme.replace('(https://peterponyu.github.io/)', '(https://example.com/)'),
    }),
  },
]);

function stripNonVisibleBlocks(value) {
  return value.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
}

function stripTags(value) {
  return stripNonVisibleBlocks(value).replaceAll(/<[^>]+>/g, ' ').replaceAll(/\s+/g, ' ').trim();
}

function elementBlockById(html, id) {
  const escaped = id.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`<(?<tag>[a-zA-Z][\\w:-]*)\\b[^>]*\\bid=["']${escaped}["'][^>]*>[\\s\\S]*?<\\/\\k<tag>>`, 'i');
  return html.match(pattern)?.[0] ?? '';
}

function hasHrefContaining(html, needle) {
  return new RegExp(`\\bhref=["'][^"']*${needle.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^"']*["']`, 'i').test(html);
}

function hasHrefMatching(html, pattern) {
  return [...html.matchAll(/\bhref=["']([^"']+)["']/gi)].some((match) => pattern.test(match[1]));
}

function hrefPaths(html, baseUrl) {
  return [...html.matchAll(/\bhref=["']([^"']+)["']/gi)]
    .map((match) => {
      try {
        const pathname = new URL(match[1], baseUrl).pathname.replace(/\/+$/g, '');
        return pathname || '/';
      } catch {
        return '';
      }
    })
    .filter(Boolean);
}

function hasRoute(html, baseUrl, pattern) {
  return hrefPaths(html, baseUrl).some((hrefPath) => pattern.test(hrefPath));
}

function routePresence(html, baseUrl, patterns) {
  const paths = hrefPaths(html, baseUrl);
  return Object.fromEntries(Object.entries(patterns).map(([name, pattern]) => [name, paths.some((hrefPath) => pattern.test(hrefPath))]));
}

function allRoutesPresent(presence) {
  return Object.values(presence).every(Boolean);
}

function readCount(html, key) {
  const escaped = key.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = stripNonVisibleBlocks(html).match(new RegExp(`data-quality-count=["']${escaped}["'][^>]*>\\s*([0-9,]+)`, 'i'));
  return match ? Number.parseInt(match[1].replaceAll(',', ''), 10) : Number.NaN;
}

function collectCheck(condition, message, failures) {
  if (!condition) failures.push(message);
}

export function validateHomepageFixture(html) {
  const failures = [];
  const apps = elementBlockById(html, 'apps');
  const papers = html.match(/<article class="paper"[\s\S]*?<\/article>/g) ?? [];
  const stated = Number(html.match(/<!-- HOMEPAGE_PUBLICATION_COUNT_START -->(\d+)</)?.[1]);

  collectCheck(Boolean(apps), 'Homepage must contain #apps section.', failures);
  for (const [name, url] of Object.entries(HOMEPAGE_SITES)) collectCheck(hasHrefContaining(apps, url), `Homepage must link to ${name}.`, failures);
  collectCheck(papers.length > 0 && papers.length === stated, 'Homepage must list as many papers as its heading says.', failures);
  collectCheck(papers.every((paper) => hasHrefContaining(paper, 'https://doi.org/10.') || paper.includes('Accepted, not online yet')), 'Every paper on the homepage must link to its DOI or say that it is accepted.', failures);
  collectCheck(papers.every((paper) => hasHrefContaining(paper, 'https://pypi.org/project/') === /<code>pip install [\w-]+<\/code>/.test(paper)), 'Every paper with a package must show its install command.', failures);
  collectCheck(hasHrefMatching(html, /(?:^|\/)resources\/$/i), 'Homepage must link to the index of all records.', failures);
  collectCheck(!hasHrefContaining(html, PRIVATE_ROUTER_URL), 'Homepage must not link to a private repository.', failures);
  collectCheck(!hasHrefContaining(html, '/iAODE/frontend/'), 'Homepage must not promote iAODE Workspace as a visible app destination.', failures);
  collectCheck(!/(localhost|127\.0\.0\.1|file:\/|\/home\/)/i.test(html), 'Homepage must not expose private runtime URLs or paths.', failures);

  return failures;
}

export function validateScportalFixture(html) {
  const failures = [];
  const routes = routePresence(html, SCPORTAL_URL, SCPORTAL_PUBLIC_ROUTE_PATTERNS);
  collectCheck(/<title>[^<]*(SCPortal|Discovery Hub)[^<]*<\/title>/i.test(html), 'SCPortal title must contain SCPortal or Discovery Hub.', failures);
  collectCheck(hasRoute(html, SCPORTAL_URL, /^\/$/), 'SCPortal must link to homepage.', failures);
  collectCheck(hasRoute(html, SCPORTAL_URL, /^\/liora-ui$/), 'SCPortal must link to Liora/LAIOR.', failures);
  collectCheck(allRoutesPresent(routes), 'SCPortal must link to datasets, explorer, benchmarks, and models public routes.', failures);
  return failures;
}

export function validateLioraFixture(html) {
  const failures = [];
  const routes = routePresence(html, LIORA_URL, LIORA_PUBLIC_ROUTE_PATTERNS);
  collectCheck(/<title>[^<]*LAIOR Benchmarks[^<]*<\/title>/i.test(html), 'Liora title must contain LAIOR Benchmarks.', failures);
  collectCheck(hasRoute(html, LIORA_URL, /^\/$/), 'Liora must link to homepage.', failures);
  collectCheck(hasRoute(html, LIORA_URL, /^\/scportal$/), 'Liora must link to SCPortal.', failures);
  collectCheck(allRoutesPresent(routes), 'Liora must link to model, dataset, and metric routes.', failures);
  for (const key of ['models', 'datasets', 'metrics']) {
    const count = readCount(html, key);
    collectCheck(Number.isFinite(count), `Liora ${key} count must be present.`, failures);
    collectCheck(count > 0, `Liora ${key} count must be nonzero.`, failures);
  }
  return failures;
}

export function validateMccvaeFixture(html) {
  const failures = [];
  const text = stripTags(html).toLowerCase();
  const routes = routePresence(html, MCCVAE_URL, MCCVAE_PUBLIC_ROUTE_PATTERNS);

  collectCheck(/<title>[^<]*MCCVAE[^<]*<\/title>/i.test(html), 'MCCVAE title must contain MCCVAE.', failures);
  collectCheck(/rel=["']canonical["'][^>]*href=["']https:\/\/peterponyu\.github\.io\/MCCVAE\/["']/i.test(html), 'MCCVAE canonical URL must point to /MCCVAE/.', failures);
  collectCheck(!/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html), 'The MCCVAE portal must allow indexing.', failures);
  collectCheck(hasHrefContaining(html, 'peterponyu.github.io/'), 'MCCVAE must link to homepage.', failures);
  // the shared strip /assets/chain/chain.js links every single-cell site at the foot of a page
  collectCheck(hasHrefContaining(html, 'scportal') || html.includes('/assets/chain/chain.js'), 'MCCVAE must link to SCPortal.', failures);
  collectCheck(hasHrefContaining(html, 'github.com/PeterPonyu/MCCVAE'), 'MCCVAE must link to source repository.', failures);
  collectCheck(allRoutesPresent(routes), 'MCCVAE must link to its model, dataset, and metric pages.', failures);
  collectCheck(!text.includes('training ui'), 'MCCVAE must not promote the local training tool.', failures);

  return failures;
}

export function validateIaodeFixture(html) {
  const failures = [];
  const text = stripTags(html).toLowerCase();
  const promotesLocalWorkspace = ['training ui', 'localhost', 'start_training_ui', 'start training ui', 'local workspace', 'workspace ui'].some((phrase) => text.includes(phrase));

  collectCheck(/<title>[^<]*iAODE[^<]*<\/title>/i.test(html), 'iAODE title must contain iAODE.', failures);
  collectCheck(hasHrefMatching(html, /(?:^|\/)datasets\/?$/i), 'iAODE public page must link to public datasets route.', failures);
  collectCheck(hasHrefMatching(html, /(?:^|\/)explorer\/?$/i), 'iAODE public page must link to public explorer route.', failures);
  collectCheck(hasHrefContaining(html, 'github.com/PeterPonyu/iAODE'), 'iAODE public page must link to source repository.', failures);
  collectCheck(!promotesLocalWorkspace, 'iAODE public page must not promote local workspace/training UI.', failures);

  return failures;
}

export const validateIaodePublicFixture = validateIaodeFixture;

export function validateIaodeReadmeFixture(markdown) {
  const failures = [];
  const lower = markdown.toLowerCase();
  collectCheck(lower.includes('https://peterponyu.github.io/'), 'iAODE README must link back to the homepage identity root.', failures);
  collectCheck(lower.includes('https://peterponyu.github.io/scportal/'), 'iAODE README must route interactive public tools to SCPortal.', failures);
  collectCheck(lower.includes('https://peterponyu.github.io/iaode/'), 'iAODE README must link to its public project page.', failures);
  collectCheck(lower.includes('localhost:8000/ui'), 'iAODE README training UI must remain a localhost/local workflow.', failures);
  collectCheck(!/https:\/\/peterponyu\.github\.io\/iAODE\/(?:frontend|ui|training|workspace)/i.test(markdown), 'iAODE README must not promote local workspace UI as a GitHub Pages app.', failures);
  return failures;
}

export function validateProfileReadmeFixture(markdown) {
  const failures = [];

  collectCheck(/https:\/\/peterponyu\.github\.io\/(?![A-Za-z0-9_-])/i.test(markdown), 'Profile README must link to the canonical homepage.', failures);
  collectCheck(/AI for Science/i.test(markdown) && /Science for AI/i.test(markdown), 'Profile README must name both lines of work.', failures);
  collectCheck(/^##\s+.*(?:publications|papers)/im.test(markdown), 'Profile README must keep a section with publications.', failures);
  collectCheck(
    /10\.1016\/j\.bspc\.2026\.110376/i.test(markdown) && /https:\/\/github\.com\/PeterPonyu\/MCCVAE/i.test(markdown),
    'Profile README must link to the published MCCVAE paper and its code.',
    failures,
  );
  collectCheck(/https:\/\/orcid\.org\/0009-0001-8329-0108/i.test(markdown) && /https:\/\/www\.scopus\.com\//i.test(markdown), 'Profile README must link to ORCID and Scopus.', failures);
  return failures;
}

export function validateMrnaReadmeFixture(markdown) {
  const failures = [];
  collectCheck(/https:\/\/peterponyu\.github\.io\/(?![A-Za-z0-9_-])/i.test(markdown), 'mRNA README must link to the homepage.', failures);
  collectCheck(!/(localhost|127\.0\.0\.1|file:\/|\/home\/)/i.test(markdown), 'mRNA README must not expose private runtime URLs or paths.', failures);
  return failures;
}

export function validateFlagshipHtmlFixtures(fixtures) {
  const checks = {
    homepage: validateHomepageFixture(fixtures.homepage),
    scportal: validateScportalFixture(fixtures.scportal),
    liora: validateLioraFixture(fixtures.liora),
    mccvae: validateMccvaeFixture(fixtures.mccvae),
    iaode: validateIaodeFixture(fixtures.iaode),
    profileReadme: validateProfileReadmeFixture(fixtures.profileReadme),
    mrnaReadme: validateMrnaReadmeFixture(fixtures.mrnaReadme),
  };
  const failures = Object.entries(checks).flatMap(([surface, list]) =>
    list.map((message) => ({ surface, message })),
  );
  return { ok: failures.length === 0, checks, failures };
}

export function runNegativeFixtureChecks() {
  const positive = validateFlagshipHtmlFixtures(positiveFixtures);
  if (!positive.ok) {
    return {
      ok: false,
      positiveFixtureOk: false,
      cases: [],
      failures: positive.failures.map(({ surface, message }) => `positive ${surface}: ${message}`),
    };
  }

  const cases = negativeCases.map((fixtureCase) => {
    const mutated = fixtureCase.mutate(positiveFixtures);
    const result = validateFlagshipHtmlFixtures(mutated);
    const observedMessages = result.failures.map(({ message }) => message);
    const ok = observedMessages.includes(fixtureCase.expectedFailure);
    return {
      id: fixtureCase.id,
      ok,
      expectedFailure: fixtureCase.expectedFailure,
      observedFailures: result.failures,
    };
  });

  return {
    ok: cases.every((fixtureCase) => fixtureCase.ok),
    positiveFixtureOk: true,
    cases,
    failures: cases
      .filter((fixtureCase) => !fixtureCase.ok)
      .map((fixtureCase) => `${fixtureCase.id}: expected failure not observed`),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = runNegativeFixtureChecks();
  for (const fixtureCase of result.cases) {
    console.log(`${fixtureCase.ok ? 'PASS' : 'FAIL'} ${fixtureCase.id}: ${fixtureCase.expectedFailure}`);
  }
  if (!result.ok) {
    console.error(JSON.stringify(result.failures, null, 2));
    process.exit(1);
  }
}
