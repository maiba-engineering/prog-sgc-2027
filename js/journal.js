// Journal : séries, séances, jours, poids, nutrition (kcal, protéines), mensurations et médias.
// Tout reste sur l'appareil : localStorage pour les données, IndexedDB pour photos et vidéos.
import * as P from './plan.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null; };

// ---------- Groupes musculaires ----------
const CAT_GRP = { jambes: 'Jambes', dos: 'Dos', triceps: 'Triceps', biceps: 'Biceps', delts: 'Épaules', pecs: 'Pecs', tronc: 'Tronc' };
const LIFT_GRP = { squat: 'Jambes', bench: 'Pecs', deadlift: 'Dos' };
export function groupOf(it) {
  if (it.lift) return LIFT_GRP[it.lift];
  if (it.cat) return CAT_GRP[it.cat] || 'Autre';
  if (/tractions|chin/.test(it.id)) return 'Dos';
  if (/hspu|militaire/.test(it.id)) return 'Épaules';
  return 'Autre';
}

// ---------- Séries ----------
export function loggable(it) {
  if (!it.id || ['routine', 'info', 'attempts'].includes(it.kind)) return false;
  if (/\bmin\b/.test(it.name) || /min\b/.test(it.scheme || '') && it.kind === 'skill') return false;
  return /\d+\s*×/.test(it.scheme || '');
}

function planRows(it) {
  const m = String(it.scheme).match(/(\d+)\s*×\s*([^,·(]*(?:\(max - 2\))?)/);
  const n = m ? Math.min(10, Number(m[1])) : 3;
  const reps = m ? m[2].trim().replace(/\s*(RPE|à|lestées).*$/, '') : '';
  const after = /séries/.test(it.name) && it.warmup === 'Directement après le single.';
  const type = it.kind === 'main' || it.kind === 'test' ? (after ? 'dégagement' : 'principale') : 'accessoire';
  return Array.from({ length: n }, () => ({ type, kgPlan: it.kg ?? null, repsPlan: reps }));
}

export function rowsFor(state, dIso, it) {
  const saved = state.sets?.[dIso]?.[it.id];
  return saved && saved.length ? saved : planRows(it).map((r) => ({ ...r }));
}

const RPES = ['', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10'];
const TYPE_ABBR = { principale: 'P', 'dégagement': 'D', accessoire: 'A', 'échauffement': 'É' };

export function setsHtml(state, dIso, it) {
  if (!loggable(it)) return '';
  const rows = rowsFor(state, dIso, it);
  return `<div class="sets" data-item="${esc(it.id)}">
    <div class="sethead"><span></span><span>kg</span><span>reps</span><span>RPE</span><span></span></div>
    ${rows.map((r, i) => `<div class="setrow ${r.t ? 'ok' : ''}" data-i="${i}">
      <span class="ty" title="${esc(r.type)}">${TYPE_ABBR[r.type] || '?'}</span>
      <input inputmode="decimal" data-f="kg" value="${esc(r.kg ?? '')}" placeholder="${r.kgPlan != null ? P.fmtKg(r.kgPlan) : ''}">
      <input inputmode="numeric" data-f="reps" value="${esc(r.reps ?? '')}" placeholder="${esc(r.repsPlan || '')}">
      <select data-f="rpe">${RPES.map((v) => `<option value="${v}" ${String(r.rpe ?? '') === v ? 'selected' : ''}>${v ? v.replace('.', ',') : '–'}</option>`).join('')}</select>
      <button class="setok" aria-label="Série faite">${r.t ? '✓' : ''}</button>
    </div>${r.t && r.rest ? `<div class="restinfo">repos ${Math.floor(r.rest / 60)}′${String(r.rest % 60).padStart(2, '0')}</div>` : ''}`).join('')}
    <div class="setbtns"><button data-add="échauffement">+ échauffement</button><button data-add="${rows[0]?.type || 'accessoire'}">+ série</button></div>
    <div class="legend-ty">P principale · D dégagement · A accessoire · É échauffement</div>
  </div>`;
}

export function bindSets(root, state, dIso, session, save, onRest) {
  const items = [...session.items, ...(session.daily || [])].filter(Boolean);
  root.querySelectorAll('.sets').forEach((box) => {
    const it = items.find((x) => x.id === box.dataset.item);
    if (!it) return;
    const get = () => {
      state.sets[dIso] = state.sets[dIso] || {};
      if (!state.sets[dIso][it.id]) state.sets[dIso][it.id] = rowsFor(state, dIso, it).map((r) => ({ ...r }));
      return state.sets[dIso][it.id];
    };
    const meta = { name: it.name, lift: it.lift || null, grp: groupOf(it) };
    box.querySelectorAll('.setrow').forEach((row) => {
      const i = Number(row.dataset.i);
      row.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('change', () => {
        const rows = get(); Object.assign(rows[i], meta); rows[i][inp.dataset.f] = inp.value.replace(',', '.'); save();
      }));
      row.querySelector('.setok').addEventListener('click', () => {
        const rows = get(); const r = rows[i]; Object.assign(r, meta);
        row.querySelectorAll('[data-f]').forEach((inp) => { r[inp.dataset.f] = inp.value.replace(',', '.'); });
        if (r.t) { delete r.t; delete r.rest; save(); onRest(null); return; }
        if (!r.kg && r.kgPlan != null) r.kg = String(r.kgPlan);
        if (!r.reps && r.repsPlan && /^\d+$/.test(r.repsPlan)) r.reps = r.repsPlan;
        const now = Date.now();
        const last = Math.max(0, ...Object.values(state.sets[dIso]).flat().map((x) => x.t || 0));
        r.t = now;
        if (last && now - last < 15 * 60e3) r.rest = Math.round((now - last) / 1000);
        save(); onRest(it.rest ? it.rest * 60 : 90);
      });
    });
    box.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
      const rows = get();
      const r = { type: b.dataset.add, kgPlan: null, repsPlan: '', ...meta };
      if (b.dataset.add === 'échauffement') rows.unshift(r); else rows.push(r);
      save(); onRest(undefined);
    }));
  });
}

