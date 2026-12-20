import * as P from './plan.js';
import { CUES } from './cues.js';
import { DOCS } from './docs.js';
import { md } from './md.js';
import * as J from './journal.js';
import { renderSuivi } from './suivi.js';
import * as F from './food.js';
import * as O from './overload.js';

const KEY = 'sgc2027';
const state = Object.assign({ start: { ...P.DEFAULT_MAX }, tests: {}, log: {}, done: {}, notes: {}, sets: {}, sess: {}, day: {}, weight: {}, mens: {}, opt: [] }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => { const { _wEdit, _mDate, ...keep } = state; try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch { alertBox('Stockage plein : fais une sauvegarde et libère de la place.'); } };
// Cycle de reconstruction (15 déc. 2026) : nouveaux maxima de départ si les anciens n'avaient pas été modifiés.
if (!state.recon) {
  for (const l of ['squat', 'bench', 'deadlift']) if (Number(state.start[l]) === P.OLD_DEFAULT_MAX[l]) state.start[l] = P.DEFAULT_MAX[l];
  state.recon = 1; save();
}
if (!Array.isArray(state.opt)) state.opt = [];

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const view = $('#view');

let current = P.strip(new Date());
let tab = 'today';

// ---------- Navigation ----------
function go(t, opts = {}) {
  tab = t;
  if (opts.date) current = P.strip(opts.date);
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  render();
  window.scrollTo(0, 0);
  history.replaceState(null, '', `#${t}${t === 'today' ? '/' + P.iso(current) : opts.hash ? '/' + opts.hash : ''}`);
}
document.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => go(b.dataset.tab, b.dataset.tab === 'today' ? { date: new Date() } : {})));

function render() {
  const r = { today: renderToday, week: renderWeek, cal: renderCal, suivi: () => renderSuivi(view, state, save, render), ctrl: renderCtrl, tech: renderTech, more: renderMore }[tab];
  view.innerHTML = '';
  r();
}

// ---------- Aujourd'hui ----------
function cueBlock(key) {
  const c = CUES[key];
  if (!c) return '';
  return `<details class="cues"><summary>Cues · ${esc(c.title)}</summary><ul>${c.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></details>`;
}

function itemHtml(it, dIso) {
  const done = state.done[dIso]?.[it.id];
  if (it.kind === 'info') return `<div class="card info"><h3>${esc(it.name)}</h3><p>${esc(it.scheme)}</p></div>`;
  if (it.kind === 'attempts') return `<div class="card main"><h3>${esc(it.name)}</h3><div class="attempts">${it.attempts.map((a, i) => `<div><span>${i + 1}${i ? 'e' : 'er'}</span><b>${P.fmtKg(a)}</b></div>`).join('')}</div>${it.warmup ? `<div class="warm"><b>Échauffement</b> ${esc(it.warmup)}</div>` : ''}${it.src ? `<div class="meta">Base : ${esc(it.src)}</div>` : ''}${cueBlock(it.name.toLowerCase())}</div>`;
  const check = it.id ? `<button class="check ${done ? 'on' : ''}" data-done="${it.id}" aria-label="Fait">${done ? '✓' : ''}</button>` : '';
  let body = '';
  if (it.kind === 'main' || it.kind === 'test') {
    const kgTxt = it.kg ? `${P.fmtKg(it.kg)}${it.kgMax ? '-' + P.fmtKg(it.kgMax) : ''}<small> kg${it.kgPlanned ? ` · prévu ${P.fmtKg(it.kgPlanned)}` : ''}</small>` : '<small>au ressenti</small>';
    const pctTxt = it.fixedPct || (it.pct ? `${it.approx ? '≈ ' : ''}${P.fmtKg(it.pct)} %` : '');
    const sug = it.auto?.txt || null;
    body = `<div class="load"><div class="kg">${kgTxt}</div><div class="scheme">${esc(it.scheme)}</div></div>
      <div class="meta">${pctTxt ? esc(pctTxt) + ' · ' : ''}max ${P.fmtKg(it.max || 0)}${it.rest ? ` · repos ${P.fmtKg(it.rest)} min` : ''}${(it.pct > 70 || it.id === 'squat-smolov' || it.kind === 'test') && it.lift ? ' · ceinture' : ''}${it.lift === 'deadlift' && (it.pct > 80 || it.kind === 'test') ? ' · prise mixte' : ''}</div>
      ${it.approx ? '<div class="meta">Charge indicative : le RPE décide.</div>' : ''}
      ${it.warmup ? `<div class="warm"><b>Échauffement</b> ${esc(it.warmup)}</div>` : ''}
      ${sug ? `<div class="sug"><b>Surcharge auto</b> · ${esc(sug)}</div>` : ''}
      ${it.note ? `<p class="note">${esc(it.note)}</p>` : ''}
      ${J.setsHtml(state, dIso, it)}
      ${it.rest ? `<div class="logrow"><button class="timer" data-timer="${it.rest}">⏱ ${P.fmtKg(it.rest)}′</button></div>` : ''}`;
  } else {
    body = `<div class="scheme2">${esc(it.scheme)}</div>
      ${it.finisher ? `<div class="fin">Finisher : ${esc(it.finisher)}</div>` : ''}
      ${it.note ? `<p class="note">${esc(it.note)}</p>` : ''}
      ${J.setsHtml(state, dIso, it)}
      ${it.rest ? `<div class="logrow"><button class="timer" data-timer="${it.rest}">⏱ ${P.fmtKg(it.rest)}′</button></div>` : ''}`;
  }
  return `<div class="card ${it.kind} ${done ? 'done' : ''}"><div class="head"><h3>${esc(it.name)}</h3>${check}</div>${body}${optBox(it, dIso)}${cueBlock(it.cue)}${it.kind === 'main' && it.lift ? cueBlock('mobRepos_' + it.lift) : ''}</div>`;
}

