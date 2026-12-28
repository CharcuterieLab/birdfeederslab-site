// Short-answer box and "Right now" box helpers (Dec 20).
// answerHtml(): splits the frontmatter answer into a lead sentence + bullet points.
// On state/province pages the first sentence's bird list becomes chips.
// nowHtml(): picks the current season row(s) from the page's ::season lines.

const ABBR = /\b(?:St|Mt|Ft|Dr|Mr|Mrs|No|vs|e\.g|i\.e|U\.S|approx)\.$/;

export function sentences(text) {
  const parts = text.split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/);
  const out = [];
  for (const s of parts) {
    if (out.length && ABBR.test(out[out.length - 1])) out[out.length - 1] += ' ' + s;
    else out.push(s);
  }
  return out;
}

// split on commas that are not inside parentheses
function splitTop(s) {
  const out = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function andSplit(items) {
  // last item "house finches and mourning doves" -> two items; split at the first " and "
  // whose left side is 2+ words (so "mourning and Eurasian collared-doves" stays whole)
  const last = items[items.length - 1] || '';
  const parts = last.split(' and ');
  for (let k = 1; k < parts.length; k++) {
    const left = parts.slice(0, k).join(' and '), right = parts.slice(k).join(' and ');
    if (!left.includes('(') && left.trim().split(/\s+/).length >= 2) { items.splice(-1, 1, left, right); break; }
  }
  return items;
}

function mergeWhich(items) {
  const out = [];
  for (const it of items) { if (/^which /.test(it) && out.length) out[out.length - 1] += ', ' + it; else out.push(it); }
  return out;
}

function tidy(items) {
  const merged = [];
  for (let i = 0; i < items.length; i++) {
    let it = items[i].replace(/^(?:and|the)\s+/i, '');
    // "downy, hairy and red-bellied woodpeckers": a lone adjective joins the next item
    while (/^[a-z-]+$/.test(it) && i + 1 < items.length && !/s$/.test(it) && !/^and /.test(items[i + 1])) { it += ', ' + items[++i]; }
    merged.push(it);
  }
  return merged.filter(Boolean);
}

const EXTRA_END = / in (winter|some winters|the cold months)$/;
const LABELS = { winter: 'In winter', 'some winters': 'In some winters', 'the cold months': 'In the cold months' };

// "Ohio's most common feeder birds are A, B, ... plus juncos in winter."
// override = { items: [...], extra: '...', label: '...' } from frontmatter wins.
export function parseBirdSentence(s) {
  const m = s.match(/^(.*?most common (?:backyard |desert )?(?:feeder )?birds(?: in [^,]+?)?) (?:are|include)(?: the)? (.+)$/);
  if (!m) return null;
  const all = splitTop(m[2].replace(/\.$/, ''));
  let k = all.findIndex((x) => /^(?:plus|with) /.test(x));
  let main = k < 0 ? all : all.slice(0, k);
  let extra = k < 0 ? '' : all.slice(k).join(', ').replace(/^(?:plus|with) /, '');
  if (k < 0) {
    // "... mourning doves, plus juncos in winter" without a comma before "with/plus"
    const last = main[main.length - 1] || '';
    const w = last.match(/^(.*?) (?:with|plus) (.+)$/);
    if (w) { main = [...main.slice(0, -1), w[1]]; extra = w[2]; }
  }
  let label = 'Also';
  const e = extra.match(EXTRA_END);
  if (e) { extra = extra.replace(EXTRA_END, ''); label = LABELS[e[1]]; }
  else if (/in some winters|some winters/.test(extra)) label = 'In winter';
  const items = tidy(andSplit(mergeWhich(main)));
  if (items.length < 4) return null;
  return { lead: m[1], items, label, extra };
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function answerHtml(answer, { inline, esc, region }) {
  const ss = sentences(answer);
  let head = '';
  let rest = ss;
  if (region) {
    const b = parseBirdSentence(ss[0]);
    if (b) {
      head = `<p class="answer-lead">${inline(b.lead)}:</p><ul class="answer-birds">${b.items.map((x) => `<li>${inline(cap(x))}</li>`).join('')}</ul>`
        + (b.extra ? `<p class="answer-extra"><strong>${esc(b.label)}:</strong> ${inline(b.extra)}</p>` : '');
      rest = ss.slice(1);
    }
  }
  if (!head) { head = `<p class="answer-lead">${inline(ss[0])}</p>`; rest = ss.slice(1); }
  // "In Las Vegas: ..." -> bold the short lead-in before the colon
  const pt = (x) => { const m = x.match(/^([^:]{3,32}):\s(.+)$/); return m ? `<strong>${inline(m[1])}:</strong> ${inline(m[2])}` : inline(x); };
  const pts = rest.length > 1 ? `<ul class="answer-points">${rest.map((x) => `<li>${pt(x)}</li>`).join('')}</ul>`
    : rest.length ? `<p class="answer-point">${pt(rest[0])}</p>` : '';
  return `<div class="answer"><strong class="answer-label">Short answer</strong>${head}${pts}</div>`;
}

// ---------- Right now ----------
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const MONTH_NAMES = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function monthsOf(label) {
  if (/year[- ]round|all year/i.test(label)) return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const toks = [...label.toLowerCase().matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/g)].map((m) => MON[m[1]]);
  if (!toks.length) return [];
  if (toks.length === 1) return [toks[0]];
  const out = []; let m = toks[0];
  for (let k = 0; k < 12; k++) { out.push(m); if (m === toks[toks.length - 1]) break; m = m % 12 + 1; }
  return out;
}

export function nowHtml(body, { name, inline, esc, anchor, buildMonth }) {
  // state pages: one "::month" row per month; region pages: "::season" rows
  const mrows = body.split('\n').filter((l) => l.startsWith('::month ')).map((l) => l.slice(8).split('¦').map((x) => x.trim()));
  if (mrows.length === 12) {
    const items = mrows.map(([m, note, arr, dep], k) => `<div class="now-item" data-months="${k + 1}"${k + 1 === buildMonth ? '' : ' hidden'}><p>${inline(note)}</p>${arr ? `<p><strong>Arriving:</strong> ${inline(arr)}</p>` : ''}${dep ? `<p><strong>Leaving:</strong> ${inline(dep)}</p>` : ''}</div>`).join('');
    return `<aside class="now" data-now><p class="now-title">Right now in ${esc(name)} <span data-now-month>· ${MONTH_NAMES[buildMonth]}</span></p>${items}${anchor ? `<a class="now-more" href="#${anchor}">See all 12 months</a>` : ''}</aside>`;
  }
  const rows = body.split('\n').filter((l) => l.startsWith('::season ')).map((l) => l.slice(9).split('¦').map((x) => x.trim()));
  if (rows.length < 2) return '';
  const items = rows.map(([when, expect, todo]) => ({ when, expect, todo, months: monthsOf(when) })).filter((r) => r.months.length);
  if (!items.length) return '';
  // narrowest range first, so a specific date (e.g. a bear rule) leads
  const order = [...items].sort((a, b) => a.months.length - b.months.length);
  const pick = (mo) => order.filter((r) => r.months.includes(mo)).slice(0, 2);
  const shown = new Set(pick(buildMonth));
  const html = order.map((r) => `<div class="now-item" data-months="${r.months.join(',')}"${shown.has(r) ? '' : ' hidden'}><span class="now-when">${inline(r.when)}</span><p><strong>Expect:</strong> ${inline(r.expect)}</p><p><strong>Do:</strong> ${inline(r.todo)}</p></div>`).join('');
  return `<aside class="now" data-now${shown.size ? '' : ' hidden'}><p class="now-title">Right now in ${esc(name)} <span data-now-month>· ${MONTH_NAMES[buildMonth]}</span></p>${html}${anchor ? `<a class="now-more" href="#${anchor}">See the whole year</a>` : ''}</aside>`;
}

// Runs in the browser: show the rows for today's month (pages may be built weeks earlier).
export const NOW_SCRIPT = `<script>(function(){var a=document.querySelector('[data-now]');if(!a)return;var m=new Date().getMonth()+1,N=['','January','February','March','April','May','June','July','August','September','October','November','December'];var it=[].slice.call(a.querySelectorAll('.now-item')),n=0;it.forEach(function(e){var ok=n<2&&e.getAttribute('data-months').split(',').indexOf(String(m))>-1;e.hidden=!ok;if(ok)n++;});a.hidden=!n;var s=a.querySelector('[data-now-month]');if(s)s.textContent='· '+N[m];document.addEventListener('DOMContentLoaded',function(){var e=document.querySelector('[data-ym="'+m+'"]');if(e)e.classList.add('is-now');});})();</script>`;
