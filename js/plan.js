// Génération du programme SGC 2027, jour par jour.
// Semaines du lundi au dimanche. S1 commence le lundi 7 déc. 2026 (première séance mardi 8).

const DAY = 864e5;
export const START = new Date(2026, 11, 7);
export const SGC_DATE = new Date(2027, 3, 24);
export const DEFAULT_MAX = { squat: 90, bench: 82.5, deadlift: 140 };
export const OLD_DEFAULT_MAX = { squat: 110, bench: 82.5, deadlift: 150 };

export const TESTS = [
  { id: 'fev', label: 'Test de février', lifts: { squat: [2027, 1, 20], bench: [2027, 1, 20], deadlift: [2027, 1, 21] }, target: { squat: 105, bench: 85, deadlift: 145 } },
  { id: 'c2', label: 'Contrôle 2', lifts: { squat: [2027, 2, 15], bench: [2027, 2, 15], deadlift: [2027, 2, 16] }, target: { squat: 125, bench: 95, deadlift: 175 } },
  { id: 'sgc', label: 'SGC', lifts: { squat: [2027, 3, 24], bench: [2027, 3, 24], deadlift: [2027, 3, 24] }, target: { squat: 130, bench: 100, deadlift: 180 } },
];

export const PHASES = {
  smolov: { name: 'Smolov (arrêté le 15 déc.)', color: '#e4572e' },
  recon: { name: 'Reconstruction', color: '#3a86ff' },
  fetes: { name: 'Fêtes : 2 séances/sem', color: '#5c7aa8' },
  testfev: { name: 'Affûtage + test de février', color: '#ffbe0b' },
  decharge: { name: 'Décharge et test', color: '#8d99ae' },
  b1: { name: 'Bloc 1 : force et volume', color: '#3a86ff' },
  examens: { name: 'Examens : maintien', color: '#5c7aa8' },
  vacances: { name: 'Vacances sans salle', color: '#8d99ae' },
  allegee: { name: 'Semaine allégée + contrôle 1', color: '#ffbe0b' },
  b2: { name: 'Bloc 2 : intensification', color: '#8338ec' },
  peak: { name: 'Peaking', color: '#ff006e' },
  legere: { name: 'Semaine légère', color: '#c9a227' },
  taper: { name: 'Affûtage', color: '#ffbe0b' },
  avant: { name: 'Avant le début', color: '#8d99ae' },
  apres: { name: 'Après le SGC', color: '#06d6a0' },
};

export const LIFT_NAMES = { squat: 'Squat', bench: 'Bench', deadlift: 'Deadlift' };
const DOW = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export const strip = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const dayIndex = (d) => Math.round((strip(d) - START) / DAY);
export const weekOf = (d) => Math.floor(dayIndex(d) / 7) + 1;
export const dow = (d) => (d.getDay() + 6) % 7;
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromIso = (s) => { const [y, m, dd] = s.split('-').map(Number); return new Date(y, m - 1, dd); };
export const fmtDate = (d, withDow = true) => `${withDow ? DOW[dow(d)].toLowerCase() + ' ' : ''}${d.getDate()}${d.getDate() === 1 ? 'er' : ''} ${MONTHS[d.getMonth()]}`;
export const dowName = (d) => DOW[dow(d)];
export const fmtKg = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
export const r25 = (x) => Math.round(x / 2.5) * 2.5;
export const weekStart = (w) => addDays(START, (w - 1) * 7);

// Périodes. Jusqu'au 15 déc. : Smolov (historique). Du 16 déc. au 21 févr. : cycle de reconstruction validé le 15 déc. 2026.
// Après le 21 févr. : ancien plan, à remplacer par la prog pré-SGC.
export const RECON_START = '2026-12-16', RECON_END = '2027-02-21';
const PERIODS = [
  ['2026-12-07', 'avant'], ['2026-12-15', 'smolov'], ['2026-12-20', 'recon', { k: 's0' }], ['2027-01-03', 'fetes'],
  ['2027-01-10', 'recon', { k: 's1' }], ['2027-01-24', 'examens'], ['2027-01-31', 'vacances'],
  ['2027-02-07', 'recon', { k: 's2' }], ['2027-02-14', 'recon', { k: 's3' }], ['2027-02-21', 'testfev'], ['2027-02-28', 'b2', { k: 'w1' }], ['2027-03-07', 'b2', { k: 'w2' }], ['2027-03-14', 'b2', { k: 'w3' }],
  ['2027-03-21', 'b2', { k: 'w4' }], ['2027-03-28', 'peak', { k: 'p1' }], ['2027-04-04', 'peak', { k: 'p2', ferie: true }],
  ['2027-04-11', 'peak', { k: 'p3', final: true }], ['2027-04-18', 'legere'], ['2027-04-24', 'taper'],
];

// Charges validées le 7 déc. 2026 (document 01, section 5). [pourcentage, schéma]
const LOADS = {
  rep: { sqH: [80, '5 × 3'], bA: [80, '4 × 4'], bB: [75, '5 × 5'], dlH: [80, '5 × 3'], cg: 68 }, // cg = pin press bas (sam) / Larsen (mer)
  j4: { sqH: [82.5, '5 × 3'], bA: [82, '4 × 4'], bB: [76, '5 × 5'], dlH: [82, '5 × 3'], sqP: [72, '4 × 4'], sqT: 65, bT: [65, '8 × 2'], dlT: 65, cg: 68 },
  ex: { sqH: [82.5, '3 × 3'], bA: [80, '3 × 4'], bB: [75, '4 × 5'], dlH: [82, '3 × 3'], sqP: [72, '3 × 3'], bT: [65, '6 × 2'] },
  f1: { sqH: [85, '5 × 3'], bA: [82, '4 × 4'], bB: [77, '5 × 5'], dlH: [83, '5 × 3'], sqP: [72, '4 × 4'], sqT: 65, bT: [67.5, '8 × 2'], dlT: 67.5, cg: 70 },
  f8: { sqH: [87.5, '5 × 3'], bA: [85, '4 × 4'], bB: [78, '5 × 5'], dlH: [85, '5 × 3'], sqP: [72, '4 × 4'], sqT: 65, bT: [70, '8 × 2'], dlT: 70, cg: 70 },
  w1: { sqH: [86, '4 × 2'], bA: [85, '4 × 3'], bB: [80, '5 × 3'], lars: 72, dlH: [86, '3 × 2'], sqP: [75, '4 × 3'], sqT: 70, bT: [70, '6 × 2'], dlT: 70, wo: 105 },
  w2: { sqH: [87, '4 × 2'], bA: [86, '4 × 3'], bB: [81, '5 × 3'], lars: 73, dlH: [87, '3 × 2'], sqP: [75, '4 × 3'], sqT: 70, bT: [72, '6 × 2'], dlT: 72, wo: 105 },
  w3: { sqH: [88, '4 × 2'], bA: [87, '4 × 3'], bB: [82, '5 × 3'], lars: 75, dlH: [88, '3 × 2'], sqP: [75, '4 × 3'], sqT: 70, bT: [75, '6 × 2'], dlT: 75, wo: 110 },
  w4: { sqH: [85, '3 × 2'], bA: [83, '3 × 3'], bB: [80, '5 × 3'], lars: 72, dlH: [85, '2 × 2'], sqP: [75, '4 × 3'], sqT: 70, bT: [70, '6 × 2'], dlT: 70, wo: 110, test: 'c2' },
};
const PROG = 'Règle : RPE ≤ 7 sur les séries principales → +2,5 kg la semaine suivante. Au-dessus de la cible deux fois de suite → même charge.';

export function periodOf(d) {
  const t = iso(d);
  for (const [until, phase, opts] of PERIODS) if (t <= until) return { phase, ...(opts || {}) };
  return { phase: 'apres' };
}
export const phaseOfWeek = (w) => periodOf(addDays(weekStart(w), 2)).phase;

// ---------- Maxima et tests ----------
const testDate = (a) => new Date(a[0], a[1], a[2]);

export function maxAt(state, lift, date) {
  let m = Number(state.start?.[lift]) || DEFAULT_MAX[lift];
  for (const t of TESTS) {
    const td = t.lifts[lift];
    const v = Number(state.tests?.[t.id]?.[lift]);
    if (td && v && strip(date) > testDate(td)) m = v;
  }
  return m;
}

export function testTotal(state, id) {
  const r = state.tests?.[id] || {};
  const vals = ['squat', 'bench', 'deadlift'].map((l) => Number(r[l]));
  return vals.every((v) => v > 0) ? vals.reduce((a, b) => a + b, 0) : null;
}

// Ajustements déclenchés par les contrôles (règles du document 02)
export function flags(state, date) {
  const f = { muOnce: false, acc80: false, sqPauseSat: false, sqTempo: false, benchVol: false, dlFloor: false, noGymVolume: false, notes: [] };
  const d = strip(date);
  const c1 = state.tests?.c1 || {}, c2 = state.tests?.c2 || {};
  if (d > new Date(2027, 1, 21) && state.tests?.c1) {
    const t1 = testTotal(state, 'c1');
    if (t1 !== null && t1 < 370) { f.muOnce = true; f.acc80 = true; f.notes.push(`Contrôle 1 à ${fmtKg(t1)} (< 370) : un seul créneau de muscle-up par semaine, accessoires à -20 %.`); }
    if (Number(c1.squat) && Number(c1.squat) < 120) { f.sqPauseSat = true; f.notes.push('Squat < 120 au contrôle 1 : le squat léger du samedi devient un 2e squat avec pause.'); }
    if (Number(c1.bench) && Number(c1.bench) <= 85) { f.benchVol = true; f.notes.push('Bench ≤ 85 au contrôle 1 : la poussée verticale du mercredi devient un bench en volume 4 × 5 à 70 %.'); }
    if (Number(c1.deadlift) && Number(c1.deadlift) <= 160) { f.dlFloor = true; f.notes.push('Deadlift ≤ 160 au contrôle 1 : deadlift technique du vendredi = pause à 2-3 cm du sol 3 × 2 à 75 % + 6 speed pulls à 65 %.'); }
  }
  if (d > new Date(2027, 2, 16)) {
    const t2 = testTotal(state, 'c2');
    if (t2 !== null && t2 < 385) { f.noGymVolume = true; f.notes.push(`Contrôle 2 à ${fmtKg(t2)} (< 385) : muscle-up supprimé, équilibres à 10-15 min légers. Objectif principal 400.`); }
    else if (t2 !== null && t2 < 395) f.notes.push(`Contrôle 2 à ${fmtKg(t2)} : objectif principal 400, 410 en version ambitieuse.`);
    else if (t2 !== null) f.notes.push(`Contrôle 2 à ${fmtKg(t2)} (≥ 395) : objectif principal 410.`);
    if (Number(c2.squat) && Number(c2.squat) < 125) { f.sqPauseSat = true; f.notes.push('Squat < 125 au contrôle 2 : squat avec pause à la place du squat léger.'); }
  }
  return f;
}

