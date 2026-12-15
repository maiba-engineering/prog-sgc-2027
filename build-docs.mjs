// node build-docs.mjs : régénère js/docs.js depuis docs/*.md
import { readFileSync, writeFileSync } from 'node:fs';
const map = { cycle: '00-cycle-reconstruction.md', programme: '01-programme-sgc-2027.md', controle: '02-points-de-controle.md', technique: '03-fiche-technique.md', hypertrophie: '04-hypertrophie-mobilite.md', hygiene: '05-hygiene-de-vie.md', rituels: '07-rituels-et-bilan.md', hypotheses: '08-hypotheses.md' };
const out = {};
for (const [k, f] of Object.entries(map)) out[k] = readFileSync(new URL(`./docs/${f}`, import.meta.url), 'utf8');
const bad = /\b(\d+\s?g\b|kcal|calorie(?!s, de grammes)|grammes?(?! ni))/i;
for (const [k, v] of Object.entries(out)) v.split('\n').forEach((l, i) => { if (bad.test(l) && !/Jamais de calories/.test(l)) console.warn(`Terme interdit ? ${k}:${i + 1} ${l}`); });
writeFileSync(new URL('./js/docs.js', import.meta.url), `// Généré par build-docs.mjs\nexport const DOCS = ${JSON.stringify(out, null, 1)};\n`);
console.log('docs.js OK');
