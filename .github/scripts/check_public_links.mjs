#!/usr/bin/env node
// Opens every public address that this homepage and its index point to, and fails when one does not answer:
// the sites of public-graph.manifest.json, all pages in assets/chain/chain.json, and the links on the start page of each site.
// Usage: node .github/scripts/check_public_links.mjs [--base http://localhost:8768/] [--own-only]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const ORIGIN = 'https://peterponyu.github.io/';
const option = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; };
const base = option('--base') ?? ORIGIN, ownOnly = process.argv.includes('--own-only');

const manifest = JSON.parse(read('public-graph.manifest.json')), chain = JSON.parse(read('assets/chain/chain.json'));
const from = new Map();                                                    // address -> where it is linked
const add = (url, where) => { const clean = url.split('#')[0]; if (!from.has(clean)) from.set(clean, where); };
const full = (address) => new URL(address, ORIGIN).href;

const starts = manifest.sites.filter((site) => site.availability === 'public').map((site) => site.canonical_url);
for (const [, address] of Object.values(chain.sites)) starts.push(full(address));
starts.push(full('resources/'));
for (const url of starts) add(url, 'list of sites');
for (const step of chain.steps) for (const [, address] of step.pages) add(full(address), `step ${step.name}`);
for (const kind of ['data', 'metrics', 'methods']) {
  for (const [name, entry] of Object.entries(chain[kind])) {
    for (const site of Object.keys(chain.sites)) if (entry[site]) add(full(entry[site]), `${kind} ${name}`);
    for (const url of Object.values(entry.own ?? {})) add(url, `method ${name}`);
  }
}

const own = (url) => url.startsWith(ORIGIN);
const open = async (url) => {                                             // outside pages get less patience: no answer is no verdict
  const [tries, patience] = own(url) ? [3, 20000] : [2, 12000];
  const target = own(url) ? base + url.slice(ORIGIN.length) : url;
  for (let turn = 1; ; turn += 1) {
    try {
      const answer = await fetch(target, { redirect: 'follow', signal: AbortSignal.timeout(patience), headers: { 'user-agent': 'public-link-check/1.0' } });
      if (answer.status < 500 || turn === tries) return { status: answer.status, text: /html/.test(answer.headers.get('content-type') ?? '') ? await answer.text() : '' };
    } catch (error) {
      if (turn === tries) return { status: 0, text: '', error: String(error.cause?.code ?? error.name) };
    }
    await new Promise((resolve) => setTimeout(resolve, 1500 * turn));
  }
};
const pool = async (items, size, work) => {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await work(queue.shift()); }));
};

// the start pages first: their own links join the list
await pool([...new Set(starts)], 6, async (url) => {
  const { text } = await open(url);
  for (const [, link] of text.replace(/<script[\s\S]*?<\/script>/gi, '').matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
    if (/^(mailto:|javascript:|#|data:)/i.test(link)) continue;
    try { add(new URL(link.replaceAll('&amp;', '&'), url).href, url); } catch { add(link, url); }
  }
});

const broken = [], unsure = [];
const list = [...from.keys()].filter((url) => /^https?:/.test(url) && (own(url) || !ownOnly));
await pool(list, 24, async (url) => {
  const { status, error } = await open(url);
  // publishers and indexes often turn scripts away; that says nothing about the page
  const refused = !own(url) && (status === 0 || [401, 403, 405, 406, 418, 429, 999].includes(status) || status >= 500);
  if (own(url) ? status !== 200 : status < 200 || status > 299) (refused ? unsure : broken).push(`${status || error} ${url}  <- ${from.get(url)}`);
});
console.log(`${list.length} addresses opened: ${broken.length} broken, ${unsure.length} outside pages gave no clear answer.`);
for (const line of unsure.sort()) console.log(`  unclear ${line}`);
for (const line of broken.sort()) console.error(`  BROKEN ${line}`);
if (broken.length) process.exitCode = 1;