// ---------- Points à optimiser (notes prises pendant la séance) ----------
const optLabel = (o) => o.lift ? P.LIFT_NAMES[o.lift] : o.name;
function optBox(it, dIso) {
  if (!it.id || !['main', 'test', 'acc'].includes(it.kind)) return '';
  const mine = state.opt.filter((o) => o.d === dIso && o.item === it.id);
  return `<div class="optbox">${mine.map((o) => `<div class="optline ${o.ok ? 'ok' : ''}"><span>${esc(o.txt)}</span><button data-optdel="${o.id}" aria-label="Supprimer">✕</button></div>`).join('')}
    <div class="optadd"><input data-optin="${esc(it.id)}" placeholder="Point à optimiser (appui, bracing, trou…)"><button data-optadd="${esc(it.id)}">+ note</button></div></div>`;
}
function optOpenFor(s, dIso) {
  const lifts = new Set(s.items.filter((i) => i && i.lift).map((i) => i.lift));
  const ids = new Set(s.items.filter((i) => i && i.id).map((i) => i.id));
  return state.opt.filter((o) => !o.ok && o.d < dIso && ((o.lift && lifts.has(o.lift)) || (!o.lift && ids.has(o.item))));
}
function optListHtml(list) {
  return list.map((o) => `<div class="optline"><span><b>${esc(optLabel(o))}</b> · ${esc(P.fmtDate(P.fromIso(o.d), false))} : ${esc(o.txt)}</span><button class="btn ghost sm" data-optok="${o.id}">Réglé ✓</button></div>`).join('');
}
function bindOpt(root, s, dIso, rerender) {
  const items = [...s.items].filter(Boolean);
  const add = (id) => {
    const inp = root.querySelector(`[data-optin="${CSS.escape(id)}"]`);
    const txt = inp?.value.trim();
    if (!txt) return;
    const it = items.find((x) => x.id === id) || {};
    state.opt.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), d: dIso, item: id, lift: it.lift || null, name: it.name || id, txt, ok: false });
    save(); rerender();
  };
  root.querySelectorAll('[data-optadd]').forEach((b) => b.addEventListener('click', () => add(b.dataset.optadd)));
  root.querySelectorAll('[data-optin]').forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(i.dataset.optin); } }));
  root.querySelectorAll('[data-optdel]').forEach((b) => b.addEventListener('click', () => { state.opt = state.opt.filter((o) => o.id !== b.dataset.optdel); save(); rerender(); }));
  root.querySelectorAll('[data-optok]').forEach((b) => b.addEventListener('click', () => { const o = state.opt.find((x) => x.id === b.dataset.optok); if (o) { o.ok = !o.ok; o.okDate = P.iso(new Date()); } save(); rerender(); }));
}

