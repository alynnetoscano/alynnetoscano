import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import * as si from 'simple-icons';
import subsetFont from 'subset-font';

const root = new URL('../', import.meta.url);
const read = p => readFile(new URL(p, root)).catch(() => null);
const cfg = JSON.parse(await read('profile/config.json'));
const font = await read('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff');
const raw = await read('profile/data/github.json');
const sample = !raw;
const hash = s => createHash('sha1').update(s).digest('hex');
const rnd = s => parseInt(hash(s).slice(0, 8), 16) / 0xffffffff;
const data = raw ? JSON.parse(raw) : (() => {
  const days = Array.from({ length: 365 }, (_, i) => ({ date: new Date(Date.UTC(2025, 11, 23) + i * 864e5).toISOString().slice(0, 10), count: rnd('d' + i) > .55 || (i > 200 && i < 213) ? 1 + Math.floor(rnd('c' + i) * 8) : 0 }));
  const total = days.reduce((a, d) => a + d.count, 0);
  return { commits: 240, prs: 12, issues: 7, stars: 3, repos: 6, followers: 10, total, days, languages: { Python: 50, Java: 25, JavaScript: 15, HTML: 10 } };
})();

// Projetos: os 4 repositórios atualizados mais recentemente; o config.json só personaliza os textos.
const projects = data.projects?.length
  ? data.projects.map(r => { const mine = cfg.projects.find(p => p.url === r.url); return { ...r, description: r.description || 'Sem descrição ainda', language: r.language || 'Sem linguagem', ...mine }; })
  : cfg.projects.filter(p => !p.example);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sq = (x, y, s, fill, extra = '') => `<rect x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${s}" height="${s}" rx="${+(s * .22).toFixed(1)}" fill="${fill}"${extra}/>`;
// Ciclo de 12s. Sem animação (ou com menos movimento) o card aparece pronto.
const anim = (inner, delay, cls = 'a') => `<g class="${cls}" style="animation-delay:${delay.toFixed(2)}s">${inner}</g>`;
const txt = (x, y, s, size, fill, extra = '') => ({ x, y, s: String(s), size, fill, extra });
const t = (...a) => { const o = txt(...a); used.add(o.s); return `<text x="${o.x}" y="${o.y}" font-size="${o.size}" fill="${o.fill}" ${o.extra}>${esc(o.s)}</text>`; };
let used;