// ---------- Constructeurs d'items ----------
// kind : main (barre, chargé et loggable), skill, acc (accessoire), routine, info, test
export function warmupFor(max, topPct) {
  const steps = [[40, 5], [55, 3], [65, 2], [75, 1], [82.5, 1], [88, 1], [92.5, 1]];
  const out = ['barre × 8'];
  for (const [p, reps] of steps) if (p <= topPct - 5) out.push(`${fmtKg(r25(max * p / 100))} × ${reps}`);
  return out.join(' · ');
}

function main(ctx, id, name, lift, pct, scheme, extra = {}) {
  const max = maxAt(ctx.state, lift, ctx.date);
  const kg = pct ? r25(max * pct / 100) : extra.kg;
  return {
    id, kind: 'main', name, lift, scheme, pct, kg, max,
    warmup: extra.warmup ?? (kg ? warmupFor(max, pct || (kg / max) * 100) : null),
    note: extra.note, cue: extra.cue ?? lift, rest: extra.rest ?? 3, sub: extra.sub,
  };
}

function single(ctx, id, name, lift, rpeLabel, pctEst, extra = {}) {
  const max = maxAt(ctx.state, lift, ctx.date);
  return {
    id, kind: 'main', name, lift, scheme: `1 × 1 ${rpeLabel}`, pct: pctEst, kg: r25(max * pctEst / 100), max, approx: true,
    warmup: warmupFor(max, pctEst), note: extra.note, cue: lift, rest: 4,
  };
}

const ACC_FACTOR = { smolov: 1, b1: 1, b2: 1, peak: 1 };
function acc(ctx, id, name, sets, reps, cat, finisher = null, extra = {}) {
  const ph = ctx.phase;
  if (ph === 'taper') return null;
  let s = sets;
  if (ph === 'b2') s = Math.max(1, sets - 1);
  if (ph === 'peak') {
    if (!['triceps', 'dos', 'tronc'].includes(cat)) return null;
    s = Math.max(1, Math.ceil(sets / 2));
  }
  let fin = null;
  if (finisher) {
    if (ph === 'smolov' || ph === 'b1') fin = finisher;
    else if (ph === 'b2' && !ctx.finUsed) { fin = finisher; ctx.finUsed = true; }
  }
  return { id, kind: 'acc', name, scheme: `${s} × ${reps}`, finisher: fin, cat, note: extra.note, cue: extra.cue, rest: extra.rest ?? 1.5 };
}

const skill = (id, name, detail, extra = {}) => ({ id, kind: 'skill', name, scheme: detail, note: extra.note, cue: extra.cue, rest: extra.rest });
const routine = (id, name, detail, cue) => ({ id, kind: 'routine', name, scheme: detail, cue });
const info = (name, detail) => ({ kind: 'info', name, scheme: detail });

// Activations (fiche technique, section 0). La 1re de la séance est complète, les suivantes en version courte.
// Bouygues : pas de poulie (mini-band et long élastique).
function act(ctx, lift) {
  ctx.acts = (ctx.acts || 0) + 1;
  const short = ctx.acts > 1, bg = ctx.gym === 'bouygues';
  const T = {
    squat: {
      full: `10-12 min : 90/90 + couch stretch · psoas march mini-band, hip airplane · pont fessier mini-band, pas latéraux · ${bg ? 'Spanish squat élastique 2 × 20 s' : 'leg extension à vide 1 × 15'}, RDL haltères léger 1 × 8 · crocodile, maintiens ceinture 2 × 10 s · dislocates, rotations externes · montée, un cue par série`,
      short: 'Version courte : 90/90 + couch stretch, pont fessier mini-band + pas latéraux, montée',
    },
    bench: {
      full: `${bg ? 'Scap pull-ups 1 × 8 + tirage bras tendus élastique 1 × 15' : 'Lat pulldown léger 1 × 12 + tirage bras tendus poulie 1 × 12'} · extensions thoraciques 1 × 10 · leg drive : 2 séries à vide, pousser le sol 3 s avant de décrocher · montée barre × 10, 40 × 5, 50 × 3, 60 × 2`,
      short: `Version courte : ${bg ? 'scap pull-ups + tirage bras tendus élastique' : 'lat pulldown léger + tirage bras tendus poulie'}, leg drive à vide, montée`,
    },
    deadlift: {
      full: 'Hip hinge au bâton 1 × 10 · hip thrust 2 × 10, pause 2 s · tirage bras tendus élastique 1 × 15 · slack pulls 2 × 3, tension 2 s · montée',
      short: 'Version courte : hip hinge 1 × 10, tirage bras tendus élastique 1 × 15, montée',
    },
  }[lift];
  const name = { squat: 'Activation squat', bench: 'Activation bench', deadlift: 'Activation deadlift' }[lift];
  return routine(`act-${lift}`, name, short ? T.short : T.full, { squat: 'actSquat', bench: 'actBench', deadlift: 'actDl' }[lift]);
}
const actSquat = (ctx) => act(ctx, 'squat');
const actBench = (ctx) => act(ctx, 'bench');
const actDl = (ctx) => act(ctx, 'deadlift');

// ---------- Séances ----------
export function sessionFor(state, date) {
  const d = strip(date);
  const w = weekOf(d), wd = dow(d), per = periodOf(d), phase = per.phase;
  const ctx = { state, date: d, w, wd, phase, idx: per.idx ?? 0, per, finUsed: false };
  ctx.gym = ['decharge', 'allegee', 'legere'].includes(phase) || per.reprise || wd >= 5 || (phase === 'smolov' && wd === 3) ? 'bouygues' : 'ldv';
  const fl = flags(state, d);
  ctx.flags = fl;
  let s;
  if (phase === 'avant') s = { title: 'Avant le début', type: 'rest', items: [info('Mardi 8 décembre', 'Première séance : Smolov J1.')] };
  else if (phase === 'apres') s = { title: d <= new Date(2027, 4, 2) ? 'Semaine sans barre' : 'Après le SGC', type: 'rest', items: [d <= new Date(2027, 4, 2) ? info('Récupération', 'Marche, équilibres, mobilité. Aucune barre jusqu\'au 2 mai.') : info('Plan post-SGC', 'Haltérophilie, crossfit, 5 km, explosivité, composition corporelle pour le 20 juin, en tenant compte des examens du 18 au 23 mai.')] };
  else if (phase === 'smolov') s = smolovDay(ctx);
  else if (iso(d) >= RECON_START && iso(d) <= RECON_END) s = reconDay(ctx);
  else if (phase === 'decharge') s = dechargeDay(ctx);
  else if (phase === 'vacances') s = vacancesDay(ctx);
  else if (phase === 'examens') s = examensDay(ctx);
  else if (phase === 'allegee') s = allegeeDay(ctx);
  else if (phase === 'legere') s = legereDay(ctx);
  else if (per.reprise) s = repriseDay(ctx);
  else if (per.final) s = finalPeakDay(ctx);
  else if (phase === 'taper') s = taperDay(ctx);
  else s = typeDay(ctx);

  s.week = w; s.phase = phase; s.date = d; s.flags = fl;
  if (s.type !== 'rest' && !s.lieu && ['smolov', 'b1', 'b2', 'peak', 'examens'].includes(phase)) s.lieu = ctx.gym === 'bouygues' ? 'Bouygues' : 'Lieu de Vie';
  s.daily = dailyItems(ctx, s);
  if (['b1', 'b2', 'peak'].includes(phase) && s.type !== 'rest') s.banner = [...(s.banner || []), ...fl.notes];
  return s;
}

function dailyItems(ctx, s) {
  const { phase, w } = ctx;
  let eq = '20 min';
  if (phase === 'peak' || phase === 'taper' || phase === 'legere') eq = '15 min';
  if (phase === 'examens' || (phase === 'taper' && ctx.wd === 3)) eq = '10 min';
  if (ctx.flags.noGymVolume) eq = '10-15 min, léger';
  const out = [];
  if (!(phase === 'taper' && ctx.wd >= 4 && ctx.wd <= 5) && w <= 20) {
    const prep = 'Préparation 4 min · ';
    const hs = 'handstand 10-12 min (ligne au mur, sorties du mur, lancers libres)';
    let eqTxt;
    if (s.benchHeavy) eqTxt = prep + 'ligne au mur et lancers seulement (jour de bench lourd)';
    else if (ctx.wd === 6) eqTxt = 'Séance libre légère';
    else if ([0, 2, 4].includes(ctx.wd)) eqTxt = prep + hs + ' · compression 4 min';
    else eqTxt = prep + hs + ' · L-sit 4 min';
    out.push(routine('equilibres', `Équilibres ${eq}`, eqTxt, 'equilibres'));
    out.push(routine('mob-hanche', 'Mobilité de hanche 10 min', '90/90 · couch stretch · goblet profond · cossack lent · frog · pancake/pike · chevilles 2 × 10/côté', 'mobHanche'));
  }
  const WAKE = [['2026-12-08', '11h30'], ['2026-12-10', '11h'], ['2026-12-12', '10h30'], ['2026-12-14', '10h'], ['2026-12-16', '9h30'], ['2026-12-18', '9h'], ['2026-12-20', '8h30']];
  let wake = null;
  for (const [from, h] of WAKE) if (iso(ctx.date) >= from) wake = h;
  if (wake) out.unshift(routine('lever', `Lever ${wake}`, `Point fixe, week-end compris. Lumière dehors 15-30 min dès le réveil. Dernier café à 15h, pas de café avant la séance (shot de gingembre si besoin${ctx.phase === 'taper' && ctx.wd === 5 ? ' ; café autorisé aujourd\'hui' : ''}).`, 'sommeil'));
  out.push(routine('marche', 'Marche', phase === 'peak' || phase === 'taper' || ctx.date >= new Date(2027, 2, 15) ? 'Habitudes conservées, sans mouvement supplémentaire orienté perte de gras' : '10-15 min après déjeuner et dîner, trajets à pied, appels en marchant', 'marche'));
  return out;
}

function restDay(title, items = [], extra = {}) { return { title, type: 'rest', items, ...extra }; }

function tronc(ctx) {
  const v = ctx.wd === 4 ? 'B' : 'C';
  return v === 'B'
    ? skill('tronc-B', 'Circuit de tronc, version B (RPE 6)', 'Dead bug 3 × 8/côté · Pallof press 3 × 10 · gainage latéral 3 × 30 s · suitcase carry 3 × 20 m/côté')
    : skill('tronc-C', 'Circuit de tronc, version C (RPE 6)', 'McGill big 3 3 × 10 s × 5 · hollow hold 3 × 20 s · Copenhague 3 × 15 s · crocodile 2 × 5');
}

