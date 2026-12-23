# Public graph maintenance

The Homepage public-graph files are a checked, generated projection of the
SCPortal graph. They are not an additional hand-maintained application list.

- `public-graph.manifest.upstream.json` is the pinned SCPortal v2 source
  snapshot.
- `public-graph.source-ref.json` records the source repository, commit, and
  canonical manifest digest for that snapshot.
- `public-graph.manifest.json`, the marked graph sections in `index.html`, and
  `sitemap.xml` are generated mirrors.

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

# The chain of public sites

`assets/chain/chain.json` lists every page of a data set, a metric or a method
on the single-cell sites, and the six steps that join the sites. Four things
read it:

- `assets/chain/chain.js`, the strip at the foot of every site. A site loads it
  with `<script src="/assets/chain/chain.js" defer></script>`.
- `resources/index.html`, the searchable index.
- `scripts/sync_public_graph.mjs`, which writes the six steps into `index.html`.
- `.github/scripts/check_public_links.mjs`, which opens every address in it,
  every site of the graph and every link of their start pages. It runs after
  each deployment and once a week, so a page that disappears is found.
