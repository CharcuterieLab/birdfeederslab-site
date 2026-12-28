import crypto from 'node:crypto';
// Bird Feeders Lab static site builder.
// Content: content/<hub>/<slug>.md  ->  /<hub>/<slug>/
// Static pages: content/pages/<slug>.md  ->  /<slug>/
// No dependencies: Node 20+ only.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { answerHtml, nowHtml, NOW_SCRIPT } from './answer.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Seed Finder: render its first screen at build time so the page doesn't jump when the script runs.
// Runs public/assets/seed-finder.js against a tiny fake DOM; the live script then re-renders the same markup.
function prerenderSeedFinder(embed) {
  const js = fs.readFileSync(path.join(ROOT, 'public/assets/seed-finder.js'), 'utf8');
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/seed-finder.json'), 'utf8'));
  data.products = {};
  for (const [k, p] of Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/seed-finder-products.json'), 'utf8')))) {
    if (k.startsWith('_')) continue;
    if (!fs.readFileSync(path.join(ROOT, 'content', p.best.replace(/^\/|\/$/g, '') + '.md'), 'utf8').includes(`name=${p.name};`)) throw new Error(`Seed Finder product not on ${p.best}: ${p.name}`);
    data.products[k] = { n: p.name, u: amazonUrl(ASIN_BY_NAME.get(p.name)), best: p.best };
  }
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  // First screen as plain HTML, so nothing jumps when the script starts.
  const root = { innerHTML: '' };
  vm.runInNewContext(js, { document: { getElementById: (id) => (id === 'seed-finder' ? root : { textContent: json }) }, location: { search: '' }, URLSearchParams }, { filename: 'seed-finder.js' });
  if (!root.innerHTML.includes('sf-grid')) throw new Error('Seed Finder prerender failed');
  return embed.replace(/(<div id="seed-finder" class="seed-finder">)/, () => `<div id="seed-finder" class="seed-finder">${root.innerHTML}`)
    .replace('<script src="/assets/seed-finder.js"', () => `<script type="application/json" id="sf-data">${json}</script>\n<script src="/assets/seed-finder.js?v=${ASSET_V('seed-finder.js')}"`);
}
const DIST = path.join(ROOT, 'dist');
const ASSET_V = (f) => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, 'public/assets', f))).digest('hex').slice(0, 8);
const CSS_V = ASSET_V('site.css'), JS_V = ASSET_V('site.js');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/site.json'), 'utf8'));
const hubs = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/hubs.json'), 'utf8'));
const BUILD_DATE = new Date().toISOString().slice(0, 10);

