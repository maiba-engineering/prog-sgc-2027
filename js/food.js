// Repas en un tap : catalogue du guide Diète, batchs du dimanche, totaux du jour.
// Valeurs = estimations du guide (docs/09-diete.md), recalées par la pesée du batch quand elle existe.
import * as P from './plan.js';
import * as J from './journal.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null; };
const r0 = (x) => Math.round(x);
const openSec = new Set();

// Plats du guide : valeurs par portion, accompagnement compris, pour 5 portions.
export const RECIPES = [
  { id: 'chili', name: 'Chili con carne', kcal: 690, prot: 60, sem: 1 },
  { id: 'tikka', name: 'Poulet tikka masala', kcal: 570, prot: 54, sem: 1 },
  { id: 'bulgogi', name: 'Bœuf bulgogi + œuf', kcal: 600, prot: 54, sem: 2 },
  { id: 'pates', name: 'Pâtes crémeuses poulet', kcal: 580, prot: 54, sem: 2 },
  { id: 'teriyaki', name: 'Poulet teriyaki brocoli', kcal: 560, prot: 55, sem: 3 },
  { id: 'kefta', name: 'Kefta pois chiches semoule', kcal: 610, prot: 52, sem: 3 },
  { id: 'curry', name: 'Curry thaï poulet coco', kcal: 560, prot: 54, sem: 4 },
  { id: 'mac', name: 'Mac and cheese poulet', kcal: 640, prot: 56, sem: 4 },
];

export const CATALOG = [
  { id: 'oats-cacao', name: 'Oats cacao', kcal: 400, prot: 32, cat: 'oats' },
  { id: 'oats-fruits', name: 'Oats fruits rouges', kcal: 410, prot: 32, cat: 'oats' },
  { id: 'oats-banane', name: 'Oats banane cannelle', kcal: 430, prot: 32, cat: 'oats' },
  { id: 'oats-pomme', name: 'Oats tarte aux pommes', kcal: 440, prot: 32, cat: 'oats' },
  { id: 'crous-s', name: 'CROUS petit plateau', kcal: 500, prot: 25, cat: 'crous' },
  { id: 'crous-m', name: 'CROUS plateau moyen', kcal: 700, prot: 35, cat: 'crous' },
  { id: 'crous-l', name: 'CROUS grand plateau', kcal: 900, prot: 45, cat: 'crous' },
  { id: 'pre-skyr', name: 'Pré-séance skyr + banane', kcal: 180, prot: 17, cat: 'seance' },
  { id: 'pre-jambon', name: 'Pré-séance pain + jambon', kcal: 150, prot: 15, cat: 'seance' },
  { id: 'jus', name: 'Jus d\'orange de séance', kcal: 90, prot: 1, cat: 'seance' },
  { id: 'shake', name: 'Shake whey + lait', kcal: 230, prot: 32, cat: 'snack' },
  { id: 'mugcake', name: 'Mug cake protéiné', kcal: 230, prot: 26, cat: 'snack' },
  { id: 'fb-granola', name: 'Fromage blanc + granola', kcal: 190, prot: 18, cat: 'snack' },
  { id: 'skyr-miel', name: 'Skyr miel cannelle', kcal: 120, prot: 16, cat: 'snack' },
  { id: 'dessert-prot', name: 'Dessert protéiné', kcal: 140, prot: 20, cat: 'snack' },
  { id: 'cottage-fruits', name: 'Cottage + fruits rouges', kcal: 230, prot: 22, cat: 'snack' },
  { id: 'wrap-thon', name: 'Wrap thon', kcal: 320, prot: 31, cat: 'snack' },
  { id: 'jambon-babybel', name: 'Jambon + babybel light', kcal: 150, prot: 22, cat: 'snack' },
  { id: 'cottage-tomates', name: 'Cottage tomates cerises', kcal: 220, prot: 22, cat: 'snack' },
  { id: 'edamame', name: 'Edamame', kcal: 190, prot: 17, cat: 'snack' },
  { id: 'oeufs-pain', name: '2 œufs durs + pain', kcal: 230, prot: 16, cat: 'snack' },
  { id: 'toast-saumon', name: 'Toast saumon ou poulet', kcal: 230, prot: 20, cat: 'snack' },
  { id: 'chocolat', name: 'Carré de chocolat noir', kcal: 40, prot: 1, cat: 'snack' },
  { id: 'leg-brocoli', name: 'Brocoli rôti parmesan', kcal: 120, prot: 9, cat: 'legume' },
  { id: 'leg-haricots', name: 'Haricots verts ail soja', kcal: 80, prot: 4, cat: 'legume' },
  { id: 'leg-carottes', name: 'Carottes miel cumin', kcal: 120, prot: 2, cat: 'legume' },
  { id: 'leg-concombre', name: 'Concombre coréen', kcal: 80, prot: 2, cat: 'legume' },
  { id: 'leg-courgette', name: 'Courgette feta', kcal: 100, prot: 5, cat: 'legume' },
  { id: 'leg-rapees', name: 'Carottes râpées citron', kcal: 90, prot: 1, cat: 'legume' },
];
const CATS = [['batch', 'Batchs en cours'], ['oats', 'Petit-déjeuner'], ['crous', 'CROUS'], ['seance', 'Séance'], ['snack', 'Snacks'], ['legume', 'Légumes express'], ['plat', 'Plats du guide (sans batch)']];

