// Onglet Suivi : graphiques, mensurations, photos et vidéos (tout en local).
import * as P from './plan.js';
import * as J from './journal.js';
import { lineChart, barChart, tableHtml, bindTips } from './charts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null; };
const fmt = P.fmtKg;

function e1rmSeries(state, lift) {
  const best = {};
  for (const s of J.allSets(state)) {
    if (s.lift !== lift || s.type === 'échauffement' || !s.kgN || !s.repsN) continue;
    const e = J.e1rm(s.kgN, s.repsN, s.rpeN);
    if (e && (!best[s.d] || e > best[s.d])) best[s.d] = e;
  }
  for (const t of P.TESTS) { const v = num(state.tests?.[t.id]?.[lift]); const d = t.lifts[lift]; if (v && d) { const k = P.iso(new Date(d[0], d[1], d[2])); best[k] = Math.max(best[k] || 0, v); } }
  return Object.entries(best).map(([d, y]) => ({ x: P.fromIso(d), y: Math.round(y * 2) / 2 }));
}

function refsFor(lift) {
  return P.TESTS.filter((t) => t.target[lift]).map((t) => { const d = t.lifts[lift]; return { x: new Date(d[0], d[1], d[2]), y: t.target[lift], label: t.label }; });
}

function weekly(state, fn) {
  const out = {};
  for (const s of J.allSets(state)) { if (s.type === 'échauffement') continue; const w = P.weekOf(P.fromIso(s.d)); fn(out, w, s); }
  return out;
}