const keep = (fn) => { const sy = window.scrollY; fn(); window.scrollTo(0, sy); };
function renderToday() {
  const d = current, dIso = P.iso(d);
  const s = O.autoSession(state, P.sessionFor(state, d), d, J.sleepHours(state.day?.[P.iso(d)]));
  const ph = P.PHASES[s.phase];
  const j = Math.round((P.SGC_DATE - d) / 864e5);
  const isToday = dIso === P.iso(new Date());
  view.innerHTML = `
    <header class="dayhead" style="--ph:${ph.color}">
      <div class="dnav"><button data-shift="-1" aria-label="Jour précédent">‹</button>
        <div><div class="date">${esc(P.fmtDate(d))}${isToday ? ' · aujourd\'hui' : ''}</div>
        <div class="sub">${s.week >= 1 && s.week <= 20 ? `S${s.week} · ` : ''}${esc(ph.name)}${j >= 0 ? ` · J-${j}` : ''}</div></div>
        <button data-shift="1" aria-label="Jour suivant">›</button></div>
      <h2>${esc(s.title)}</h2>
      ${s.lieu ? `<div class="lieu">${esc(s.lieu)}</div>` : ''}
      ${isToday ? '' : '<button class="link" data-shift="0">Revenir à aujourd\'hui</button>'}
    </header>
    ${(s.banner || []).map((b) => `<div class="banner">${esc(b)}</div>`).join('')}
    ${(() => { const o = optOpenFor(s, dIso); return o.length ? `<div class="card optcard"><h3>À optimiser aujourd'hui</h3><p class="meta">Notes des séances précédentes sur ces mouvements. Marque-les réglées quand c'est acquis.</p>${optListHtml(o)}</div>` : ''; })()}
    <section>${s.items.map((it) => itemHtml(it, dIso)).join('')}</section>
    ${s.type === 'train' && dIso >= P.RECON_START && dIso <= P.RECON_END ? '<p class="order">Ordre : échauffement → top set → back-off → technique → supersets antagonistes → tronc. Accessoires : séries à 0-1 rep de l\'échec, dernière série à l\'échec + dropset triple. Haut de fourchette sur toutes les séries → +2,5 kg ou une plaque. Note tes points à optimiser sous chaque exercice.</p>' : ''}
    ${s.type === 'train' && !(dIso >= P.RECON_START && dIso <= P.RECON_END) ? '<p class="order">Ordre : activation → principal → secondaire → poussée verticale ou muscle-up → accessoires → finisher. 2 h maximum. Accessoires : haut de fourchette sur toutes les séries à RPE ≤ 8 → cran suivant (+2,5 kg barre, +1-2 kg haltères, une plaque à la poulie).</p>' : ''}
    <h4 class="sec">Tous les jours</h4>
    <section>${s.daily.map((it) => itemHtml(it, dIso)).join('')}</section>
    ${['train', 'test', 'light', 'comp'].includes(s.type) ? `<h4 class="sec">Bilan de séance</h4>${J.sessionFormHtml(state, dIso, s)}` : ''}
    <h4 class="sec">Journal du jour</h4>
    ${J.MONTHLY.includes(dIso) ? '<div class="banner">Premier dimanche du mois : mensurations, photos et vidéo du physique dans l\'onglet Suivi.</div>' : ''}
    ${J.dayFormHtml(state, dIso)}
    ${J.weightHtml(state, dIso)}
    <h4 class="sec">Repas</h4>
    ${F.foodHtml(state, dIso, ['train', 'test', 'comp'].includes(s.type))}
    <h4 class="sec">Notes du jour</h4>
    <textarea id="dnote" placeholder="Sensations, contraintes, contrôles continus à venir…">${esc(state.notes[dIso] || '')}</textarea>`;

  view.querySelectorAll('[data-shift]').forEach((b) => b.addEventListener('click', () => {
    const n = Number(b.dataset.shift);
    go('today', { date: n === 0 ? new Date() : P.addDays(current, n) });
  }));
  view.querySelectorAll('[data-done]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.done;
    state.done[dIso] = state.done[dIso] || {};
    state.done[dIso][id] = !state.done[dIso][id];
    save(); keep(render);
  }));
  J.bindSets(view, state, dIso, s, save, (sec) => { if (sec) startTimer(sec); keep(render); });
  bindOpt(view, s, dIso, () => keep(render));
  J.bindForms(view, state, dIso, save, () => keep(render));
  J.bindWeight(view, state, dIso, save, () => keep(render));
  F.bindFood(view, state, dIso, save, () => keep(render));
  view.querySelectorAll('[data-timer]').forEach((b) => b.addEventListener('click', () => startTimer(Number(b.dataset.timer) * 60)));
  $('#dnote').addEventListener('change', (e) => { state.notes[dIso] = e.target.value; save(); });
}

// ---------- Minuteur ----------
let timerEnd = 0, timerInt = null;
const timerEl = $('#timer');
function startTimer(sec) {
  timerEnd = Date.now() + sec * 1000;
  timerEl.hidden = false;
  clearInterval(timerInt);
  const tick = () => {
    const left = Math.max(0, Math.round((timerEnd - Date.now()) / 1000));
    timerEl.querySelector('span').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    if (left === 0) { clearInterval(timerInt); timerEl.classList.add('ring'); navigator.vibrate?.([300, 150, 300]); }
  };
  timerEl.classList.remove('ring');
  tick(); timerInt = setInterval(tick, 500);
}
timerEl.querySelector('[data-add]').addEventListener('click', () => { timerEnd += 30000; timerEl.classList.remove('ring'); if (!timerInt) startTimer(30); });
timerEl.querySelector('[data-stop]').addEventListener('click', () => { clearInterval(timerInt); timerInt = null; timerEl.hidden = true; });

// ---------- Semaine ----------
let weekShown = null;
function renderWeek() {
  const w = weekShown ?? Math.min(20, Math.max(1, P.weekOf(current)));
  weekShown = w;
  const days = P.weekSummary(state, w);
  const ph = P.PHASES[P.phaseOfWeek(w)];
  view.innerHTML = `
    <header class="dayhead" style="--ph:${ph.color}">
      <div class="dnav"><button data-w="-1">‹</button><div><div class="date">Semaine ${w}</div>
      <div class="sub">${esc(P.fmtDate(days[0].date, false))} → ${esc(P.fmtDate(days[6].date, false))} · ${esc(ph.name)}</div></div><button data-w="1">›</button></div>
      ${P.WEEK_EVENTS[w] ? `<div class="event">${esc(P.WEEK_EVENTS[w])}</div>` : ''}
    </header>
    ${days.map(({ date, s: s0 }) => {
      const s = O.autoSession(state, s0, date);
      const mains = s.items.filter((i) => i.kind === 'main' || i.kind === 'test');
      const dIso = P.iso(date);
      const nDone = Object.values(state.done[dIso] || {}).filter(Boolean).length;
      return `<button class="daycard ${s.type} ${dIso === P.iso(new Date()) ? 'today' : ''}" data-day="${dIso}">
        <div class="dn">${esc(P.dowName(date).slice(0, 3))}<b>${date.getDate()}</b></div>
        <div class="dc"><div class="dt">${esc(s.title)}${nDone ? ` <span class="pill">${nDone} ✓</span>` : ''}</div>
        ${mains.map((m) => `<div class="dl">${esc(m.name)} · ${esc(m.scheme)}${m.kg ? ` · <b>${P.fmtKg(m.kg)}</b>` : ''}</div>`).join('')}</div></button>`;
    }).join('')}`;
  view.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => { weekShown = Math.min(20, Math.max(1, w + Number(b.dataset.w))); render(); }));
  view.querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', () => go('today', { date: P.fromIso(b.dataset.day) })));
}