// ----- S1-S2 : Smolov -----
const SMOLOV = {
  1: { id: 'J1', scheme: '4 × 9', pct: 70, kg: [77.5, 87.5] },
  3: { id: 'J2', scheme: '5 × 7', pct: 75, kg: [82.5, 92.5] },
  5: { id: 'J3', scheme: '7 × 5', pct: 80, kg: [87.5, 97.5] },
  6: { id: 'J4', scheme: '10 × 3', pct: 85, kg: [92.5, 102.5] },
};

const ss = (id, name, scheme, finisher = null, note) => ({ id, kind: 'acc', name, scheme, finisher, note, rest: 1.5 });

function smolovDay(ctx) {
  const { w, wd } = ctx;
  if (wd === 0) return restDay('Repos', [tronc(ctx)]);
  if (wd === 4) return restDay('Repos', [tronc(ctx)]);
  if (wd === 2) {
    return {
      title: 'S5 · Gym, bras et tronc', type: 'train', lieu: 'Lieu de Vie, 17h-18h20', items: [
        skill('mu', 'Progression muscle-up 15 min', 'Suspension false grip, transition aux anneaux bas', { cue: 'mu' }),
        ss('reverse-pec', 'Reverse pec deck', '2 × 15'),
        ss('pushdown-corde', 'Pushdown corde', '3 × 12', 'dropset + lengthened partials'),
        ss('ss-legs', 'Superset leg curl + leg extension', '2 × 12-15 à RPE 7', null, w === 2 ? 'Retirés cette semaine si le J2 de S1 a paru plus dur que le J1. Pas de finisher pendant Smolov.' : 'Pas de finisher pendant Smolov.'),
        ss('crunch-poulie', 'Crunch poulie', '3 × 12'),
        ss('crunch-obl', 'Crunch oblique poulie', '3 × 12/côté'),
        ss('releves', 'Relevés de jambes', '3 × 10'),
        ss('rot-ext', 'Rotations externes', '2 × 15'),
        ss('mollets', 'Mollets + relevés de tibial', '3 × 12-15'),
      ],
    };
  }
  const sm = SMOLOV[wd];
  const kg = sm.kg[w - 1];
  const warm = sm.id === 'J1' || sm.id === 'J2' ? '50 % (55) × 5 · 60 % (65) × 3' : '50 % (55) × 5 · 65 % (72,5) × 3 · 75 % (82,5) × 1';
  const notes = ['Repos 3 min entre les séries. Une série filmée.', 'Reps manquées : fin de série à -5 kg.'];
  if (sm.id === 'J1') notes.push('Si la position casse sur les dernières reps : série arrêtée à 7, charge maintenue.');
  if (sm.id === 'J4' && w === 2) notes.push('Si le J3 d\'hier était à RPE ≥ 9,5 : J4 à 97,5.');
  if (w === 1 && sm.id === 'J4') notes.push('Revois les vidéos de la semaine : position qui casse = bascule sur squat 3×/sem avec pause et tempo à 70-80 %.');
  const sq = { id: 'squat-smolov', kind: 'main', name: `Squat · Smolov ${sm.id}`, lift: 'squat', scheme: sm.scheme, pct: sm.pct, kg, max: 110, warmup: warm, note: notes.join(' '), cue: 'squat', rest: 3, fixedPct: w === 1 ? `${sm.pct} %` : `${sm.pct} % + 10 kg` };
  const items = [actSquat(ctx), sq];
  const benchA = 65 + (w - 1) * 2.5, benchB = 62.5 + (w - 1) * 2.5;
  const prog = w === 2 ? '+2,5 kg si RPE ≤ 8 en S1, sinon charge de S1.' : undefined;
  if (wd === 1) {
    items.push(actBench(ctx),
      single(ctx, 'bench-single', 'Bench lourd A · single', 'bench', 'RPE 8', 92),
      { id: 'bench-a', kind: 'main', name: 'Bench lourd A · séries', lift: 'bench', scheme: '4 × 4', kg: benchA, pct: 80, max: 82.5, warmup: 'Directement après le single.', note: prog, cue: 'bench', rest: 3 },
      skill('tractions-int', 'Tractions intensité', `Montée en 3 séries, puis 4 × 3-5 lestées à RPE 8 (départ +2,5 kg${w === 2 ? ' ; +1,25/+2,5 si 4 × 5 propres en S1' : ''})`, { cue: 'tractions', rest: 3 }),
      ss('ss-lat-rear', 'Superset lat pulldown + rear delt fly poulie', '3 × 10 + 3 × 15'),
      ss('ss-row-push', 'Superset rowing poulie assis + pushdown barre', '3 × 10 + 3 × 12'),
      ss('lat-raise', 'Élévations latérales poulie', '3 × 12-15', 'dropset + lengthened partials'));
    return { title: 'S1 · Smolov J1 + bench lourd A', type: 'train', lieu: 'Lieu de Vie, 18h-20h30', items, benchHeavy: true, banner: ['Séance longue (~2 h 15) : si le temps manque, coupe la 3e série des supersets.'] };
  }
  if (wd === 3) {
    items.push(actDl(ctx),
      { id: 'dl-tech', kind: 'main', name: 'Deadlift technique', lift: 'deadlift', scheme: '3 × 4-5', kg: 87.5, max: 150, pct: 58, note: 'RPE 6. Pas de deadlift lourd pendant Smolov.', cue: 'deadlift', rest: 2, warmup: 'barre × 8 · 60 × 5 · slack pulls dans l\'activation' },
      { id: 'bench-tech', kind: 'main', name: 'Bench technique · pause 2 s', lift: 'bench', scheme: '5 × 4', kg: 52.5, kgMax: 55, max: 82.5, pct: 65, note: '52,5-55 kg, pause 2 s sur la poitrine.', cue: 'bench', rest: 2, warmup: 'barre × 10 · 40 × 5' },
      skill('mu', 'Progression muscle-up 15 min', 'Tractions hautes au sternum, tractions en false grip', { cue: 'mu' }),
      ss('curl-inc', 'Curl incliné haltères', '3 × 10-12', 'dropset ou rest-pause'));
    return { title: 'S2 · Smolov J2 + techniques', type: 'train', lieu: 'Bouygues, 20h-22h', items };
  }
  if (wd === 5) {
    items.push(actBench(ctx),
      { id: 'bench-b', kind: 'main', name: 'Bench lourd B', lift: 'bench', scheme: '5 × 5', kg: benchB, pct: 75, max: 82.5, note: prog, cue: 'bench', rest: 3 },
      { id: 'larsen', kind: 'main', name: 'Larsen press', lift: 'bench', scheme: '3 × 5', kg: null, note: 'Charge à RPE 7-8', cue: 'bench', rest: 2 },
      skill('tractions-vol', 'Tractions volume', 'Au poids de corps (cycle russe)', { cue: 'tractions' }),
      ss('pendlay', 'Pendlay row', '4 × 8'),
      ss('ss-bras', 'Superset curl marteau + extensions triceps allongée haltères', '3 × 10-12 + 3 × 10-12, 60 s entre tours', 'pompes diamant à 1 rep de l\'échec'));
    return { title: 'S3 · Smolov J3 + bench lourd B', type: 'train', lieu: 'Bouygues, 16h-18h', items, benchHeavy: true, banner: ['Bouygues : pas de poulie. Séance ~1 h 58.'] };
  }
  // dimanche
  items.push(actDl(ctx),
    { id: 'dl-tech-pause', kind: 'main', name: 'Deadlift technique · pause sous le genou', lift: 'deadlift', scheme: '3 × 4', kg: 85, max: 150, pct: 57, note: 'Pause 1-2 s sous le genou, position tenue.', cue: 'deadlift', rest: 2 },
    skill('hspu', 'Progression HSPU', '4 × 3-5 à l\'échelon en cours', { cue: 'hspu' }),
    ss('row-uni', 'Rowing unilatéral haltère', '3 × 10-12', 'dropset + lengthened partials'),
    ss('ss-row-chin', 'Superset rowing haltères buste appuyé (prise neutre, coudes ouverts) + chin-ups', '3 × 12 + 3 × (max - 2)', null, 'Chin-ups : 2 séries si coudes ou biceps douloureux après samedi.'));
  return { title: 'S4 · Smolov J4 + deadlift technique', type: 'train', lieu: 'Bouygues, 16h-18h', items, banner: ['Équilibres à la maison avant la séance. Bouygues : pas de poulie. ~2 h.'] };
}

// ----- 21-27 déc. : décharge -----
function dechargeDay(ctx) {
  const { wd } = ctx;
  const base = { banner: ['Salles fermées jusqu\'au 3 janvier. Pas de finisher pendant la décharge.'] };
  if (wd === 5) return {
    title: 'Décharge · rappel léger (Bouygues)', type: 'train', ...base, items: [
      actSquat(ctx), main(ctx, 'squat-dl', 'Squat', 'squat', 60, '2 × 2'),
      actBench(ctx), main(ctx, 'bench-dl', 'Bench', 'bench', 60, '2 × 2', { note: 'Rien d\'autre.' }),
    ],
  };
  if (wd === 6) {
    const t = testDay(ctx, 'smolov', ['squat'], 'Test squat · sortie de Smolov (Bouygues 16h-18h)');
    t.items.find((i) => i.kind === 'test').warmup = 'barre × 8 · 60 × 5 · 80 × 3 · 95 × 1 · 105 × 1 · 112,5 × 1, puis tentative';
    return t;
  }
  if (wd === 2) return { title: 'Décharge · poids de corps léger (maison)', type: 'light', ...base, items: [skill('pdc-dl', 'Séance légère au poids de corps', 'Pompes, gainage, dead bug : 2-3 tours faciles')] };
  return restDay('Repos (maison)', [skill('mobilite', 'Mobilité', 'Équilibres, mobilité, marche')], base);
}

