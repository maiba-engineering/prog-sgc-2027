// Onglet Bilan : la semaine (séances réalisées, écart au plan, records) et la vue globale depuis le début.
import * as P from './plan.js';
import * as J from './journal.js';
import * as O from './overload.js';
import { lineChart, barChart, tableHtml, bindTips } from './charts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null; };
const fmt = P.fmtKg;
const fd = (d) => P.fmtDate(P.fromIso(d), false);
const LIFTS = ['squat', 'bench', 'deadlift'];

// Séries de travail : cochées, ou saisies avec kg et reps (comme la surcharge auto).
export function workSets(state) {
  const out = [];
  for (const [d, items] of Object.entries(state.sets || {})) for (const [id, rows] of Object.entries(items)) for (const r of rows || []) {
    if (r.type === 'échauffement') continue;
    const kgN = num(r.kg), repsN = num(r.reps), rpeN = num(r.rpe);
    if (!r.t && !(kgN != null && repsN)) continue;
    out.push({ d, id, name: r.name || id, lift: r.lift || null, grp: r.grp || 'Autre', type: r.type, kgN, repsN, rpeN });
  }
  return out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
}
const e1 = (s) => (s.kgN && s.repsN ? J.e1rm(s.kgN, s.repsN, s.rpeN) : null);
const score = (s) => (s.lift ? e1(s) || 0 : (s.kgN || 0) * 100 + (s.repsN || 0)); // accessoires : charge puis reps
const best = (sets) => sets.reduce((b, s) => (!b || score(s) > score(b) ? s : b), null);
const setTxt = (s) => `${s.kgN != null ? fmt(s.kgN) + ' kg' : 'PDC'} × ${s.repsN ?? '?'}${s.rpeN ? ` @${fmt(s.rpeN)}` : ''}`;
const tonnage = (sets) => sets.reduce((a, s) => a + (s.kgN || 0) * (s.repsN || 0), 0);
const pctTxt = (a, b) => (b ? `${a >= b ? '+' : ''}${Math.round((a - b) / b * 100)} %` : '');

function byDayEx(sets) {
  const m = {};
  for (const s of sets) { const k = s.d + '|' + s.id; (m[k] = m[k] || []).push(s); }
  return m;
}

// Records : meilleure série d'un exercice battue par rapport à tout ce qui précède.
function records(all, from, to) {
  const out = [];
  const ids = [...new Set(all.filter((s) => s.d >= from && s.d <= to).map((s) => s.id))];
  for (const id of ids) {
    const before = best(all.filter((s) => s.id === id && s.d < from));
    const now = best(all.filter((s) => s.id === id && s.d >= from && s.d <= to));
    if (now && before && score(now) > score(before)) out.push({ now, before });
  }
  return out;
}

let mode = 'week', wShown = null, exSel = null;

export function renderBilan(view, state, save, rerender, copyBilan) {
  const all = workSets(state);
  const today = P.strip(new Date());
  let h = `<h2 class="ptitle">Bilan</h2><div class="seg"><button data-mode="week" class="${mode === 'week' ? 'on' : ''}">Semaine</button><button data-mode="all" class="${mode === 'all' ? 'on' : ''}">Depuis le début</button></div>`;
  h += mode === 'week' ? weekHtml(state, all, today) : globalHtml(state, all, today);
  view.innerHTML = h;
  bindTips(view);
  view.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; rerender(); }));
  view.querySelectorAll('[data-bw]').forEach((b) => b.addEventListener('click', () => { wShown = Math.min(20, Math.max(1, wShown + Number(b.dataset.bw))); rerender(); }));
  view.querySelector('#copyB')?.addEventListener('click', () => copyBilan(wShown));
  view.querySelector('#exSel')?.addEventListener('change', (e) => { exSel = e.target.value; rerender(); });
  view.querySelectorAll('[data-goex]').forEach((b) => b.addEventListener('click', () => { exSel = b.dataset.goex; mode = 'all'; rerender(); setTimeout(() => document.getElementById('excard')?.scrollIntoView(), 0); }));
}