// ---------- Calendrier ----------
function renderCal() {
  const nowW = P.weekOf(new Date());
  let html = '<h2 class="ptitle">Calendrier · 20 semaines</h2><div class="phases">';
  const order = ['smolov', 'recon', 'fetes', 'examens', 'vacances', 'testfev', 'b2', 'peak', 'taper'];
  html += order.map((k) => `<span><i style="background:${P.PHASES[k].color}"></i>${esc(P.PHASES[k].name)}</span>`).join('') + '</div>';
  for (let w = 1; w <= 20; w++) {
    const ph = P.PHASES[P.phaseOfWeek(w)];
    const st = P.weekStart(w);
    html += `<button class="weekrow ${w === nowW ? 'now' : ''}" data-week="${w}" style="--ph:${ph.color}">
      <b>S${w}</b><span class="wd">${esc(P.fmtDate(st, false))}</span><span class="wp">${esc(ph.name)}${P.WEEK_EVENTS[w] ? `<em>${esc(P.WEEK_EVENTS[w])}</em>` : ''}</span></button>`;
  }
  view.innerHTML = html;
  view.querySelectorAll('[data-week]').forEach((b) => b.addEventListener('click', () => { weekShown = Number(b.dataset.week); go('week'); }));
}

// ---------- Contrôles ----------
function renderCtrl() {
  const lifts = ['squat', 'bench', 'deadlift'];
  let html = '<h2 class="ptitle">Contrôles et maxima</h2>';
  const today = new Date();
  html += `<div class="card"><h3>Maxima en cours</h3><div class="maxes">${lifts.map((l) => `<div><span>${P.LIFT_NAMES[l]}</span><b>${P.fmtKg(P.maxAt(state, l, P.addDays(today, 0)))}</b></div>`).join('')}
    <div><span>Total</span><b>${P.fmtKg(lifts.reduce((a, l) => a + P.maxAt(state, l, today), 0))}</b></div></div>
    <p class="note">Les pourcentages de toutes les séances se recalculent dès qu'un résultat de test est saisi (effectif le lendemain du test).</p></div>`;
  html += `<div class="card"><h3>Maxima de départ (15 déc.)</h3><div class="grid3">${lifts.map((l) => `<label>${P.LIFT_NAMES[l]}<input inputmode="decimal" data-start="${l}" value="${esc(state.start[l])}"></label>`).join('')}</div></div>`;
  for (const t of P.TESTS) {
    const ls = Object.keys(t.lifts);
    const total = P.testTotal(state, t.id);
    const tgtTotal = ls.length === 3 ? ls.reduce((a, l) => a + t.target[l], 0) : null;
    const d = t.lifts[ls[0]];
    html += `<div class="card"><h3>${esc(t.label)} · ${esc(P.fmtDate(new Date(d[0], d[1], d[2])))}</h3>
      <table class="ctrl"><tr><th></th><th>Cible</th><th>Réalisé</th><th>Écart</th></tr>
      ${ls.map((l) => { const v = Number(state.tests[t.id]?.[l]); return `<tr><td>${P.LIFT_NAMES[l]}</td><td>${P.fmtKg(t.target[l])}</td><td><input inputmode="decimal" data-test="${t.id}" data-l="${l}" value="${esc(state.tests[t.id]?.[l] ?? '')}"></td><td class="${v ? (v >= t.target[l] ? 'pos' : 'neg') : ''}">${v ? (v - t.target[l] >= 0 ? '+' : '') + P.fmtKg(v - t.target[l]) : ''}</td></tr>`; }).join('')}
      ${tgtTotal ? `<tr class="tot"><td>Total</td><td>${P.fmtKg(tgtTotal)}</td><td>${total ? P.fmtKg(total) : ''}</td><td class="${total ? (total >= tgtTotal ? 'pos' : 'neg') : ''}">${total ? (total - tgtTotal >= 0 ? '+' : '') + P.fmtKg(total - tgtTotal) : ''}</td></tr>` : ''}
      </table>${ruleText(t.id)}</div>`;
  }
  const at = P.attemptsFor(state);
  html += `<div class="card"><h3>Essais SGC</h3><table class="ctrl"><tr><th></th><th>1er</th><th>2e</th><th>3e</th></tr>
    ${['squat', 'bench', 'deadlift'].map((l) => `<tr><td>${P.LIFT_NAMES[l]}</td>${at[l].att.map((a) => `<td>${P.fmtKg(a)}</td>`).join('')}</tr>`).join('')}
    <tr class="tot"><td>Total</td><td>${P.fmtKg(at.squat.att[0] + at.bench.att[0] + at.deadlift.att[0])}</td><td>${P.fmtKg(at.squat.att[1] + at.bench.att[1] + at.deadlift.att[1])}</td><td>${P.fmtKg(at.squat.att[2] + at.bench.att[2] + at.deadlift.att[2])}</td></tr></table>
    <div class="rules">${['squat', 'bench', 'deadlift'].map((l) => `<p>${P.LIFT_NAMES[l]} : ${esc(at[l].src)}${at[l].est ? ` · max estimé ${P.fmtKg(Math.round(at[l].est * 2) / 2)}` : ''}</p>`).join('')}
    <p>→ 3e deadlift : d'abord ${P.fmtKg(at.dl400)} kg pour sécuriser 400 (si squat et bench passent au 2e essai), puis 410 ou le record.</p>
    <p class="note">1er essai ≈ 90 % du max estimé (passable même un mauvais jour), 2e ≈ 95-96 %. Calcul mis à jour dès que tu saisis charge et RPE des singles du 9 et du 10 avril, ou le contrôle 2.</p></div></div>`;
  view.innerHTML = html;
  view.querySelectorAll('[data-test]').forEach((i) => i.addEventListener('change', () => {
    const t = i.dataset.test; state.tests[t] = state.tests[t] || {};
    state.tests[t][i.dataset.l] = i.value.replace(',', '.'); save(); render();
  }));
  view.querySelectorAll('[data-start]').forEach((i) => i.addEventListener('change', () => { state.start[i.dataset.start] = Number(i.value.replace(',', '.')) || P.DEFAULT_MAX[i.dataset.start]; save(); render(); }));
}