// ---------- Batchs ----------
const recipe = (id) => RECIPES.find((r) => r.id === id);
export function batchPortion(b) {
  const rc = recipe(b.recipe) || { kcal: 0, prot: 0 };
  const n = num(b.portions) || 5;
  const kTot = num(b.kcalTot) ?? rc.kcal * 5, pTot = num(b.protTot) ?? rc.prot * 5;
  const w = num(b.weight);
  return { kcal: kTot / n, prot: pTot / n, grams: w ? w / n : null };
}
const activeBatches = (state, dIso) => (state.batches || []).filter((b) => b.date <= dIso && (P.fromIso(dIso) - P.fromIso(b.date)) / 864e5 <= 35 && b.left > 0);

function items(state, dIso) {
  const out = activeBatches(state, dIso).map((b) => { const p = batchPortion(b); return { id: 'batch:' + b.id, name: `${recipe(b.recipe)?.name || b.recipe} (${b.left} restante${b.left > 1 ? 's' : ''})`, short: `${recipe(b.recipe)?.name} · ${String(b.left).replace('.', ',')} boîte${b.left > 1 ? 's' : ''}`, logName: recipe(b.recipe)?.name, kcal: p.kcal, prot: p.prot, cat: 'batch', batch: b.id }; });
  return out.concat(CATALOG, RECIPES.map((r) => ({ ...r, id: 'plat:' + r.id, cat: 'plat' })));
}

// ---------- Journal alimentaire du jour ----------
function syncTotals(f) {
  f.kcal = String(r0(f.food.reduce((a, e) => a + e.kcal, 0)));
  f.prot = String(r0(f.food.reduce((a, e) => a + e.prot, 0)));
}
function addEntry(state, dIso, it, q) {
  const f = (state.day[dIso] = state.day[dIso] || {});
  if (!Array.isArray(f.food)) {
    f.food = [];
    if (num(f.kcal) || num(f.prot)) f.food.push({ id: 'manuel', name: 'Saisie précédente', kcal: num(f.kcal) || 0, prot: num(f.prot) || 0, q: 1, t: Date.now() });
  }
  f.food.push({ id: it.id, name: it.logName || it.short || it.name, kcal: it.kcal * q, prot: it.prot * q, q, t: Date.now(), batch: it.batch || null });
  if (it.batch) { const b = state.batches.find((x) => x.id === it.batch); if (b) b.left = Math.max(0, Math.round((b.left - q) * 2) / 2); }
  if (!it.batch && it.id !== 'libre') { state.foodUse = state.foodUse || {}; state.foodUse[it.id] = (state.foodUse[it.id] || 0) + 1; }
  if (it.batch) { state.foodUse = state.foodUse || {}; state.foodUse['batch'] = (state.foodUse['batch'] || 0) + 1; }
  syncTotals(f);
}
function removeEntry(state, dIso, i) {
  const f = state.day[dIso]; const e = f?.food?.[i]; if (!e) return;
  if (e.batch) { const b = (state.batches || []).find((x) => x.id === e.batch); if (b) b.left = Math.round((b.left + e.q) * 2) / 2; }
  f.food.splice(i, 1); syncTotals(f);
}

