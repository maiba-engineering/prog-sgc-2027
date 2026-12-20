// Surcharge automatique : charge du jour calculée à partir de la dernière séance du même exercice.
// Barre (top sets, techniques) : règle RPE du cycle, écart au plan reporté d'une séance à l'autre.
// Back-offs : suivent le top set du jour (réalisé s'il est saisi, sinon calculé).
// Accessoires : double progression (haut de fourchette sur toutes les séries → cran suivant).
import * as P from './plan.js';

const num = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null; };
const LOOKBACK = 21; // jours : au-delà, on repart du plan
const BACKOFF = ['Directement après le top set.', 'Directement après le single.'];

// ---------- Supersets : un tableau de séries par exercice ----------
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function guessCat(name, fallback) {
  const n = name.toLowerCase();
  if (/triceps/.test(n)) return 'triceps';
  if (/leg |jambe|squat|fente|presse/.test(n)) return 'jambes';
  if (/curl/.test(n)) return 'biceps';
  if (/élévation|rear delt|oiseau|militaire/.test(n)) return 'delts';
  if (/développé|pompes|dips|écarté/.test(n)) return 'pecs';
  if (/tirage|rowing|traction|pullover|row\b|pulldown/.test(n)) return 'dos';
  return fallback;
}
export function subItems(it) {
  if (!it || it.kind !== 'acc' || !/^Superset /.test(it.name || '')) return [it];
  const names = it.name.replace(/^Superset /, '').split(' + ');
  const schemes = String(it.scheme || '').split(' + ');
  if (names.length !== 2 || schemes.length !== 2 || !schemes.every((s) => /^\d+\s*×/.test(s.trim()))) return [it];
  return names.map((n, i) => ({ ...it, id: `${it.id}.${i + 1}`, parent: it.id, name: cap(n.trim()), scheme: schemes[i].trim(), cat: guessCat(n, it.cat), finisher: null, note: null }));
}

// ---------- Lecture du plan et du journal ----------
function rpeRange(it) {
  const txt = `${it.scheme || ''} ${it.note || ''}`;
  const m = txt.match(/RPE\s*(\d+(?:[.,]5)?)(?:\s*-\s*(\d+(?:[.,]5)?))?/);
  if (!m) return null;
  const lo = num(m[1]), hi = m[2] ? num(m[2]) : lo;
  return [lo, hi];
}
function plannedReps(it) {
  const m = String(it.scheme || '').match(/×\s*(\d+)/);
  return m ? Number(m[1]) : null;
}
function repRange(it) {
  const m = String(it.scheme || '').match(/^(\d+)\s*×\s*(\d+)(?:\s*-\s*(\d+))?/);
  return m ? { sets: Number(m[1]), lo: Number(m[2]), hi: Number(m[3] || m[2]) } : null;
}
const isTop = (it) => /top set/.test(it.name || '') || (it.approx && /single/.test(it.name || ''));
const isBackoff = (it) => BACKOFF.includes(it.warmup);
const liftStep = (it) => (it.lift === 'bench' ? 2.5 : isTop(it) ? 5 : 2.5);
const liftDrop = (it, kg) => (it.lift === 'bench' ? kg - 2.5 : P.r25(kg * 0.95));
// Série prise en compte si validée (✓) ou si kg et reps sont saisis, même sans ✓.
const work = (rows) => (rows || []).filter((r) => r.type !== 'échauffement' && (r.t || (num(r.kg) && num(r.reps))));

// Dernière séance (avant la date) où l'exercice a des séries de travail validées.
function lastSession(state, id, dIso) {
  const days = Object.keys(state.sets || {}).filter((d) => d < dIso && work(state.sets[d][id]).length).sort();
  const d = days.pop();
  if (!d || (P.fromIso(dIso) - P.fromIso(d)) / 864e5 > LOOKBACK) return null;
  return { d, rows: work(state.sets[d][id]) };
}
function plannedOn(state, dIso, id) {
  const s = P.sessionFor(state, P.fromIso(dIso));
  const all = [...s.items, ...(s.daily || [])].filter(Boolean).flatMap((x) => [x, ...subItems(x)]);
  return all.find((x) => x.id === id) || null;
}
const fd = (d) => P.fmtDate(P.fromIso(d), false);
const kgT = (x) => `${P.fmtKg(x)} kg`;

// ---------- Barre : règle RPE ----------
function barbell(state, it, dIso) {
  const last = lastSession(state, it.id, dIso);
  if (!last) return null;
  const rows = last.rows.filter((r) => num(r.kg));
  if (!rows.length) return null;
  const lastKg = Math.max(...rows.map((r) => num(r.kg)));
  const atTop = rows.filter((r) => num(r.kg) === lastKg);
  const rpes = atTop.map((r) => num(r.rpe)).filter((x) => x != null);
  const rpe = rpes.length ? Math.max(...rpes) : null;
  const prevPlan = plannedOn(state, last.d, it.id);
  const tgtReps = prevPlan ? plannedReps(prevPlan) : null;
  const missed = tgtReps != null && rows.some((r) => num(r.reps) != null && num(r.reps) < tgtReps);
  const offset = prevPlan?.kg ? lastKg - prevPlan.kg : 0;
  const base = it.kg ? it.kg + offset : lastKg;
  const [lo, hi] = (prevPlan && rpeRange(prevPlan)) || rpeRange(it) || [8, 8];
  const repsTxt = atTop.map((r) => num(r.reps) ?? '?').join('/');
  const src = `${fd(last.d)} : ${kgT(lastKg)} × ${repsTxt}${rpe != null ? ` à RPE ${P.fmtKg(rpe)}` : ' sans RPE'}`;
  let kg, why;
  if (missed || (rpe != null && rpe >= 9.5)) { kg = Math.min(base, liftDrop(it, lastKg)); why = missed ? 'rep manquée' : 'RPE ≥ 9,5'; }
  else if (rpe == null) { kg = base; why = 'pas de RPE : écart au plan conservé'; }
  else if (rpe >= hi + 1) { kg = Math.min(base, lastKg); why = 'au-dessus de la cible : même charge'; }
  else if (rpe >= lo - 0.5) { kg = base; why = 'dans la cible'; }
  else { kg = base + liftStep(it); why = `RPE ≤ ${P.fmtKg(lo - 1)} : +${P.fmtKg(liftStep(it))}`; }
  kg = Math.max(20, P.r25(kg));
  return { kg, src, why, offset: it.kg ? kg - it.kg : 0 };
}