function ruleText(id) {
  const t = state.tests[id] || {};
  const tot = P.testTotal(state, id);
  const out = [];
  if (id === 'smolov' && Number(t.squat)) out.push(Number(t.squat) < 115 ? '< 115 : bloc 1 avec 2 squats avec pause par semaine (mercredi et samedi), tempo 3 s.' : Number(t.squat) >= 120 ? '≥ 120 : plan inchangé, recalcul sur le nouveau max.' : 'Entre 115 et 120 : plan inchangé, recalcul sur le nouveau max.');
  if (id === 'fev') {
    if (tot !== null) out.push(`Total ${P.fmtKg(tot)} : ${tot >= 347.5 ? 'au-delà de l\'objectif ambitieux (347,5).' : tot >= 335 ? 'objectif visé atteint (335).' : tot >= 322.5 ? 'au-dessus du plancher (322,5), sous le visé (335).' : 'sous le plancher (322,5) : on en parle avant de lancer la prog pré-SGC.'}`);
    out.push('Ces résultats deviennent les maxima de la prog pré-SGC (dès le 22 févr.).');
  }
  if (id === 'c1') {
    if (tot !== null) out.push(tot < 370 ? 'Total < 370 : un seul créneau de muscle-up par semaine, accessoires à -20 %. Le SBD ne bouge pas.' : 'Total ≥ 370 : plan inchangé.');
    if (Number(t.squat)) out.push(Number(t.squat) < 120 ? 'Squat < 120 : le squat léger du samedi devient un 2e squat avec pause (4 × 3 à 72 %).' : 'Squat ≥ 120 : squat léger conservé.');
    if (Number(t.bench) && Number(t.bench) <= 85) out.push('Bench ≤ 85 : la poussée verticale du mercredi devient un bench en volume 4 × 5 à 70 %, jusqu\'au SGC.');
    if (Number(t.deadlift) && Number(t.deadlift) <= 160) out.push('Deadlift ≤ 160 : deadlift technique du vendredi = pause à 2-3 cm du sol 3 × 2 à 75 % + 6 speed pulls à 65 %.');
  }
  if (id === 'c2') {
    if (tot !== null) out.push(tot >= 395 ? 'Total ≥ 395 : objectif principal 410.' : tot >= 385 ? 'Total 385-395 : objectif principal 400, 410 en version ambitieuse.' : 'Total < 385 : muscle-up supprimé, équilibres 10-15 min légers, objectif principal 400.');
    if (Number(t.squat)) out.push(Number(t.squat) < 125 ? 'Squat < 125 : squat avec pause à la place du squat léger.' : 'Squat ≥ 125 : squat léger conservé.');
  }
  return out.length ? `<div class="rules">${out.map((o) => `<p>→ ${esc(o)}</p>`).join('')}<p class="note">Appliqué automatiquement aux séances suivantes.</p></div>` : '';
}

// ---------- Technique et documents ----------
function renderTech() { view.innerHTML = `<article class="doc">${md(DOCS.technique)}</article>`; }