// Dernière séance du même exercice : règle prioritaire RPE ≤ 7 → +2,5 kg
export function suggestion(state, it, date) {
  const dIso = P.iso(date);
  const days = Object.keys(state.sets || {}).filter((d) => d < dIso && state.sets[d][it.id]?.some((r) => r.t && r.type !== 'échauffement')).sort();
  if (!days.length) return null;
  const d = days[days.length - 1];
  if ((date - P.fromIso(d)) / 864e5 > 10) return null;
  const work = state.sets[d][it.id].filter((r) => r.t && r.type !== 'échauffement');
  const kg = Math.max(...work.map((r) => num(r.kg) || 0));
  const rpes = work.map((r) => num(r.rpe)).filter((x) => x != null);
  if (!kg) return null;
  if (!rpes.length) return `Dernière fois : ${P.fmtKg(kg)} kg (sans RPE)`;
  const rpe = Math.max(...rpes);
  return rpe <= 7 ? `Le ${P.fmtDate(P.fromIso(d), false)} : ${P.fmtKg(kg)} kg à RPE ${P.fmtKg(rpe)} → ${P.fmtKg(kg + 2.5)} kg (RPE ≤ 7 : +2,5)` : `Le ${P.fmtDate(P.fromIso(d), false)} : ${P.fmtKg(kg)} kg à RPE ${P.fmtKg(rpe)} → même charge, ou la charge prévue si elle est plus haute`;
}

// ---------- Bilan de séance ----------
const POINTS = { squat: ['bracing', 'hanches', 'genoux'], bench: ['dorsaux', 'leg drive'], deadlift: ['bracing', 'slack'] };
const scale = (name, val, max, labels = '') => `<div class="scale" data-scale="${esc(name)}">${Array.from({ length: max }, (_, i) => `<button class="${Number(val) === i + 1 ? 'on' : ''}" data-v="${i + 1}">${i + 1}</button>`).join('')}${labels ? `<span class="meta">${labels}</span>` : ''}</div>`;