// ---------- helpers ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const abs = (p) => site.url + p;
// Amazon: links and buttons only render once site.amazonTag is set AND the product has a real ASIN.
const ASIN_RE = /^[A-Z0-9]{10}$/;
// One ASIN per product name: a ::pick with asin=TBD takes the ASIN given for the same product on any other page.
const ASIN_BY_NAME = (() => {
  const m = new Map();
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const fp = path.join(d, f.name); if (f.isDirectory()) walk(fp); else if (f.name.endsWith('.md')) for (const [, n, a] of fs.readFileSync(fp, 'utf8').matchAll(/^::pick\s+name=([^;]+);.*?asin=([A-Z0-9]{10})\b/gm)) if (!m.has(n.trim())) m.set(n.trim(), a); } };
  walk(path.join(ROOT, 'content'));
  return m;
})();
const amazonUrl = (asin) => (site.amazonTag && ASIN_RE.test(asin || '') ? `https://www.amazon.com/dp/${asin}?tag=${encodeURIComponent(site.amazonTag)}` : '');
const fmtDate = (d) => {
  if (!d) return '';
  const [y, m, day] = d.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[m - 1]} ${day}, ${y}`;
};

function parseFile(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`No frontmatter in ${file}`);
  const fm = {};
  for (const line of m[1].split('\n')) {
    const mm = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!mm) continue;
    let v = mm[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    fm[mm[1]] = v;
  }
  return { fm, body: m[2].trim() };
}

// ---------- bird cards (state pages) ----------
// "::bird slug ¦ /birds/url/ ¦ Name ¦ food, food ¦ note". Thumbnails live at public/images/birds/thumbs/<slug>.webp
// (320x180, made by states-source/thumbs.py); a bird with no thumbnail gets a drawn placeholder.
const BIRD_PLACEHOLDER = '<svg viewBox="0 0 64 36" aria-hidden="true"><path d="M20 24c2-7 8-11 15-11 4 0 6 2 8 4l6-1-4 4c0 6-5 10-12 10h-9l-6 3 2-5c-2 0-3-2 0-4z" fill="currentColor"/><circle cx="41" cy="17" r="1.3" fill="#fff"/></svg>';
function birdCard([slug, url, name, foods, note]) {
  const thumb = slug ? `/images/birds/thumbs/${slug}.webp` : '';
  const hasThumb = thumb && fs.existsSync(path.join(ROOT, 'public', thumb));
  const img = hasThumb ? `<img src="${thumb}" width="320" height="180" alt="" loading="lazy">` : `<span class="bird-ph">${BIRD_PLACEHOLDER}</span>`;
  const title = url ? `<a href="${url}">${esc(name)}</a>` : esc(name);
  const chips = (foods || '').split(/,\s*(?![^\[]*\])/).map((f) => f.trim()).filter(Boolean).map((f) => `<span class="fchip">${inline(f)}</span>`).join('');
  return `<li class="bird-card">${img}<div class="bird-body"><strong class="bird-name">${title}</strong>${chips ? `<span class="fchips">${chips}</span>` : ''}${note ? `<span class="bird-note">${inline(note)}</span>` : ''}</div></li>`;
}

// ---------- tiny markdown ----------
function inline(s) {
  let t = esc(s);
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  t = t.replace(/\[([^\]]+)\]\(amazon:([^)\s]*)\)/g, (_, txt, asin) => {
    const u = amazonUrl(asin);
    return u ? `<a href="${u}" rel="sponsored nofollow noopener" target="_blank">${txt}</a>` : txt;
  });
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, url) => {
    const ext = /^https?:\/\//.test(url) && !url.startsWith(site.url);
    return `<a href="${url}"${ext ? ' rel="noopener" target="_blank"' : ''}>${txt}</a>`;
  });
  return t;
}

function markdown(src) {
  const lines = src.split('\n');
  const out = [];
  const headings = [];
  let para = [];
  const boxes = [];
  const inBox = (c) => boxes.some((b) => b.split(/\s+/).includes(c));
  const flush = () => {
    if (!para.length) return;
    const text = para.join(' ');
    const cls = inBox('tiles') && text.startsWith('**') ? 'tile' : inBox('cta') && /^\[[^\]]+\]\([^)\s]+\)$/.test(text) ? 'cta-btn' : '';
    out.push(`<p${cls ? ` class="${cls}"` : ''}>${inline(text)}</p>`); para = [];
  };
  // Consecutive "::name a ¦ b ¦ c" lines (bird cards, bars, seasons) are read as one group.
  const group = (i, name) => {
    const rows = [];
    while (i < lines.length && lines[i].startsWith('::' + name + ' ')) { rows.push(lines[i].slice(name.length + 3).split('¦').map((x) => x.trim())); i++; }
    return rows;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) { flush(); continue; }
    const bx = line.match(/^::box\s+([a-z0-9 -]+)\s*$/);
    if (bx) { flush(); boxes.push(bx[1]); out.push(`<div class="${bx[1]}">`); continue; }
    if (/^::endbox\s*$/.test(line)) { flush(); boxes.pop(); out.push('</div>'); continue; }
    if (line.startsWith('::bird ')) {
      flush();
      const rows = group(i, 'bird'); i += rows.length - 1;
      out.push(`<ul class="birdgrid">${rows.map(birdCard).join('')}</ul>`);
      continue;
    }
    if (line.startsWith('::bar ')) {
      flush();
      const rows = group(i, 'bar'); i += rows.length - 1;
      const max = Math.max(...rows.map((r) => +r[1] || 0), 1);
      out.push(`<div class="bars">${rows.map(([label, v, of, sub]) => `<div class="bar-row"><span class="bar-label">${inline(label)}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.round((+v / max) * 100)}%"></span></span><span class="bar-val">${esc(v)}${of ? ` of ${esc(of)}` : ''}${sub ? ` ${esc(sub)}` : ''}</span></div>`).join('')}</div>`);
      continue;
    }
    if (line.startsWith('::season ')) {
      flush();
      const rows = group(i, 'season'); i += rows.length - 1;
      out.push(`<ol class="seasons">${rows.map(([when, expect, todo], k) => `<li class="season s${k + 1}"><strong class="season-when">${inline(when)}</strong><span class="season-label">Expect</span><p>${inline(expect)}</p><span class="season-label">Do</span><p>${inline(todo)}</p></li>`).join('')}</ol>`);
      continue;
    }
    // "::month January ¦ note ¦ arriving ¦ leaving": 12-month list on state pages (states-source/local.py)
    if (line.startsWith('::month ')) {
      flush();
      const rows = group(i, 'month'); i += rows.length - 1;
      out.push(`<ol class="yearlist">${rows.map(([m, note, arr, dep], k) => `<li class="ym" data-ym="${k + 1}"><strong class="ym-name">${esc(m)}</strong><div class="ym-body"><p>${inline(note)}</p>${arr ? `<p class="ym-move"><b class="in">Arriving</b> ${inline(arr)}</p>` : ''}${dep ? `<p class="ym-move"><b class="out">Leaving</b> ${inline(dep)}</p>` : ''}</div></li>`).join('')}</ol>`);
      continue;
    }
    // "::city Name ¦ note ¦ hummingbird dates ¦ more likely here ¦ unlikely here"
    if (line.startsWith('::city ')) {
      flush();
      const rows = group(i, 'city'); i += rows.length - 1;
      out.push(`<ul class="citygrid">${rows.map(([c, note, hum, more, rare]) => `<li class="city"><strong class="city-name">${esc(c)}</strong><p>${inline(note)}</p><dl>${more ? `<div><dt>More likely here</dt><dd>${inline(more)}</dd></div>` : ''}${rare ? `<div><dt>Unlikely here</dt><dd>${inline(rare)}</dd></div>` : ''}${hum ? `<div><dt>Hummingbirds</dt><dd>${inline(hum)}</dd></div>` : ''}</dl></li>`).join('')}</ul>`);
      continue;
    }
    // "::map /images/states/maps/ohio.svg ¦ alt text" (made by states-source/visuals.py)
    const mp = line.match(/^::map\s+(\S+)\s*¦\s*(.*)$/);
    if (mp) {
      flush();
      const dim = fs.existsSync(path.join(ROOT, 'public', mp[1])) ? (fs.readFileSync(path.join(ROOT, 'public', mp[1]), 'utf8').match(/width="(\d+)" height="(\d+)"/) || []) : [];
      out.push(`<figure class="statemap"><img src="${esc(mp[1])}" alt="${esc(mp[2])}"${dim[1] ? ` width="${dim[1]}" height="${dim[2]}"` : ''} loading="lazy"></figure>`);
      continue;
    }
    // "::months 3-8 ¦ 4-6": nesting season strip, first-last month ¦ busiest months
    const mo = line.match(/^::months\s+(\d+)-(\d+)\s*¦\s*(\d+)-(\d+)\s*$/);
    if (mo) {
      flush();
      const [a, z, p, q] = mo.slice(1).map(Number);
      const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      out.push(`<div class="months" role="img" aria-label="Nesting season: ${M[a - 1]} to ${M[z - 1]}, busiest ${M[p - 1]} to ${M[q - 1]}">${M.map((m, i) => `<span class="${i + 1 >= p && i + 1 <= q ? 'peak' : i + 1 >= a && i + 1 <= z ? 'on' : ''}">${m.slice(0, 3)}</span>`).join('')}</div><p class="months-key"><span class="on"></span>Nesting <span class="peak"></span>Busiest months</p>`);
      continue;
    }
    const pk = line.match(/^::pick\s+(.*)$/);
    if (pk) {
      flush();
      const o = {};
      for (const part of pk[1].split(/;(?=\s*[a-z]+=)/)) { // a ';' inside a value (no key= after it) stays in the text
        const k = part.indexOf('=');
        if (k > 0) o[part.slice(0, k).trim()] = part.slice(k + 1).trim();
      }
      if (!ASIN_RE.test(o.asin || '') && ASIN_BY_NAME.has(o.name || '')) o.asin = ASIN_BY_NAME.get(o.name);
      const u = amazonUrl(o.asin);
      out.push(`<div class="pick"${ASIN_RE.test(o.asin || '') ? '' : ' data-asin-missing="1"'}>${o.badge ? `<span class="pick-badge">${esc(o.badge)}</span>` : ''}<div class="pick-main"><strong class="pick-name">${esc(o.name || '')}</strong>${o.for ? `<span class="pick-for">${inline(o.for)}</span>` : ''}</div>${u ? `<a class="btn btn-orange pick-btn" href="${u}" rel="sponsored nofollow noopener" target="_blank">Check price on Amazon</a>` : ''}</div>`);
      continue;
    }
    const em = line.match(/^::embed\s+([a-z0-9-]+)\s*$/);
    if (em) {
      flush();
      const f = path.join(ROOT, 'src/embeds', em[1] + '.html');
      out.push(fs.existsSync(f) ? (em[1] === 'seed-finder' ? prerenderSeedFinder(fs.readFileSync(f, 'utf8')) : fs.readFileSync(f, 'utf8')) : `<!-- missing embed ${em[1]} -->`);
      continue;
    }
    const dg = line.match(/^::diagram\s+(.*)$/);
    if (dg) {
      flush();
      const o = {};
      for (const part of dg[1].split(/;(?=\s*[a-z]+=)/)) { // a ';' inside a value (no key= after it) stays in the text
        const k = part.indexOf('=');
        if (k > 0) o[part.slice(0, k).trim()] = part.slice(k + 1).trim();
      }
      const src = o.src || '';
      const pin = `https://www.pinterest.com/pin/create/button/?url=%%PAGEURL%%&media=%%ABS:${src}%%&description=${encodeURIComponent(o.alt || '')}`;
      out.push(`<figure class="diagram"><a href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="${esc(o.alt || '')}" width="1200" height="1500" loading="lazy"></a><figcaption><span>${inline(o.caption || '')}</span><span class="diagram-share"><a href="${esc(src)}" download>Download</a><a href="${pin}" target="_blank" rel="noopener">Save to Pinterest</a></span></figcaption></figure>`);
      continue;
    }
    const h = line.match(/^(#{2,4})\s+(.*)$/);
    if (h) {
      flush();
      const level = h[1].length;
      const text = h[2].trim();
      const id = slugify(text);
      if (level === 2) headings.push({ id, text });
      out.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      flush();
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, '')); i++; }
      i--;
      out.push(`<ul${inBox('tiles') ? ' class="tile-list"' : ''}>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>`);
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      flush();
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, '')); i++; }
      i--;
      out.push(`<ol>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</ol>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      flush();
      const q = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, '')); i++; }
      i--;
      out.push(`<blockquote><p>${inline(q.join(' '))}</p></blockquote>`);
      continue;
    }
    if (line.trim().startsWith('|') && lines[i + 1] && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      flush();
      const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(cells(lines[i])); i++; }
      i--;
      out.push(`<div class="table-wrap"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    para.push(line.trim());
  }
  flush();
  return { html: out.join('\n'), headings };
}