// ----- 28 déc. - 3 janv. : reprise du bloc 1 (Bouygues week-end) -----
function repriseDay(ctx) {
  const { wd } = ctx, L = LOADS.rep;
  const base = { banner: ['Salles SUAPS fermées : Bouygues le week-end 16h-18h, séance de 1 h 50 maximum. ' + PROG] };
  if (wd === 5) return {
    title: 'Reprise · squat lourd + bench lourd A', type: 'train', benchHeavy: true, lieu: 'Bouygues, 16h-18h', ...base, items: [
      actSquat(ctx), main(ctx, 'squat-heavy', 'Squat lourd', 'squat', L.sqH[0], L.sqH[1]),
      actBench(ctx), single(ctx, 'bench-single', 'Bench lourd A · single', 'bench', 'RPE 8', 92), main(ctx, 'bench-a', 'Bench lourd A · séries', 'bench', L.bA[0], L.bA[1], { warmup: 'Directement après le single.' }),
    ],
  };
  if (wd === 6) return {
    title: 'Reprise · deadlift lourd + bench lourd B', type: 'train', benchHeavy: true, lieu: 'Bouygues, 16h-18h', ...base, items: [
      actDl(ctx), main(ctx, 'dl-heavy', 'Deadlift lourd', 'deadlift', L.dlH[0], L.dlH[1]),
      actBench(ctx), main(ctx, 'bench-b', 'Bench lourd B', 'bench', L.bB[0], L.bB[1]),
      main(ctx, 'pin-press', 'Pin press bas', 'bench', L.cg, '3 × 4', { note: 'Sécurités à 2-3 cm de la poitrine.' }),
    ],
  };
  return restDay('Repos (salles fermées)', [skill('tractions-maison', 'Tractions si barre disponible', 'Cycle russe léger ou 4 × 3-5, RPE 7', { cue: 'tractions' })], { banner: ['Salles SUAPS fermées jusqu\'au 3 janvier.'] });
}

// ----- 11-24 janv. : examens, maintien -----
function examensDay(ctx) {
  const { wd } = ctx, L = LOADS.ex;
  const base = { lieu: 'Lieu de Vie', banner: ['Examens : 1 h 15 maximum, mouvements principaux uniquement, pas de tractions ni de muscle-up. Les études passent d\'abord.'] };
  if (wd === 0) return { title: 'Maintien · squat + bench lourd A', type: 'train', benchHeavy: true, ...base, items: [actSquat(ctx), main(ctx, 'squat-heavy', 'Squat lourd', 'squat', L.sqH[0], L.sqH[1]), actBench(ctx), single(ctx, 'bench-single', 'Bench lourd A · single', 'bench', 'RPE 8', 92), main(ctx, 'bench-a', 'Bench lourd A · séries', 'bench', L.bA[0], L.bA[1], { warmup: 'Directement après le single.' })] };
  if (wd === 2) return { title: 'Maintien · deadlift + bench lourd B', type: 'train', benchHeavy: true, ...base, items: [actDl(ctx), main(ctx, 'dl-heavy', 'Deadlift lourd', 'deadlift', L.dlH[0], L.dlH[1]), actBench(ctx), main(ctx, 'bench-b', 'Bench lourd B', 'bench', L.bB[0], L.bB[1])] };
  if (wd === 4) return { title: 'Maintien · squat pause + bench technique', type: 'train', ...base, items: [actSquat(ctx), main(ctx, 'squat-pause', 'Squat avec pause, tempo', 'squat', L.sqP[0], L.sqP[1], { note: '3 s à la descente, 2 s de pause.' }), actBench(ctx), main(ctx, 'bench-tech', 'Bench technique · pause', 'bench', L.bT[0], L.bT[1])] };
  return restDay('Repos (révisions)', [], { banner: base.banner });
}

// ----- 15-21 févr. : semaine allégée + contrôle 1 -----
function allegeeDay(ctx) {
  const { wd } = ctx;
  const base = { banner: ['Salles SUAPS fermées. Semaine allégée avant le contrôle 1.'] };
  if (wd === 5) return { ...testDay(ctx, 'c1', ['squat', 'bench'], 'Contrôle 1 · squat et bench'), lieu: 'Bouygues, 16h-18h' };
  if (wd === 6) return { ...testDay(ctx, 'c1', ['deadlift'], 'Contrôle 1 · deadlift'), lieu: 'Bouygues, 16h-18h' };
  if (wd === 1) return {
    title: 'Rappel léger (si Bouygues accessible en semaine)', type: 'light', lieu: 'Bouygues, sinon maison', ...base, items: [
      actSquat(ctx), main(ctx, 'squat-al', 'Squat', 'squat', 70, '3 × 2'),
      actBench(ctx), main(ctx, 'bench-al', 'Bench', 'bench', 70, '3 × 2'),
      main(ctx, 'dl-al', 'Deadlift', 'deadlift', 70, '2 × 2'),
      info('Sans accès', 'Maison : poids de corps léger (pompes, gainage creux, dead bug), 2-3 tours faciles.'),
    ],
  };
  return restDay('Repos', [], base);
}

// ----- 5-11 avril : dernière semaine de peaking -----
function finalPeakDay(ctx) {
  const { wd, state, date } = ctx;
  if (wd === 0) return {
    title: 'Peaking · squat pause + bench technique', type: 'train', lieu: 'Lieu de Vie, 16h30-18h30', items: [
      actSquat(ctx), walkout(ctx, 110),
      main(ctx, 'squat-pause', 'Squat avec pause, tempo', 'squat', 80, '3 × 2', { note: '3 s à la descente, 2 s de pause.' }),
      actBench(ctx), main(ctx, 'bench-tech', 'Bench technique', 'bench', 80, '5 × 1'),
    ],
  };
  if (wd === 1) return {
    title: 'Peaking · tractions et haut du dos légers', type: 'train', lieu: 'Lieu de Vie, 18h-20h', items: [
      skill('tractions-int', 'Tractions intensité légères', '2 × 3-5 lestées, RPE 7', { cue: 'tractions', rest: 3 }),
      acc(ctx, 'row-poulie', 'Rowing poulie assis', 3, '10', 'dos'), acc(ctx, 'ss-rear-push', 'Superset rear delt fly poulie + pushdown barre', 3, '15 + 12', 'dos'),
    ],
  };
  if (wd === 4) return { title: 'Dernier deadlift lourd', type: 'train', lieu: 'Lieu de Vie, 16h30-18h30', items: [actDl(ctx), main(ctx, 'dl-heavy', 'Deadlift lourd · single', 'deadlift', 95, '1 × 1', { note: 'Dernière séance lourde de deadlift.' })] };
  if (wd === 5) return {
    title: 'Derniers squat et bench lourds', type: 'train', benchHeavy: true, lieu: 'Bouygues, 16h-18h', items: [
      actSquat(ctx), main(ctx, 'squat-heavy', 'Squat lourd · single', 'squat', 95, '1 × 1', { note: 'Dernière séance lourde de squat.' }),
      actBench(ctx), main(ctx, 'bench-a', 'Bench lourd A · single', 'bench', 97, '1 × 1', { note: 'Dernière séance lourde de bench (97 %).' }),
    ],
  };
  if (wd === 6) return restDay('Repos + meal prep', [skill('meal-prep', 'Meal prep du dimanche', '~1 h 30', { cue: 'mealprep' })]);
  return restDay('Repos', [wd === 3 ? tronc(ctx) : skill('repos', 'Repos actif', 'Équilibres, mobilité, marche')]);
}

function walkout(ctx, pct) {
  const max = maxAt(ctx.state, 'squat', ctx.date);
  return { id: 'walkout', kind: 'main', name: 'Walkout', lift: 'squat', scheme: '3 × 10 s', kg: r25(max * pct / 100), max, pct, note: 'Barre décrochée, gainage total. Sécurités réglées.', cue: 'squat', rest: 2, warmup: 'après la montée du squat' };
}

// ----- 12-18 avril : semaine légère (Bouygues) -----
function legereDay(ctx) {
  const { wd } = ctx;
  const base = { banner: ['Salles SUAPS fermées. Bouygues le week-end. Aucun finisher.'] };
  if (wd === 5) return { title: 'Semaine légère · squat + bench', type: 'train', ...base, items: [actSquat(ctx), main(ctx, 'squat-light', 'Squat', 'squat', 80, '2 × 2'), actBench(ctx), main(ctx, 'bench-light', 'Bench', 'bench', 80, '2 × 2')] };
  if (wd === 6) return { title: 'Semaine légère · bench + mobilité', type: 'train', ...base, items: [actBench(ctx), main(ctx, 'bench-light', 'Bench', 'bench', 75, '2 × 1'), skill('mobilite', 'Mobilité', 'Hanches et thoracique, 15 min')] };
  return restDay('Repos', [], base);
}

function testItem(ctx, testId, l, extraNote = '') {
  const t = TESTS.find((x) => x.id === testId);
  const max = maxAt(ctx.state, l, ctx.date), tgt = t.target[l];
  return {
    id: `test-${l}`, kind: 'test', name: `Test ${LIFT_NAMES[l].toLowerCase()} · single RPE 9`, lift: l, scheme: '1 × 1', kg: tgt, max, testId,
    warmup: `barre × 8 · ${[40, 55, 70, 80, 87.5, 92.5].map((p, i) => `${fmtKg(r25(tgt * p / 100))} × ${[5, 3, 2, 1, 1, 1][i]}`).join(' · ')}`,
    note: `Visé : ${fmtKg(tgt)} kg. Saisis le résultat dans l'onglet Contrôles : les charges suivantes se recalculent.${extraNote}`, cue: l, rest: 5,
  };
}

function testDay(ctx, testId, lifts, title) {
  const items = [];
  for (const l of lifts) {
    items.push(l === 'squat' ? actSquat(ctx) : l === 'bench' ? actBench(ctx) : actDl(ctx));
    items.push(testItem(ctx, testId, l));
  }
  return { title, type: 'test', items, banner: ['Barres de sécurité réglées. Repos complet entre les montées (4-5 min).'] };
}

// ----- S8 : vacances -----
function vacancesDay(ctx) {
  const { wd } = ctx;
  const cardio = skill('cardio', 'Cardio zone 2, 30-40 min', 'Marche-course (2 min course / 1 min marche) ou vélo. Tu peux parler en phrases complètes.', { cue: 'cardio' });
  const pdc = skill('pdc', 'Séance au poids de corps', 'Pompes · pike push-ups · gainage creux · L-sit · dead bug, 3 tours à 2-3 reps de l\'échec');
  const base = { banner: ['Vacances sans salle : révisions, cardio, mobilité, décharge. Retour le 1er février : charges de la dernière semaine complète à -10 %.'] };
  if (wd === 0 || wd === 2 || wd === 4) return { title: 'Vacances · cardio', type: 'light', items: [cardio], ...base };
  if (wd === 1 || wd === 5) return { title: 'Vacances · poids de corps', type: 'light', items: [pdc], ...base };
  return restDay('Repos', [], base);
}