export function sessionFormHtml(state, dIso, s) {
  const f = state.sess?.[dIso] || {};
  const lifts = [...new Set(s.items.filter((i) => i && i.lift).map((i) => i.lift))];
  const pts = [...new Set(lifts.flatMap((l) => POINTS[l]))];
  const dur = f.debut && f.fin ? (() => { const [a, b] = [f.debut, f.fin].map((x) => x.split(':').map(Number)); const m = (b[0] * 60 + b[1]) - (a[0] * 60 + a[1]); return m > 0 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : ''; })() : '';
  return `<div class="card form" id="sessform">
    <div class="grid2"><label>Lieu<input data-s="lieu" value="${esc(f.lieu ?? s.lieu ?? '')}"></label>
    <label>Début<span class="row2"><input type="time" data-s="debut" value="${esc(f.debut || '')}"><button data-now="debut">maint.</button></span></label>
    <label>Fin<span class="row2"><input type="time" data-s="fin" value="${esc(f.fin || '')}"><button data-now="fin">maint.</button></span></label>
    <label>Durée<input disabled value="${dur}"></label></div>
    <div class="fl">RPE de séance (effort global)</div>${scale('rpe', f.rpe, 10)}
    <div class="fl">Qualité (technique, sensations)</div>${scale('qualite', f.qualite, 5)}
    ${pts.map((p) => `<div class="fl">${esc(p[0].toUpperCase() + p.slice(1))}</div>${scale('pt_' + p, f['pt_' + p], 5)}`).join('')}
    <div class="grid2"><label class="chk"><input type="checkbox" data-s="video" ${f.video ? 'checked' : ''}> Vidéo faite</label>
    <label>Lien ou nom du fichier<input data-s="videoLien" value="${esc(f.videoLien || '')}"></label>
    <label>Douleur : zone<input data-s="douleurZone" value="${esc(f.douleurZone || '')}" placeholder="aucune"></label>
    <label>Intensité 0-10<input inputmode="numeric" data-s="douleur" value="${esc(f.douleur ?? '')}"></label></div>
    ${num(f.douleur) > 0 ? '<div class="banner">Douleur : on arrête le mouvement en cause et on choisit l\'option réversible. Aiguë ou plus de 48 h : consulte.</div>' : ''}
    <label class="full">Notes<textarea data-s="notes">${esc(f.notes || '')}</textarea></label>
  </div>`;
}

// ---------- Journal du jour ----------
const LSIT = ['', 'appui bras tendus', 'tuck', 'une jambe', 'L-sit complet'];
export function wakeTarget(d) {
  const W = [['2026-12-08', '11:30'], ['2026-12-10', '11:00'], ['2026-12-12', '10:30'], ['2026-12-14', '10:00'], ['2026-12-16', '09:30'], ['2026-12-18', '09:00'], ['2026-12-20', '08:30']];
  let t = null; for (const [from, h] of W) if (P.iso(d) >= from) t = h; return t;
}
export function sleepHours(f) {
  if (!f?.coucher || !f?.lever) return null;
  const [a, b] = [f.coucher, f.lever].map((x) => x.split(':').map(Number));
  let m = (b[0] * 60 + b[1]) - (a[0] * 60 + a[1]); if (m <= 0) m += 1440;
  return Math.round(m / 6) / 10;
}