// FAQ = the "## Questions" section: each "### question" followed by its answer paragraphs.
function extractFaqs(body) {
  const m = body.match(/^## (Questions|FAQ)[^\n]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m);
  if (!m) return [];
  const faqs = [];
  const parts = m[2].split(/^### /m).slice(1);
  for (const p of parts) {
    const [q, ...rest] = p.split('\n');
    const a = rest.join(' ').replace(/\s+/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*?/g, '').trim();
    if (q.trim() && a) faqs.push({ q: q.trim(), a });
  }
  return faqs;
}

// ---------- images ----------
// Drop a file at public/images/<hub>/<slug>.(webp|jpg|png) and the page picks it up.
const IMG_EXT = ['webp', 'jpg', 'jpeg', 'png'];
function findImage(base) {
  for (const e of IMG_EXT) {
    if (fs.existsSync(path.join(ROOT, 'public/images', `${base}.${e}`))) return `/images/${base}.${e}`;
  }
  return '';
}

// Read pixel size from the image header so <img> gets width/height (stops layout shift).
const _dims = new Map();
function imgAttrs(url) {
  if (!url) return '';
  if (_dims.has(url)) return _dims.get(url);
  let out = '';
  try {
    const b = fs.readFileSync(path.join(ROOT, 'public', url));
    let w = 0, h = 0;
    if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
      const t = b.toString('ascii', 12, 16);
      if (t === 'VP8 ') { w = b.readUInt16LE(26) & 0x3fff; h = b.readUInt16LE(28) & 0x3fff; }
      else if (t === 'VP8L') { const v = b.readUInt32LE(21); w = (v & 0x3fff) + 1; h = ((v >> 14) & 0x3fff) + 1; }
      else if (t === 'VP8X') { w = 1 + b.readUIntLE(24, 3); h = 1 + b.readUIntLE(27, 3); }
    } else if (b.readUInt32BE(0) === 0x89504e47) { w = b.readUInt32BE(16); h = b.readUInt32BE(20); }
    else if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1], len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); break; }
        i += 2 + len;
      }
    }
    if (w && h) out = ` width="${w}" height="${h}"`;
  } catch (e) { out = ''; }
  _dims.set(url, out);
  return out;
}