const MORE = [
  ['cycle', 'Cycle de reconstruction (déc.-févr.)'], ['technique', 'Fiche technique'], ['programme', 'Programme SGC initial (Smolov, à refaire après février)'], ['controle', 'Points de contrôle et règles'], ['hypertrophie', 'Hypertrophie et mobilité'],
  ['diete', 'Diète (meal prep, menus, snacks, compléments)'], ['hygiene', 'Hygiène de vie'], ['rituels', 'Rituels, données et bilan'], ['hypotheses', 'Hypothèses de l\'app'],
];
let moreDoc = null;
function renderMore() {
  if (moreDoc) {
    view.innerHTML = `<button class="link back">‹ Retour</button><article class="doc">${md(DOCS[moreDoc])}</article>`;
    $('.back').addEventListener('click', () => { moreDoc = null; render(); });
    return;
  }
  const w = Math.min(20, Math.max(1, P.weekOf(new Date())));
  view.innerHTML = `<h2 class="ptitle">Plus</h2>
    ${MORE.map(([k, n]) => `<button class="row" data-doc="${k}">${esc(n)}<span>›</span></button>`).join('')}
    <h4 class="sec">Points à optimiser</h4>
    <div class="card" id="optall">${(() => { const open = state.opt.filter((o) => !o.ok).sort((a, b) => (a.lift || 'z').localeCompare(b.lift || 'z') || a.d.localeCompare(b.d)); const done = state.opt.filter((o) => o.ok).length; return (open.length ? optListHtml(open) : '<p class="note">Aucun point ouvert. Ajoute-les pendant la séance, sous chaque exercice.</p>') + (done ? `<p class="meta">${done} point${done > 1 ? 's' : ''} réglé${done > 1 ? 's' : ''}.</p>` : ''); })()}</div>
    <h4 class="sec">Surcharge automatique</h4>
    <div class="card"><p class="note">${state.autoOff ? 'Désactivée : les charges affichées sont celles du plan.' : 'Activée : chaque charge est calculée à partir de ta dernière séance du même exercice (kg, reps, RPE saisis). Barre : RPE ≤ cible -1 → +5 kg squat/deadlift, +2,5 kg bench ; dans la cible → écart au plan conservé ; cible +1 → même charge ; RPE ≥ 9,5 ou rep manquée → -5 % (bench -2,5). Back-offs calés sur le top set du jour. Accessoires : haut de fourchette sur toutes les séries → +2,5 kg (+2 kg haltères). Sommeil < 5 h : top set -5 %.'}</p>
    <div class="logrow"><button id="autoT" class="btn ghost">${state.autoOff ? 'Activer' : 'Désactiver'}</button></div></div>
    <h4 class="sec">Bilan du dimanche</h4>
    <div class="card"><p class="note">Génère le bilan de la semaine pré-rempli avec ton journal, à coller dans le projet.</p>
    <div class="logrow"><label>Semaine <input id="bw" inputmode="numeric" value="${w}"></label><button id="bilan" class="btn">Copier le bilan</button></div></div>
    <h4 class="sec">Journal et sauvegarde</h4>
    <div class="card"><p class="note">L'app est ton journal de référence. Tout reste sur ce téléphone, rien n'est envoyé ni publié. Fais une sauvegarde chaque dimanche : si le navigateur efface ses données, elle seule permet de tout restaurer.</p>
    <div class="logrow"><button id="csv" class="btn">Séries (CSV)</button><button id="csvd" class="btn ghost">Jours (CSV)</button></div>
    <div class="logrow"><button id="bk" class="btn ghost">Sauvegarde</button><label class="btn ghost">Restaurer<input type="file" id="rs" accept=".json" hidden></label></div>
    <p class="note">La sauvegarde contient tout le journal, sauf les photos et vidéos (à télécharger depuis Suivi). Elle contient tes pesées brutes : ne l'ouvre pas si tu ne veux pas les voir.</p></div>
    <p class="foot">SGC 2027 · samedi 24 avril 2027 · 400 minimum, 410 visé.</p>`;
  view.querySelectorAll('[data-doc]').forEach((b) => b.addEventListener('click', () => { moreDoc = b.dataset.doc; render(); window.scrollTo(0, 0); }));
  bindOpt(view, { items: [] }, P.iso(new Date()), () => keep(render));
  $('#autoT').addEventListener('click', () => { state.autoOff = !state.autoOff; save(); render(); });
  $('#csv').addEventListener('click', exportCsv);
  $('#csvd').addEventListener('click', exportDaysCsv);
  $('#bk').addEventListener('click', () => { const { _wEdit, _mDate, ...keep } = state; download(`sgc2027-sauvegarde-${P.iso(new Date())}.json`, JSON.stringify(keep), 'application/json'); });
  $('#rs').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { Object.assign(state, JSON.parse(await f.text())); save(); alertBox('Sauvegarde restaurée.'); render(); } catch { alertBox('Fichier illisible.'); }
  });
  $('#bilan').addEventListener('click', () => copyBilan(Number($('#bw').value) || w));
}