async function svg(w, h, c, body, isSample) {
  if (isSample) body += `<rect x="${w - 194}" y="10" width="182" height="24" rx="6" fill="${c.card}" stroke="${c.levels[3]}"/>` + t(w - 103, 27, 'Dados de exemplo', 14, c.text, 'text-anchor="middle"');
  const f = (await subsetFont(font, [...used].join('') || ' ', { targetFormat: 'woff2' })).toString('base64');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>@font-face{font-family:J;src:url(data:font/woff2;base64,${f}) format("woff2")}text{font-family:J,monospace}
.a{animation:a 12s ease-out infinite backwards}@keyframes a{0%{opacity:0}5%,88%{opacity:1}94%,100%{opacity:0}}
.n{opacity:.15;animation:n 12s infinite backwards}@keyframes n{0%{opacity:0}6%,18%{opacity:1}35%,88%{opacity:.15}95%,100%{opacity:0}}
.s{opacity:0;animation:s 12s infinite backwards}@keyframes s{0%,3%{opacity:0}5%{opacity:.6}10%,100%{opacity:0}}
.w{animation:w 2s ease-in-out infinite}@keyframes w{0%,50%,100%{transform:translateY(0)}20%{transform:translateY(-9px)}35%{transform:translateY(2px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="${c.card}" stroke="${c.border}" stroke-width="2"/>${body}</svg>`;
}

const slug = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const alias = { java: 'openjdk', html: 'html5', nodejs: 'nodedotjs', email: 'gmail' };
const BRAND = { python: '#3776AB', java: '#ED8B00', openjdk: '#ED8B00', javascript: '#F7DF1E', html: '#E34F26', html5: '#E34F26', css: '#663399', c: '#5C8DBC', nodejs: '#5FA04E', nodedotjs: '#5FA04E', mysql: '#4479A1', instagram: '#E4405F', linkedin: '#0A66C2', email: '#EA4335', gmail: '#EA4335' };
const brand = (name, fallback) => BRAND[slug(name)] ?? fallback;
function icon(name, x, y, size, fallback) {
  const color = brand(name, fallback);
  const k = alias[slug(name)] ?? slug(name);
  const i = si['si' + k[0].toUpperCase() + k.slice(1)];
  const line = k === 'linkedin' ? '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v6M8 7v.1M12 17v-6M12 13c1-3 5-3 5 0v4"/>'
    : /sql/.test(k) ? '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0"/>' : '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>';
  return `<g transform="translate(${x} ${y}) scale(${size / 24})">${i ? `<path d="${i.path}" fill="${color}"/>` : `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round">${line}</g>`}</g>`;
}

const GLYPHS = 'A0E11111F11111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010 G0E11101713110F H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F M111B1515111111 N11111915131111 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211 S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W1111111515150A X11110A040A1111 Y11110A04040404 Z1F01020408101F';
const glyph = Object.fromEntries(GLYPHS.split(' ').map(g => [g[0], g.slice(1).match(/../g).map(h => parseInt(h, 16))]));

// Foto: arquivo local, senão avatar do GitHub, senão silhueta de exemplo.
const N = 56;
const photo = await read(cfg.photo) ?? await read('profile/data/avatar');
async function pixels() {
  if (!photo) return null;
  let img = sharp(await sharp(photo).rotate().toBuffer());
  if (cfg.photoCrop) { const m = await img.metadata(), s = Math.round(cfg.photoCrop.size * Math.min(m.width, m.height)); img = img.extract({ left: Math.round(cfg.photoCrop.x * m.width), top: Math.round(cfg.photoCrop.y * m.height), width: s, height: s }); }
  const sq0 = await img.resize(224, 224, { fit: 'cover', position: sharp.strategy.attention }).flatten({ background: '#fff' }).removeAlpha().toColourspace('srgb').png().toBuffer();
  const rgb = await sharp(sq0).raw().toBuffer();
  const bg = new Uint8Array(224 * 224), queue = [];
  const plain = i => { const [r, g, b] = rgb.subarray(i * 3, i * 3 + 3); return Math.min(r, g, b) > 105 && Math.max(r, g, b) < 232 && Math.max(r, g, b) - Math.min(r, g, b) < 24; };
  const visit = i => { if (!bg[i] && plain(i)) { bg[i] = 1; queue.push(i); } };
  for (let k = 0; k < 224; k++) [k, k * 224, k * 224 + 223].forEach(visit);
  while (queue.length) { const i = queue.pop(), x = i % 224; if (x) visit(i - 1); if (x < 223) visit(i + 1); if (i >= 224) visit(i - 224); if (i < 224 * 223) visit(i + 224); }
  const even = await sharp(sq0).extractChannel('green').clahe({ width: 112, height: 112, maxSlope: 2 }).png().toBuffer();
  const grey = await sharp(even).normalise().resize(N, N).sharpen({ sigma: .8 }).toColourspace('b-w').raw().toBuffer();
  return Array.from(grey, (v, i) => { let n = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) n += bg[(Math.floor(i / N) * 4 + y) * 224 + (i % N) * 4 + x]; return n > 8 ? null : v; });
}
const px = await pixels();
const mix = (a, b, p) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p).toString(16).padStart(2, '0')).join('');

function header(c, dark) {
  const L = c.levels, tones = dark ? [mix(L[1], L[2], .45), L[2], mix(L[2], L[3], .5), L[3], L[4], mix(L[4], '#FFFFFF', .4), mix(L[4], '#FFFFFF', .75)] : [mix(L[1], '#FFFFFF', .5), L[1], L[2], mix(L[2], L[3], .5), L[3], L[4], mix(L[4], '#000000', .45)];
  const diag = Array.from({ length: 2 * N - 1 }, () => ''), step = 360 / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ex = (x + .5) / N - .5, ey = (y + .5) / N - .5;
    const v = px ? (px[y * N + x] === null ? null : px[y * N + x] / 255) : (Math.hypot(ex, ey + .12) < .2 || (ex / .38) ** 2 + ((ey - .5) / .33) ** 2 < 1 ? (dark ? .65 : .35) : null);
    const fill = v === null ? L[0] : tones[Math.min(6, Math.floor((dark ? v ** 1.15 : (1 - v) ** .8) * 7))];
    diag[x + y] += `<circle cx="${+(30 + (x + .5) * step).toFixed(1)}" cy="${+(30 + (y + .5) * step).toFixed(1)}" r="${+(step * (v === null ? .22 : .47)).toFixed(1)}" fill="${fill}"/>`;
  }
  let out = diag.map((d, i) => anim(d, i * .018)).join('');
  const lines = [cfg.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()];
  const cols = Math.max(68, ...lines.map(l => l.length * 6 + 3)), s = Math.floor(820 / cols), rows = Math.floor(300 / s), top = Math.floor((rows - lines.slice(0, 2).length * 9 + 2) / 2), ox = 430, oy = 30;
  const on = new Set();
  lines.slice(0, 2).forEach((l, r) => [...l].forEach((ch, i) => glyph[ch]?.forEach((bits, gy) => { for (let gx = 0; gx < 5; gx++) if (bits >> (4 - gx) & 1) on.add(`${2 + i * 6 + gx},${top + r * 9 + gy}`); })));
  const name = [], sheen = []; let noise = '';
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
    out += sq(ox + x * s, oy + y * s, s - 3, L[0]);
    if (on.has(`${x},${y}`)) { name[x] = (name[x] ?? '') + sq(ox + x * s, oy + y * s, s - 3, L[4]); sheen[x] = (sheen[x] ?? '') + sq(ox + x * s, oy + y * s, s - 3, '#FFFFFF'); }
    else if (rnd(`${x}.${y}`) > .72) noise += sq(ox + x * s, oy + y * s, s - 3, L[1]);
  }
  out += `<g class="n">${noise}</g>`;
  name.forEach((g, x) => out += anim(g, .9 + x * .035));
  sheen.forEach((g, x) => out += anim(g, 2.4 + x * .03, 's'));
  out += t(ox, 368, cfg.role, 24, c.text) + t(ox, 398, cfg.location, 18, c.muted);
  if (!px) out += t(210, 408, 'foto de exemplo', 13, c.muted, 'text-anchor="middle"');
  return [1280, 420, out];
}

function about(c) {
  let out = t(40, 52, '$ git log --graph', 22, c.muted);
  cfg.about.forEach((a, i) => {
    const y = 100 + i * 56, h = hash(a.message + a.date).slice(0, 7);
    if (i) out += anim([1, 2, 3].map(k => sq(49, y - 56 + k * 13, 8, c.levels[2])).join(''), .3 + i * .6 - .3);
    out += anim(sq(44, y - 14, 18, c.levels[i ? 2 : 3]) + t(86, y, h, 20, c.levels[3]) + t(196, y, (i ? '' : '(HEAD -> main) ') + a.message, 20, c.text) + t(1240, y, a.date, 18, c.muted, 'text-anchor="end"'), .3 + i * .6);
  });
  return [1280, 100 + cfg.about.length * 56, out];
}

function stack(c) {
  const list = cfg.stack.slice(0, 16);
  let out = t(40, 50, 'Stack', 26, c.text);
  list.forEach((n, i) => { const x = 40 + (i % 8) * 151, y = 76 + Math.floor(i / 8) * 150;
    out += anim(`<rect x="${x}" y="${y}" width="140" height="134" rx="14" fill="${c.levels[0]}"/>` + icon(n, x + 44, y + 22, 52, c.text) + t(x + 70, y + 110, n, 16, c.text, 'text-anchor="middle"'), .2 + i * .18); });
  return [1280, 96 + Math.ceil(list.length / 8) * 150, out];
}

function stats(c) {
  const items = [['commits', data.commits], ['PRs', data.prs], ['issues', data.issues], ['estrelas', data.stars], ['repos', data.repos]];
  const max = Math.log1p(Math.max(1, ...items.map(i => i[1])));
  let out = t(30, 46, 'Estatísticas', 24, c.text) + t(30, 70, `${data.followers} seguidores, commits do último ano`, 14, c.muted);
  items.forEach(([label, v], i) => { const n = v ? Math.max(1, Math.round(Math.log1p(v) / max * 9)) : 0, x = 48 + i * 116;
    for (let k = 0; k < n; k++) out += anim(sq(x + 20, 300 - k * 22, 20, c.levels[3]) + sq(x + 42, 300 - k * 22, 20, c.levels[3]), .2 + i * .2 + k * .1);
    out += anim(t(x + 41, 312 - Math.max(n, 1) * 22, v, 22, c.text, 'text-anchor="middle"'), .4 + i * .2 + n * .1) + t(x + 41, 345, label, 15, c.muted, 'text-anchor="middle"'); });
  return [630, 370, out];
}

const shade = (c, i) => [c.levels[3], c.levels[4], c.levels[2], c.levels[1], c.muted, c.levels[0]][i];
function languages(c) {
  const all = Object.entries(data.languages).sort((a, b) => b[1] - a[1]), sum = all.reduce((a, e) => a + e[1], 0);
  let out = t(30, 46, 'Linguagens', 24, c.text);
  if (!sum) return [630, 370, out + t(30, 100, 'Sem código público ainda', 18, c.muted)];
  const top = all.length > 5 ? [...all.slice(0, 4), ['Outras', all.slice(4).reduce((a, e) => a + e[1], 0)]] : all;
  const parts = top.map(([n, v]) => ({ n, p: v / sum * 100, q: Math.floor(v / sum * 100) }));
  const rest = 100 - parts.reduce((a, p) => a + p.q, 0);
  [...parts].sort((a, b) => (b.p % 1) - (a.p % 1)).slice(0, rest).forEach(p => p.q++);
  const cells = parts.flatMap((p, i) => Array(p.q).fill(i));
  cells.forEach((i, k) => out += anim(sq(30 + (k % 10) * 28, 70 + Math.floor(k / 10) * 28, 24, brand(parts[i].n, shade(c, i))), .2 + k * .025));
  parts.forEach((p, i) => out += anim(sq(340, 90 + i * 42, 20, brand(p.n, shade(c, i))) + t(372, 107 + i * 42, `${p.n} ${p.q}%`, 18, c.text), .4 + i * .3));
  return [630, 370, out];
}

const br = d => d.split('-').reverse().join('/');
function streak(c) {
  const d = data.days;
  let best = [0, 0], start = 0, run = 0;
  d.forEach((x, i) => { if (x.count) { if (!run) start = i; if (++run > best[1]) best = [start, run]; } else run = 0; });
  let end = d.length - 1; if (!d[end]?.count) end--;
  let cur = 0; while (end - cur >= 0 && d[end - cur].count) cur++;
  const range = (a, n) => n ? `${br(d[a].date)} a ${br(d[a + n - 1].date)}` : 'sem sequência';
  const first = new Date(d[0].date + 'T00:00Z').getUTCDay();
  const max = Math.max(1, ...d.map(x => x.count));
  let out = t(30, 46, 'Sequência no último ano', 24, c.text);
  d.forEach((x, i) => { const k = i + first, px = 30 + Math.floor(k / 7) * 16, py = 80 + (k % 7) * 16;
    const lvl = x.count ? Math.ceil(x.count / max * 4) : 0;
    if (i >= best[0] && i < best[0] + best[1]) out += sq(px, py, 13, c.levels[0]) + anim(sq(px, py, 13, c.levels[4]), .5 + (i - best[0]) * Math.min(.2, 3 / best[1]));
    else out += sq(px, py, 13, c.levels[Math.min(lvl, 2)]); });
  [['Contribuições', data.total, `${br(d[0].date)} a ${br(d.at(-1).date)}`], ['Sequência atual', `${cur} dias`, range(end - cur + 1, cur)], ['Maior sequência', `${best[1]} dias`, range(best[0], best[1])]]
    .forEach(([l, v, s], i) => { const y = 50 + i * 82; out += anim(t(920, y, l, 15, c.muted) + t(920, y + 34, v, 30, c.text) + t(920, y + 55, s, 13, c.muted), .5 + i * .4); });
  return [1280, 290, out];
}

const projectsHead = c => [1280, 90, t(40, 55, 'Projetos', 28, c.text) + Array.from({ length: 12 }, (_, i) => anim(sq(900 + i * 28, 34, 22, c.levels[i % 5]), i * .1)).join('')];
function project(p, c) {
  const words = p.description.split(' '), lines = [''];
  for (const w of words) (lines.at(-1) + w).length > 46 ? lines.push(w + ' ') : lines[lines.length - 1] += w + ' ';
  let x = 30, tags = '';
  for (const tag of p.tags.slice(0, 3)) { const w = tag.length * 9 + 22; tags += `<rect x="${x}" y="182" width="${w}" height="28" rx="7" fill="${c.levels[0]}"/>` + t(x + 11, 201, tag, 15, c.text); x += w + 10; }
  return [630, 240, anim(sq(30, 30, 22, c.levels[3]) + t(66, 49, p.name, Math.min(26, Math.floor(900 / p.name.length)), c.text), .2) + anim(lines.slice(0, 2).map((l, i) => t(30, 94 + i * 25, l.trim(), 18, c.muted)).join(''), .5)
    + anim(sq(30, 144, 14, brand(p.language, c.levels[3])) + t(54, 157, p.language, 16, c.text), .8) + anim(tags, 1.1)];
}
const link = (l, c) => [300, 90, anim(`<g class="w" style="animation-delay:${(cfg.links.indexOf(l) * .3).toFixed(1)}s">${icon(l.label, 52, 28, 34, c.text)}</g>` + t(104, 53, l.label, 24, c.text), .2) + Array.from({ length: 8 }, (_, i) => anim(sq(92 + i * 15, 72, 9, c.levels[1 + i % 4]), .4 + i * .1)).join('')];
function footer(c) {
  let out = t(40, 46, '$ git push origin main', 22, c.text);
  for (let i = 0; i < 60; i++) out += sq(40 + i * 20, 66, 16, c.levels[0]) + anim(sq(40 + i * 20, 66, 16, c.levels[3]), .3 + i * .05);
  return [1280, 140, out + anim(t(40, 118, 'Everything up-to-date', 18, c.muted), 3.4)];
}

await mkdir(new URL('profile/cards/', root), { recursive: true });
async function card(id, make, isSample = false) {
  for (const mode of ['light', 'dark']) {
    used = new Set();
    const c = cfg.colors[mode], [w, h, body] = make(c, mode === 'dark');
    await writeFile(new URL(`profile/cards/${id}-${mode}.svg`, root), await svg(w, h, c, body, isSample));
  }
}
const pic = (id, alt, width, url) => {
  const p = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${id}-dark.svg"><img src="profile/cards/${id}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`;
  return url ? `<a href="${esc(url)}">${p}</a>` : p;
};
const rows = [];
const row = (...a) => rows.push(`<p align="center">\n${a.join('\n')}\n</p>`);
await card('header', header); row(pic('header', `${cfg.name}, ${cfg.role}, ${cfg.location}`, '80%'));
await card('about', about); row(pic('about', 'Sobre mim: ' + cfg.about.map(a => `${a.message} (${a.date})`).join('; '), '80%'));
await card('stack', stack); row(pic('stack', 'Stack: ' + cfg.stack.slice(0, 16).join(', '), '80%'));
await card('stats', stats, sample); await card('languages', languages, sample);
row(pic('stats', `Estatísticas do GitHub${sample ? ' (dados de exemplo)' : ''}`, '39%'), pic('languages', `Linguagens mais usadas${sample ? ' (dados de exemplo)' : ''}`, '39%'));
await card('streak', streak, sample); row(pic('streak', `Sequência de contribuições${sample ? ' (dados de exemplo)' : ''}`, '80%'));
await card('projects', projectsHead); row(pic('projects', 'Projetos', '80%'));
const ps = [];
for (const [i, p] of projects.slice(0, 4).entries()) { await card(`project-${i + 1}`, c => project(p, c), !!p.example); ps.push(pic(`project-${i + 1}`, `${p.name}: ${p.description}`, '39%', p.url)); }
row(...ps.slice(0, 2)); row(...ps.slice(2));
const ls = [];
for (const [i, l] of cfg.links.slice(0, 4).entries()) { await card(`link-${i + 1}`, c => link(l, c)); const u = l.url && l.url.includes('@') && !/^(http|mailto)/.test(l.url) ? 'mailto:' + l.url : l.url; ls.push(pic(`link-${i + 1}`, l.label, '18%', u)); }
row(...ls);
await card('footer', footer); row(pic('footer', 'git push origin main: Everything up-to-date (Tudo atualizado)', '80%'));
await writeFile(new URL('README.md', root), rows.join('\n\n') + '\n');
console.log(`Cards gerados (${sample ? 'dados de exemplo' : 'dados reais'}).`);