// ----- S20 : affûtage -----
export const DEFAULT_ATTEMPTS = { squat: [117.5, 125, 130], bench: [87.5, 95, 100], deadlift: [162.5, 172.5, 180] };
export const MEET_WARMUP = {
  squat: 'barre × 8 · 60 × 5 · 80 × 3 · 95 × 2 · 105 × 1 · 112,5 × 1 · ouverture',
  bench: 'barre × 10 · 40 × 5 · 55 × 3 · 65 × 2 · 75 × 1 · 82,5 × 1 · ouverture',
  deadlift: '70 × 5 · 100 × 3 · 125 × 2 · 140 × 1 · 152,5 × 1 · ouverture',
};
// % du max pour un single selon le RPE (table RPE usuelle)
const RPE1 = { 10: 100, 9.5: 97.8, 9: 95.5, 8.5: 93.9, 8: 92.2, 7.5: 90.7, 7: 89.2, 6.5: 87.8, 6: 86.3 };
const LAST_SINGLES = { squat: ['2027-04-10', 'squat-heavy'], bench: ['2027-04-10', 'bench-a'], deadlift: ['2027-04-09', 'dl-heavy'] };

// Essais proposés : singles des 9-10 avril (charge + RPE saisis), sinon contrôle 2, sinon valeurs par défaut.
export function attemptsFor(state) {
  const out = {};
  for (const l of ['squat', 'bench', 'deadlift']) {
    let est = null, src = 'valeurs par défaut';
    const [d, id] = LAST_SINGLES[l];
    const e = state.log?.[d]?.[id];
    const rpe = Number(String(e?.rpe ?? '').replace(',', '.'));
    if (e?.kg && rpe) {
      const r = Math.max(6, Math.min(10, Math.round(rpe * 2) / 2));
      est = Number(e.kg) / (RPE1[r] / 100); src = `single du ${d.slice(8)} avril (${fmtKg(Number(e.kg))} @ RPE ${fmtKg(rpe)})`;
    } else if (Number(state.tests?.c2?.[l])) { est = Number(state.tests.c2[l]) / 0.955; src = 'contrôle 2 (single RPE 9)'; }
    if (!est) { out[l] = { att: DEFAULT_ATTEMPTS[l], src, est: null }; continue; }
    const a1 = Math.floor(est * 0.9 / 2.5) * 2.5, a2 = r25(est * 0.955);
    out[l] = { att: [a1, a2, Math.max(a2 + 2.5, r25(est))], src, est };
  }
  const sb = out.squat.att[1] + out.bench.att[1];
  out.dl400 = Math.max(0, 400 - sb);
  return out;
}

function taperDay(ctx) {
  const { wd } = ctx;
  if (wd === 0) {
    const at = attemptsFor(ctx.state);
    return {
      title: 'Affûtage · singles d\'ouverture', type: 'train', lieu: 'Lieu de Vie', benchHeavy: true, items: [
        actSquat(ctx), { id: 'squat-open', kind: 'main', name: 'Squat · charge d\'ouverture', lift: 'squat', scheme: '1 × 1', kg: at.squat.att[0], max: maxAt(ctx.state, 'squat', ctx.date), note: 'Rien d\'autre. Exécution parfaite, commandes d\'arbitre.', cue: 'squat', rest: 4, warmup: MEET_WARMUP.squat },
        actBench(ctx), { id: 'bench-open', kind: 'main', name: 'Bench · charge d\'ouverture', lift: 'bench', scheme: '1 × 1', kg: at.bench.att[0], max: maxAt(ctx.state, 'bench', ctx.date), note: 'Pause marquée, commandes d\'arbitre.', cue: 'bench', rest: 4, warmup: MEET_WARMUP.bench },
      ],
    };
  }
  if (wd === 2) return {
    title: 'Affûtage · rappel', type: 'train', lieu: 'Lieu de Vie', items: [
      actBench(ctx), main(ctx, 'bench-taper', 'Bench', 'bench', 70, '3 × 2'),
      actSquat(ctx), main(ctx, 'squat-taper', 'Squat', 'squat', 65, '2 × 2'),
    ], banner: ['Pas de deadlift cette semaine (dernier lourd le 9 avril).'],
  };
  if (wd === 3) return { title: 'Affûtage · positions', type: 'light', items: [skill('positions', 'Positions à la barre à vide', 'Squat, bench, deadlift : mise en place complète, commandes'), skill('mobilite', 'Mobilité', 'Hanches, thoracique')] };
  if (wd === 4) return restDay('Repos complet', [info('Veille de compétition', 'Sac prêt (licence, ceinture, genouillères, chaussures, magnésie, en-cas), horaires et formalités vérifiés. Pas de nouvel aliment ni complément, marche habituelle, coucher à heure fixe.')]);
  if (wd === 5) {
    const at = attemptsFor(ctx.state);
    const items = ['squat', 'bench', 'deadlift'].map((l) => ({ kind: 'attempts', name: LIFT_NAMES[l], attempts: at[l].att, warmup: MEET_WARMUP[l], src: at[l].src }));
    items.push(info('Le jour J', 'Repas habituel d\'avant séance, à la faim. En-cas faciles : fruits, sandwich, compote, boisson sucrée entre les mouvements. Café le matin, créatine normale, eau régulière avec une pincée de sel ou des électrolytes.'));
    return {
      title: 'SGC 2027', type: 'comp', lieu: 'Compétition', items,
      banner: [`3e deadlift : d'abord la charge qui sécurise 400 (${fmtKg(at.dl400)} kg si squat et bench passent au 2e essai), puis 410 ou le record.`, 'Dernier palier d\'échauffement 8 à 10 min avant le passage. Activations courtes avant chaque mouvement.'],
    };
  }
  return restDay('Repos', [skill('mobilite', 'Mobilité légère', '15 min')]);
}

// ----- S4-S19 : semaine type -----
// Accessoires de la semaine type (document 01, section 4)
const ACC = {
  0: (ctx) => [acc(ctx, 'presse', 'Presse à cuisses', 3, '8-10', 'jambes'), acc(ctx, 'ss-legext-curl', 'Superset leg extension + leg curl', 3, '12', 'jambes', 'lengthened partials sur leg extension'), acc(ctx, 'ss-roue-obl', 'Superset roue abdominale + crunch oblique poulie', 3, '10 + 12/côté', 'tronc')],
  1: (ctx) => [acc(ctx, 'row-poulie', 'Rowing poulie assis', 3, '10', 'dos'), acc(ctx, 'ss-rear-push', 'Superset rear delt fly poulie + pushdown barre', 3, '15 + 12', 'dos'), acc(ctx, 'hip-thrust', 'Hip thrust', 3, '10', 'jambes'), acc(ctx, 'curl-poulie', 'Curl poulie', 3, '12', 'biceps', 'dropset')],
  2: (ctx) => [acc(ctx, 'incline', 'Développé incliné haltères', 3, '8-10', 'pecs'), acc(ctx, 'ss-push-lat', 'Superset pushdown corde + élévations latérales poulie', 3, '12 + 15', 'triceps', 'dropset + lengthened partials sur le pushdown'), acc(ctx, 'crunch-poulie', 'Crunch poulie', 3, '12', 'tronc'), acc(ctx, 'crunch-obl', 'Crunch oblique poulie', 3, '12/côté', 'tronc'), acc(ctx, 'releves', 'Relevés de jambes', 3, '10', 'tronc')],
  4: (ctx) => [acc(ctx, 'lat-pull', 'Lat pulldown', 3, '10', 'dos', 'dropset + lengthened partials'), acc(ctx, 'ss-lat-rear', 'Superset élévations latérales + rear delt fly poulie', 3, '15', 'delts', 'dropset + lengthened partials'), acc(ctx, 'row-large', 'Tirage horizontal prise large', 3, '12', 'dos'), acc(ctx, 'serratus', 'Serratus punch poulie', 2, '12/bras', 'dos')],
  5: (ctx) => [acc(ctx, 'chinups', 'Chin-ups', 3, '(max - 2)', 'dos', null, { note: 'Sautent en premier si les coudes protestent.' }), acc(ctx, 'row-buste', 'Rowing haltères buste appuyé, coudes ouverts', 3, '12', 'dos'), acc(ctx, 'ss-bras', 'Superset curl marteau + extension triceps allongée haltères', 3, '10-12', 'triceps', 'pompes diamant')],
};
const LIEU = ['Lieu de Vie, 16h30-18h30', 'Lieu de Vie, 18h-20h', 'Lieu de Vie, 16h30-18h30', '', 'Lieu de Vie, 16h30-18h30', 'Bouygues, 16h-18h'];
const tractInt = (ctx, pk) => skill('tractions-int', 'Tractions intensité', pk ? 'Lestées 2 × 3-5 à RPE 8 (volume -50 %)' : 'Montée en 3 séries, puis lestées 4 × 3-5 à RPE 8. +1,25 kg à 4 × 5 propres.', { cue: 'tractions', rest: 3 });
const vertPush = (ctx, sets) => (ctx.flags.benchVol ? main(ctx, 'bench-vol', 'Bench en volume', 'bench', 70, '4 × 5', { note: 'Remplace la poussée verticale (règle du contrôle 1).' }) : ctx.w % 2 === 0
  ? skill('militaire', 'Développé militaire strict', `${sets} × 4-6, RPE 8`, { cue: 'hspu', rest: 2.5 })
  : skill('hspu', 'Progression HSPU (échelon en cours)', `${sets} × 3-6. Échelon suivant quand le haut de la fourchette est validé partout.`, { cue: 'hspu', rest: 2.5 }));
const dlFloor = (ctx) => main(ctx, 'dl-tech', 'Deadlift pause à 2-3 cm du sol', 'deadlift', 75, '3 × 2', { note: `Puis 6 speed pulls à 65 % (${fmtKg(r25(maxAt(ctx.state, 'deadlift', ctx.date) * 0.65))} kg), 45 s de repos. Règle du contrôle 1.` });
const dlWarm = (ctx) => `slack pull 3 × 3 à ${fmtKg(r25(maxAt(ctx.state, 'deadlift', ctx.date) * 0.6))} · speed pulls 2 × 1 à ${fmtKg(r25(maxAt(ctx.state, 'deadlift', ctx.date) * 0.62))}`;