export function renderSuivi(view, state, save, rerender) {
  const today = P.strip(new Date());
  const start = P.START, end = P.SGC_DATE;
  let h = '<h2 class="ptitle">Suivi</h2><p class="note">Toutes ces données restent sur ce téléphone. Sauvegarde régulière : Plus → Sauvegarde.</p>';

  // e1RM
  h += '<h4 class="sec">e1RM et points de contrôle</h4>';
  for (const l of ['squat', 'bench', 'deadlift']) {
    const s = e1rmSeries(state, l);
    h += `<div class="card"><h3>${P.LIFT_NAMES[l]} · e1RM (kg)</h3>${lineChart({ series: [{ name: P.LIFT_NAMES[l], points: s }], refs: refsFor(l), unit: ' kg', x0: start, x1: end })}
      ${tableHtml(['Date', 'e1RM'], s.map((p) => [P.fmtDate(p.x, false), fmt(p.y)]))}</div>`;
  }
  h += '<p class="note">e1RM : Epley jusqu\'à 10 reps, table RPE pour les singles. Losanges : cibles des contrôles.</p>';

  // Tonnage hebdo
  const ton = weekly(state, (o, w, s) => { if (!s.lift || !s.kgN || !s.repsN) return; o[s.lift] = o[s.lift] || {}; o[s.lift][w] = (o[s.lift][w] || 0) + s.kgN * s.repsN; });
  const tonSeries = ['squat', 'bench', 'deadlift'].map((l) => ({ name: P.LIFT_NAMES[l], points: Object.entries(ton[l] || {}).map(([w, v]) => ({ x: P.weekStart(Number(w)), y: Math.round(v) })) }));
  h += `<h4 class="sec">Tonnage hebdomadaire</h4><div class="card"><h3>Tonnage par semaine (kg)</h3>${lineChart({ series: tonSeries, unit: ' kg' })}
    ${tableHtml(['Semaine', 'Squat', 'Bench', 'Deadlift'], Object.keys({ ...ton.squat, ...ton.bench, ...ton.deadlift }).sort((a, b) => a - b).map((w) => [`S${w}`, ...['squat', 'bench', 'deadlift'].map((l) => fmt(Math.round(ton[l]?.[w] || 0)))]))}</div>`;

  // Séries par groupe (semaine en cours)
  const wNow = P.weekOf(today);
  const grp = weekly(state, (o, w, s) => { if (w !== wNow) return; const g = s.grp || 'Autre'; o[g] = (o[g] || 0) + 1; });
  const grpPrev = weekly(state, (o, w, s) => { if (w !== wNow - 1) return; const g = s.grp || 'Autre'; o[g] = (o[g] || 0) + 1; });
  const groups = ['Jambes', 'Dos', 'Pecs', 'Épaules', 'Triceps', 'Biceps', 'Tronc'];
  h += `<div class="card"><h3>Séries par groupe musculaire · S${wNow}</h3>${barChart({ bars: groups.map((g) => ({ label: g, value: grp[g] || 0 })), unit: ' séries' })}
    ${tableHtml(['Groupe', `S${wNow - 1}`, `S${wNow}`], groups.map((g) => [g, grpPrev[g] || 0, grp[g] || 0]))}</div>`;

  // Sommeil et séances (28 derniers jours) : deux graphiques, jamais deux axes
  const days = Array.from({ length: 28 }, (_, i) => P.addDays(today, i - 27));
  const sleep = days.map((d) => ({ x: d, y: J.sleepHours(state.day?.[P.iso(d)]) })).filter((p) => p.y);
  const sleepQ = days.map((d) => ({ x: d, y: num(state.day?.[P.iso(d)]?.sommeilQ) })).filter((p) => p.y);
  const sRpe = days.map((d) => ({ x: d, y: num(state.sess?.[P.iso(d)]?.rpe) })).filter((p) => p.y);
  const sQ = days.map((d) => ({ x: d, y: num(state.sess?.[P.iso(d)]?.qualite) })).filter((p) => p.y);
  h += `<h4 class="sec">Sommeil et séances · 28 jours</h4>
    <div class="card"><h3>Heures de sommeil</h3>${lineChart({ series: [{ name: 'Sommeil', points: sleep }], unit: ' h', x0: days[0], x1: today })}</div>
    <div class="card"><h3>Qualité du sommeil et de la séance (1-5)</h3>${lineChart({ series: [{ name: 'Sommeil', points: sleepQ }, { name: 'Séance', points: sQ }], x0: days[0], x1: today })}</div>
    <div class="card"><h3>RPE de séance (1-10)</h3>${lineChart({ series: [{ name: 'RPE', points: sRpe }], x0: days[0], x1: today })}
    ${tableHtml(['Date', 'Sommeil (h)', 'Qualité sommeil', 'RPE séance', 'Qualité séance'], days.filter((d) => state.day?.[P.iso(d)] || state.sess?.[P.iso(d)]).map((d) => { const k = P.iso(d); return [P.fmtDate(d, false), fmt(J.sleepHours(state.day?.[k]) || 0), state.day?.[k]?.sommeilQ ?? '', state.sess?.[k]?.rpe ?? '', state.sess?.[k]?.qualite ?? '']; }))}</div>`;

  // Équilibres et tractions lestées
  const dk = Object.keys(state.day || {}).sort();
  const mur = dk.map((k) => ({ x: P.fromIso(k), y: num(state.day[k].eqMur) })).filter((p) => p.y);
  const libre = dk.map((k) => ({ x: P.fromIso(k), y: num(state.day[k].eqLibre) })).filter((p) => p.y);
  const tract = {};
  for (const s of J.allSets(state)) if (s.id === 'tractions-int' && s.type !== 'échauffement' && s.kgN != null) tract[s.d] = Math.max(tract[s.d] ?? -99, s.kgN);
  const tractS = Object.entries(tract).map(([d, y]) => ({ x: P.fromIso(d), y }));
  h += `<h4 class="sec">Gymnastique</h4>
    <div class="card"><h3>Handstand : meilleurs temps (s)</h3>${lineChart({ series: [{ name: 'Au mur', points: mur }, { name: 'Libre', points: libre }], unit: ' s' })}</div>
    <div class="card"><h3>Tractions lestées : lest max (kg)</h3>${lineChart({ series: [{ name: 'Lest', points: tractS }], unit: ' kg' })}</div>`;

  // Poids et nutrition
  {
    const wk = Object.keys(state.weight || {}).sort();
    const avg = [];
    if (wk.length) for (let d = P.fromIso(wk[0]); d <= today; d = P.addDays(d, 1)) { const a = J.weightAvg(state, d); if (a) avg.push({ x: d, y: a }); }
    const raw = wk.map((k) => ({ x: P.fromIso(k), y: num(state.weight[k]) })).filter((p) => p.y);
    h += `<h4 class="sec">Poids et nutrition</h4><div class="card"><h3>Poids (kg)</h3>${lineChart({ series: [{ name: 'Moyenne 7 j', points: avg }, { name: 'Pesée', points: raw }], unit: ' kg' })}
      <p class="note">Les décisions se prennent sur la moyenne 7 j : stable deux semaines → −150 kcal ; perte > 1 %/sem → +150 kcal ; force en baisse sur deux séances lourdes → +150 kcal.</p></div>`;
    const kc = days.map((d) => ({ x: d, y: num(state.day?.[P.iso(d)]?.kcal) })).filter((p) => p.y);
    const pr = days.map((d) => ({ x: d, y: num(state.day?.[P.iso(d)]?.prot) })).filter((p) => p.y);
    const nu = J.nutri(state), pT = J.protTarget(state, today);
    h += `<div class="card"><h3>Calories · 28 jours</h3>${lineChart({ series: [{ name: 'kcal', points: kc }], unit: ' kcal', x0: days[0], x1: today })}<p class="meta">Cibles : ${nu.kcalTrain} entraînement · ${nu.kcalRest} repos</p></div>
      <div class="card"><h3>Protéines · 28 jours (g)</h3>${lineChart({ series: [{ name: 'Protéines', points: pr }], unit: ' g', x0: days[0], x1: today })}<p class="meta">Cible : ${pT} g (2 g/kg)</p></div>`;
  }

  // Mensurations
  const mk = Object.keys(state.mens || {}).sort();
  h += `<h4 class="sec">Mensurations et photos</h4><div class="card form" id="mensform">
    <p class="note">Premier dimanche du mois : ${J.MONTHLY.map((d) => P.fmtDate(P.fromIso(d), false)).join(', ')}. Matin, même lumière, même tenue.</p>
    <label>Date<input type="date" id="mDate" value="${esc(state._mDate || P.iso(today))}"></label>
    <div class="grid2">${J.MENS.map(([k, n]) => `<label>${n} (cm)<input inputmode="decimal" data-m="${k}" value="${esc(state.mens?.[state._mDate || P.iso(today)]?.[k] ?? '')}"></label>`).join('')}</div>
    <div class="fl">Photos et vidéo du physique</div>
    <div class="mediabtns">${[['face', 'Face'], ['profil', 'Profil'], ['dos', 'Dos'], ['video', 'Vidéo']].map(([k, n]) => `<label class="btn ghost">${n}<input type="file" accept="${k === 'video' ? 'video/*' : 'image/*'}" data-media="${k}" hidden></label>`).join('')}</div>
    <div id="gallery"><p class="note">Chargement…</p></div>
  </div>`;
  if (mk.length) {
    h += '<div class="card"><h3>Mensurations (cm)</h3>' + J.MENS.map(([k, n]) => { const pts = mk.map((d) => ({ x: P.fromIso(d), y: num(state.mens[d][k]) })).filter((p) => p.y); return pts.length ? `<div class="mini"><div class="meta">${n}</div>${lineChart({ series: [{ name: n, points: pts }], unit: ' cm', height: 110 })}</div>` : ''; }).join('')
      + tableHtml(['Date', ...J.MENS.map((m) => m[1])], mk.map((d) => [P.fmtDate(P.fromIso(d), false), ...J.MENS.map(([k]) => state.mens[d][k] ?? '')])) + '</div>';
  }

  view.innerHTML = h;
  bindTips(view);
  const mDate = () => view.querySelector('#mDate').value || P.iso(today);
  view.querySelector('#mDate').addEventListener('change', (e) => { state._mDate = e.target.value; rerender(); });
  view.querySelectorAll('[data-m]').forEach((i) => i.addEventListener('change', () => { const d = mDate(); state.mens[d] = state.mens[d] || {}; state.mens[d][i.dataset.m] = i.value.replace(',', '.'); save(); }));
  view.querySelectorAll('[data-media]').forEach((i) => i.addEventListener('change', async () => {
    const f = i.files[0]; if (!f) return;
    await J.mediaPut({ id: `${mDate()}-${i.dataset.media}-${Date.now()}`, date: mDate(), kind: i.dataset.media, type: f.type, name: f.name, blob: f });
    gallery();
  }));
  const urls = [];
  async function gallery() {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls.length = 0;
    const g = view.querySelector('#gallery');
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
