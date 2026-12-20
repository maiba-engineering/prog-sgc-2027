// Onglet Poids : pesée du matin, moyenne 7 j, tendance, mensurations et photos (tout en local).
import * as P from './plan.js';
import * as J from './journal.js';
import { lineChart, tableHtml, bindTips } from './charts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null; };
const fmt = P.fmtKg;
let range = 'all';

export function renderPoids(view, state, save, rerender) {
  const today = P.strip(new Date()), tIso = P.iso(today);
  const dIso = state._pDate || tIso;
  const w = num(state.weight?.[dIso]);
  const avg = J.weightAvg(state, today), prev = J.weightAvg(state, P.addDays(today, -7));
  const wk = Object.keys(state.weight || {}).filter((k) => num(state.weight[k])).sort();
  const first = wk.length ? num(state.weight[wk[0]]) : null;
  let h = `<h2 class="ptitle">Poids</h2>
    <div class="card form"><div class="grid2"><label>Date<input type="date" id="pDate" value="${dIso}" max="${tIso}"></label>
    <label>Poids du matin (kg)<input inputmode="decimal" id="pIn" value="${w ?? ''}" placeholder="kg"></label></div>
    <div class="logrow"><button class="btn" id="pSave">Enregistrer</button>${w != null ? '<button class="btn ghost" id="pDel">Effacer</button>' : ''}</div>
    <p class="note">Au réveil, après les toilettes, avant de boire ou manger.</p></div>
    <div class="kpis"><div><b>${avg ? fmt(avg) : '–'}</b><span>moyenne 7 j</span></div><div><b>${avg && prev ? `${avg - prev >= 0 ? '+' : ''}${fmt(avg - prev)}` : '–'}</b><span>sur 7 j${avg && prev ? ` · ${((avg - prev) / prev * 100).toFixed(1).replace('.', ',')} %` : ''}</span></div>
    <div><b>${avg && first ? `${avg - first >= 0 ? '+' : ''}${fmt(avg - first)}` : '–'}</b><span>depuis le début</span></div><div><b>${wk.length}</b><span>pesées</span></div></div>`;
  const from = range === '30' ? P.iso(P.addDays(today, -29)) : range === '90' ? P.iso(P.addDays(today, -89)) : (wk[0] || tIso);
  const avgS = [];
  if (wk.length) for (let d = P.fromIso(from < wk[0] ? wk[0] : from); d <= today; d = P.addDays(d, 1)) { const a = J.weightAvg(state, d); if (a) avgS.push({ x: d, y: a }); }
  const raw = wk.filter((k) => k >= from).map((k) => ({ x: P.fromIso(k), y: num(state.weight[k]) }));
  h += `<div class="card"><div class="seg sm">${[['30', '30 j'], ['90', '90 j'], ['all', 'Tout']].map(([k, n]) => `<button data-r="${k}" class="${range === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <h3>Poids (kg)</h3>${lineChart({ series: [{ name: 'Moyenne 7 j', points: avgS }, { name: 'Pesée', points: raw }], unit: ' kg' })}
    ${tableHtml(['Date', 'Pesée', 'Moyenne 7 j'], wk.slice().reverse().map((k) => [P.fmtDate(P.fromIso(k), false), fmt(num(state.weight[k])), fmt(J.weightAvg(state, P.fromIso(k)) || 0)]))}
    <p class="note">Décisions sur la moyenne 7 j, jamais sur une pesée isolée.</p></div>`;

  // Mensurations et photos
  const mk = Object.keys(state.mens || {}).sort();
  const mDate = state._mDate || tIso;
  h += `<h4 class="sec">Mensurations et photos</h4><div class="card form" id="mensform">
    <p class="note">Premier dimanche du mois : ${J.MONTHLY.map((d) => P.fmtDate(P.fromIso(d), false)).join(', ')}. Matin, même lumière, même tenue.</p>
    <label>Date<input type="date" id="mDate" value="${esc(mDate)}"></label>
    <div class="grid2">${J.MENS.map(([k, n]) => `<label>${n} (cm)<input inputmode="decimal" data-m="${k}" value="${esc(state.mens?.[mDate]?.[k] ?? '')}"></label>`).join('')}</div>
    <div class="fl">Photos et vidéo du physique</div>
    <div class="mediabtns">${[['face', 'Face'], ['profil', 'Profil'], ['dos', 'Dos'], ['video', 'Vidéo']].map(([k, n]) => `<label class="btn ghost">${n}<input type="file" accept="${k === 'video' ? 'video/*' : 'image/*'}" data-media="${k}" hidden></label>`).join('')}</div>
    <div id="gallery"><p class="note">Chargement…</p></div></div>`;
  if (mk.length) h += '<div class="card"><h3>Mensurations (cm)</h3>' + J.MENS.map(([k, n]) => { const pts = mk.map((d) => ({ x: P.fromIso(d), y: num(state.mens[d][k]) })).filter((p) => p.y); return pts.length ? `<div class="mini"><div class="meta">${n}</div>${lineChart({ series: [{ name: n, points: pts }], unit: ' cm', height: 110 })}</div>` : ''; }).join('') + '</div>';

  view.innerHTML = h;
  bindTips(view);
  const $ = (s) => view.querySelector(s);
  $('#pDate').addEventListener('change', (e) => { state._pDate = e.target.value || tIso; rerender(); });
  $('#pSave').addEventListener('click', () => { const v = num($('#pIn').value); if (!v || v < 30 || v > 250) return; state.weight[dIso] = v; state._pDate = null; save(); rerender(); });
  $('#pDel')?.addEventListener('click', () => { delete state.weight[dIso]; save(); rerender(); });
  view.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => { range = b.dataset.r; rerender(); }));
  $('#mDate').addEventListener('change', (e) => { state._mDate = e.target.value; rerender(); });
  view.querySelectorAll('[data-m]').forEach((i) => i.addEventListener('change', () => { const d = $('#mDate').value || tIso; state.mens[d] = state.mens[d] || {}; state.mens[d][i.dataset.m] = i.value.replace(',', '.'); save(); }));
  view.querySelectorAll('[data-media]').forEach((i) => i.addEventListener('change', async () => {
    const f = i.files[0]; if (!f) return; const d = $('#mDate').value || tIso;
    await J.mediaPut({ id: `${d}-${i.dataset.media}-${Date.now()}`, date: d, kind: i.dataset.media, type: f.type, name: f.name, blob: f });
    gallery();
  }));
  const urls = [];
  async function gallery() {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls.length = 0;
    const g = $('#gallery');
    let all = [];
    try { all = await J.mediaAll(); } catch { g.innerHTML = '<p class="note">Stockage des médias indisponible sur ce navigateur.</p>'; return; }
    if (!all.length) { g.innerHTML = '<p class="note">Aucune photo pour l\'instant.</p>'; return; }
    const byDate = {};
    for (const m of all) (byDate[m.date] = byDate[m.date] || []).push(m);
    g.innerHTML = Object.keys(byDate).sort().reverse().map((d) => `<div class="gdate">${esc(P.fmtDate(P.fromIso(d), false))}</div><div class="grid-media">${byDate[d].map((m) => { const u = URL.createObjectURL(m.blob); urls.push(u); return `<figure>${m.type.startsWith('video') ? `<video src="${u}" controls playsinline></video>` : `<img src="${u}" alt="${esc(m.kind)}">`}<figcaption>${esc(m.kind)} <a href="${u}" download="${esc(`${d}-${m.kind}-${m.name}`)}">↓</a> <button data-del="${esc(m.id)}">✕</button></figcaption></figure>`; }).join('')}</div>`).join('');
    g.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => { await J.mediaDel(b.dataset.del); gallery(); }));
  }
  gallery();
}