function typeDay(ctx) {
  if (ctx.phase === 'peak') return peakDay(ctx);
  const { wd } = ctx, fl = ctx.flags, L = LOADS[ctx.per.k], b2 = ctx.phase === 'b2';
  const banner = [];
  if (fl.acc80) banner.push('Accessoires à -20 % : retire environ une série sur cinq.');
  const items = [];
  const done = (title, extra = {}) => ({ title, type: 'train', items: items.filter(Boolean), banner, lieu: LIEU[wd], ...extra });
  if (wd === 3) return restDay('Repos', [tronc(ctx)]);
  if (wd === 6) return restDay('Repos + meal prep', [skill('meal-prep', 'Meal prep du dimanche', '~1 h 30 : plaque patates-légumes-poulet, soupe de lentilles, riz et lentilles nature, salades lavées', { cue: 'mealprep' }), skill('marche-dim', 'Marche 30-45 min', 'Rythme confortable')]);
  const test = L.test && (wd === 0 || wd === 1);
  const after = { warmup: 'Directement après le single.', note: PROG };

  if (wd === 0) {
    items.push(actSquat(ctx));
    if (b2) items.push(walkout(ctx, L.wo));
    if (test) items.push(testItem(ctx, L.test, 'squat'));
    else if (b2) items.push(single(ctx, 'squat-single', 'Squat lourd · single', 'squat', 'RPE 8,5-9', 94));
    items.push(main(ctx, 'squat-heavy', b2 ? 'Squat lourd · séries' : 'Squat lourd', 'squat', L.sqH[0], L.sqH[1], b2 ? after : { note: PROG }));
    items.push(actBench(ctx));
    items.push(test ? testItem(ctx, L.test, 'bench') : single(ctx, 'bench-single', 'Bench lourd A · single', 'bench', b2 ? 'RPE 8,5-9' : 'RPE 8', b2 ? 94 : 92));
    items.push(main(ctx, 'bench-a', 'Bench lourd A · séries', 'bench', L.bA[0], L.bA[1], after));
    items.push(...ACC[0](ctx));
    return done(test ? 'Contrôle 2 · squat et bench' : 'Squat lourd + bench lourd A', { benchHeavy: true, type: test ? 'test' : 'train' });
  }
  if (wd === 1) {
    items.push(actDl(ctx));
    if (test) items.push(testItem(ctx, L.test, 'deadlift'));
    else if (b2) items.push(single(ctx, 'dl-single', 'Deadlift lourd · single', 'deadlift', 'RPE 8-9', 93));
    items.push(main(ctx, 'dl-heavy', b2 ? 'Deadlift lourd · séries' : 'Deadlift lourd', 'deadlift', L.dlH[0], L.dlH[1], b2 ? after : { note: PROG + ' Bas du dos fatigué : inverse deadlift lourd et technique (mardi ↔ vendredi).' }));
    items.push(tractInt(ctx), ...ACC[1](ctx));
    return done(test ? 'Contrôle 2 · deadlift' : 'Deadlift lourd + tractions intensité', { type: test ? 'test' : 'train' });
  }
  if (wd === 2) {
    items.push(actSquat(ctx), main(ctx, 'squat-pause', 'Squat avec pause, tempo', 'squat', L.sqP[0], L.sqP[1], { note: '3 s à la descente, 2 s de pause en bas, pression gardée.' }));
    items.push(actBench(ctx), b2 ? main(ctx, 'spoto', 'Spoto press', 'bench', L.bT[0], L.bT[1], { note: 'Arrêt à 2-3 cm de la poitrine, 1 s, sans toucher.' }) : main(ctx, 'bench-tech', 'Bench technique · pause 2 s', 'bench', L.bT[0], L.bT[1], { note: 'Pause marquée.' }));
    if (!b2) items.push(main(ctx, 'larsen', 'Larsen press', 'bench', L.cg, '3 × 5'));
    items.push(vertPush(ctx, 4), ...ACC[2](ctx));
    return done((b2 ? 'Squat pause tempo + Spoto press + poussée verticale' : 'Squat pause tempo + bench technique + poussée verticale'));
  }
  if (wd === 4) {
    items.push(actDl(ctx), fl.dlFloor ? dlFloor(ctx) : b2
      ? main(ctx, 'dl-tech', 'Deadlift pause sous le genou', 'deadlift', L.dlT, '3 × 3', { warmup: dlWarm(ctx) })
      : main(ctx, 'dl-tech', 'Deadlift deficit', 'deadlift', L.dlT, '4 × 4', { warmup: dlWarm(ctx) }));
    if (!fl.noGymVolume) items.push(skill('mu', 'Muscle-up 15 min', 'Avant les tractions. Critère en cours (voir Technique). Jamais à l\'échec.', { cue: 'mu' }));
    items.push(skill('tractions-vol', 'Tractions volume', 'Au poids de corps : +1 rep au total chaque semaine', { cue: 'tractions' }), ...ACC[4](ctx));
    return done('Deadlift technique + muscle-up + tirage');
  }
  // samedi (Bouygues, sans poulie)
  items.push(actBench(ctx), main(ctx, 'bench-b', 'Bench lourd B', 'bench', L.bB[0], L.bB[1], { note: PROG }));
  items.push(b2 ? main(ctx, 'larsen', 'Larsen press', 'bench', L.lars, '3 × 4') : main(ctx, 'pin-press', 'Pin press bas', 'bench', L.cg, '3 × 4', { note: 'Sécurités à 2-3 cm de la poitrine.' }));
  if (fl.sqPauseSat) items.push(actSquat(ctx), main(ctx, 'squat-pause-2', fl.sqTempo ? 'Squat avec pause (2e), tempo 3 s' : 'Squat avec pause (2e)', 'squat', b2 ? 75 : 72, '4 × 3', { note: 'Remplace le squat léger (règle de contrôle).' }));
  else items.push(actSquat(ctx), main(ctx, 'squat-tempo', 'Squat tempo', 'squat', L.sqT, '3 × 3', { note: '3 s à la descente.' }));
  items.push(...ACC[5](ctx));
  return done('Bench lourd B + squat tempo', { benchHeavy: true, banner: [...banner, 'Bouygues : pas de poulie.'] });
}

// Peaking, semaines du 22 et du 29 mars (la semaine du 5 avril est dans finalPeakDay)
function peakDay(ctx) {
  const { wd } = ctx, p2 = ctx.per.k === 'p2';
  const items = [];
  const done = (title, lieu, extra = {}) => ({ title, type: 'train', items: items.filter(Boolean), lieu, ...extra });
  if (wd === 6) return restDay('Repos + meal prep', [skill('meal-prep', 'Meal prep du dimanche', '~1 h 30', { cue: 'mealprep' })]);
  if (p2) {
    if (wd === 0) return restDay('Lundi de Pâques, férié', [info('Séances décalées', 'Squat et bench mardi, deadlift + bench technique mercredi. Squat avec pause supprimé cette semaine.')]);
    if (wd === 1) {
      items.push(actSquat(ctx), main(ctx, 'squat-heavy', 'Squat lourd · single', 'squat', 92.5, '1 × 1'), actBench(ctx), main(ctx, 'bench-a', 'Bench lourd A · single', 'bench', 93.5, '1 × 1'), ...ACC[0](ctx));
      return done('Squat + bench lourds (séance du lundi)', 'Lieu de Vie, 18h-20h', { benchHeavy: true });
    }
    if (wd === 2) {
      items.push(actDl(ctx), main(ctx, 'dl-heavy', 'Deadlift lourd · single', 'deadlift', 92.5, '1 × 1'), actBench(ctx), main(ctx, 'bench-tech', 'Bench technique', 'bench', 80, '5 × 1'), tractInt(ctx, true), ...ACC[1](ctx));
      return done('Deadlift lourd + bench technique', 'Lieu de Vie, 16h30-18h30');
    }
    if (wd === 3) return restDay('Repos', [tronc(ctx)]);
  } else {
    if (wd === 0) {
      items.push(actSquat(ctx), main(ctx, 'squat-single', 'Squat lourd · single', 'squat', 90, '1 × 1'), main(ctx, 'squat-heavy', 'Squat lourd · séries', 'squat', 80, '3 × 2', { warmup: 'Directement après le single.' }),
        actBench(ctx), main(ctx, 'bench-single', 'Bench lourd A · single', 'bench', 90, '1 × 1'), main(ctx, 'bench-a', 'Bench lourd A · séries', 'bench', 85, '3 × 2', { warmup: 'Directement après le single.' }), ...ACC[0](ctx));
      return done('Squat lourd + bench lourd A', LIEU[0], { benchHeavy: true });
    }
    if (wd === 1) {
      items.push(actDl(ctx), main(ctx, 'dl-single', 'Deadlift lourd · single', 'deadlift', 90, '1 × 1'), main(ctx, 'dl-heavy', 'Deadlift lourd · séries', 'deadlift', 80, '2 × 2', { warmup: 'Directement après le single.' }), tractInt(ctx, true), ...ACC[1](ctx));
      return done('Deadlift lourd + tractions intensité', LIEU[1]);
    }
    if (wd === 2) {
      items.push(actSquat(ctx), main(ctx, 'squat-pause', 'Squat avec pause, tempo', 'squat', 80, '3 × 2', { note: '3 s à la descente, 2 s de pause.' }), actBench(ctx), main(ctx, 'bench-tech', 'Bench technique', 'bench', 80, '5 × 1'), vertPush(ctx, 3), ...ACC[2](ctx));
      return done('Squat pause + bench technique + poussée verticale', LIEU[2]);
    }
    if (wd === 3) return restDay('Repos', [tronc(ctx)]);
  }
  if (wd === 4) {
    items.push(actDl(ctx), ctx.flags.dlFloor ? dlFloor(ctx) : main(ctx, 'dl-tech', 'Deadlift pause sous le genou', 'deadlift', 70, '3 × 3', { warmup: dlWarm(ctx) }));
    if (!ctx.flags.noGymVolume) items.push(skill('mu', 'Muscle-up 15 min', 'Jamais à l\'échec.', { cue: 'mu' }));
    items.push(...ACC[4](ctx));
    return done('Deadlift technique + tirage', LIEU[4]);
  }
  items.push(actBench(ctx), main(ctx, 'bench-b', 'Bench lourd B', 'bench', 85, '4 × 2'));
  if (!p2) items.push(actSquat(ctx), main(ctx, 'squat-light', 'Squat léger technique', 'squat', 75, '3 × 3'));
  items.push(...ACC[5](ctx));
  return done(p2 ? 'Bench lourd B' : 'Bench lourd B + squat léger', LIEU[5], { benchHeavy: true, banner: ['Bouygues : pas de poulie.'] });
}

// ======================================================================
// Cycle de reconstruction, 16 déc. 2026 → 21 févr. 2027 (validé le 15 déc. 2026)
// J1 mardi · J2 mercredi · J3 jeudi repos · J4 vendredi · J5 samedi repos · J6 dimanche · J7 lundi repos.
// Charges fixées en kg (projections sur squat 90 / bench 82,5 / deadlift 140) ; le RPE du top set décide.
// ======================================================================
const RULE_TOP = 'Top set : RPE ≤ 7 → +5 kg squat/deadlift, +2,5 kg bench la fois suivante · RPE 7,5-8,5 → charge prévue · RPE 9 → même charge · RPE ≥ 9,5 ou rep manquée → -5 %.';
const DROP = 'dernière série à l\'échec + dropset triple (-25 %, échec, -25 %, échec)';

