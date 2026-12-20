# SGC 2027 · Programme

Web app mobile (PWA) du programme de préparation au SGC 2027 (samedi 24 avril 2027).

Site : https://maiba-engineering.github.io/prog-sgc-2027/

- **Séance** : séance du jour, charges calibrées automatiquement sur la séance précédente du même exercice (js/overload.js), saisie kg/reps/RPE, minuteur, sommeil.
- **Bilan** : semaine (séances réalisées vs prévu, records, tonnage, RPE) et depuis le début (e1RM, courbe par exercice, volume, récupération).
- **Calendrier** : les 20 semaines, puis le détail d'une semaine.
- **Poids** : pesée, moyenne 7 j, tendance, mensurations et photos.
- **Plus** : contrôles et maxima, documents, points à optimiser, export et sauvegarde.

Données saisies stockées uniquement sur le téléphone (localStorage). 

## Installer sur le téléphone
Ouvrir l'URL GitHub Pages, puis : iPhone (Safari) → Partager → « Sur l'écran d'accueil ». Android (Chrome) → menu → « Installer l'application ».

## Modifier le programme
- Séances et charges : `js/plan.js`. Surcharge automatique : `js/overload.js`. Cues : `js/cues.js`.
- Documents : `docs/*.md`, puis `node build-docs.mjs` pour régénérer `js/docs.js`.
- Après une modification, incrémenter `CACHE` dans `sw.js`.
