// node build-docs.mjs : régénère js/docs.js depuis docs/*.md
import { readFileSync, writeFileSync } from 'node:fs';
const map = { cycle: '00-cycle-reconstruction.md', programme: '01-programme-sgc-2027.md', controle: '02-points-de-controle.md', technique: '03-fiche-technique.md', hypertrophie: '04-hypertrophie-mobilite.md', hygiene: '05-hygiene-de-vie.md', rituels: '07-rituels-et-bilan.md', hypotheses: '08-hypotheses.md', diete: '09-diete.md' };
const out = {};
for (const [k, f] of Object.entries(map)) out[k] = readFileSync(new URL(`./docs/${f}`, import.meta.url), 'utf8');
writeFileSync(new URL('./js/docs.js', import.meta.url), `// Généré par build-docs.mjs\nexport const DOCS = ${JSON.stringify(out, null, 1)};\n`);
console.log('docs.js OK');