// [type, paramètres] par date. J1/J4/A/X1 : [sqKg, sqSchéma, bKg, bReps, bRpe, boKg, boSchéma]
// J2 : [sqKg, sqReps, sqBoKg, sqBoSchéma, dKg, dSchéma, bKg, bSchéma] · J6/B : [sqKg, sqReps, sqBoKg, sqBoSchéma, dKg, dReps, dBoKg, dBoSchéma]
// X2 : [sqKg, sqReps, sqBoKg, sqBoSchéma, bKg, bSchéma] · X3 : [dKg, dReps, dBoKg, dBoSchéma]
const RECON = {
  '2026-12-16': ['J2', [77.5, 3, 65, '3 × 4', 90, '5 × 4', 57.5, '4 × 4']],
  '2026-12-18': ['J4', [72.5, '5 × 3', 70, 3, 'RPE 8', 57.5, '3 × 5']],
  '2026-12-20': ['J6', [80, 2, 72.5, '2 × 3', 120, 3, 110, '2 × 3']],
  '2026-12-26': ['A', [67.5, '6 × 4', 72.5, 3, 'RPE 8', 60, '3 × 5']],
  '2026-12-27': ['B', [82.5, 2, 72.5, '2 × 3', 122.5, 3, 110, '2 × 3']],
  '2027-01-02': ['A', [70, '6 × 4', 75, 3, 'RPE 8-9', 60, '3 × 5']],
  '2027-01-03': ['B', [85, 2, 75, '2 × 3', 125, 3, 112.5, '2 × 3']],
  '2027-01-05': ['J1', [70, '6 × 4', 75, 3, 'RPE 8-9', 62.5, '3 × 5']],
  '2027-01-06': ['J2', [82.5, 3, 70, '3 × 4', 95, '5 × 4', 60, '4 × 4']],
  '2027-01-08': ['J4', [75, '5 × 3', 77.5, 2, 'RPE 8-9', 60, '3 × 5']],
  '2027-01-10': ['J6', [87.5, 2, 77.5, '2 × 3', 127.5, 3, 115, '2 × 3']],
  '2027-01-12': ['X1', [72.5, '4 × 4', 77.5, 2, 'RPE 8-9', 62.5, '2 × 5']],
  '2027-01-15': ['X2', [87.5, 2, 72.5, '2 × 4', 62.5, '3 × 4']],
  '2027-01-17': ['X3', [130, 2, 117.5, '1 × 3']],
  '2027-01-19': ['X1', [72.5, '4 × 4', 77.5, 2, 'RPE 8-9', 62.5, '2 × 5']],
  '2027-01-22': ['X2', [87.5, 2, 72.5, '2 × 4', 62.5, '3 × 4'], '90 kg si le top set du 15 janv. était à RPE ≤ 7,5.'],
  '2027-01-24': ['X3', [132.5, 2, 117.5, '1 × 3']],
  '2027-02-02': ['J1', [70, '6 × 4', 75, 2, 'RPE 8 au plus', 62.5, '3 × 5']],
  '2027-02-03': ['J2', [85, 3, 72.5, '3 × 4', 97.5, '5 × 4', 62.5, '4 × 4']],
  '2027-02-05': ['J4', [77.5, '5 × 3', 77.5, 2, 'RPE 8-9', 62.5, '3 × 5']],
  '2027-02-07': ['J6', [90, 2, 80, '2 × 3', 130, 3, 117.5, '2 × 3']],
  '2027-02-09': ['J1', [72.5, '5 × 3', 80, 1, 'RPE 8', 65, '3 × 4']],
  '2027-02-10': ['J2', [92.5, 1, 75, '3 × 3', 100, '4 × 3', 62.5, '3 × 4']],
  '2027-02-12': ['J4', [77.5, '4 × 3', 82.5, 1, 'RPE 8-8,5', 65, '2 × 4']],
  '2027-02-14': ['J6', [95, 1, 80, '2 × 2', 135, 1, 117.5, '1 × 3']],
};

// Test des 20-21 févr. : [montée, 1er, 2e, 3e si 2e ≤ RPE 8, 3e si 2e à RPE 9]
export const TEST_FEV = {
  squat: ['barre × 8 · 50 × 5 · 60 × 3 · 70 × 2 · 80 × 1', 92.5, 100, '107,5 (110 si le 2e était à RPE 7,5)', '102,5-105'],
  bench: ['barre × 10 · 40 × 5 · 50 × 3 · 60 × 2 · 67,5 × 1', 75, 80, '85 (87,5 si RPE 7,5)', '82,5'],
  deadlift: ['60 × 5 · 90 × 3 · 110 × 1 · 120 × 1', 130, 140, '147,5 (150 si RPE 7,5)', '142,5-145'],
};

function rk(ctx, id, name, lift, kg, scheme, extra = {}) {
  const max = maxAt(ctx.state, lift, ctx.date);
  return {
    id, kind: 'main', name, lift, scheme, kg, max, pct: Math.round(kg / max * 1000) / 10,
    warmup: extra.warmup === undefined ? warmupFor(max, kg / max * 100) : extra.warmup,
    note: extra.note, cue: extra.cue ?? lift, rest: extra.rest ?? 3,
  };
}
const topNote = (extra) => [RULE_TOP, extra].filter(Boolean).join(' ');
const rSquatTop = (ctx, kg, reps, xtra) => rk(ctx, 'sq-top', `Squat lourd · top set${reps === 1 ? ' (single)' : ''}`, 'squat', kg, `1 × ${reps} RPE 8`, { note: topNote(xtra || 'Entre les séries : étirement du fléchisseur en squat profond 20 s + flexion de hanche kettlebell 6 × par côté.'), rest: 4 });
const rSquatBo = (ctx, kg, scheme, pause = true) => rk(ctx, 'sq-bo', pause ? 'Squat back-off · pause 2 s dans le trou' : 'Squat back-off', 'squat', kg, scheme, { warmup: 'Directement après le top set.', note: pause ? 'Pression gardée dans le trou, poussée sur tout le pied (trépied), pas sur les orteils.' : 'Mêmes cues que le top set.' });
const rSquatTech = (ctx, kg, scheme, light) => rk(ctx, 'sq-tech', light ? 'Squat technique, un peu lourd' : 'Squat technique', 'squat', kg, scheme, { note: light ? 'RPE 7,5. Un cue par série : trépied du pied, bracing 360°, genoux dans l\'axe.' : `RPE 7${/6 × 4/.test(scheme) ? ', tempo 3 s à la descente' : ''}. Un cue par série : trépied du pied, bracing 360°, genoux dans l'axe. Mobilité des fléchisseurs entre les séries.`, rest: 2.5 });
const rBenchTop = (ctx, kg, reps, rpe) => rk(ctx, 'b-top', `Bench lourd · top set${reps === 1 ? ' (single)' : reps === 2 ? ' (double)' : ' (triplet)'}`, 'bench', kg, `1 × ${reps} ${rpe}`, { note: topNote('Vers le single en fin de cycle : triplet → double → single.'), rest: 4 });
const rBenchBo = (ctx, kg, scheme, spoto) => rk(ctx, 'b-bo', spoto ? 'Bench back-off · Spoto press (arrêt 1-2 cm)' : 'Bench back-off · pause 2 s', 'bench', kg, scheme, { warmup: 'Directement après le top set.', note: 'RPE 7-8. Faiblesse ciblée : bas du mouvement, pont maintenu, jambes engagées avant de décoller la barre.' });
const rBenchTech = (ctx, kg, scheme) => rk(ctx, 'b-tech', 'Bench technique · tempo 3 s, pause 1 s', 'bench', kg, scheme, { note: 'RPE 8. Leg drive actif pendant toute la descente.', rest: 2 });
const rDlTech = (ctx, kg, scheme) => rk(ctx, 'd-tech', 'Deadlift technique · pause sous le genou', 'deadlift', kg, scheme, { note: 'RPE 7. Montée progressive puis séries : pause 1-2 s sous le genou, dos verrouillé. Variante tempo (3 s de descente) possible.', rest: 2 });
const rDlTop = (ctx, kg, reps) => rk(ctx, 'd-top', `Deadlift lourd · top set${reps === 1 ? ' (single)' : ''}`, 'deadlift', kg, `1 × ${reps} RPE 8`, { note: topNote(), rest: 4 });
const rDlBo = (ctx, kg, scheme) => rk(ctx, 'd-bo', 'Deadlift back-off', 'deadlift', kg, scheme, { warmup: 'Directement après le top set.' });

const sx = (id, name, scheme, cat, extra = {}) => ({ id, kind: 'acc', name, scheme, cat, finisher: extra.fin === undefined ? DROP : extra.fin, note: extra.note, rest: extra.rest ?? 1.5 });
const n = (ctx, s = 3) => (ctx.per.k === 's3' ? s - 1 : s);

const echauf = (bench) => routine('echauffement', 'Échauffement 12 min', `Cardio léger 3-4 min · fléchisseurs : étirement en fente basse puis squat profond 2 × 30 s/côté, flexion de hanche kettlebell 6 kg sur le pied 2 × 8/côté (2 s en haut) · bracing : respiration crocodile × 5, maintiens ceinture 2 × 10 s · pied : goblet squat 2 × 5 orteils levés (trépied)${bench ? ' · bench : extensions thoraciques 1 × 10, dislocates 1 × 10, leg drive à vide 2 × 3 s' : ''} · montée en charge, un cue par série`, 'mobRepos_squat');
const troncR = (ctx, combo) => sx('tronc', `Tronc · vacuum + ${combo}`, `${n(ctx)} × vacuum 20-30 s + ${combo === 'crunch poulie + roulette' ? '8-12 + 6-10' : combo === 'crunch oblique poulie + roulette' ? '10-12/côté + 6-10' : combo === 'crunch poulie + crunch oblique poulie' ? '8-12 + 10-12/côté' : '10-15 + 6-10'}`, 'tronc', { fin: null, note: 'En superset, 3 tours. Vacuum : expiration complète, nombril rentré, tenir.' });

