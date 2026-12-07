// Graphiques SVG légers. Palette sombre validée (dataviz) : bleu, orange, aqua.
export const COLORS = ['#338ced', '#e76624', '#00a888'];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dlabel = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;

function niceTicks(min, max, n = 4) {
  if (min === max) { min -= 1; max += 1; }
  const step0 = (max - min) / n, mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0);
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const t = []; for (let v = lo; v <= hi + 1e-9; v += step) t.push(Math.round(v * 100) / 100);
  return t;
}

// series: [{ name, points: [{ x: Date, y, tip? }] }], refs: [{ x: Date, y, label }]
export function lineChart({ series, refs = [], unit = '', height = 170, x0, x1 }) {
  const W = 340, H = height, L = 36, R = 10, T = 12, B = 22;
  const pts = series.flatMap((s) => s.points);
  if (!pts.length) return '<p class="note">Pas encore de données.</p>';
  const ys = [...pts.map((p) => p.y), ...refs.map((r) => r.y)];
  const ticks = niceTicks(Math.min(...ys), Math.max(...ys));
  const yMin = ticks[0], yMax = ticks[ticks.length - 1];
  const xs = [...pts.map((p) => +p.x), ...refs.map((r) => +r.x)];
  const xMin = x0 ? +x0 : Math.min(...xs), xMax = Math.max(x1 ? +x1 : 0, ...xs);
  const sx = (x) => L + ((+x - xMin) / Math.max(1, xMax - xMin)) * (W - L - R);
  const sy = (y) => T + (1 - (y - yMin) / (yMax - yMin || 1)) * (H - T - B);
  let g = ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${sy(t)}" y2="${sy(t)}" class="grid"/><text x="${L - 5}" y="${sy(t) + 3}" class="ax" text-anchor="end">${fmt(t)}</text>`).join('');
  g += `<text x="${L}" y="${H - 6}" class="ax">${dlabel(new Date(xMin))}</text><text x="${W - R}" y="${H - 6}" class="ax" text-anchor="end">${dlabel(new Date(xMax))}</text>`;
  g += refs.map((r) => `<g><rect x="${sx(r.x) - 4}" y="${sy(r.y) - 4}" width="8" height="8" class="ref" transform="rotate(45 ${sx(r.x)} ${sy(r.y)})"/><circle cx="${sx(r.x)}" cy="${sy(r.y)}" r="12" class="hit" data-tip="${esc(`${r.label} : ${fmt(r.y)}${unit}`)}"/></g>`).join('');
  series.forEach((s, i) => {
    const c = COLORS[i % COLORS.length];
    const p = s.points.slice().sort((a, b) => a.x - b.x);
    if (p.length > 1) g += `<polyline fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" points="${p.map((q) => `${sx(q.x)},${sy(q.y)}`).join(' ')}"/>`;
    g += p.map((q) => `<circle cx="${sx(q.x)}" cy="${sy(q.y)}" r="4" fill="${c}" stroke="#181a21" stroke-width="2"/><circle cx="${sx(q.x)}" cy="${sy(q.y)}" r="12" class="hit" data-tip="${esc(q.tip || `${s.name ? s.name + ' · ' : ''}${dlabel(q.x)} : ${fmt(q.y)}${unit}`)}"/>`).join('');
    if (series.length > 1 && p.length) { const q = p[p.length - 1]; g += `<text x="${Math.min(sx(q.x) + 6, W - R - 2)}" y="${sy(q.y) - 7}" class="dl" text-anchor="${sx(q.x) > W - 60 ? 'end' : 'start'}">${esc(s.name)}</text>`; }
  });
  const legend = series.length > 1 || refs.length ? `<div class="clegend">${series.length > 1 ? series.map((s, i) => `<span><i style="background:${COLORS[i]}"></i>${esc(s.name)}</span>`).join('') : ''}${refs.length ? '<span><i class="refkey"></i>Point de contrôle</span>' : ''}</div>` : '';
  return `${legend}<svg viewBox="0 0 ${W} ${H}" class="chart" role="img">${g}</svg>`;
}

// bars: [{ label, value }]
export function barChart({ bars, unit = '', color = COLORS[0] }) {
  if (!bars.length || bars.every((b) => !b.value)) return '<p class="note">Pas encore de données.</p>';
  const max = Math.max(...bars.map((b) => b.value));
  return `<div class="hbars">${bars.map((b) => `<div class="hbar" data-tip="${esc(`${b.label} : ${fmt(b.value)}${unit}`)}"><span class="hl">${esc(b.label)}</span><span class="ht"><i style="width:${(b.value / max) * 100}%;background:${color}"></i></span><span class="hv">${fmt(b.value)}</span></div>`).join('')}</div>`;
}

export function tableHtml(head, rows) {
  if (!rows.length) return '';
  return `<details class="tview"><summary>Voir les données</summary><div class="tw"><table><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div></details>`;
}

// Infobulle partagée (tap ou survol)
export function bindTips(root) {
  let tip = document.getElementById('ctip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'ctip'; tip.hidden = true; document.body.appendChild(tip); }
  const show = (e) => {
    const t = e.target.closest('[data-tip]'); if (!t || !root.contains(t)) { tip.hidden = true; return; }
    tip.textContent = t.dataset.tip; tip.hidden = false;
    const r = t.getBoundingClientRect();
    tip.style.left = `${Math.min(window.innerWidth - tip.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - tip.offsetWidth / 2))}px`;
    tip.style.top = `${r.top + window.scrollY - tip.offsetHeight - 8}px`;
  };
  root.addEventListener('pointerover', show);
  root.addEventListener('click', show);
  root.addEventListener('pointerleave', () => (tip.hidden = true));
}