// ---------- Semaine ----------
function weekHtml(state, all, today) {
  if (wShown == null) wShown = Math.min(20, Math.max(1, P.weekOf(today)));
  const w = wShown, days = P.weekSummary(state, w);
  const isos = days.map(({ date }) => P.iso(date)), from = isos[0], to = isos[6];
  const sets = all.filter((s) => s.d >= from && s.d <= to);
  const prevFrom = P.iso(P.addDays(days[0].date, -7)), prevTo = P.iso(P.addDays(days[0].date, -1));
  const prev = all.filter((s) => s.d >= prevFrom && s.d <= prevTo);
  const planned = days.filter((x) => ['train', 'test', 'comp'].includes(x.s.type));
  const doneDays = [...new Set(sets.map((s) => s.d))];
  const rpes = isos.map((d) => num(state.sess?.[d]?.rpe)).filter(Boolean);
  const ph = P.PHASES[P.phaseOfWeek(w)];
  let h = `<header class="dayhead" style="--ph:${ph.color}"><div class="dnav"><button data-bw="-1" aria-label="Semaine précédente">‹</button>
    <div><div class="date">Semaine ${w}</div><div class="sub">${esc(fd(from))} → ${esc(fd(to))} · ${esc(ph.name)}</div></div><button data-bw="1" aria-label="Semaine suivante">›</button></div></header>`;
  h += `<div class="kpis"><div><b>${doneDays.length}/${planned.length}</b><span>séances</span></div><div><b>${sets.length}</b><span>séries${prev.length ? ` · ${pctTxt(sets.length, prev.length)}` : ''}</span></div>
    <div><b>${fmt(Math.round(tonnage(sets) / 100) / 10)} t</b><span>tonnage${prev.length ? ` · ${pctTxt(tonnage(sets), tonnage(prev))}` : ''}</span></div><div><b>${rpes.length ? fmt(rpes.reduce((a, b) => a + b, 0) / rpes.length) : '–'}</b><span>RPE séance</span></div></div>`;

  const recs = records(all, from, to);
  if (recs.length) h += `<div class="card"><h3>Records de la semaine</h3>${recs.map(({ now, before }) => `<button class="recline" data-goex="${esc(now.id)}"><span>${esc(now.name)}</span><b>${esc(setTxt(now))}</b>${now.lift ? `<small>e1RM ${fmt(Math.round(e1(now) * 2) / 2)}${before ? ` (avant ${fmt(Math.round(e1(before) * 2) / 2)})` : ''}</small>` : before ? `<small>avant ${esc(setTxt(before))}</small>` : '<small>première fois</small>'}</button>`).join('')}</div>`;

  for (const { date, s: s0 } of days) {
    const dIso = P.iso(date);
    const ds = sets.filter((s) => s.d === dIso);
    const isTrain = ['train', 'test', 'comp'].includes(s0.type);
    if (!ds.length && !isTrain) continue;
    const s = O.autoSession(state, s0, date);
    const plan = {};
    for (const it of s.items.filter(Boolean)) { plan[it.id] = it; for (const sub of O.subItems(it)) plan[sub.id] = sub.kind === 'acc' ? O.autoAcc(state, sub, dIso) : sub; }
    const f = state.sess?.[dIso] || {};
    const m = byDayEx(ds);
    const rows = Object.values(m).map((rs) => {
      const b = best(rs), it = plan[rs[0].id];
      const pk = it?.kgAuto ?? it?.kg ?? null;
      const diff = pk && b.kgN != null ? b.kgN - pk : null;
      return `<button class="exline" data-goex="${esc(rs[0].id)}"><span class="en">${esc(rs[0].name)}</span><span class="es">${rs.length} × · meilleure <b>${esc(setTxt(b))}</b>${pk ? ` <small class="${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}">prévu ${fmt(pk)}${diff ? ` (${diff > 0 ? '+' : ''}${fmt(diff)})` : ''}</small>` : ''}</span></button>`;
    }).join('');
    h += `<div class="card ${ds.length ? '' : 'missed'}"><div class="head"><h3>${esc(P.fmtDate(date))}</h3><span class="meta">${esc(s0.title)}</span></div>
      ${ds.length ? rows : `<p class="note">${dIso > P.iso(today) ? 'À venir.' : 'Rien de saisi.'}</p>`}
      ${f.rpe || f.qualite ? `<p class="meta">RPE séance ${f.rpe ?? '–'} · qualité ${f.qualite ?? '–'}/5</p>` : ''}
      ${f.douleurZone ? `<p class="meta warn">Douleur : ${esc(f.douleurZone)} ${esc(f.douleur ?? '')}/10</p>` : ''}
      ${f.notes ? `<p class="note">${esc(f.notes)}</p>` : ''}</div>`;
  }
  const opts = (state.opt || []).filter((o) => o.d >= from && o.d <= to);
  if (opts.length) h += `<div class="card"><h3>Points à optimiser notés</h3>${opts.map((o) => `<p class="meta">${esc(o.lift ? P.LIFT_NAMES[o.lift] : o.name)} · ${esc(o.txt)}${o.ok ? ' ✓' : ''}</p>`).join('')}</div>`;
  h += `<div class="logrow"><button class="btn ghost" id="copyB">Copier le bilan texte</button></div>`;
  return h;
}