const accPostA = (ctx) => [
  sx('ss-tvert-tri', 'Superset tirage vertical prise large + extension triceps poulie corde', `${n(ctx)} × 8-12 + ${n(ctx)} × 10-12`, 'dos', { note: 'Départ triceps : 35 kg × 10.' }),
  sx('ss-thoriz-lat', 'Superset tirage horizontal prise large + élévations latérales poulie', `${n(ctx)} × 10-12 + ${n(ctx)} × 12-15`, 'dos', { note: 'Départ tirage : 45 kg × 12.' }),
];
const accPostB = (ctx) => [
  sx('ss-thoriz-triover', 'Superset tirage horizontal prise large + extension triceps poulie au-dessus de la tête', `${n(ctx)} × 10-12 + ${n(ctx)} × 10-12`, 'dos'),
  sx('ss-pull-rear', 'Superset pullover poulie + rear delt fly unilatéral poulie', `${n(ctx)} × 10-12 + ${n(ctx)} × 12-15`, 'delts'),
];
const accPostBouygues = (ctx) => [
  sx('ss-tract-trih', 'Superset tractions prise large + extension triceps haltère au-dessus de la tête', '3 × (max - 1) + 3 × 10-12', 'dos', { note: 'Bouygues : pas de poulie.' }),
  sx('ss-row-lat', 'Superset rowing haltère unilatéral + élévations latérales haltères', '3 × 10-12 + 3 × 12-15', 'dos'),
];
const accAnt = (ctx) => [
  sx('ss-incl-bay', 'Superset développé incliné haltères + bayesian curl', `${n(ctx)} × 8-12 + ${n(ctx)} × 10-12`, 'pecs'),
  sx('ss-ohp-ez', 'Superset développé militaire haltères + curl barre EZ', `${n(ctx, 2)} × 8-10 + ${n(ctx)} × 8-12`, 'biceps', { note: 'OHP modéré : le bench travaille déjà les épaules antérieures.' }),
  sx('ss-legext-curl', 'Superset leg extension + leg curl', `${n(ctx)} × 10-15 + ${n(ctx)} × 10-15`, 'jambes'),
];
const accAntLight = () => [sx('ss-incl-curl', 'Superset développé incliné haltères + curl incliné haltères', '2 × 10-12 + 2 × 10-12', 'pecs', { note: 'Léger, 1-2 reps de marge sauf la dernière série. Bouygues : haltères.' })];

const LIEUX = { 1: 'Lieu de Vie, 18h-20h45', 2: 'Lieu de Vie, 16h30-20h45', 4: 'Lieu de Vie, 16h30-20h30', 6: 'Bouygues, 16h-18h', 5: 'Bouygues, 16h-18h' };
const CARDIO = skill('cardio', 'Cardio zone 2, 30-40 min', 'Vélo, rameur ou marche inclinée. Tu peux parler en phrases complètes.', { cue: 'cardio' });
const MOBI = skill('mobilite', 'Mobilité 15-20 min', 'Fléchisseurs de hanche (fente basse, squat profond, flexion kettlebell 6 kg), chevilles, thoracique, vacuum 3 × 30 s');

function reconDay(ctx) {
  const { wd, date } = ctx, d = iso(date), phase = ctx.phase;
  const R = RECON[d];
  if (R) {
    const [type, p, extraNote] = R;
    const items = [];
    const out = (title, extra = {}) => ({ title, type: 'train', lieu: LIEUX[wd], items, ...extra });
    if (type === 'J1' || type === 'A' || type === 'X1') {
      items.push(echauf(true), rSquatTech(ctx, p[0], p[1]), rBenchTop(ctx, p[2], p[3], p[4]), rBenchBo(ctx, p[5], p[6], false));
      if (type === 'J1') items.push(...accPostA(ctx), troncR(ctx, 'crunch poulie + roulette'));
      if (type === 'A') items.push(...accPostBouygues(ctx), troncR(ctx, 'crunch au sol lesté + roulette'));
      const t = { J1: 'J1 · squat technique + bench lourd + chaîne postérieure', A: 'Fêtes A · squat technique + bench lourd + dos', X1: 'Examens · squat technique + bench lourd' }[type];
      return out(t, { benchHeavy: true, banner: type === 'X1' ? ['Examens : 1 h 15 maximum, sans accessoires.'] : type === 'A' ? ['Salles SUAPS fermées : Bouygues, 1 h 50, sans poulie.'] : [] });
    }
    if (type === 'J2') {
      items.push(echauf(true), rSquatTop(ctx, p[0], p[1]), rSquatBo(ctx, p[2], p[3]), rDlTech(ctx, p[4], p[5]), rBenchTech(ctx, p[6], p[7]), ...accAnt(ctx), troncR(ctx, 'crunch oblique poulie + roulette'));
      return out('J2 · squat lourd + deadlift et bench techniques + chaîne antérieure', { banner: ['Séance la plus longue (~2 h). Superset autorisé : back-off squat pause avec le bench technique, jamais pendant le top set.'] });
    }
    if (type === 'J4') {
      items.push(echauf(true), rSquatTech(ctx, p[0], p[1], true), rBenchTop(ctx, p[2], p[3], p[4]), rBenchBo(ctx, p[5], p[6], true), ...accPostB(ctx), troncR(ctx, 'crunch poulie + crunch oblique poulie'));
      return out('J4 · squat un peu lourd + bench lourd + chaîne postérieure', { benchHeavy: true });
    }
    if (type === 'J6' || type === 'B') {
      items.push(echauf(false), rSquatTop(ctx, p[0], p[1]), rSquatBo(ctx, p[2], p[3], false), rDlTop(ctx, p[4], p[5]), rDlBo(ctx, p[6], p[7]), ...accAntLight());
      return out(type === 'B' ? 'Fêtes B · squat lourd + deadlift lourd' : 'J6 · gros jour : squat lourd + deadlift lourd', { banner: ['Bouygues : 1 h 50 maximum, sans poulie.'] });
    }
    if (type === 'X2') {
      items.push(echauf(true), rSquatTop(ctx, p[0], p[1], extraNote), rSquatBo(ctx, p[2], p[3]), rBenchTech(ctx, p[4], p[5]));
      return out('Examens · squat lourd + bench technique', { banner: ['Examens : 1 h 15 maximum, sans accessoires.'] });
    }
    if (type === 'X3') {
      items.push(echauf(false), rDlTop(ctx, p[0], p[1]), rDlBo(ctx, p[2], p[3]));
      return out('Examens · deadlift lourd', { banner: ['Examens : séance courte. Elle saute en premier si les révisions débordent.'] });
    }
  }
  if (phase === 'fetes') {
    return restDay(wd === 0 ? 'Repos complet' : 'Repos actif (maison)', wd === 0 ? [] : [CARDIO, MOBI], { banner: ['Salles SUAPS fermées jusqu\'au 3 janvier : séances à Bouygues le week-end.'] });
  }
  if (phase === 'examens') return restDay('Repos (révisions)', wd === 0 ? [] : [skill('cardio', 'Cardio léger 20-30 min (optionnel)', 'Marche rapide ou vélo, pour décrocher des révisions', { cue: 'cardio' }), MOBI], { banner: ['Examens : 3 séances courtes, les études passent d\'abord.'] });
  if (phase === 'vacances') {
    const base = { banner: ['Vacances sans salle : c\'est la décharge du cycle. Retour mardi 2 février.'] };
    if (wd === 0 || wd === 2 || wd === 4) return { title: 'Vacances · cardio', type: 'light', items: [CARDIO, MOBI], ...base };
    if (wd === 1 || wd === 5) return { title: 'Vacances · poids du corps', type: 'light', items: [skill('pdc', 'Séance au poids du corps', 'Pompes tempo 3 × 8-12 · gainage creux 3 × 30 s · dead bug 3 × 8/côté · vacuum 3 × 30 s'), MOBI], ...base };
    return restDay('Repos', [MOBI], base);
  }
  if (phase === 'testfev') {
    const base = { banner: ['Semaine du test : salles SUAPS fermées. Rien de nouveau, sommeil prioritaire.'] };
    if (wd === 1) return { title: 'Rappel léger avant le test', type: 'light', lieu: 'Bouygues si accessible, sinon maison', items: [echauf(true), rk(ctx, 'sq-light', 'Squat', 'squat', 72.5, '3 × 2'), rk(ctx, 'b-light', 'Bench', 'bench', 65, '3 × 2'), rk(ctx, 'd-light', 'Deadlift', 'deadlift', 105, '2 × 2'), info('Sans accès', 'Maison : mobilité et 2 tours faciles de pompes, gainage, dead bug.')], ...base };
    if (wd === 5 || wd === 6) {
      const lifts = wd === 5 ? ['squat', 'bench'] : ['deadlift'];
      const items = [echauf(wd === 5)];
      for (const l of lifts) {
        const [warm, a1, a2, a3, a3b] = TEST_FEV[l];
        items.push({ id: `test-${l}`, kind: 'test', name: `Test ${LIFT_NAMES[l].toLowerCase()} · 3 essais`, lift: l, scheme: '3 × 1', kg: a2, max: maxAt(ctx.state, l, ctx.date), testId: 'fev', warmup: warm, cue: l, rest: 5,
          note: `1er ${fmtKg(a1)} (RPE 7) · 2e ${fmtKg(a2)} (RPE 8-8,5) · 3e : ${a3} si le 2e est à RPE ≤ 8, ${a3b} s'il est à RPE 9. 4-5 min entre les essais, chaque essai filmé${l === 'bench' ? ', pause marquée' : ''}. Résultat à saisir dans Contrôles.` });
      }
      return { title: wd === 5 ? 'Test de février · squat et bench' : 'Test de février · deadlift', type: 'test', lieu: 'Bouygues, 16h-18h', items, banner: ['Pas de 4e essai. Un essai arraché avec l\'appui sur les orteils ne compte pas pour calibrer la suite.'] };
    }
    if (wd === 3) return restDay('Mobilité seule', [MOBI], base);
    return restDay(wd === 0 ? 'Repos complet' : 'Repos', wd === 0 ? [] : [MOBI], base);
  }
  // Semaines de split complet : jours sans séance
  if (wd === 0) return restDay('J7 · repos complet');
  if (wd === 3 || wd === 5) return restDay(`J${wd === 3 ? 3 : 5} · repos, cardio et mobilité`, [CARDIO, MOBI]);
  return restDay('Repos', [MOBI]);
}

export function weekSummary(state, w) {
  const days = [];
  for (let i = 0; i < 7; i++) { const d = addDays(weekStart(w), i); days.push({ date: d, s: sessionFor(state, d) }); }
  return days;
}

export const WEEK_EVENTS = {
  1: 'Smolov (arrêté)', 2: 'Reconstruction dès le mer. 16 déc.', 3: 'Fêtes : Bouygues sam. 26 / dim. 27', 4: 'Fêtes : Bouygues sam. 2 / dim. 3', 5: 'Split complet', 6: 'Examens : maintien', 7: 'Examens : maintien',
  8: 'Vacances sans salle (décharge)', 9: 'Retour progressif', 10: 'Singles RPE 8', 11: 'Test sam. 20 / dim. 21 févr.', 12: 'Ancien plan à refaire (prog pré-SGC)', 15: 'Contrôle 2 · 15-16 mars',
  17: 'Lun. 29 mars férié', 18: 'Dernières lourdes ven. 9 / sam. 10 avril', 19: 'Semaine légère (Bouygues)', 20: 'SGC samedi 24 avril',
};