// ---------- load content ----------
const pages = [];
for (const hub of hubs) {
  const dir = path.join(ROOT, 'content', hub.slug);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    const { fm, body } = parseFile(path.join(dir, f));
    if (fm.draft === 'true') continue;
    const slug = f.replace(/\.md$/, '');
    const folder = fm.folder || hub.slug; // e.g. provinces live in the states hub
    pages.push({ hub, slug, url: `/${folder}/${slug}/`, fm, body, faqs: extractFaqs(body), image: findImage(`${hub.slug}/${slug}`) });
  }
}
// Newsletter switch: set "newsletterEnabled": true in src/data/site.json to bring back every signup box,
// the header button, the footer link and the /newsletter/ page.
const NL_ON = site.newsletterEnabled !== false;
const statics = [];
const sdir = path.join(ROOT, 'content/pages');
if (fs.existsSync(sdir)) {
  for (const f of fs.readdirSync(sdir).filter((x) => x.endsWith('.md'))) {
    const { fm, body } = parseFile(path.join(sdir, f));
    if (!NL_ON && f === 'newsletter.md') continue;
    statics.push({ slug: f.replace(/\.md$/, ''), url: `/${f.replace(/\.md$/, '')}/`, fm, body });
  }
}
const byUrl = new Map(pages.map((p) => [p.url, p]));
const builtHubs = hubs.filter((h) => pages.some((p) => p.hub.slug === h.slug));
const NAV_ORDER = ['birds', 'foods', 'feeders', 'nest-boxes', 'hummingbirds', 'problems', 'seasons', 'best', 'lab', 'states', 'diy', 'products', 'vs', 'tools', 'gifts'];
const navHubs = NAV_ORDER.map((s) => builtHubs.find((h) => h.slug === s)).filter(Boolean);

// ---------- layout ----------
const LOGO = `<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="1" y="1" width="32" height="32" rx="9" fill="#1D4F91"/><path d="M10 13h14M12 13v11h10V13M17 8v5M14 19h6" stroke="#E8833A" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

const DEFAULT_OG = findImage('home/hero'); // site-wide share image when a page has none
const TRUST_BOX = `<aside class="labnote trust"><strong>Why trust this list</strong><p>We don't test products hands-on, and we never say we did. Each pick is checked against the specifications bird experts recommend (Cornell Lab, Audubon, Project FeederWatch and bird societies), the maker's listed specs and patterns in owner complaints. Commissions don't change the order, and there are no made-up ratings. <a href="/how-we-choose/">How we choose</a>.</p></aside>`;

function layout({ title, description, url, body, schema = [], current = '', ogType = 'website', image = '' }) {
  const fullTitle = url === '/' ? title : `${title} | ${site.name}`;
  const nav = navHubs.map((h) => `<a href="/${h.slug}/"${current === h.slug ? ' aria-current="page"' : ''}>${esc(h.nav)}</a>`).join('');
  const ld = schema.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n');
  return `<!doctype html>
<html lang="${site.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${abs(url)}">
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${abs(url)}">
<meta property="og:site_name" content="${esc(site.name)}">
${(image || DEFAULT_OG) ? `<meta property="og:image" content="${abs(image || DEFAULT_OG)}">\n<meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=${CSS_V}">
<script>document.documentElement.classList.add('js')</script>
${ld}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="logo" href="/">${LOGO}<span>BirdFeeders<b>Lab</b></span></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-menu"><span class="menu-icon" aria-hidden="true"></span><span class="menu-label">Menu</span></button>
    <div class="site-menu" id="site-menu">
      <nav class="main-nav" aria-label="Main">${nav}</nav>
      <div class="header-actions">
        <a class="btn btn-ghost btn-finder" href="/seed-finder/">Seed Finder</a>
        <a class="btn btn-ghost" href="/start/">Start Here</a>
${NL_ON ? `        <a class="btn btn-blue" href="/newsletter/">Get ${esc(site.newsletterName)}</a>\n` : ''}      </div>
    </div>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap footer-inner">
    <div>
      <a class="logo logo-small" href="/">${LOGO}<span>BirdFeeders<b>Lab</b></span></a>
      <p>${esc(site.tagline)} Researched, sourced, straight answers.</p>
    </div>
    <nav aria-label="Footer"><a href="/seed-finder/">Seed Finder</a><a href="/start/">Start Here</a><a href="/start/bird-feeding-glossary/">Glossary</a><a href="/about/">About</a><a href="/how-we-choose/">How We Choose</a>${NL_ON ? '<a href="/newsletter/">Newsletter</a>' : ''}<a href="/disclosure/">Disclosure</a><a href="/privacy/">Privacy</a><a href="/contact/">Contact</a></nav>
    <p class="fine">${esc(site.amazonDisclosure)} &copy; ${BUILD_DATE.slice(0, 4)} ${esc(site.name)}.</p>
  </div>
</footer>
<script src="/assets/site.js?v=${JS_V}" defer></script>
<!-- Default Statcounter code for Bird Feeders Lab http://birdfeederslab.com -->
<script type="text/javascript">
var sc_project=13375920;
var sc_invisible=1;
var sc_security="5162fb7b";
</script>
<script type="text/javascript" src="https://www.statcounter.com/counter/counter.js" async></script>
<noscript><div class="statcounter"><a title="Web Analytics" href="https://statcounter.com/" target="_blank"><img class="statcounter" src="https://c.statcounter.com/13375920/0/5162fb7b/1/" alt="Web Analytics" referrerPolicy="no-referrer-when-downgrade"></a></div></noscript>
<!-- End of Statcounter Code -->
</body>
</html>`;
}

const crumbs = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.url) })),
});
const faqSchema = (faqs) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
const crumbHtml = (items) => `<nav class="crumbs" aria-label="Breadcrumb">${items.map((it, i) => i < items.length - 1 ? `<a href="${it.url}">${esc(it.name)}</a>` : `<span aria-current="page">${esc(it.name)}</span>`).join(' <span aria-hidden="true">›</span> ')}</nav>`;

function newsletterBox(compact = false) {
  if (!NL_ON) return '';
  const form = site.newsletterFormAction
    ? `<form class="nl-form" action="${esc(site.newsletterFormAction)}" method="post" data-nl-form><p class="hp" hidden><label>Leave this empty <input name="company" tabindex="-1" autocomplete="off"></label></p><label><span>Email address</span><input type="email" name="email" autocomplete="email" required placeholder="you@example.com"></label><button class="btn btn-orange" type="submit">Send me Mondays</button><p class="nl-status" role="status" aria-live="polite" data-nl-status></p></form>`
    : `<a class="btn btn-orange" href="/newsletter/">Get the free Seed Cheat Sheet</a>`;
  return `<aside class="nl${compact ? ' nl-compact' : ''}" aria-label="Newsletter"><div><h2>${esc(site.newsletterName)}</h2><p>Every Monday: what's arriving at feeders in your region, one Lab result and one DIY. Join and get the free Seed Cheat Sheet.</p></div>${form}</aside>`;
}