export function dayFormHtml(state, dIso) {
  const f = state.day?.[dIso] || {};
  const d = P.fromIso(dIso), tgt = wakeTarget(d), h = sleepHours(f);
  let leverCmp = '';
  if (tgt && f.lever) { const diff = (f.lever.split(':').map(Number).reduce((x, y) => x * 60 + y)) - tgt.split(':').map(Number).reduce((x, y) => x * 60 + y); leverCmp = diff <= 15 ? ' · lever tenu' : ` · ${diff} min après la cible (${tgt.replace(':', 'h')})`; }
  return `<div class="card form" id="dayform">
    <div class="grid2"><label>Coucher (veille)<input type="time" data-d="coucher" value="${esc(f.coucher || '')}"></label>
    <label>Lever${tgt ? ` (cible ${tgt.replace(':', 'h')})` : ''}<input type="time" data-d="lever" value="${esc(f.lever || '')}"></label></div>
    ${h ? `<div class="meta">Sommeil : ${P.fmtKg(h)} h${leverCmp}</div>` : ''}
    <div class="fl">Qualité du sommeil</div>${scale('d_sommeilQ', f.sommeilQ, 5)}
    <div class="fl">Énergie au réveil</div>${scale('d_energie', f.energie, 5)}
    <div class="grid2"><label>Équilibres (min)<input inputmode="numeric" data-d="eqMin" value="${esc(f.eqMin ?? '')}"></label>
    <label>Meilleur temps au mur (s)<input inputmode="numeric" data-d="eqMur" value="${esc(f.eqMur ?? '')}"></label>
    <label>Meilleur tenu libre (s)<input inputmode="numeric" data-d="eqLibre" value="${esc(f.eqLibre ?? '')}"></label>
    <label>Échelon L-sit<select data-d="lsit">${LSIT.map((l) => `<option ${f.lsit === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Marche (min)<input inputmode="numeric" data-d="marche" value="${esc(f.marche ?? '')}"></label></div>
    <div class="toggles">${[['mealprep', 'Meal prep'], ['fastfood', 'Fast-food'], ['alcool', 'Alcool']].map(([k, n]) => `<label class="chk"><input type="checkbox" data-d="${k}" ${f[k] ? 'checked' : ''}> ${n}</label>`).join('')}</div>
    <div class="fl">Faim (ressenti)</div>${scale('d_faim', f.faim, 5, '1 peu · 5 forte')}
  </div>`;
}

export function bindForms(root, state, dIso, save, rerender) {
  const sess = () => (state.sess[dIso] = state.sess[dIso] || {});
  const day = () => (state.day[dIso] = state.day[dIso] || {});
  root.querySelectorAll('[data-s]').forEach((i) => i.addEventListener('change', () => { sess()[i.dataset.s] = i.type === 'checkbox' ? i.checked : i.value; save(); if (['debut', 'fin', 'douleur'].includes(i.dataset.s)) rerender(); }));
  root.querySelectorAll('[data-now]').forEach((b) => b.addEventListener('click', () => { const n = new Date(); sess()[b.dataset.now] = `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; save(); rerender(); }));
  root.querySelectorAll('[data-d]').forEach((i) => i.addEventListener('change', () => { day()[i.dataset.d] = i.type === 'checkbox' ? i.checked : i.value; save(); if (['coucher', 'lever'].includes(i.dataset.d)) rerender(); }));
  root.querySelectorAll('.scale').forEach((sc) => sc.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    const k = sc.dataset.scale, v = Number(b.dataset.v);
    if (k.startsWith('d_')) { const o = day(); o[k.slice(2)] = o[k.slice(2)] === v ? null : v; } else { const o = sess(); o[k] = o[k] === v ? null : v; }
    save(); sc.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b && (k.startsWith('d_') ? day()[k.slice(2)] : sess()[k]) === v));
  })));
}

// ---------- Poids et nutrition ----------
export const CUT_END = '2027-02-22';
export const NUTRI_DEFAULT = { kcalTrain: 2150, kcalRest: 1900 };
export const nutri = (state) => ({ ...NUTRI_DEFAULT, ...(state.nutri || {}) });

export function weightAvg(state, d) {
  const vals = [];
  for (let i = 0; i < 7; i++) { const v = num(state.weight?.[P.iso(P.addDays(d, -i))]); if (v) vals.push(v); }
  return vals.length >= 4 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null;
}
export function lastWeight(state, d) {
  const k = Object.keys(state.weight || {}).filter((x) => x <= P.iso(d) && num(state.weight[x])).sort().pop();
  return k ? num(state.weight[k]) : null;
}
export const refWeight = (state, d) => weightAvg(state, d) || lastWeight(state, d) || 78.5;
export const protTarget = (state, d) => Math.round(2 * refWeight(state, d) / 5) * 5;