// ---------- Depuis le début ----------
function e1rmSeries(state, all, lift) {
  const bestD = {};
  for (const s of all) { if (s.lift !== lift) continue; const e = e1(s); if (e && (!bestD[s.d] || e > bestD[s.d])) bestD[s.d] = e; }
  for (const t of P.TESTS) { const v = num(state.tests?.[t.id]?.[lift]); const d = t.lifts[lift]; if (v && d) { const k = P.iso(new Date(d[0], d[1], d[2])); bestD[k] = Math.max(bestD[k] || 0, v); } }
  return Object.entries(bestD).sort().map(([d, y]) => ({ x: P.fromIso(d), y: Math.round(y * 2) / 2 }));
}
const refsFor = (lift) => P.TESTS.filter((t) => t.target[lift]).map((t) => { const d = t.lifts[lift]; return { x: new Date(d[0], d[1], d[2]), y: t.target[lift], label: t.label }; });

function globalHtml(state, all, today) {
  const start = P.START, end = P.SGC_DATE;
  const days = [...new Set(all.map((s) => s.d))];
  const cur = {}, first = {};
  for (const l of LIFTS) { const s = e1rmSeries(state, all, l); cur[l] = s.length ? Math.max(...s.slice(-3).map((p) => p.y)) : null; first[l] = s[0]?.y ?? null; }
  const tot = LIFTS.every((l) => cur[l]) ? LIFTS.reduce((a, l) => a + cur[l], 0) : null;
  let h = `<div class="kpis"><div><b>${days.length}</b><span>séances</span></div><div><b>${all.length}</b><span>séries</span></div><div><b>${fmt(Math.round(tonnage(all) / 100) / 10)} t</b><span>tonnage</span></div><div><b>${tot ? fmt(tot) : '–'}</b><span>total e1RM / 400</span></div></div>`;
  h += `<div class="card"><h3>e1RM actuels</h3><div class="maxes">${LIFTS.map((l) => `<div><span>${P.LIFT_NAMES[l]}</span><b>${cur[l] ? fmt(cur[l]) : '–'}</b>${cur[l] && first[l] && cur[l] !== first[l] ? `<small class="${cur[l] > first[l] ? 'up' : 'down'}">${cur[l] > first[l] ? '+' : ''}${fmt(cur[l] - first[l])} depuis le début</small>` : ''}</div>`).join('')}</div>
    <p class="note">Meilleur e1RM des 3 dernières séances du mouvement. Epley jusqu'à 10 reps, table RPE pour les singles.</p></div>`;
  for (const l of LIFTS) {
    const s = e1rmSeries(state, all, l);
    h += `<div class="card"><h3>${P.LIFT_NAMES[l]} · e1RM (kg)</h3>${lineChart({ series: [{ name: P.LIFT_NAMES[l], points: s }], refs: refsFor(l), unit: ' kg', x0: start, x1: end })}${tableHtml(['Date', 'e1RM'], s.map((p) => [P.fmtDate(p.x, false), fmt(p.y)]))}</div>`;
  }

  // Explorateur par exercice
  const ids = {};
  for (const s of all) { ids[s.id] = ids[s.id] || { name: s.name, n: 0, lift: s.lift }; ids[s.id].n++; }
  const list = Object.entries(ids).sort((a, b) => (b[1].lift ? 1 : 0) - (a[1].lift ? 1 : 0) || b[1].n - a[1].n);
  if (list.length) {
    if (!exSel || !ids[exSel]) exSel = list[0][0];
    const es = all.filter((s) => s.id === exSel);
    const m = byDayEx(es);
    const pts = Object.values(m).map((rs) => { const b = best(rs); return { d: rs[0].d, b, n: rs.length, vol: tonnage(rs) }; });
    const load = pts.filter((p) => p.b.kgN != null).map((p) => ({ x: P.fromIso(p.d), y: p.b.kgN, tip: `${fd(p.d)} : ${setTxt(p.b)}` }));
    const e1s = ids[exSel].lift ? pts.map((p) => ({ x: P.fromIso(p.d), y: Math.round((e1(p.b) || 0) * 2) / 2 })).filter((p) => p.y) : [];
    const reps = pts.map((p) => ({ x: P.fromIso(p.d), y: p.b.repsN })).filter((p) => p.y);
    h += `<h4 class="sec">Par exercice</h4><div class="card" id="excard"><select id="exSel">${list.map(([id, v]) => `<option value="${esc(id)}" ${id === exSel ? 'selected' : ''}>${esc(v.name)} (${v.n} séries)</option>`).join('')}</select>
      <h3>Meilleure série par séance (kg)</h3>${lineChart({ series: [{ name: 'Charge', points: load }, ...(e1s.length ? [{ name: 'e1RM', points: e1s }] : [])], unit: ' kg' })}
      ${!ids[exSel].lift && reps.length ? `<h3>Reps de la meilleure série</h3>${lineChart({ series: [{ name: 'Reps', points: reps }], height: 120 })}` : ''}
      ${tableHtml(['Date', 'Séries', 'Meilleure', 'Volume (kg)'], pts.slice().reverse().map((p) => [fd(p.d), p.n, setTxt(p.b), Math.round(p.vol)]))}</div>`;
  }

  // Volume
  const ton = {};
  for (const s of all) { if (!s.lift || !s.kgN || !s.repsN) continue; const w = P.weekOf(P.fromIso(s.d)); ton[s.lift] = ton[s.lift] || {}; ton[s.lift][w] = (ton[s.lift][w] || 0) + s.kgN * s.repsN; }
  h += `<h4 class="sec">Volume</h4><div class="card"><h3>Tonnage par semaine (kg)</h3>${lineChart({ series: LIFTS.map((l) => ({ name: P.LIFT_NAMES[l], points: Object.entries(ton[l] || {}).map(([w, v]) => ({ x: P.weekStart(Number(w)), y: Math.round(v) })) })), unit: ' kg' })}</div>`;
  const wNow = P.weekOf(today), groups = ['Jambes', 'Dos', 'Pecs', 'Épaules', 'Triceps', 'Biceps', 'Tronc'];
  const grp = (w) => { const o = {}; for (const s of all) if (P.weekOf(P.fromIso(s.d)) === w) o[s.grp] = (o[s.grp] || 0) + 1; return o; };
  const g1 = grp(wNow), g0 = grp(wNow - 1);
  h += `<div class="card"><h3>Séries par groupe musculaire · S${wNow}</h3>${barChart({ bars: groups.map((g) => ({ label: g, value: g1[g] || 0 })), unit: ' séries' })}${tableHtml(['Groupe', `S${wNow - 1}`, `S${wNow}`], groups.map((g) => [g, g0[g] || 0, g1[g] || 0]))}</div>`;

  // Récupération
  const d28 = Array.from({ length: 28 }, (_, i) => P.addDays(today, i - 27));
  const sleep = d28.map((d) => ({ x: d, y: J.sleepHours(state.day?.[P.iso(d)]) })).filter((p) => p.y);
  const sRpe = d28.map((d) => ({ x: d, y: num(state.sess?.[P.iso(d)]?.rpe) })).filter((p) => p.y);
  h += `<h4 class="sec">Récupération · 28 jours</h4><div class="card"><h3>Heures de sommeil</h3>${lineChart({ series: [{ name: 'Sommeil', points: sleep }], unit: ' h', x0: d28[0], x1: today })}</div>
    <div class="card"><h3>RPE de séance (1-10)</h3>${lineChart({ series: [{ name: 'RPE', points: sRpe }], x0: d28[0], x1: today })}</div>`;
  return h;
}