const pageTitle = (p) => p.fm.h1 || p.fm.title;
const card = (p) => `<a class="card${p.image ? ' has-img' : ''}" href="${p.url}" data-cluster="${esc(p.fm.cluster || '')}" data-search="${esc((pageTitle(p) + ' ' + (p.fm.description || '')).toLowerCase())}">${p.image ? `<img src="${p.image}"${imgAttrs(p.image)} alt="" loading="lazy">` : ''}<strong>${esc(p.fm.card || pageTitle(p))}</strong><span>${esc(p.fm.description || '')}</span></a>`;

// ---------- article ----------
function renderArticle(p) {
  const { fm } = p;
  const { html: rawHtml, headings } = markdown(p.body);
  const html = rawHtml.replace(/%%PAGEURL%%/g, encodeURIComponent(abs(p.url))).replace(/%%ABS:([^%]+)%%/g, (m, u) => encodeURIComponent(abs(u)));
  const diagramImg = (p.body.match(/^::diagram\s+.*?src=([^;\s]+)/m) || [])[1] || '';
  const yearH = headings.find((h) => /^A year at /.test(h.text));
  const nowBox = p.hub.slug === 'states' ? nowHtml(p.body, { name: fm.place || fm.card || pageTitle(p), inline, esc, anchor: yearH && yearH.id, buildMonth: +BUILD_DATE.slice(5, 7) }) : '';
  const facts = (fm.facts || '').split('|').map((x) => x.split('=').map((s) => s.trim())).filter((x) => x.length === 2 && x[0]);
  const related = (fm.related || '').split(',').map((s) => s.trim()).filter(Boolean).map((u) => byUrl.get(u)).filter(Boolean);
  const siblings = pages.filter((q) => q !== p && q.hub === p.hub && q.fm.cluster === fm.cluster && !related.includes(q)).slice(0, 3);
  const others = pages.filter((q) => q !== p && q.hub === p.hub && !related.includes(q) && !siblings.includes(q)).slice(0, Math.max(0, 4 - siblings.length - related.length));
  const rel = [...related, ...siblings, ...others].slice(0, 6);
  const sources = (fm.sources || '').split(';').map((s) => s.split('|').map((x) => x.trim())).filter((x) => x[0]);
  const items = [{ name: 'Home', url: '/' }, { name: p.hub.name, url: `/${p.hub.slug}/` }, { name: fm.card || pageTitle(p), url: p.url }];
  const schema = [
    crumbs(items),
    {
      '@context': 'https://schema.org', '@type': 'Article', headline: pageTitle(p), description: fm.description,
      datePublished: fm.published || fm.updated, dateModified: fm.updated, mainEntityOfPage: abs(p.url),
      author: { '@type': 'Person', name: site.author, url: abs('/about/') },
      publisher: { '@type': 'Organization', name: site.name, url: site.url },
    },
  ];
  if (p.faqs.length) schema.push(faqSchema(p.faqs));
  const pn = p.hub.path ? pathNav(p) : monthOf(p) ? monthNav(p) : { top: '', bottom: '' };
  const body = `
<div class="wrap article-head">
  ${crumbHtml(items)}
  ${pn.top}
  <h1>${esc(pageTitle(p))}</h1>
  <p class="byline">By <a href="/about/">${esc(site.author)}</a> · Updated ${fmtDate(fm.updated)}${sources.length ? (/^::city |^::month /m.test(p.body) ? ' · Sources are listed below' : ' · Fact-checked against the sources listed below') : ''}</p>
  ${(fm.disclosure === 'yes' || /^::pick|\(amazon:/m.test(p.body)) ? `<p class="disclosure">Research-based picks, not hands-on tests: see <a href="/how-we-choose/">how we choose</a>. ${esc(site.amazonDisclosure)} <a href="/disclosure/">Disclosure</a>.</p>` : ''}
  ${fm.answer ? answerHtml(fm.answer, { inline, esc, region: p.hub.slug === 'states' }) : ''}
  ${p.image && fm.hero !== 'hide' ? `<figure class="hero-img"><img src="${p.image}"${imgAttrs(p.image)} alt="${esc(fm.imageAlt || 'Illustration: ' + pageTitle(p))}"><figcaption>Illustration</figcaption></figure>` : ''}
  ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
  ${nowBox}${nowBox ? NOW_SCRIPT : ''}
</div>
<div class="wrap article-grid">
  ${headings.length > 2 ? `<nav class="toc" aria-label="On this page"><strong>On this page</strong>${headings.map((h) => `<a href="#${h.id}">${esc(h.text)}</a>`).join('')}</nav>` : ''}
  <article class="prose">
    ${p.hub.slug === 'best' ? TRUST_BOX : ''}
    ${html}
    ${fm.labnote ? `<aside class="labnote"><strong>${esc(site.author)}\'s note</strong><p>${inline(fm.labnote)}</p></aside>` : ''}
    ${pn.bottom}
    ${newsletterBox(true)}
    ${rel.length ? `<section class="related" aria-label="Related guides"><h2>Keep reading</h2><div class="cards">${rel.map(card).join('')}</div></section>` : ''}
    ${sources.length ? `<p class="sources"><strong>Sources:</strong> ${sources.map(([n, u]) => u ? `<a href="${esc(u)}" rel="noopener" target="_blank">${esc(n)}</a>` : esc(n)).join(' · ')}</p>` : ''}
  </article>
</div>`;
  if (p.image || diagramImg) schema[1].image = abs(p.image || diagramImg);
  return layout({ title: fm.title, description: fm.description, url: p.url, body, schema, current: p.hub.slug, ogType: 'article', image: p.image || diagramImg });
}

// ---------- month guides (Seasons) ----------
// /seasons/feeding-birds-in-<month>/ pages get a 12-month strip; the hub (hubs.json "calendar": true) shows them as a calendar.
// `glance` in the frontmatter is the one-line summary on the calendar.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthOf = (p) => { const m = p.hub.slug === 'seasons' && p.slug.match(/^feeding-birds-in-([a-z]+)$/); return m ? MONTHS.findIndex((x) => x.toLowerCase() === m[1]) + 1 : 0; };
const monthPages = () => MONTHS.map((name) => ({ name, page: byUrl.get(`/seasons/feeding-birds-in-${name.toLowerCase()}/`) })).filter((x) => x.page);
const MONTH_SCRIPT = `<script>(function(){var m=new Date().getMonth()+1,a=document.querySelector('.cal [data-m="'+m+'"]');if(a){a.classList.add('is-now');a.querySelector('.cal-tag').hidden=false;}})();</script>`;
function monthNav(p) {
  const ms = monthPages(), i = ms.findIndex((x) => x.page === p), n = ms.length;
  if (i < 0) return { top: '', bottom: '' };
  const prev = ms[(i + n - 1) % n], next = ms[(i + 1) % n];
  const top = `<nav class="month-strip" aria-label="Month guides">${ms.map((x) => `<a href="${x.page.url}"${x.page === p ? ' aria-current="page"' : ''} aria-label="${x.name}">${x.name.slice(0, 3)}</a>`).join('')}</nav>`;
  const bottom = `<nav class="path-next" aria-label="Previous and next month"><div class="path-links"><a class="path-prev" href="${prev.page.url}"><span>Last month</span>${prev.name}</a><a class="path-fwd" href="${next.page.url}"><span>Next month</span>${next.name}</a></div></nav>`;
  return { top, bottom };
}
const calendarHtml = () => `<div class="hub-cal"><h2>What to do each month</h2><div class="cal">${monthPages().map((x) => `<a href="${x.page.url}" data-m="${monthOf(x.page)}"><span class="cal-tag" hidden>This month</span><strong>${x.name}</strong><span>${esc(x.page.fm.glance || '')}</span></a>`).join('')}</div></div>${MONTH_SCRIPT}`;

// ---------- Start Here path ----------
// hubs.json: "path" (numbered steps with their guides), "quick", "help", "words", "extras".
// Ticks are saved in the visitor's own browser (site.js, key bfl-start).
const startPath = (hub) => (hub.path || []).map((s, n) => ({ ...s, n: n + 1, items: s.items.map((it) => ({ ...it, page: byUrl.get(`/${hub.slug}/${it.slug}/`) })).filter((it) => it.page) }));
const readMin = (p) => Math.max(2, Math.round(p.body.replace(/^::.*$/gm, '').split(/\s+/).length / 220));
function pathNav(p) {
  const steps = startPath(p.hub), all = steps.flatMap((s) => s.items.map((it) => ({ s, it })));
  const i = all.findIndex((x) => x.it.page === p);
  if (i < 0) return { top: '', bottom: '' };
  const { s } = all[i], prev = all[i - 1], next = all[i + 1];
  const top = `<p class="path-strip"><a href="/${p.hub.slug}/#step-${s.id}"><strong>Step ${s.n} of ${steps.length}</strong> ${esc(s.name)}</a><span class="path-dots" aria-hidden="true">${steps.map((x) => `<i${x.n <= s.n ? ' class="on"' : ''}></i>`).join('')}</span></p>`;
  const name = (x) => esc(x.it.page.fm.card || pageTitle(x.it.page));
  const bottom = `<nav class="path-next" aria-label="Start Here steps"><button type="button" class="path-done" data-path-done="${esc(p.slug)}" aria-pressed="false" hidden>Mark this one done</button><div class="path-links">${prev ? `<a class="path-prev" href="${prev.it.page.url}"><span>Back</span>${name(prev)}</a>` : ''}${next ? `<a class="path-fwd" href="${next.it.page.url}"><span>${next.s === s ? 'Next' : `Next: step ${next.s.n}, ${esc(next.s.name)}`}</span>${name(next)}</a>` : `<a class="path-fwd" href="/${p.hub.slug}/"><span>You made it</span>See your finished steps</a>`}</div></nav>`;
  return { top, bottom };
}
function pathHub(hub) {
  const steps = startPath(hub), total = steps.reduce((n, s) => n + s.items.length, 0);
  const gloss = byUrl.get('/start/bird-feeding-glossary/');
  const words = (hub.words || []).map((w) => { const m = gloss && gloss.body.match(new RegExp(`^\\| \\*\\*${w}\\*\\* \\| (.*) \\|$`, 'm')); return m ? [w, m[1].replace(/\s*See \[[^\]]*\]\([^)]*\)\.?/, '')] : null; }).filter(Boolean);
  if (words.length !== (hub.words || []).length) throw new Error('Start Here: a word in hubs.json "words" is not in the glossary');
  const extras = (hub.extras || []).map((x) => byUrl.get(`/${hub.slug}/${x}/`)).filter(Boolean);
  const first = steps[0].items[0].page.url;
  return `<div class="wrap start-quick"><div><h2>The 60-second version</h2><ol>${(hub.quick || []).map(([t, u]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ol></div><a class="btn btn-orange btn-lg" href="${first}" data-path-go>Start step 1</a></div>
<section class="wrap start-path" data-path="${total}">
  <div class="start-progress" data-path-progress hidden><p><strong data-path-count>0 of ${total}</strong> guides done</p><span class="bar-track"><span class="bar-fill" data-path-bar style="width:0"></span></span><button type="button" data-path-reset>Start over</button></div>
  <nav class="start-jump" aria-label="Steps">${steps.map((s) => `<a href="#step-${s.id}"><b>${s.n}</b>${esc(s.name)}</a>`).join('')}</nav>
  <ol class="steps">${steps.map((s) => `<li class="step" id="step-${s.id}" data-path-step><div class="step-head"><span class="step-n" aria-hidden="true">${s.n}</span><div><h2><span class="sr">Step ${s.n}: </span>${esc(s.name)}</h2><p>${esc(s.goal)}</p></div><span class="step-ok" data-path-ok hidden>Done</span></div><ul>${s.items.map((it) => `<li><input type="checkbox" hidden data-path-check="${esc(it.slug)}" aria-label="Done: ${esc(it.page.fm.card || pageTitle(it.page))}"><a href="${it.page.url}">${it.only ? `<em>${esc(it.only)}</em>` : ''}<strong>${esc(it.page.fm.card || pageTitle(it.page))}</strong><span>${esc(it.why)} · <i>${readMin(it.page)} min read</i></span></a></li>`).join('')}</ul></li>`).join('')}</ol>
</section>
<section class="wrap start-help"><h2>Stuck? Find your situation</h2><div class="help-grid">${(hub.help || []).map(([t, u, d]) => `<a href="${u}"><strong>${esc(t)}</strong><span>${esc(d)}</span></a>`).join('')}</div></section>
<section class="wrap start-words"><h2>Words you'll run into</h2><dl>${words.map(([w, d]) => `<div><dt>${esc(w)}</dt><dd>${inline(d)}</dd></div>`).join('')}</dl><p><a href="/start/bird-feeding-glossary/">See all the words in plain English</a></p></section>
${extras.length ? `<section class="wrap"><h2 class="start-h2">Good to know</h2><div class="cards">${extras.map(card).join('')}</div></section>` : ''}`;
}

// ---------- hub ----------
function renderHub(hub) {
  const hp = pages.filter((p) => p.hub === hub);
  const inc = (c) => (c.include || []).map((u) => byUrl.get(u)).filter(Boolean);
  const clusters = hub.clusters.filter((c) => hp.some((p) => p.fm.cluster === c.id) || inc(c).length);
  const loose = hp.filter((p) => !hub.clusters.some((c) => c.id === p.fm.cluster));
  const url = `/${hub.slug}/`;
  const hubImg = findImage(`hubs/${hub.slug}`);
  const items = [{ name: 'Home', url: '/' }, { name: hub.name, url }];
  const schema = [crumbs(items), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: hub.title, description: hub.description, url: abs(url) }];
  if (hub.faqs?.length) schema.push(faqSchema(hub.faqs));
  const body = `
<section class="wrap hub-head">
  ${crumbHtml(items)}
  <h1>${esc(hub.h1)}</h1>
  <p class="lead">${esc(hub.intro)}</p>
  ${hubImg ? `<figure class="hub-img"><img src="${hubImg}"${imgAttrs(hubImg)} alt="${esc('Illustration: ' + hub.name)}"></figure>` : ''}
  ${hub.calendar ? calendarHtml() : ''}
  ${!hub.path && hub.help ? `<div class="start-help hub-help"><h2>${esc(hub.helpTitle || 'Find your situation')}</h2><div class="help-grid">${hub.help.map(([t, u, d]) => `<a href="${u}"><strong>${esc(t)}</strong><span>${esc(d)}</span></a>`).join('')}</div></div>` : ''}
  ${hub.path ? '</section>' + pathHub(hub) : `<div class="finder">
    <label class="search"><span class="sr">Search ${esc(hub.name)}</span><input type="search" placeholder="Search ${hp.length} ${esc(hub.name.toLowerCase())} guides" data-finder-input></label>
    ${clusters.length > 1 ? `<div class="chips" role="group" aria-label="Filter by topic"><button type="button" class="chip" aria-pressed="true" data-chip="">All</button>${clusters.map((c) => `<button type="button" class="chip" aria-pressed="false" data-chip="${c.id}">${esc(c.name)}</button>`).join('')}</div>` : ''}
  </div>
</section>
<section class="wrap hub-body" data-finder>
  ${clusters.map((c) => `<div class="cluster" data-cluster-group="${c.id}"><h2>${esc(c.name)}</h2><div class="cards">${[...hp.filter((p) => p.fm.cluster === c.id).sort((a, b) => monthOf(a) - monthOf(b)), ...inc(c)].map(card).join('')}</div></div>`).join('')}
  ${loose.length ? `<div class="cluster" data-cluster-group=""><h2>More guides</h2><div class="cards">${loose.map(card).join('')}</div></div>` : ''}
  <p class="empty" hidden data-finder-empty>No guides match that search yet.</p>
</section>`}
${hub.faqs?.length ? `<section class="wrap hub-faq"><h2>Questions</h2>${hub.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>` : ''}
<div class="wrap">${newsletterBox()}</div>`;
  return layout({ title: hub.title, description: hub.description, url, body, schema, current: hub.slug, image: hubImg });
}

// ---------- home ----------
function renderHome() {
  const latest = pages.filter((p) => p.hub.slug !== 'states' || p.fm.cluster === 'regions').sort((a, b) => (b.fm.updated || '').localeCompare(a.fm.updated || '')).slice(0, 6);
  const featured = ['/problems/keep-squirrels-off-bird-feeders/', '/start/how-to-start-feeding-birds/', '/seasons/winter-bird-feeding/'].map((u) => byUrl.get(u)).filter(Boolean);
  const homeImg = findImage('home/hero');
  const schema = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: site.url, description: site.description }];
  const body = `
<section class="hero">
  <div class="wrap hero-inner">
    <div class="hero-copy">
      <p class="eyebrow">Researched bird feeding advice</p>
      <h1>${esc(site.tagline)}</h1>
      <p class="lead">Feeder, seed and squirrel advice built from bird science and careful product research. We compare the field guides, the citizen-science data and the product specs so you get one straight answer.</p>
      <div class="hero-ctas"><a class="btn btn-orange btn-lg" href="/start/">New to feeding birds? Start here</a><a class="btn btn-outline btn-lg" href="/problems/keep-squirrels-off-bird-feeders/">Stop the squirrels</a></div>
    </div>
    <div class="hero-panel">
      <p class="panel-title">Put out this week</p>
      <ul class="panel-list">
        <li><b>Suet</b><span>Woodpeckers, nuthatches, chickadees</span></li>
        <li><b>Black oil sunflower</b><span>Cardinals, chickadees, finches, titmice</span></li>
        <li><b>White millet, low</b><span>Juncos and sparrows feed on the ground</span></li>
        <li><b>Open water</b><span>A heated birdbath matters most when it freezes</span></li>
      </ul>
      <a href="/seasons/winter-bird-feeding/">The full winter feeding guide</a>
    </div>
  </div>
</section>
<section class="wrap section">
  <div class="home-finder">
    <div>
      <p class="eyebrow" style="color:#FCD9BA">Free tool</p>
      <h2>Seed Finder</h2>
      <p>Pick the birds you want to see. Get the exact foods and feeders that bring them, in under a minute.</p>
      <a class="btn btn-orange btn-lg" href="/seed-finder/">Find my seed</a>
    </div>
    <div class="sf-presets">
      <a href="/seed-finder/?birds=cardinal">Cardinals</a>
      <a href="/seed-finder/?birds=goldfinch,siskin">Goldfinches</a>
      <a href="/seed-finder/?birds=downy,redbellied">Woodpeckers</a>
      <a href="/seed-finder/?birds=bluebird,wren">Bluebirds</a>
      <a href="/seed-finder/?birds=rthu">Hummingbirds</a>
      <a href="/seed-finder/?birds=dove,junco,songsparrow,wtsp">Ground birds</a>
    </div>
  </div>
</section>
<section class="wrap section">
  <h2 class="section-title">Start with your question</h2>
  <div class="hub-grid">
    ${builtHubs.map((h) => `<a class="hub-card" href="/${h.slug}/">${findImage(`hubs/${h.slug}`) ? `<img src="${findImage(`hubs/${h.slug}`)}"${imgAttrs(findImage(`hubs/${h.slug}`))} alt="" loading="lazy">` : ''}<strong>${esc(h.name)}</strong><span>${esc(h.intro)}</span></a>`).join('')}
  </div>
</section>
${featured.length ? `<section class="wrap section"><h2 class="section-title">Most useful right now</h2><div class="cards cards-3">${featured.map(card).join('')}</div></section>` : ''}
<section class="wrap section split">
  <div>
    <h2 class="section-title">Which seed brings which bird</h2>
    <p class="muted">The short version. For your own birds, try the <a href="/seed-finder/">Seed Finder</a>.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Food</th><th>Brings in</th><th>Feeder</th></tr></thead>
      <tbody>
        <tr><td><a href="/foods/black-oil-sunflower/">Black oil sunflower</a></td><td>Cardinals, chickadees, titmice, nuthatches, finches</td><td>Tube, hopper</td></tr>
        <tr><td><a href="/foods/safflower/">Safflower</a></td><td>Cardinals, chickadees, titmice, doves</td><td>Hopper, platform</td></tr>
        <tr><td><a href="/foods/nyjer/">Nyjer</a></td><td>Goldfinches, siskins, redpolls</td><td>Finch tube, sock</td></tr>
        <tr><td><a href="/foods/suet/">Suet</a></td><td>Woodpeckers, nuthatches, chickadees, wrens</td><td>Suet cage</td></tr>
        <tr><td><a href="/foods/white-proso-millet/">White proso millet</a></td><td>Juncos, sparrows, doves</td><td>Platform, ground</td></tr>
      </tbody>
    </table></div>
  </div>
  <div>
    <h2 class="section-title">Newest guides</h2>
    <div class="cards">${latest.map(card).join('')}</div>
  </div>
</section>
<div class="wrap">${newsletterBox()}</div>`;
  return layout({ title: `${site.name}: ${site.tagline}`, description: site.description, url: '/', body: homeImg ? body.replace('<div class="hero-panel">', `<div class="hero-panel has-img"><img class="panel-img" src="${homeImg}"${imgAttrs(homeImg)} alt="Illustration: backyard birds at a feeder in winter">`) : body, schema, image: homeImg });
}

function renderStatic(s) {
  const { html } = markdown(s.body);
  const items = [{ name: 'Home', url: '/' }, { name: s.fm.h1 || s.fm.title, url: s.url }];
  if (s.fm.layout === 'tool') {
    const faqs = extractFaqs(s.body);
    const schema = [crumbs(items), { '@context': 'https://schema.org', '@type': 'WebApplication', name: s.fm.h1 || s.fm.title, url: abs(s.url), description: s.fm.description, applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: site.name, url: site.url } }];
    if (faqs.length) schema.push(faqSchema(faqs));
    const tbody = `<div class="wrap article-head tool-head">${crumbHtml(items)}<h1>${esc(s.fm.h1 || s.fm.title)}</h1>${s.fm.lead ? `<p class="lead">${inline(s.fm.lead)}</p>` : ''}</div><div class="wrap tool-page">${html}</div><div class="wrap">${newsletterBox()}</div>`;
    return layout({ title: s.fm.title, description: s.fm.description, url: s.url, body: tbody, schema, image: s.fm.image || '' });
  }
  const body = `<div class="wrap article-head">${crumbHtml(items)}<h1>${esc(s.fm.h1 || s.fm.title)}</h1></div><div class="wrap narrow"><article class="prose">${html}${s.slug === 'newsletter' ? `<div id="signup">${newsletterBox()}</div>` : ''}</article></div>`;
  return layout({ title: s.fm.title, description: s.fm.description, url: s.url, body, schema: [crumbs(items)] });
}

// ---------- write ----------
function write(url, html) {
  const file = url === '/' ? path.join(DIST, 'index.html') : path.join(DIST, url, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}
function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
copyDir(path.join(ROOT, 'public'), DIST);

write('/', renderHome());
for (const h of builtHubs) write(`/${h.slug}/`, renderHub(h));
for (const p of pages) write(p.url, renderArticle(p));
for (const s of statics) write(s.url, renderStatic(s));
fs.writeFileSync(path.join(DIST, '404.html'), layout({
  title: 'Page not found', description: 'That page flew off.', url: '/404.html',
  body: `<div class="wrap narrow article-head"><h1>That page flew off</h1><p class="lead">Try <a href="/start/">Start Here</a> or one of the guides below.</p></div><div class="wrap"><div class="hub-grid">${builtHubs.map((h) => `<a class="hub-card" href="/${h.slug}/"><strong>${esc(h.name)}</strong></a>`).join('')}</div></div>`,
}).replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"'));

const urls = ['/', ...builtHubs.map((h) => `/${h.slug}/`), ...pages.map((p) => p.url), ...statics.map((s) => s.url)];
const lastmod = (u) => byUrl.get(u)?.fm.updated || BUILD_DATE;
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${abs(u)}</loc><lastmod>${lastmod(u)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);

console.log(`Built ${urls.length} pages: ${pages.length} articles, ${builtHubs.length} hubs, ${statics.length} static pages + home.`);
