// Cues courts, tirés de la fiche technique. Affichés sous chaque exercice.
export const CUES = {
  bracing: {
    title: 'Bracing',
    lines: ['Inspire par le nez : ballon à 360°, épaules basses.', 'Gonfle, puis serre. Jamais l\'inverse.', 'Remplis la ceinture partout : devant, côtés, derrière.', 'Côtes basses, verrouillées sur le bassin.', 'Air retenu toute la rep, expire en haut.'],
  },
  squat: {
    title: 'Squat',
    lines: ['Bracing complet avant chaque descente.', 'Écarte le sol avec tes pieds.', 'Genoux dans l\'axe des orteils, pousse-les dehors.', 'Assieds-toi entre tes talons.', 'Dans le trou, ne lâche pas la pression : pousse le sol et le dos dans la barre.', 'Remonte la poitrine contre la barre.', 'Sécurités juste sous la profondeur, toujours.', 'Barre haute, chaussures de squat, pas de genouillères. Ceinture au-delà de 70 %.', 'Vidéo de profil à hauteur de hanche : profondeur, genoux dans l\'axe, dos et buste.'],
  },
  bench: {
    title: 'Bench',
    lines: ['Haut du dos et trapèzes enfoncés dans le banc, tête neutre sans pression.', 'Omoplates serrées et abaissées vers les poches arrière.', 'Plie la barre en U vers tes pieds. Serre des oranges sous les aisselles.', 'Descente : tire la barre vers la poitrine comme un rowing inversé.', 'Coudes à 45-60°, sous la barre.', 'Leg drive : pousse le sol loin de toi, vers ta tête, avant le contact poitrine.', 'Bandes de poignets. Ceinture au-delà de 70 %.', 'Vidéo à 45° depuis les pieds : point de contact identique, coudes 45-60°, fesses au contact.'],
  },
  deadlift: {
    title: 'Deadlift',
    lines: ['Coudes dans les poches, protège tes aisselles.', 'Retire le slack : tire jusqu\'au « clic », barre tendue, sans décoller.', 'Bracing complet, puis pousse le sol comme une presse.', 'Hanches et épaules montent ensemble.', 'Prise mixte au-delà de 80 % (double pronation avant), bras en supination toujours tendu, chaussures plates, magnésie.', 'Vidéo de profil à hauteur de hanche.'],
  },
  actSquat: {
    title: 'Activation squat (10-12 min)',
    lines: ['1. 90/90 avec transitions 5/côté, couch stretch 30 s/côté', '2. Psoas march mini-band 2 × 8/côté, hip airplane 2 × 5/côté', '3. Pont fessier mini-band 2 × 12, pas latéraux 2 × 10/côté', '4. Spanish squat élastique 2 × 20 s (Lieu de Vie : leg extension à vide 1 × 15), RDL haltères léger 1 × 8', '5. Crocodile 2 × 5, maintiens ceinture 2 × 10 s', '6. Dislocates élastique 1 × 10, rotations externes 1 × 15', '7. Barre × 10 puis paliers, un seul cue par série', '2e gros mouvement de la séance : points 1, 3 et montée.'],
  },
  actBench: {
    title: 'Activation bench',
    lines: ['1. Lat pulldown léger 1 × 12 + tirage bras tendus poulie 1 × 12 (Bouygues : scap pull-ups 1 × 8 + tirage bras tendus élastique 1 × 15)', '2. Extensions thoraciques sur banc ou rouleau 1 × 10', '3. Leg drive : 2 séries à vide, pousser le sol vers la tête 3 s avant de décrocher', '4. Barre × 10, 40 × 5, 50 × 3, 60 × 2, puis travail', '2e gros mouvement : points 1, 3 et montée.'],
  },
  actDl: {
    title: 'Activation deadlift',
    lines: ['1. Hip hinge au bâton ou à l\'élastique 1 × 10', '2. Hip thrust poids du corps ou haltères 2 × 10, pause 2 s', '3. Tirage bras tendus élastique 1 × 15, « protège tes aisselles »', '4. Slack pulls 2 × 3, tension tenue 2 s sans décoller', '5. Montée', '2e gros mouvement : points 1, 3 et montée.'],
  },
  tractions: {
    title: 'Tractions',
    lines: ['Départ bras tendus, épaules engagées.', 'Poitrine vers la barre, coudes vers les poches.', 'Lest : +1,25 ou +2,5 kg dès que 4 × 5 propres.'],
  },
  mu: {
    title: 'Muscle-up : critères dans l\'ordre',
    lines: ['1. 5 tractions strictes chest-to-bar', '2. 3 tractions hautes au sternum', '3. Suspension false grip 30 s', '4. Transition aux anneaux bas, pieds en appui', '5. Muscle-up avec élastique', '6. Négatives lentes 5 s', 'Jamais à l\'échec. Pas de dips aux anneaux.'],
  },
  hspu: {
    title: 'Progression HSPU',
    lines: ['1. Développé militaire strict', '2. Pike push-ups sol, puis pieds surélevés', '3. Négatives au mur 5 s', '4. HSPU mur amplitude réduite', '5. HSPU strictes au mur', 'Avant d\'épaule qui proteste : réduire le volume HSPU d\'abord.'],
  },
  equilibres: {
    title: 'Équilibres, L-sit, compression',
    lines: ['Préparation : cercles de poignets, appuis paumes puis dos des mains 2 × 10, ouverture d\'épaule contre le banc 2 × 30 s, gainage creux 2 × 20 s', 'Ligne ventre au mur 3 × 30-45 s : bras verrouillés, épaules aux oreilles, côtes rentrées (critère 3 × 60 s)', 'Sorties du mur : mains à 20 cm, décoller un talon puis l\'autre, 6 × 10-20 s', 'Lancers libres 8-10 : doigts si ça tombe vers le dos, talon de la main vers l\'avant. Arrêt si la ligne se dégrade', 'Sortie en roue 5 répétitions avant tout lancer libre', 'L-sit : appui → tuck → une jambe → complet, 5 × 10-15 s, échelon suivant à 3 × 20 s (objectif 30 s en avril)', 'Compression : pike pulses 3 × 10, levers en pancake 3 × 8, pike actif 2 × 30 s, relevés genoux-poitrine suspendu 2 × 8'],
  },
  mobRepos_squat: { title: 'Mobilité pendant les repos', lines: ['Étirement du fléchisseur de hanche en squat profond, 20 s', 'Flexion de hanche avec kettlebell de 6 kg sur le pied, 6 par côté, 2 s en haut', 'Chevilles en fente au mur', 'Avant la série suivante : trépied du pied, orteils relâchés, bracing 360°'] },
  mobRepos_bench: { title: 'Mobilité pendant les repos', lines: ['Extensions thoraciques sur le banc', 'Étirement des dorsaux bras au-dessus de la tête', 'Rotations externes à vide', '30-45 s puis 1 min de repos réel'] },
  mobRepos_deadlift: { title: 'Mobilité pendant les repos', lines: ['Fente basse avec ouverture thoracique', 'Cat-camel', 'Hip airplane sans charge', '30-45 s puis 1 min de repos réel'] },
  mobHanche: {
    title: 'Mobilité de hanche',
    lines: ['90/90 avec transitions 2 × 5/côté', 'Couch stretch 2 × 45 s/côté', 'Goblet profond 3 × 45 s', 'Cossack lent 2 × 5/côté', 'Frog stretch 2 × 45 s', 'Pancake ou pike assis, compression active 2 × 30 s', 'Mobilité de cheville 2 × 10/côté'],
  },
  marche: {
    title: 'Marche',
    lines: ['10-15 min après déjeuner et dîner', 'Appels et podcasts en marchant', 'Salle et campus à pied, détour long', 'Journée très assise : 20-30 min de vélo ou rameur facile en fin de séance'],
  },
  sommeil: { title: 'Sommeil', lines: ['Lever : 11h30 le 8 déc., -30 min tous les 2 jours, 8h30 dès le 20 déc.', 'Pas de grasse matinée de rattrapage. Mauvaise nuit : sieste de 20 min en début d\'après-midi.', 'Lumière tamisée et écrans en mode nuit l\'heure avant le coucher.', 'Finir l\'entraînement au moins 2 h avant le coucher.'] },
  cardio: { title: 'Zone 2', lines: ['Respiration nasale possible, phrases complètes.', 'Marche-course 2 min / 1 min, ou vélo.'] },
  mealprep: { title: 'Meal prep', lines: ['Plaque patates-légumes-poulet', 'Marmite de soupe de lentilles', 'Riz et lentilles nature', 'Légumes de salade lavés et coupés', 'Poisson et bœuf se font frais'] },
};