export function weightHtml(state, dIso, isTrain) {
  const d = P.fromIso(dIso), f = state.day?.[dIso] || {}, n = nutri(state);
  const w = num(state.weight?.[dIso]), avg = weightAvg(state, d), prev = weightAvg(state, P.addDays(d, -7));
  const cut = dIso < CUT_END, ref = refWeight(state, d);
  const kT = isTrain ? n.kcalTrain : n.kcalRest, pT = protTarget(state, d);
  const kcal = num(f.kcal), prot = num(f.prot);
  const delta = avg && prev ? avg - prev : null;
  const pct = delta != null ? delta / prev * 100 : null;
  let trend = '';
  if (pct != null) trend = ` · ${delta >= 0 ? '+' : ''}${P.fmtKg(Math.round(delta * 10) / 10)} kg sur 7 j (${pct.toFixed(1).replace('.', ',')} %)`;
  return `<div class="card form" id="wbox">
    <div class="fl">Poids du matin (au réveil, après les toilettes)</div>
    <div class="logrow"><input inputmode="decimal" id="wIn" placeholder="kg" value="${w ?? ''}"><button class="btn" id="wSave">Enregistrer</button></div>
    <p class="meta">${avg ? `Moyenne 7 j : <b>${P.fmtKg(avg)} kg</b>${trend}` : 'Moyenne 7 j dès 4 pesées dans la semaine.'}</p>
    <p class="meta">${cut ? `Sèche jusqu'au 22 févr. : perte cible ≈ ${P.fmtKg(Math.round(ref * 0.005 * 100) / 100)} kg/sem (0,5 %). Au-delà de 1 %/sem : +150 kcal. Stable deux semaines : −150 kcal.` : 'Pic : maintenance, poids stable.'}</p>
    <div class="grid2"><label>Calories (kcal)<input inputmode="numeric" data-d="kcal" value="${esc(f.kcal ?? '')}" placeholder="${kT}"></label>
    <label>Protéines (g)<input inputmode="numeric" data-d="prot" value="${esc(f.prot ?? '')}" placeholder="${pT}"></label></div>
    <p class="meta">Cible du jour (${isTrain ? 'entraînement' : 'repos'}) : <b>${kT} kcal</b>${kcal ? ` (${kcal - kT >= 0 ? '+' : ''}${kcal - kT})` : ''} · <b>${pT} g</b> de protéines${prot ? ` (${prot - pT >= 0 ? '+' : ''}${prot - pT})` : ''}</p>
    <details><summary class="meta">Régler les cibles caloriques</summary>
    <div class="grid2"><label>Jour d'entraînement<input inputmode="numeric" data-n="kcalTrain" value="${n.kcalTrain}"></label>
    <label>Jour de repos<input inputmode="numeric" data-n="kcalRest" value="${n.kcalRest}"></label></div>
    <p class="note">Point de départ = hypothèse, recalée chaque dimanche au bilan. La force passe avant la sèche. Fatigue persistante, vertiges, troubles du cycle, douleur articulaire : médecin.</p></details>
    <p class="note"><button class="link" id="wOff">${state.weightOff ? 'Reprendre la pesée' : 'Mettre la pesée en pause'}</button></p>
  </div>`;
}

export function bindWeight(root, state, dIso, save, rerender) {
  root.querySelector('#wSave')?.addEventListener('click', () => {
    const v = num(root.querySelector('#wIn').value);
    if (!v || v < 30 || v > 250) return;
    state.weight[dIso] = v; save(); rerender();
  });
  root.querySelectorAll('[data-n]').forEach((i) => i.addEventListener('change', () => { const v = num(i.value); if (!v) return; state.nutri = { ...nutri(state), [i.dataset.n]: Math.round(v) }; save(); rerender(); }));
  root.querySelectorAll('#wbox [data-d]').forEach((i) => i.addEventListener('change', () => rerender()));
  root.querySelector('#wOff')?.addEventListener('click', () => { state.weightOff = !state.weightOff; save(); rerender(); });
}

// ---------- Médias (IndexedDB) ----------
const DB = 'sgc2027-media';
function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('media', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export async function mediaPut(rec) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('media', 'readwrite'); t.objectStore('media').put(rec); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
export async function mediaAll() { const d = await db(); return new Promise((res, rej) => { const q = d.transaction('media').objectStore('media').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
export async function mediaDel(id) { const d = await db(); return new Promise((res) => { const t = d.transaction('media', 'readwrite'); t.objectStore('media').delete(id); t.oncomplete = res; }); }

export const MONTHLY = ['2027-01-03', '2027-02-07', '2027-03-07', '2027-04-04', '2027-05-02', '2027-06-06'];
export const MENS = [['taille', 'Tour de taille'], ['hanches', 'Hanches'], ['cou', 'Cou'], ['cuisse', 'Cuisse'], ['bras', 'Bras']];

// ---------- Calculs ----------
const RPE1 = { 10: 100, 9.5: 97.8, 9: 95.5, 8.5: 93.9, 8: 92.2, 7.5: 90.7, 7: 89.2, 6.5: 87.8, 6: 86.3 };
export function e1rm(kg, reps, rpe) {
  if (!kg || !reps) return null;
  if (reps === 1 && rpe) { const r = Math.max(6, Math.min(10, Math.round(rpe * 2) / 2)); return kg / (RPE1[r] / 100); }
  if (reps <= 10) return kg * (1 + reps / 30);
  return null;
}

export function allSets(state) {
  const out = [];
  for (const [d, items] of Object.entries(state.sets || {})) for (const [id, rows] of Object.entries(items)) for (const r of rows) if (r.t) out.push({ d, id, ...r, kgN: num(r.kg), repsN: num(r.reps), rpeN: num(r.rpe) });
  return out.sort((a, b) => (a.d < b.d ? -1 : 1));
}