const fmtQ = (q) => (q === 1 ? '' : `${String(q).replace('.', ',')} × `);
const chip = (it) => `<button class="fchip" data-food="${esc(it.id)}"><span>${esc(it.short || it.name)}</span><small>${r0(it.kcal)} kcal · ${r0(it.prot)} g</small></button>`;
const bar = (v, t) => `<div class="fbar"><i style="width:${Math.min(100, t ? v / t * 100 : 0)}%" class="${v > t ? 'over' : ''}"></i></div>`;

export function foodHtml(state, dIso, isTrain) {
  const f = state.day?.[dIso] || {}, n = J.nutri(state);
  const kT = isTrain ? n.kcalTrain : n.kcalRest, pT = J.protTarget(state, P.fromIso(dIso));
  const kcal = num(f.kcal) || 0, prot = num(f.prot) || 0;
  const all = items(state, dIso);
  const use = state.foodUse || {};
  const batches = all.filter((x) => x.cat === 'batch');
  const fav = all.filter((x) => x.cat !== 'batch' && use[x.id]).sort((a, b) => use[b.id] - use[a.id]).slice(0, 6);
  const isSun = P.fromIso(dIso).getDay() === 0;
  const log = Array.isArray(f.food) ? f.food : [];
  return `<div class="card form" id="foodbox">
    <div class="ftot"><div><b>${kcal}</b> / ${kT} kcal<span class="meta"> · reste ${kT - kcal >= 0 ? kT - kcal : 0}${kcal > kT ? ` (+${kcal - kT})` : ''}</span></div>${bar(kcal, kT)}
    <div><b>${prot}</b> / ${pT} g protéines<span class="meta"> · reste ${Math.max(0, pT - prot)}</span></div>${bar(prot, pT)}</div>
    <p class="meta">Un tap = 1 portion. Appui long = ½, 1,5 ou 2 portions. Cible ${isTrain ? 'jour d\'entraînement' : 'jour de repos'}.</p>
    ${batches.length ? `<div class="fl">Batchs en cours</div><div class="fchips">${batches.map(chip).join('')}</div>` : ''}
    ${fav.length ? `<div class="fl">Favoris</div><div class="fchips">${fav.map(chip).join('')}</div>` : ''}
    ${CATS.filter(([c]) => c !== 'batch').map(([c, name]) => `<details data-sec="${c}" ${openSec.has(c) ? 'open' : ''}><summary class="fl">${name}</summary><div class="fchips">${all.filter((x) => x.cat === c).map(chip).join('')}</div></details>`).join('')}
    <details data-sec="libre" ${openSec.has('libre') ? 'open' : ''}><summary class="fl">Saisie libre</summary><div class="logrow"><input id="flName" placeholder="Quoi"><input id="flK" inputmode="numeric" placeholder="kcal" size="5"><input id="flP" inputmode="numeric" placeholder="g prot." size="5"><button class="btn" id="flAdd">+</button></div></details>
    <div id="fqpick" hidden><span class="meta" id="fqname"></span>${[0.5, 1, 1.5, 2].map((q) => `<button class="btn ghost sm" data-q="${q}">${String(q).replace('.', ',')}</button>`).join('')}<button class="link" data-q="0">annuler</button></div>
    ${log.length ? `<div class="fl">Mangé aujourd'hui</div><div class="flog">${log.map((e, i) => `<div class="optline"><span>${fmtQ(e.q)}${esc(e.name)} · ${r0(e.kcal)} kcal · ${r0(e.prot)} g</span><button data-fdel="${i}" aria-label="Retirer">✕</button></div>`).join('')}</div>` : ''}
    <details ${isSun ? 'open' : ''}><summary class="fl">Batch cuisiné aujourd'hui</summary>
      <div class="grid2"><label>Plat<select id="bRec">${RECIPES.map((r) => `<option value="${r.id}">S${r.sem} · ${esc(r.name)}</option>`).join('')}</select></label>
      <label>Portions<input id="bN" inputmode="numeric" value="5"></label>
      <label>Poids total cuit (g, facultatif)<input id="bW" inputmode="numeric" placeholder="marmite pleine − vide"></label>
      <label>Total kcal du batch (facultatif)<input id="bK" inputmode="numeric" placeholder="si ingrédients changés"></label>
      <label>Total protéines (g, facultatif)<input id="bP" inputmode="numeric"></label></div>
      <div class="logrow"><button class="btn" id="bAdd">Enregistrer le batch</button></div>
      <p class="note">Sans pesée, on garde les valeurs du guide (5 portions). Le poids cuit donne le poids exact d'une boîte. Les totaux du batch servent si tu as changé les quantités.</p>
      ${(state.batches || []).filter((b) => b.date === dIso).map((b) => { const p = batchPortion(b); return `<div class="optline"><span>${esc(recipe(b.recipe)?.name)} · ${b.portions} portions · ${r0(p.kcal)} kcal · ${r0(p.prot)} g${p.grams ? ` · ${r0(p.grams)} g par boîte` : ''}</span><button data-bdel="${b.id}" aria-label="Supprimer">✕</button></div>`; }).join('')}
    </details>
    <details><summary class="fl">Régler les cibles caloriques</summary>
      <div class="grid2"><label>Jour d'entraînement<input inputmode="numeric" data-n="kcalTrain" value="${n.kcalTrain}"></label>
      <label>Jour de repos<input inputmode="numeric" data-n="kcalRest" value="${n.kcalRest}"></label></div>
      <p class="note">Point de départ = hypothèse, recalée chaque dimanche au bilan. Protéines : 2 g/kg de la moyenne 7 j. La force passe avant la sèche. Fatigue persistante, vertiges, troubles du cycle, douleur articulaire : médecin.</p></details>
  </div>`;
}

export function bindFood(root, state, dIso, save, rerender) {
  const box = root.querySelector('#foodbox'); if (!box) return;
  state.batches = state.batches || [];
  const all = items(state, dIso);
  box.querySelectorAll('details[data-sec]').forEach((d) => d.addEventListener('toggle', () => { if (d.open) openSec.add(d.dataset.sec); else openSec.delete(d.dataset.sec); }));
  const pick = box.querySelector('#fqpick');
  let pending = null;
  box.querySelectorAll('[data-food]').forEach((b) => {
    let timer = null, long = false;
    const it = all.find((x) => x.id === b.dataset.food);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('pointerdown', () => { long = false; timer = setTimeout(() => { long = true; pending = it; box.querySelector('#fqname').textContent = (it.short || it.name) + ' :'; pick.hidden = false; navigator.vibrate?.(20); }, 450); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => clearTimeout(timer)));
    b.addEventListener('click', () => { if (long) return; addEntry(state, dIso, it, 1); save(); rerender(); });
  });
  pick.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { const q = Number(b.dataset.q); pick.hidden = true; if (q && pending) { addEntry(state, dIso, pending, q); save(); rerender(); } pending = null; }));
  box.querySelectorAll('[data-fdel]').forEach((b) => b.addEventListener('click', () => { removeEntry(state, dIso, Number(b.dataset.fdel)); save(); rerender(); }));
  box.querySelector('#flAdd').addEventListener('click', () => {
    const k = num(box.querySelector('#flK').value), p = num(box.querySelector('#flP').value) || 0;
    if (!k && !p) return;
    addEntry(state, dIso, { id: 'libre', name: box.querySelector('#flName').value.trim() || 'Saisie libre', kcal: k || 0, prot: p }, 1); save(); rerender();
  });
  box.querySelector('#bAdd').addEventListener('click', () => {
    const portions = num(box.querySelector('#bN').value) || 5;
    state.batches.push({ id: Date.now().toString(36), recipe: box.querySelector('#bRec').value, date: dIso, portions, left: portions, weight: num(box.querySelector('#bW').value), kcalTot: num(box.querySelector('#bK').value), protTot: num(box.querySelector('#bP').value) });
    save(); rerender();
  });
  box.querySelectorAll('[data-bdel]').forEach((b) => b.addEventListener('click', () => { state.batches = state.batches.filter((x) => x.id !== b.dataset.bdel); save(); rerender(); }));
  box.querySelectorAll('[data-n]').forEach((i) => i.addEventListener('change', () => { const v = num(i.value); if (!v) return; state.nutri = { ...J.nutri(state), [i.dataset.n]: Math.round(v) }; save(); rerender(); }));
}