function alertBox(msg) {
  const el = $('#toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(el._t); el._t = setTimeout(() => (el.hidden = true), 2500);
}

function download(name, content, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const csvOut = (rows) => '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');

function exportCsv() {
  const rows = [['Date', 'Semaine', 'Séance', 'Lieu', 'Exercice', 'Type', 'Charge (kg)', 'Reps', 'RPE', 'Repos (s)', 'e1RM (kg)', 'RPE séance', 'Qualité séance', 'Vidéo', 'Douleur', 'Notes séance']];
  for (const s of J.allSets(state)) {
    const ses = P.sessionFor(state, P.fromIso(s.d)), f = state.sess[s.d] || {};
    const e = J.e1rm(s.kgN, s.repsN, s.rpeN);
    rows.push([s.d, `S${ses.week}`, ses.title, f.lieu || ses.lieu || '', s.name, s.type, s.kg ?? '', s.reps ?? '', s.rpe ?? '', s.rest ?? '', e ? Math.round(e * 10) / 10 : '', f.rpe ?? '', f.qualite ?? '', f.video ? (f.videoLien || 'oui') : '', f.douleurZone ? `${f.douleurZone} ${f.douleur ?? ''}` : '', f.notes || '']);
  }
  download('journal-series-sgc2027.csv', csvOut(rows), 'text/csv');
}

function exportDaysCsv() {
  const rows = [['Date', 'Coucher', 'Lever', 'Sommeil (h)', 'Qualité sommeil', 'Énergie', 'Équilibres (min)', 'Mur (s)', 'Libre (s)', 'L-sit', 'Marche (min)', 'Meal prep', 'Fast-food', 'Alcool', 'Faim', 'Poids (kg)', 'Calories', 'Protéines (g)', 'Notes']];
  const keys = [...new Set([...Object.keys(state.day), ...Object.keys(state.notes), ...Object.keys(state.weight || {})])].sort();
  for (const d of keys) {
    const f = state.day[d] || {};
    rows.push([d, f.coucher, f.lever, J.sleepHours(f) ?? '', f.sommeilQ, f.energie, f.eqMin, f.eqMur, f.eqLibre, f.lsit, f.marche, f.mealprep ? 'oui' : '', f.fastfood ? 'oui' : '', f.alcool ? 'oui' : '', f.faim, state.weight?.[d] ?? '', f.kcal ?? '', f.prot ?? '', state.notes[d] || '']);
  }
  download('journal-jours-sgc2027.csv', csvOut(rows), 'text/csv');
}

function copyBilan(w) {
  const days = P.weekSummary(state, w);
  const isos = days.map(({ date }) => P.iso(date));
  const trains = days.filter((x) => ['train', 'test'].includes(x.s.type));
  const sets = J.allSets(state).filter((s) => isos.includes(s.d));
  const doneDays = trains.filter((x) => sets.some((s) => s.d === P.iso(x.date)));
  const missed = trains.filter((x) => !doneDays.includes(x)).map((x) => P.fmtDate(x.date, false)).join(', ');
  const liftLine = (lift) => {
    const by = {};
    for (const s of sets.filter((x) => x.lift === lift && x.type !== 'échauffement')) { const k = `${s.name}|${s.d}`; (by[k] = by[k] || []).push(s); }
    return Object.values(by).map((rs) => `${rs[0].name} ${rs.length} × ${rs.map((r) => r.reps).join('/')} @ ${P.fmtKg(Math.max(...rs.map((r) => r.kgN || 0)))} kg RPE ${Math.max(...rs.map((r) => r.rpeN || 0)) || '?'}`).join(' ; ');
  };
  const pts = (keys) => { const v = isos.flatMap((d) => keys.map((k) => state.sess[d]?.['pt_' + k]).filter(Boolean)); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1).replace('.', ',') + '/5' : ''; };
  const gym = sets.filter((s) => /tractions|chin|hspu|militaire/.test(s.id)).map((s) => `${s.name} ${s.kg ? '+' + P.fmtKg(s.kgN) + ' kg ' : ''}× ${s.reps}`).join(' ; ');
  const dd = isos.map((d) => state.day[d]).filter(Boolean);
  const avgT = (k) => { const v = dd.map((f) => f[k]).filter(Boolean).map((t) => { const [h, m] = t.split(':').map(Number); return (h < 12 && k === 'coucher' ? h + 24 : h) * 60 + m; }); if (!v.length) return '?'; const m = Math.round(v.reduce((a, b) => a + b, 0) / v.length) % 1440; return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
  const held = days.filter(({ date }) => { const f = state.day[P.iso(date)]; const t = J.wakeTarget(date); if (!f?.lever || !t) return false; const x = (s) => s.split(':').map(Number).reduce((a, b) => a * 60 + b); return x(f.lever) - x(t) <= 15; }).length;
  const sq = dd.map((f) => f.sommeilQ).filter(Boolean);
  const best = (k) => Math.max(0, ...dd.map((f) => Number(f[k]) || 0));
  const lsit = dd.map((f) => f.lsit).filter(Boolean).pop() || '?';
  const marche = dd.filter((f) => Number(f.marche) > 0).length;
  const yes = (k) => dd.filter((f) => f[k]).length;
  const faim = dd.map((f) => f.faim).filter(Boolean);
  const vids = isos.filter((d) => state.sess[d]?.video).map((d) => state.sess[d].videoLien || P.fmtDate(P.fromIso(d), false)).join(', ');
  const pains = isos.filter((d) => state.sess[d]?.douleurZone).map((d) => `${P.fmtDate(P.fromIso(d), false)} : ${state.sess[d].douleurZone} ${state.sess[d].douleur ?? ''}/10`).join(' ; ');
  const notes = isos.map((d) => state.notes[d] ? `${P.fmtDate(P.fromIso(d), false)} : ${state.notes[d]}` : '').filter(Boolean).join(' | ');
  const opts = state.opt.filter((o) => isos.includes(o.d)).map((o) => `${optLabel(o)} (${P.fmtDate(P.fromIso(o.d), false)}) : ${o.txt}${o.ok ? ' [réglé]' : ''}`).join(' ; ');
  const wEnd = days[6].date, wNow = J.weightAvg(state, wEnd), wPrev = J.weightAvg(state, P.addDays(wEnd, -7));
  const nPes = isos.filter((d) => state.weight?.[d]).length;
  const poids = state.weightOff ? 'pesée en pause' : wNow ? `moyenne 7 j ${P.fmtKg(wNow)} kg${wPrev ? ` (semaine précédente ${P.fmtKg(wPrev)} kg, ${wNow - wPrev >= 0 ? '+' : ''}${P.fmtKg(Math.round((wNow - wPrev) * 10) / 10)} kg, ${((wNow - wPrev) / wPrev * 100).toFixed(1).replace('.', ',')} %)` : ''}, pesées ${isos.map((d) => state.weight?.[d] ? P.fmtKg(Number(state.weight[d])) : '–').join(' / ')}` : `moins de 4 pesées (${nPes}/7)`;
  const hrs = isos.map((d) => J.sleepHours(state.day[d])).filter(Boolean);
  const nu = J.nutri(state), isTr = (x) => ['train', 'test', 'comp'].includes(x.s.type);
  const nAvg = (k, pred) => { const v = days.filter(pred).map(({ date }) => Number(state.day[P.iso(date)]?.[k])).filter((x) => x > 0); return v.length ? `${Math.round(v.reduce((a, b) => a + b, 0) / v.length)} (${v.length} j)` : '?'; };
  const kcalLine = `Calories : entraînement ${nAvg('kcal', isTr)} pour ${nu.kcalTrain} cible, repos ${nAvg('kcal', (x) => !isTr(x))} pour ${nu.kcalRest} cible ; protéines ${nAvg('prot', () => true)} g/j pour ${J.protTarget(state, wEnd)} g cible`;
  const txt = `BILAN SEMAINE S${w} — ${P.fmtDate(days[0].date, false)} → ${P.fmtDate(days[6].date, false)}
Séances faites : ${doneDays.length}/${trains.length}${missed ? ` (manquées : ${missed} — pourquoi : )` : ''}
Squat : ${liftLine('squat')}${pts(['bracing', 'hanches', 'genoux']) ? ` — bracing/hanches/genoux ${pts(['bracing', 'hanches', 'genoux'])}` : ''} — sensations :
Bench : ${liftLine('bench')}${pts(['dorsaux', 'leg drive']) ? ` — dorsaux/leg drive ${pts(['dorsaux', 'leg drive'])}` : ''} — sensations :
Deadlift : ${liftLine('deadlift')}${pts(['slack']) ? ` — slack ${pts(['slack'])}` : ''} — sensations :
Vidéo de la semaine : ${vids || 'aucune'} — ce que je vois :
Tractions / HSPU / muscle-up : ${gym}
Équilibres : meilleur temps au mur ${best('eqMur') || '?'} s, libre ${best('eqLibre') || '?'} s, L-sit : ${lsit}
Poids : ${poids}
${kcalLine}
Sommeil : ${hrs.length ? `${P.fmtKg(Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length * 10) / 10)} h en moyenne (${hrs.length} nuits notées), ` : ''}lever tenu ${held}/7 jours, lever moyen ${avgT('lever')}, coucher moyen ${avgT('coucher')}${sq.length ? `, qualité ${(sq.reduce((a, b) => a + b, 0) / sq.length).toFixed(1).replace('.', ',')}/5` : ''}
Marche et mouvement : ${marche}/7 jours avec de la marche notée
Alimentation : meal prep ${yes('mealprep')} j, fast-food ${yes('fastfood')}, alcool ${yes('alcool')}${faim.length ? `, faim moyenne ${(faim.reduce((a, b) => a + b, 0) / faim.length).toFixed(1).replace('.', ',')}/5` : ''} — envies :
Douleurs ou alertes : ${pains || 'aucune'}
Contrôles continus ou contraintes à venir :
Question ou décision à trancher :
${opts ? 'Points à optimiser notés en séance : ' + opts + '\n' : ''}${notes ? 'Notes de la semaine : ' + notes : ''}`;
  navigator.clipboard?.writeText(txt).then(() => alertBox('Bilan copié.'), () => download(`bilan-S${w}.txt`, txt, 'text/plain'));
}

// ---------- Démarrage ----------
const [h, arg] = location.hash.slice(1).split('/');
if (h === 'today' && arg) current = P.fromIso(arg);
go(['today', 'week', 'cal', 'suivi', 'ctrl', 'tech', 'more'].includes(h) ? h : 'today');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