// ---------- Accessoires : double progression ----------
function accessory(state, it, dIso) {
  const rr = repRange(it);
  const last = lastSession(state, it.id, dIso);
  if (!rr || !last) return null;
  const inc = /halt[eè]re/i.test(it.name) ? 2 : 2.5;
  const withKg = last.rows.filter((r) => num(r.kg));
  const repsOf = (rs) => rs.map((r) => num(r.reps)).filter((x) => x != null);
  if (!withKg.length) {
    const reps = repsOf(last.rows);
    if (!reps.length) return null;
    return { kg: null, reps: String(Math.min(rr.hi, Math.min(...reps) + 1)), src: `${fd(last.d)} : ${reps.join('/')} reps`, why: '+1 rep sur la série la plus faible' };
  }
  const top = Math.max(...withKg.map((r) => num(r.kg)));
  const reps = repsOf(withKg.filter((r) => num(r.kg) === top)).slice(0, rr.sets);
  if (!reps.length) return null;
  const src = `${fd(last.d)} : ${kgT(top)} × ${reps.join('/')}`;
  if (reps.length >= rr.sets && reps.every((x) => x >= rr.hi)) return { kg: top + inc, reps: String(rr.lo), src, why: `haut de fourchette partout : +${P.fmtKg(inc)} kg` };
  if (rr.hi > rr.lo && reps[0] < rr.lo && top - inc > 0) return { kg: top - inc, reps: String(rr.lo), src, why: `1re série sous la fourchette : -${P.fmtKg(inc)} kg` };
  return { kg: top, reps: String(Math.min(rr.hi, Math.max(rr.lo, Math.min(...reps) + 1))), src, why: 'même charge, +1 rep visée' };
}

// ---------- Séance complète ----------
// sleepH : heures de sommeil de la nuit (null si non saisi). Renvoie de nouveaux items, le plan reste intact.
export function autoSession(state, s, date, sleepH = null) {
  if (state.autoOff || !s?.items) return s;
  const dIso = P.iso(date);
  const tops = {};
  const items = s.items.map((it) => {
    if (!it || !it.id || it.kind !== 'main') return it;
    if (isBackoff(it) && tops[it.lift]?.planned && it.kg) {
      const t = tops[it.lift];
      const done = work(state.sets?.[dIso]?.[t.id]).filter((r) => num(r.kg));
      let ref = t.kg, txt = `top set calculé ${kgT(t.kg)}`;
      if (done.length) {
        const k = Math.max(...done.map((r) => num(r.kg)));
        const bad = done.some((r) => num(r.rpe) >= 9.5) || (plannedReps(t) && done.some((r) => num(r.reps) != null && num(r.reps) < plannedReps(t)));
        ref = bad ? k * 0.95 : k; txt = `top set fait ${kgT(k)}${bad ? ', dur : -5 %' : ''}`;
      }
      const kg = Math.max(20, P.r25(it.kg * ref / t.planned));
      return kg === it.kg ? { ...it, auto: { txt: `Back-off : ${txt} → charge prévue` } } : { ...it, kg, kgPlanned: it.kg, auto: { txt: `Back-off : ${txt} → ${kgT(kg)} (prévu ${P.fmtKg(it.kg)})` } };
    }
    const r = barbell(state, it, dIso);
    let kg = r ? r.kg : it.kg;
    let txt = r ? `${r.src} → ${r.why}` : null;
    if (isTop(it) && kg && sleepH != null && sleepH < 5) { kg = P.r25(kg * 0.95); txt = `${txt ? txt + ' · ' : ''}sommeil < 5 h : -5 %`; }
    if (isTop(it)) tops[it.lift] = { id: it.id, kg: kg || it.kg, planned: it.kg || kg, scheme: it.scheme };
    if (!txt) return it;
    const out = { ...it, kg, auto: { txt: kg === it.kg ? `${txt} → charge prévue` : `${txt} → ${kgT(kg)}${it.kg ? ` (prévu ${P.fmtKg(it.kg)})` : ''}` } };
    if (kg !== it.kg) { out.kgPlanned = it.kg; delete out.kgMax; if (it.max && kg) { out.pct = Math.round(kg / it.max * 1000) / 10; if (it.warmup && !isBackoff(it) && /^barre × 8/.test(it.warmup)) out.warmup = P.warmupFor(Math.max(it.max, kg), kg / Math.max(it.max, kg) * 100); } }
    return out;
  });
  return { ...s, items };
}

// Sous-exercices d'accessoire avec leur charge du jour.
export function autoAcc(state, it, dIso) {
  if (state.autoOff || it.kind !== 'acc') return it;
  const r = accessory(state, it, dIso);
  return r ? { ...it, kgAuto: r.kg, repsAuto: r.reps, auto: { txt: `${r.src} → ${r.why}${r.kg ? ` : ${kgT(r.kg)}` : ''}` } } : it;
}
