# SGC 2027 · Programme

Web app mobile (PWA) du programme de préparation au SGC 2027 (samedi 24 avril 2027).

Site : https://maiba-engineering.github.io/prog-sgc-2027/

- **Aujourd'hui** : séance du jour, charges calculées sur les maxima en cours, échauffement, cues, saisie charge/RPE, minuteur de repos.
- **Semaine / Calendrier** : les 20 semaines, du 7 déc. 2026 au 24 avril 2027.
- **Contrôles** : saisie des tests, recalcul automatique des charges, règles d'ajustement appliquées.
- **Surcharge automatique** : charge du jour calculée depuis la dernière séance du même exercice (kg, reps, RPE) ; règle RPE du cycle pour la barre, back-offs calés sur le top set, double progression pour les accessoires (un tableau par exercice de superset). Code : `js/overload.js`. Désactivable dans Plus.
- **Points à optimiser** : note sous chaque exercice pendant la séance, rappelée à la séance suivante du même mouvement.
- **Technique / Plus** : fiche technique, programme complet, hygiène de vie, bilan du dimanche, export CSV du journal.

Données saisies stockées uniquement sur le téléphone (localStorage). Suivi nutrition : poids et moyenne 7 j ; repas en un tap (batchs du dimanche, oats, CROUS, snacks, séance, légumes du guide Diète), saisie libre, favoris, totaux et reste à manger. Catalogue dans `js/food.js`.

## Installer sur le téléphone
Ouvrir l'URL GitHub Pages, puis : iPhone (Safari) → Partager → « Sur l'écran d'accueil ». Android (Chrome) → menu → « Installer l'application ».

## Modifier le programme
- Séances et charges : `js/plan.js`. Surcharge automatique : `js/overload.js`. Cues : `js/cues.js`.
- Documents : `docs/*.md`, puis `node build-docs.mjs` pour régénérer `js/docs.js`.
- Après une modification, incrémenter `CACHE` dans `sw.js`.
