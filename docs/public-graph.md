# How the pages are made

`index.html`, `resources/index.html` and `404.html` are plain HTML. The parts
between two markers (`<!-- NAME_START -->` … `<!-- NAME_END -->`) are written by
`scripts/sync_public_graph.mjs`; the rest is edited by hand. The parts come from
three files:

- `content/home.json`: papers, packages, one line for every site, the five aims.
  A new paper (first or corresponding author) is one entry here (and its method in
  `assets/chain/chain.json`).
- `assets/chain/chain.json`: data sets, metrics, methods, sites and steps.
- `public-graph.manifest.upstream.json`: the list of public sites (below).

`scripts/render_pages.mjs` holds the templates. After a change of any of these
files, or of the templates, run the commands below and commit the pages too: the
workflow writes them again and compares.

- `assets/family/`: fonts, colours and basic parts that all single-cell sites share.
- `assets/site/`: styles and scripts of these three pages only. `runs.json` holds
  the cells of three simulated series, every seventh cell, for the opening.

# Public graph maintenance

The Homepage public-graph files are a checked, generated projection of the
SCPortal graph. They are not an additional hand-maintained application list.

- `public-graph.manifest.upstream.json` is the pinned SCPortal v2 source
  snapshot.
- `public-graph.source-ref.json` records the source repository, commit, and
  canonical manifest digest for that snapshot.
- `public-graph.manifest.json`, the lists of sites in `index.html` and
  `404.html`, and `sitemap.xml` are generated mirrors.

Update the snapshot only from a reviewed SCPortal commit, then run:

```bash
node scripts/sync_public_graph.mjs --source public-graph.manifest.upstream.json
node .github/scripts/check_public_graph_parity.mjs \
  --source public-graph.manifest.upstream.json \
  --mirror public-graph.manifest.json \
  --ref public-graph.source-ref.json
node .github/scripts/check_frontend_public_graph.mjs
node .github/scripts/frontend_quality_fixtures.mjs
```

The graph renderer emits only public Pages destinations. Sites that exist only
on a workstation, runtime endpoints, credentials, and workstation paths must
remain outside the generated HTML and sitemap.

`check_frontend_quality.mjs` and `check_public_links.mjs` look at the published
sites. With `--base http://127.0.0.1:8770/` they look at a local copy instead.

# The chain of public sites

`assets/chain/chain.json` lists every page of a data set, a metric or a method
on the single-cell sites, and the six steps that join the sites. These read it:

- `assets/chain/chain.js`, the strip at the foot of every site. A site loads it
  with `<script src="/assets/chain/chain.js" defer></script>`.
- `assets/chain/plate.js`, the plate of all studies (`<well-plate>`).
- `assets/site/home.js`, for the studies and methods that can be picked in the
  opening of the home page.
- `scripts/sync_public_graph.mjs`, which writes the drawings, the table of sites
  and the index of all records.
- `.github/scripts/check_public_links.mjs`, which opens every address in it,
  every site of the graph and every link of their start pages. It runs after
  each deployment and once a week, so a page that disappears is found.
