"use strict";
/* ═══ 🫀 PAGE BILAN — DA « Graphite Énergie » (livraison Claude Design, intégrée le 02/11/2026) ═══
   Référence : design_delivery/MASSUP_livraison/livraison_bilan/ (bilan.html = HTML attendu, HANDOFF.md = règles).
   Une page SANS cartes : en-tête (global, index.html) · alertes · situation (prénom, saison, poids, kcal 7 j) ·
   objectifs de la semaine · nutrition (7 j | aujourd'hui) · pas | sommeil · poids & corps · notes · Melati (repliée).
   Écrans plein écran ouverts d'ici : espace Poids (nouveau), Nutrition (intake.js), Pas (steps.js), Sommeil (sleep.js).
   Feuilles du bas : pesée, mensurations, nuit. Données : celles de l'app (DB, STEPS, SLEEP, INTAKE, PV) — rien de nouveau
   n'est stocké ici, sauf l'état d'affichage (onglet, point lu, repli) qui ne quitte pas la mémoire. */
var BILAN=(function(){
  var NB=' ';
  var $=function(id){ return document.getElementById(id); };
  // Saisons (décisions Adrien 12/10, 19/10, 02/11) : prise de masse jusqu'au 3 janvier, objectif 76 kg (pas encore atteint) ;
  // sèche du 4 janvier au 1er juin : ~68 kg et surtout ~12 % de masse grasse (le % prime sur le kilo)
  var SAISONS=[
    {id:'masse',lbl:'Prise de masse',start:'2026-03-01',end:'2027-01-03',cible:76},
    {id:'seche',lbl:'Sèche',start:'2027-01-04',end:'2027-06-01',cible:68,gras:12}
  ];
  // ── Nouveautés (03/11, demande d'Adrien : « les jours où il y a des nouveautés, un pop-up à l'arrivée dans l'app ») ──
  // À CHAQUE mise en ligne d'une nouveauté visible : ajouter une entrée EN TÊTE (id = date AAAA-MM-JJ), 3 à 6 lignes courtes.
  // Elle s'affiche une fois par appareil (localStorage massup_news = id déjà vu), sur le Bilan, avant la saisie de la nuit.
  var NEWS=[
    {id:'2026-12-24',t:'Ta journée finit à 5 h',items:[
      ['🌙','Objectifs : avant 5 h du matin, tout ce que tu notes compte pour la veille, skincare du matin comprise.'],
      ['📅','Nuit de dimanche à lundi : jusqu’à 5 h, tu remplis encore la semaine qui se termine.'],
      ['⏰','Séance « manque de temps » : une chute de reps ne fait plus proposer de baisser la charge.']
    ]},
    {id:'2026-12-21b',t:'Corrections du 21/12',items:[
      ['🥛','Lait Alpro actif dès cette semaine (Shaker aussi) : il compte dans « Compléments », plein à 3 par semaine.'],
      ['🔁','LiveUp : un exo terminé à une série près (3/4) se reprend — rond ↻ dans la liste, ou « Reprendre l’exo » dans son menu.'],
      ['🌈','Volume de la semaine : ta séance en cours repasse en holo.'],
      ['🏆','Nouveau record : ton ancien record s’affiche juste en dessous (« avant », avec sa date).'],
      ['📅','La séance « PUSH sur mesure » ne revient plus après avoir été faite : la carte du jour suit bien l’alternance PUSH / PULL.']]},
    {id:'2026-12-20f',t:'Skincare : combien en mettre',items:[
      ['🧴','Chaque étape dit maintenant la quantité : une noisette, le bout de l’index, un petit pois, deux traits de doigts. Le petit pois de Différine suffira aussi pour tout le visage.'],
      ['🧘','Étirements : « Debout » par défaut (rien par terre à la salle), « Avec tapis » si tu es chez toi.']]},
    {id:'2026-12-20e',t:'Étirements refaits, objectifs par muscle',items:[
      ['🧘','Étirements au nouveau design, ajustés à ta journée : séance + course, courbature d’abord, zone douloureuse jamais étirée, soin doux des poignets et coudes. 5 à 7 min, sans points.'],
      ['💪','Hypertrophie sans virgule (arrondie vers le bas). Objectifs : pecs, dos, biceps, épaules bleu à 16, or à 20 ; triceps et jambes bleu à 12, or à 16.'],
      ['🎯','Incliné haltères, développé militaire, tirages et rowings : dernière série à finir DUR (1-2 reps en réserve), plus à l’échec.'],
      ['🏃','Marche + course : séances prêtes de 10 à 30 min — course facile, fractionné ou marche inclinée (proposée d’office si mollet ou tibia ont tiré).']]},
    {id:'2026-12-20d',t:'Tes réglages du 20/12 (soir)',items:[
      ['🎯','Chest press 55 × 10-12 · pec deck 49 × 4×10 · abducteurs 40 × 15 · leg extension 35 × 3×15 · élévation 8 × 4×12 · incliné 20 × 10-12 · triceps barre 20 × 12. Records : chest press au-dessus de 55 et pec deck au-dessus de 54 retirés.'],
      ['📜','Le compteur de séries est remplacé par tes 2 dernières fois et tes 3 meilleures perfs (au LiveUp et dans la fiche de l’exo).'],
      ['💪','Hypertrophie plus précise : un muscle qui aide peu compte 0,25 série, une série facile 0,5, abducteurs et mollets 0,5 pour les jambes.'],
      ['🏃','Marche + course : un repère 10 · 15 · 20 min tiré du mode sèche remplit les blocs pour toi.'],
      ['🥛','Lait Alpro coché « reçu » dès demain matin.']]},
    {id:'2026-12-20c',t:'Ta séance du 20/12 a fait bouger l’app',items:[
      ['🔄','Pré-fatigue : un exo fait après d’autres séries du même muscle (incliné après chest press et pec deck) est jugé avec 1 à 3 reps de tolérance. Jamais pour la simple place dans la séance.'],
      ['📉','Plus de « baisse d’un cran » à cause de séries faites plus lourd que ta référence (ton 22 kg faute d’haltères de 20).'],
      ['🟢','Objectifs : le vert ne s’allume qu’au maximum (7/7, dents 14/14, plats maison 12/12). La note, elle, reste pleine dès 5/7 et 10.'],
      ['🧖','La nouvelle note compte dès cette semaine. Skincare : jugée sur les jours depuis tes produits (4 soirs, 3 matins).'],
      ['💢','Douleur : Non · Courbature · Oui. Une courbature n’est pas une blessure, et ce que tu as dit pendant la course est repris.'],
      ['🏃','Une course compte dès 10 min. Le cardio fait pendant une séance a son propre bloc dans la fiche du jour.']]},
    {id:'2026-12-20b',t:'Nouvelle note de semaine (dès le 21 décembre)',items:[
      ['🧖','Nouveau bloc Soin : brossage (1 par jour minimum et 10 dans la semaine) et skincare (5 matins, 5 soirs).'],
      ['💊','Plats maison (objectif 10) et compléments (huile, zinc, collagène : 5 jours sur 7 chacun) comptent dans la Nutrition.'],
      ['🌙','Sommeil : 5 nuits de 7 h suffisent pour le point plein. Les pas ne sont plus notés, et le malus sous 1 000 pas est supprimé.']]},
    {id:'2026-12-20a',t:'Objectifs : jour par jour (20 décembre)',items:[
      ['📅','Touche le nom d’un objectif (dents, plats maison, zinc, huile, kiwi, skincare, taie, courir…) : tu vois combien de fois tu l’as noté chaque jour de la semaine, et tu peux corriger un jour oublié avec − / +.']]},
    {id:'2026-12-19c',t:'Notes recalculées, conseils corrigés, maison (19 décembre)',items:[
      ['📏','Tes séances depuis le 28/10 sont re-notées avec le nouveau barème (en moyenne −1 à −2). Les notes de semaine gravées ne bougent que par la Qualité : 0 ou −0,5.'],
      ['📉','Fin de séance : 2 échecs avant la dernière série (ou 2 séries sous la fourchette) deux séances de suite → l’app propose un cran en dessous. Plus de hausse si une série avant la dernière était à l’échec.'],
      ['🏠','Les jours sans salle, la carte du jour propose la routine maison (facultative). Dès le 21/12, une routine maison = une demi-séance d’assiduité, au plus une séance compensée par semaine.'],
      ['💪','Chest press : siège pour des poignées à mi-poitrine, poignet droit (conseils de l’exo).']
    ]},
    {id:'2026-12-19b',t:'Note plus juste, routines maison (19 décembre)',items:[
      ['📏','Dès lundi 21/12 : un échec en série 2 ou une dernière série sous la fourchette coûtent des points, et 2 échecs avant la fin d’un exo le plafonnent à 3,5/5. 18/20 et plus seulement si aucun exo ne descend sous 4/5. Les notes déjà données ne changent pas.'],
      ['🎯','Fin de séance : « Même charge, plus de reps » donne l’objectif de chaque exo. Si tu dépasses le haut de la fourchette en fin d’exo, toutes les séries visent le haut.'],
      ['🏠','Routine maison : 3 exos, 2 séries, ~10 min, cochés selon le jour (mercredi épaules + abdos, vendredi épaules + bras, dimanche épaules + gainage). Un haltère à la fois.'],
      ['⚖️','Tirage vertical 52 kg et incliné 20 kg, en 12-15 reps. Marteau croisé 8 kg. Adducteurs 35 kg (crans de 5).']
    ]},
    {id:'2026-12-19',t:'Repas en plus, cardio hors note (19 décembre)',items:[
      ['🍽️','Nutrition › « Ajouter un repas pas noté » : un repas oublié dans Yazio s’ajoute à ce que Yazio envoie, au lieu de le remplacer. « Toute la journée » reste possible.'],
      ['🏃','Cardio : plus jamais de note /5 au bilan, même 5 minutes en fin de séance. Il affiche « hors note ».'],
      ['📅','Fiche du jour au centre de l’écran ; les onglets ne bougent pas quand tu passes de l’un à l’autre.'],
      ['💪','Face pull : les séances à 22 kg sortent des records (elles restent dans l’historique). Curl incliné : banc à 45°. Tirage vertical : triangle ou barre, au choix.']
    ]},
    {id:'2026-12-17j',t:'Ce que tu as noté aujourd’hui (17 décembre)',items:[
      ['🔵','Objectifs : un chiffre en bleu = noté 1 fois aujourd’hui, en violet = 2 fois ou plus. Remis à zéro à 5 h du matin.'],
      ['💪','Charges : pec deck 49 kg en 12 à 15 reps, rowing appui 45, rowing unilatéral 28, shrugs 24.']
    ]},
    {id:'2026-12-17i',t:'Fiche du jour et corde (17 décembre)',items:[
      ['📅','Touche un jour du calendrier : un onglet « Bilan » (séances, note, nutrition, sommeil, pas), puis un onglet par activité.'],
      ['💪','Triceps corde : les séances au-dessus de 18 kg et celle d’aujourd’hui ne comptent plus. Tu repars à 16 kg.'],
      ['🔁','PUSH : la barre triceps devient l’exo principal (18 kg), la corde passe en bonus. Face pull : 18 kg, 15 à 20 reps.'],
      ['⏰','24 et 31 décembre : la salle ferme à 14 h. Notif à 10 h, commence avant midi.']
    ]},
    {id:'2026-12-17g',t:'Historique et marche + course (17 décembre)',items:[
      ['🏆','Progrès › Évolution des poids : tes 3 meilleures perfs, puis toutes tes séances avec les reps et le ressenti de chaque série.'],
      ['✏️','Les charges de la courbe sont rangées en bas, dans « Corriger la courbe ».'],
      ['🏃','Cardio : nouveau mode « Marche + course », hors programme. Un bloc par ligne, puis les km et les calories du tapis.']
    ]},
    {id:'2026-12-17f',t:'Skincare automatique (17 décembre)',items:[
      ['🤖','Coche « Skincare soir » et les consignes du lendemain changent toutes seules : avec ou sans Différine, puis le Cutacnyl au bon moment.'],
      ['📅','Un soir raté compte comme un repos : tu reprends le lendemain, et l’étape dure juste un peu plus longtemps.'],
      ['🩹','Ta peau pèle ? Touche le bouton dans la fiche : 3 jours de pause, puis reprise en douceur. Le matin, plus de crème Hydra.']
    ]},
    {id:'2026-12-17e',t:'Tes produits sont dans l’app (17 décembre)',items:[
      ['🌙','Ce soir : gel SVR, Différine (un petit pois), puis Avène Cleanance Hydra. Demain soir : sans Différine.'],
      ['☀️','Le matin : gel SVR, Cleanance Hydra si ça tire, puis Avène SPF50+. Le Cutacnyl attend dans le placard, l’app te dira quand.'],
      ['🧴','Touche « Skincare matin » ou « Skincare soir » pour voir les étapes du jour.']
    ]},
    {id:'2026-12-17d',t:'Nouvelle routine skincare (17 décembre)',items:[
      ['🧴','Objectifs › Soin : touche « Je l’ai » quand tu as les 2 gels, la crème hydratante et la SPF50. Le Curaspot est retiré.'],
      ['🌙','Soir : adapalène un soir sur deux pendant 14 soirs, puis chaque soir. Le Mat+Pores est en pause.'],
      ['☀️','Matin : le Cutacnyl arrive après 28 soirs, un matin sur deux, puis chaque matin. L’app te dit quoi mettre.']
    ]},
    {id:'2026-12-17c',t:'Calories de la stabilisation (17 décembre)',items:[
      ['🎯','2 900 kcal jusqu’à dimanche, 2 800 la semaine du 21, 2 650 la semaine du 28. Lipides inchangés : 75, 70, puis 65 g.'],
      ['🍚','Glucides : 385 g, 380 g, puis 355 g. Protéines : toujours 160 g.']
    ]},
    {id:'2026-12-17b',t:'Ressentis des séries (17 décembre)',items:[
      ['🟣','À l’échec passe en violet : en fin d’exo, c’est ce qui est demandé.'],
      ['🔴','Le rouge reste pour un échec en série 1 ou 2 : trop tôt, la charge ne monte pas.']
    ]},
    {id:'2026-12-17a',t:'Stabilisation (17 décembre)',items:[
      ['🎯','Prise de masse terminée. Jusqu’au 3 janvier, tu te stabilises autour de 76 kg, en baissant les calories petit à petit. Lipides en moyenne sur la semaine : 75 g, puis 70, puis 65.'],
      ['🎬','Nouveau : « Ton cap de la semaine », une animation qui montre ce qui change. Elle s’ouvre à la fin du bilan du lundi. La première t’attend en haut du Bilan.'],
      ['📊','Note de la semaine : chaque jour est jugé sur son propre objectif de calories, à 200 près.'],
      ['😴','Saisie de la nuit : l’heure de lever proposée est l’heure actuelle moins 15 minutes.']
    ]},
    {id:'2026-12-16f',t:'Ongles (16 décembre)',items:[
      ['✋','Tout en bas du Bilan : « Tu t’es rongé les ongles ? ». Non : un seul toucher. Oui : le nombre de doigts et l’intensité.'],
      ['🔔','Rappel à 22 h, seulement si tu n’as pas encore répondu. Il se règle avec les autres rappels.'],
      ['📈','Touche « Ongles » pour voir ta progression par semaine et compléter un jour oublié. Hors de la note.']
    ]},
    {id:'2026-12-16e',t:'Élévation latérale (16 décembre)',items:[
      ['💪','Élévation latérale : 12 à 15 reps à 8 kg. L’app propose 10 kg quand tu tiens 4 × 15, sans échec sur les 2 premières séries.']
    ]},
    {id:'2026-12-16d',t:'Skincare matin et soir (16 décembre)',items:[
      ['🧴','Objectifs › Soin : « Skincare matin » et « Skincare soir ». Touche le nom pour voir quoi mettre et dans quel ordre.'],
      ['🌙','Curaspot et crème solaire : touche « Je l’ai » le jour où tu les achètes. Les consignes changent toutes seules au bout de 10 soirs.'],
      ['🛏️','Taie d’oreiller : 1 fois par semaine, le dimanche, avec les draps une semaine sur deux.']
    ]},
    {id:'2026-12-16c',t:'Premium peaufiné (16 décembre)',items:[
      ['✨','LiveUp : noms d’exos plus courts, ressenti en une seule barre, boutons − et + identiques partout. Facile = 4 reps ou plus en réserve, OK = 3, dur = 1 ou 2, à l’échec = 0.'],
      ['🏃','Cardio : le retour ramène à l’écran d’avant, la croix quitte sans rien enregistrer. « Autre machine » passe au nouveau design.'],
      ['✅','« Course enregistrée » s’affiche après les questions de fin, une fois la course vraiment sauvegardée.'],
      ['📅','Jour touché : tous les exos prévus s’affichent, même ceux non faits, et la séance se supprime en bas de la fiche.'],
      ['⚙️','Réglages : engrenage en haut à droite de Progrès. « Geler des jours » s’y trouve maintenant.'],
      ['⚖️','Page Poids réorganisée : la courbe, l’objectif, trois chiffres, et le reste replié.']
    ]},
    {id:'2026-12-16b',t:'Chest press en 3 séries (16 décembre)',items:[
      ['💪','Chest press : 3 séries au lieu de 4, toujours en 8-10 reps. Série 1 OK, série 2 dure, série 3 à l’échec.']
    ]},
    {id:'2026-12-16',t:'Design Premium et nouveaux objectifs (16 décembre)',items:[
      ['✨','Nouveau design « Premium », en mode sombre : Progression › Profil › Design. « Graphite », l’ancien, reste à un toucher.'],
      ['🍽️','Objectifs de la semaine rangés par groupes : Shaker (créatine, collagène, lait), Nourriture (plats maison, kiwi, huile), Soin, Courir.'],
      ['🧴','Nouveau groupe Soin : skincare (1 par jour) et brossage de dents (matin et soir). Hors de la note.'],
      ['⏱️','Repos plus longs en LiveUp : 2 min pour les bras, les épaules et l’isolation, 2 min 30 pour les rowings et le shoulder press.']
    ]},
    {id:'2026-12-13d',t:'PUSH : premier développé en alternance (13 décembre)',items:[
      ['💪','PUSH : l’app met en tête, une fois l’incliné, la fois suivante le chest press (selon celui que tu as fait en premier au dernier PUSH). C’est une suggestion : l’ordre reste libre selon les machines libres.']
    ]},
    {id:'2026-12-13c',t:'Routine et progression (13 décembre, soir)',items:[
      ['📌','Routine lundi · mardi · jeudi · samedi dès le 14/12 : ces jours sont entourés dans le calendrier et la notification de midi et de 18 h te relance ces jours-là. Un jour se retire ou s’ajoute dans sa fiche.'],
      ['🏃','Course mardi et samedi, après la muscu. Les séances du programme font toutes 25 min (3 min de marche, la course, de la marche inclinée pour finir). Ces jours-là, LiveUp te conseille hip thrust, abducteurs ou adducteurs plutôt que mollets ou presse.'],
      ['🎯','Fin de séance : pour chaque exo, l’objectif chiffré de la prochaine fois (ex. 24 kg × 9·9·8·8) ; il réapparaît sur l’intro de l’exo et sur chaque série. Après 4 séances au même total, l’app te propose de changer de levier.']
    ]},
    {id:'2026-12-13b',t:'Programme course et sèche (13 décembre, suite)',items:[
      ['🏃','Course tapis : un programme de 16 séances (2 par semaine). Lance un cardio › Course tapis › « Faire cette séance » : les blocs avec l’heure du tapis, et tu notes chaque bloc de course (facile, correct, dur, pas tenu). La séance suivante s’adapte toute seule.'],
      ['👟','Pas : restent sur 1 point dans la note, pour de bon (anecdotique).'],
      ['🔥','Sèche : 2 300 kcal pour démarrer, objectif 4 séances (celui de ton Profil).'],
      ['📸','Du 31/12 au 10/01, le Bilan te rappelle la pesée InBody à jeun, les mensurations et les photos de départ.']
    ]},
    {id:'2026-12-13',t:'Fin de prise et sèche (13 décembre)',items:[
      ['📌','Calendrier : tes séances prévues jusqu’au 3 janvier sont entourées en pointillé. Touche un jour pour en ajouter ou en retirer une (📌 Prévoir / Retirer).'],
      ['🌙','Sommeil : ‹ › ou balaie le graphique pour remonter dans le temps (7 ou 30 nuits). Les Pas glissent maintenant aussi, comme le Sommeil.'],
      ['🏃','Course : compte dans la note (sur 1 point) dès cette semaine.'],
      ['🛡️','Zinc : compte dès lundi 14/12. Kiwi et D3 : objectif atteint dès 5/7 (toujours affichés sur 7).'],
      ['🥤','Shaker : compte à partir du lundi 4 janvier, avec la sèche (le collagène, lui, se suit dès le 14/12).']
    ]},
    {id:'2026-11-29c',t:'Mode duo dans le LiveUp (29 novembre)',items:[
      ['🔗','Menu ☰ → touche le nom d’un exo → « En duo avec » → choisis le 2e. L’app alterne une série chacun : 30 s pour changer de poste après le 1er, ton repos normal après le 2e.'],
      ['✅','Chaque exo garde ses séries, son poids et sa note. Quand l’un a fini, l’autre continue seul. « Défaire le duo » au même endroit.']
    ]},
    {id:'2026-11-29b',t:'LiveUp et créatine (29 novembre, suite)',items:[
      ['🧤','Au lancement d’un LiveUp : « Enfile tes gants », 3-4 rappels, et 1-2 exos utiles à ajouter en fin de séance (pecs et épaules en PULL, biceps et face pull en PUSH).'],
      ['☰','Nouveau menu burger : en cours, à suivre (⠿ pour réordonner, ▶ pour y aller), faits, passés. Les autres actions sont dans « ⋯ ».'],
      ['🔋','Feuille Créatine : batterie, courbe du dimanche soir, jours plus simples avec l’heure de tes prises. Une prise avant 5 h compte pour la veille.'],
      ['🔵','Élévation latérale : bras par bras, en appui (consigne en bleu au début de l’exo). Rowing appui pectoral passé en bonus.']
    ]},
    {id:'2026-11-29',t:'Créatine en prises de 5 g (29 novembre)',items:[
      ['💊','Créatine /7 = tes PRISES de 5 g de la semaine : + = 1 prise (l’heure est gardée), 10 g un jour = 2 prises. Touche le chiffre pour retirer la dernière.'],
      ['🔋','Touche la jauge : explication du calcul, et jour par jour tes prises avec − / +. Avant le 23/11, on reprend le nombre que tu as validé dans chaque bilan de semaine.'],
      ['☀️','Vitamine D3 : se coche dès maintenant, compte à partir de lundi. La ligne « huile oméga 3 » est retirée (c’était ta D3).'],
      ['📜','La page ne remonte plus en haut et ne « tremble » plus quand tu touches un bouton (LiveUp, feuilles, bilans).']
    ]},
    {id:'2026-11-27b',t:'Créatine et Shaker revus (27 novembre)',items:[
      ['🔋','La barre de créatine montre ta semaine : le gain en couleurs holo, la perte en rouge. Le chiffre à côté du % = points gagnés ou perdus depuis lundi.'],
      ['💊','Cette semaine : 2 × 5 g de créatine (lundi, mardi). Le Shaker est à 0.'],
      ['🥤','Shaker désactivé (et hors note) tant que le lait Alpro et le collagène ne sont pas là : touche « Reçu » dans le dépliant le jour où tu les as. Le kiwi se coche déjà.'],
      ['➖','Un tap de trop ? Touche le chiffre (ex. « 3/7 ») pour retirer 1.'],
      ['📊','Dès la semaine du 30/11, la note se fige après la validation de ton bilan du lundi : ce que tu corriges dans le bilan compte.'],
      ['☀️','Vitamine D3 et zinc : suivis d’office dès lundi 30/11.']
    ]},
    {id:'2026-11-27',t:'Zinc (27 novembre)',items:[
      ['🛡️','Zinc : suivi dès lundi 30/11, 1 par jour, dans les objectifs de la semaine (hors note).']
    ]},
    {id:'2026-11-26',t:'Réservoir de créatine (26 novembre)',items:[
      ['🔋','Nouvelle barre en tête des objectifs : ta réserve de créatine en %. Touche-la pour le détail en grammes, le graphique et corriger un jour passé. Juste dessous, 💊 Créatine /7 : + = 5 g aujourd’hui, +5 = 10 g, ↺ = 0.'],
      ['🥤','« Shaker » : objectif 5 par semaine. Un + remplit lait Alpro, kiwi, collagène et 5 g de créatine. Touche « Shaker › » pour voir les 4 et en ajouter un seul (un kiwi sans shaker, par exemple).'],
      ['🎯','Les objectifs de la semaine sont pliés à l’ouverture de l’app : touche la ligne pour les ouvrir.'],
      ['📊','Dès lundi 30/11, la note compte la créatine sur 2 (Plein : ≥ 95 % dimanche soir ; Remplissage : +25 points) et le shaker sur 1.'],
      ['🛡️','Zinc : une ligne « Démarrer » pour le jour où tu commences (1 par jour, hors note). Le collagène passe dans le Shaker.']
    ]},
    {id:'2026-11-23',t:'Bilan du lundi matin (23 novembre)',items:[
      ['📊','Le bilan de la semaine arrive le lundi matin, plus le dimanche soir : note ta nuit, fais ↻, et il s’ouvre. Ton dimanche compte enfin en entier (calories, protéines, pas).'],
      ['😴','Les 7 nuits de la semaine vont du lundi soir au dimanche soir. La nuit de dimanche à lundi compte donc dans la semaine qui se termine.'],
      ['☀️','Vitamine D3 et collagène attendent ton colis : touche « Reçu » le jour où tu l’as, le suivi démarre ce jour-là.'],
      ['🔁','Ta semaine du 16 novembre est recalculée avec ces règles (dimanche complet, nuit du dimanche) dès ton prochain ↻.'],
      ['🍽️','Nutrition : fibres, sucres, graisses saturées et sodium ne s’affichent plus. Yazio ne les connaît pas pour beaucoup d’aliments, le chiffre trompait. On garde calories, glucides, protéines et lipides.']
    ]},
    {id:'2026-11-19',t:'Progression et PULL (19 novembre)',items:[
      ['🟢','Traction et dips assistées : moins d’assistance s’affiche enfin en vert dans « Toutes les progressions ».'],
      ['💪','Indice de force : la semaine en cours n’est plus comptée (une semaine pas finie le faisait baisser) ; elle entre le lundi suivant.'],
      ['🔁','PULL : le Rowing machine (appui pectoral) passe en principal, le Rowing unilatéral en bonus.'],
      ['🏋️','PUSH : nouveau « Développé Incliné Smith » dans les bonus, à alterner avec les haltères. Charge = disques par côté, sans la barre (départ 15).'],
      ['🏆','Triceps corde : les perfs à 24 kg d’août sortent des records (bouton « Remettre » sur la fiche si besoin).']
    ]},
    {id:'2026-11-16b',t:'Douleur de fin de séance, en mieux (16 novembre)',items:[
      ['🔎','« Où ? » : tape la zone (biceps, coude, genou…) et choisis parmi 50 zones précises, par ex. « Biceps — bas (près du coude) ». Rien ne colle ? Tu l’ajoutes telle quelle.'],
      ['🏋️','« Sur quels exos ? » : coche TOUS les exos où tu as eu mal, même finis, avec une intensité 1 à 5 pour chacun.'],
      ['✂️','Un exo écourté à cause de la douleur : coche « Écourté à cause de ça », il est jugé sur ses séries faites.']
    ]},
    {id:'2026-11-16',t:'Nouveau bilan de la semaine (16 novembre)',items:[
      ['🍽️','Nouvelle page Nutrition : calories jour par jour, macros, fibres, sucres, saturées, sel, et des solutions qui changent selon ce qui cloche.'],
      ['😴','Nouvelle page Pas & sommeil : tes 7 jours, ton coucher moyen, et ce qu’il manque en minutes de marche.'],
      ['📊','Muscles : les phrases suivent enfin les couleurs des barres (12-15 entretient, 16-19 construit, 20+ gold).'],
      ['🎯','Verdict sans bulles : le détail de ta note, puis tes 3 leviers, classés par points à récupérer.']
    ]},
    {id:'2026-11-11',t:'Notes de séance corrigées (11 novembre)',items:[
      ['🛠️','Séance du 9/11 : 18/20, pas 20. L’exemption « abdo passé » était comptée deux fois au redémarrage de l’app. C’est réparé pour de bon.'],
      ['📝','Séance du 3/11 : 18/20 (et pas 19). La note de la semaine du 2/11 reste à 14,5.']
    ]},
    {id:'2026-11-10',t:'Compteur de séries réparé (10 novembre)',items:[
      ['🎯','Face pull, mollets, abducteurs, adducteurs, crunch lesté (fourchette 12-15) : tes séries à 15 comptent enfin au palier × 15. Avant, elles étaient rangées en × 14. Paliers : 12 · 15 · 17.'],
      ['↺','Créatine, plats maison : à 7/7 (ou 14/14), le + devient ↺ pour revenir à 0 si tu as coché par erreur.'],
      ['📅','Séances d’avril à juin remises (dictées le 10/11) et vacances du 1er au 16 mai gelées. Mardi 10/11 gelé (épaule).']
    ]},
    {id:'2026-11-09b',t:'Fin de prise : on lève le pied (9 novembre)',items:[
      ['\uD83D\uDCC5','La course comptée, le malus des jours sous 1\u00a0000 pas et l\u2019abdo obligatoire démarrent le lundi 4 janvier, avec la sèche (au lieu du 7 décembre).'],
      ['\uD83D\uDC5F','D\u2019ici là, les pas comptent sur 1 point au lieu de 2. La note est ensuite ramenée sur 20.'],
      ['\uD83D\uDD12','Notes : plus de « Cette semaine » en premier. La semaine écoulée reste cachée tant que tu n\u2019as pas ouvert son bilan.'],
      ['\u2696\uFE0F','Renpho : ta pesée du 6/11 n\u2019est plus bloquée. Elle revient au prochain \u21BB.']
    ]},
    {id:'2026-11-09',t:'Tes retours du 9 novembre',items:[
      ['\u2696\uFE0F','Renpho : une 2e pesée dans la journée met la pesée du jour à jour. Si tu supprimes une pesée, une nouvelle pesée ce jour-là revient quand même.'],
      ['\uD83D\uDCCA','Le bilan de la semaine attend que tu aies fait \u21BB après dimanche 20 h. Avant, il affiche « \u21BB d\u2019abord ».'],
      ['\uD83C\uDF7D\uFE0F','La moyenne des 15 jours ne compte que des journées complètes : ni aujourd\u2019hui, ni un jour synchronisé avant sa fin.'],
      ['\uD83C\uDFCB\uFE0F','3 séances sur 4 : la barre redevient grise et l\u2019assiduité vaut 3,5/5. Avec une qualité parfaite, ça fait 8,5/10 en Salle.']
    ]},
    {id:'2026-11-06b',t:'Courbe de poids refaite (6 novembre)',items:[
      ['\u2696\uFE0F','Tes 32 pesées Renpho depuis mars sont dans l\u2019historique.'],
      ['\uD83D\uDCC8','La courbe s\u2019ouvre sur 3 semaines, avec une échelle serrée sur tes valeurs. La ligne passe par tes pesées.'],
      ['\u2796','Tendance = moyenne de tes 5 dernières pesées, en pointillés.'],
      ['\u2B05\uFE0F','3 mois, 6 mois et Saison démarrent maintenant tout à gauche.'],
      ['\uD83C\uDF19','Sommeil : une nuit longue (plus de 9 h) est bleue, plus rouge.'],
      ['\uD83C\uDF5A','Nouvel objectif : 3\u00a0000 kcal (dont 410 g de glucides). À 2\u00a0800, ton poids ne bougeait plus depuis mi-octobre.']
    ]},
    {id:'2026-11-06',t:'Compteur de séries à ta main (6 novembre)',items:[
      ['🎯','Sur l’intro de chaque exo : ton poids du jour + les reps visées (8, 10, 12…). La barre « Séries à X kg × N » suit ton choix, à l’intro et pendant le repos.'],
      ['🔁','Reps par défaut = tes 5 dernières séances à ce poids, jamais sous le bas de la fourchette du programme.'],
      ['½','Une série à 1 ou 2 reps de la cible compte pour ½ (cible 12 : 11 et 10 = ½, 9 = 0). Ta note /20 ne change pas.'],
      ['🥤','« Shaker » devient « Créatine » : avec ou sans shaker, c’est la créatine qui compte.']
    ]},
    {id:'2026-11-05',t:'Couleurs des pas (5 novembre)',items:[
      ['\uD83D\uDC5F','Nouveaux paliers : vert dès 7\u00a0000 pas, gris dès 5\u00a0000, rouge en dessous, rouge sang sous 2\u00a0000. 10\u00a0000 reste gold.'],
      ['\u2705','La stat « Jours à … pas » compte maintenant les jours à 7\u00a0000. Le malus de la note (sous 1\u00a0000 pas) ne change pas.']
    ]},
    {id:'2026-11-04c',t:'Petites finitions (4 novembre)',items:[
      ['\u2696\uFE0F','Tes pesées Renpho (via Santé) arrivent toutes seules dans ton historique, sans jamais écraser ce que tu notes à la main.'],
      ['\uD83E\uDE79','Deux séances le même jour : la douleur de la première n\u2019est plus effacée par la seconde.'],
      ['\uD83D\uDCC5','Calendrier plus lisible : les jours du mois d\u2019avant et les étiquettes S-1\u2026S-5 ne sont plus délavés.']
    ]},
    {id:'2026-11-04b',t:'La Sèche est prête (4 novembre)',items:[
      ['\uD83D\uDDD3\uFE0F','Ta saison Sèche est construite : elle démarre toute seule le lundi 4 janvier. D\u2019ici là, rien ne change.'],
      ['\uD83D\uDC41','Pour la voir avant : Réglages \u203A Saison Sèche \u203A « Voir l\u2019aperçu ». Rien n\u2019est enregistré, tu coupes quand tu veux.'],
      ['\uD83C\uDF7D\uFE0F','Au programme : 2\u00a0450\u00a0kcal et 160\u00a0g de protéines, 3 séances + 1 course, un objectif abdos, et une note qui récompense le maintien de tes charges.']
    ]},
    {id:'2026-11-04',t:'Corrections du 4 novembre',items:[
      ['\u23F0','Tes séances « manque de temps » déjà faites sont re-notées (celle du 3/11 passe de 14 à 18).'],
      ['\u2696\uFE0F','Charge conseillée en fin de séance : le vrai cran de la machine (fini les 99\u00a0kg impossibles), et le − / + avance d\u2019un cran.'],
      ['\uD83C\uDF7D\uFE0F','Calendrier : la fiche d\u2019un jour ne montre plus que les kcal et G · P · L (le détail reste dans Nutrition).'],
      ['\uD83E\uDE79','Anciennes séances : un arrêt douleur sans zone s\u2019affiche « zone non notée » (plus « poignet » par défaut).']
    ]},
    {id:'2026-11-03c',t:'Petites corrections (3 novembre, soir)',items:[
      ['\u23F0','« Manque de temps » en fin de séance : un exo passé ne compte plus dans la note, un exo écourté est jugé sur ses séries faites.'],
      ['\uD83D\uDD25','Abdo passé : non noté (plus de 0) jusqu\u2019au 7 décembre, où il devient obligatoire.'],
      ['\uD83D\uDCCA','Barre « séries à la charge » par palier de reps : 24\u00a0kg \u00d7\u00a08, puis \u00d7 10, puis \u00d7 12 — monter de 2 reps relance la barre.'],
      ['\uD83C\uDF7D\uFE0F','Fiche d\u2019un jour : nutrition 3\u00d7 plus compacte, flèche du détail corrigée. Page Sommeil : plus de défilement de côté.']
    ]},
    {id:'2026-11-03b',t:'Bilans plus clairs (3 novembre)',items:[
      ['\uD83D\uDCCB','Bilan de séance : une seule ligne par exo, la décision et ta prochaine charge.'],
      ['\uD83C\uDFAF','Bilan de la semaine : une consigne, la plus importante.'],
      ['\u2696\uFE0F','Notation des exos plus juste : ton plan bien fait (OK · dur · dur · échec) reste noté haut, les séries sous la fourchette coûtent un peu plus.'],
      ['\uD83D\uDD01','Tes séances et ta semaine du 26 octobre sont recalculées avec ce barème.']
    ]},
    {id:'2026-11-03',t:'Nouveautés du 3 novembre',items:[
      ['\uD83C\uDFC6','Nouvelle notation /20 depuis la semaine du 26 octobre : Salle /10, Nutrition /6 (tes vraies données Yazio), Activité.'],
      ['\uD83C\uDFC3','La course et le malus des jours sous 1 000 pas comptent à partir de la semaine du 7 décembre.'],
      ['\uD83D\uDD12','Ta note est gravée le lundi matin, après ton \u21bb (Yazio + pas) : ensuite elle ne bouge plus.'],
      ['\uD83D\uDD0D','Notes : touche une semaine pour voir pourquoi tu as cette note.'],
      ['\uD83D\uDCAA','Indice de force dans Progression, sous l\u2019évolution des poids.'],
      ['\uD83C\uDF19','Sommeil : au lit avant minuit, réveil entre 7\u00a0h et 9\u00a0h.']
    ]}
  ];
  var S={obj:false,shk:false,tab:'today',notes:false,sel:null,psel:null,per:'3w',pall:false,conf:null,mconf:null,mOpen:false,allw:false,mel:false,pop:null,screen:null,sheet:null};

  /* ── Format français ── */
  function fr(v,d){ return Number(v).toFixed(d).replace('.',','); }
  function nf(v){ return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,NB); }
  function sgn(v,d){ return (v>0?'+':v<0?'−':'±')+fr(Math.abs(v),d); }
  function hm(m){ return Math.floor(m/60)+NB+'h'+NB+String(m%60).padStart(2,'0'); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function u(t){ return '<span class="bl-unit">'+t+'</span>'; }
  function ymd(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function addD(s,n){ var d=new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return ymd(d); }
  function days(a,b){ return Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/86400000); }
  function dlab(s){ return new Date(s+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}); }
  function dshort(s){ return new Date(s+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}); }
  function mshort(s){ return new Date(s+'T12:00:00').toLocaleDateString('fr-FR',{month:'short'}); }
  function today(){ return todayStr(); }
  function noteN(v){ return v<8?1:v<12?2:v<14?3:v<18?4:5; }
  var NOTE_PAL=['','rouge sang','rouge','gris','bleu','gold'];

  function saison(d){ d=d||today(); var id=(typeof SAISON!=='undefined')?SAISON.idAt(d):(d>=SAISONS[1].start?'seche':'masse'); return id==='seche'?SAISONS[1]:SAISONS[0]; }
  function seche(){ return saison().id==='seche'; }
  // Stabilisation (17/12 → 03/01, saison.js) : même saison « masse », mais le nom affiché et le sens du poids changent
  function stab(){ return typeof SAISON!=='undefined'&&SAISON.stab(today()); }
  function saisonLbl(){ return stab()?SAISON.STAB.lbl:saison().lbl; }
  function zoneTxt(){ var z=SAISON.STAB.poids; return fr(z[0],1)+' à '+fr(z[1],1)+' kg'; }
  // Couleurs du poids selon la saison (04/11) : en masse, monter = vert ; en Sèche, baisser = vert, et le rythme
  // est vert dans la zone −0,35 à −0,55 kg/sem (gris un peu lent, rouge hors zone : plateau ou trop rapide)
  // Stabilisation : un écart de 0,5 kg ou moins = stable = vert ; au-delà, gris (une pesée bouge d'un jour à l'autre)
  function dCls(d){ if(d==null) return ''; if(stab()) return Math.abs(d)<=0.5?'bl-pos':'bl-mut'; return seche()?(d<=0?'bl-pos':'bl-neg'):(d>=0?'bl-pos':'bl-neg'); }
  function rCls(r){ if(r==null) return ''; if(stab()) return Math.abs(r)<=0.25?'bl-pos':'bl-mut'; if(!seche()) return r>=0?'bl-pos':'bl-neg'; var z=SAISON.CFG.seche.rate; return r>=z[0]&&r<=z[1]?'bl-pos':(r>z[1]&&r<=-0.15)?'bl-mut':'bl-neg'; }
  function weights(){ return (DB.bodyWeight||[]).filter(function(b){ return b&&b.date&&parseFloat(b.weight_kg)>0; }); }

  /* ══════════ DA « Courant » (Premium) : rendu calqué sur la maquette refonte_2026-12/v6.html (V.bilan) ══════════
     Classes cb-, style dans courant-bilan.css. Appelé seulement si <html> porte da-courant ; la version actuelle ne bouge pas.
     Les classes bl-hero-txt et bl-chart__line restent posées : courant.js (dacEnter) s'en sert pour l'arrivée sur la page. */
  function dac(){ return document.documentElement.classList.contains('da-courant'); }
  var CBI={
    chev:'<path d="m9 18 6-6-6-6"/>',back:'<path d="m15 18-6-6 6-6"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',trash:'<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5"/>',flag:'<path d="M6 21V4M6 5h11l-2.5 4L17 13H6"/>',check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    pencil:'<path d="M4 20h4L19 9l-4-4L4 16Z"/>',chart:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    food:'<path d="M5 3v6a2.5 2.5 0 0 0 5 0V3M7.5 3v18"/><path d="M18 21V3c-2.2 1.2-3.5 3.8-3.5 7 0 2.4 1.2 3.8 3.5 4"/>',
    steps:'<path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4M4 13h4"/>',
    moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',scale:'<rect x="3" y="4" width="18" height="16" rx="5"/><path d="M8.5 11a3.5 3.5 0 0 1 7 0"/><path d="m12 11 1.6-2"/>',
    ruler:'<rect x="2.5" y="8" width="19" height="8" rx="2"/><path d="M7 8v3M11 8v4M15 8v3M19 8v3"/>',award:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/>',
    flower:'<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5C10 6 10 3 12 2c2 1 2 4 0 7.5M14.5 12c3.5-2 6.5-2 7.5 0-1 2-4 2-7.5 0M12 14.5c2 3.5 2 6.5 0 7.5-2-1-2-4 0-7.5M9.5 12C6 14 3 14 2 12c1-2 4-2 7.5 0"/>',
    bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 21h4M4 4l16 16"/>',eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    run:'<circle cx="14.5" cy="4.5" r="1.8"/><path d="m8 21 3-6 3 2v5"/><path d="M6 11.5 9 8l4 1 2 3 3 1"/><path d="m11 15-1.5-5"/>',
    heart:'<path d="M12 20.5 4.6 13.3A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 7.4 6.7Z"/><path d="M3.5 12h4l1.5-2.5 2.5 5 1.5-2.5h7.5"/>',camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/>',
    pot:'<path d="M3 10h18"/><path d="M5 10v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7"/><path d="M8.5 6.5c0-1 1-1.5 1-3M12 6.5c0-1 1-1.5 1-3M15.5 6.5c0-1 1-1.5 1-3"/>',
    hand:'<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    pill:'<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',ref:'<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>'
  };
  function ci(k,c){ return '<svg class="cb-i'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+CBI[k]+'</svg>'; }
  function chip(k,c){ return '<span class="cb-chip" style="--c:'+c+'">'+ci(k)+'</span>'; }
  function cbHead(k,c,t,act,side){ // en-tête de section : toute la ligne ouvre la page de détail
    return '<button type="button" class="cb-ch" onclick="'+act+'">'+chip(k,c)+'<h2>'+t+'</h2>'+(side||'')+ci('chev','s')+'</button>';
  }
  function edge(t,w){ return typeof DACD!=='undefined'?' style="'+DACD.edge(t,w)+'"':''; } // bord gauche optique (steps.js, DACD.edge)
  function cbTrk(pct,g,cls){ return '<div class="cb-trk'+(cls?' '+cls:'')+'"><i style="width:'+Math.max(0,Math.min(100,pct)).toFixed(0)+'%;background:'+g+'"></i></div>'; }
  // Liste du haut : une alerte qui ouvre un écran = flèche ; une alerte qui fait quelque chose = petit bouton à droite
  var CBA={'🔕':['bell','#A3AAB8'],'👁':['eye','#A3AAB8'],'🏃':['run','#D7F25A'],'🫀':['heart','#FF7B72'],'📸':['camera','#A3AAB8'],'⚖️':['scale','#3FD9FF'],'📏':['ruler','#A3AAB8'],'📊':['chart','#4D9DFF',1],'🍳':['pot','#FF9F5A',1],'🎯':['flag','#71FFB4',1],'🗓️':['cal','#9B8CFF',1]};
  function alertsDac(L){
    return '<nav class="cb-card cb-rows" aria-label="Alertes">'+L.map(function(a){
      var m=CBA[a[0]]||['chart','#A3AAB8'], t=a[1], s=a[2];
      if(a[0]==='📊'){ if(/ prêt$/.test(t)){ t=t.replace(/ prêt$/,''); s='prêt à valider'; } else s=s.replace(/^↻ d’abord$/,'actualise d’abord'); }
      if(a[0]==='🗓️'){ t=t.replace(/ prêt$/,''); s=s.toLowerCase(); }
      return '<button type="button" class="cb-row" onclick="'+a[3]+'"><span class="cb-lead">'+chip(m[0],m[1])+'</span><span class="cb-n">'+t+(m[2]?'<small>'+esc(s)+'</small>':'')+'</span>'+(m[2]?ci('chev','s'):'<span class="cb-act">'+esc(s.replace(/^\+ /,''))+'</span>')+'</button>';
    }).join('')+'</nav>';
  }
  // Aujourd'hui vide : si Santé a bien répondu (0 kcal reçu), le dire avec l'heure — c'est Yazio qui n'a encore rien déposé
  function nutEmptyToday(){
    var u=INTAKE.seenAt?INTAKE.seenAt(today()):0; if(!u) return 'Aucun repas noté aujourd’hui';
    var h=new Date(u); return 'Aucun repas dans Santé à '+h.getHours()+NB+'h'+NB+('0'+h.getMinutes()).slice(-2);
  }
  function nutritionDac(BY,vals,any){
    var G='linear-gradient(90deg,#FFB86B,#FF7A3D)', d15=S.tab==='15j', C={glu:'#6FAEF0',prot:'#4CC88A',lip:'#E89A4A'}, body;
    var tab=function(k,l){ return '<button type="button" role="tab" aria-selected="'+(S.tab===k)+'" onclick="BILAN.tab(\''+k+'\')">'+l+'</button>'; };
    if(!any||vals.kcal==null) body='<div class="cb-empty"><span>'+(!any?'Rien reçu de Yazio':S.tab==='today'?nutEmptyToday():'Aucun jour noté sur les 15 derniers jours')+'</span><button type="button" class="cb-btn gh" onclick="BILAN.refresh()">'+ci('ref','s')+'Actualiser</button></div>';
    else {
      var pk=vals.kcal/BY.kcal.goal*100;
      body='<div class="cb-kv"><div class="cb-v40"'+edge(nf(vals.kcal))+'>'+nf(vals.kcal)+'<small>'+(d15?'kcal / jour':'/ '+nf(BY.kcal.goal)+' kcal')+'</small></div><span class="cb-lab">'+(d15?Math.round(pk)+NB+'%':'en cours')+'</span></div>'+cbTrk(pk,G,'cb-trk--k')
        +'<div class="cb-mac">'+['glu','prot','lip'].map(function(k){
          var n=BY[k], v=vals[k];
          if(v==null) return '<div><div class="cb-mac__n" style="color:'+C[k]+'">'+n.lbl+'</div><div class="cb-mac__v">—</div>'+cbTrk(0,C[k])+'<div class="cb-mac__p">non noté</div></div>';
          var w=macroTag(n,v)[1]==='bl-warn', p=v/n.goal*100; // orange seulement quand c'est vraiment au-dessus du maximum
          return '<div><div class="cb-mac__n" style="color:'+C[k]+'">'+n.lbl+'</div><div class="cb-mac__v"'+edge(nf(v))+'>'+nf(v)+'<small>/'+n.goal+NB+'g</small></div>'+cbTrk(p,w?'#FFA94D':C[k])+'<div class="cb-mac__p"'+(w?' style="color:#FFA94D"':'')+'>'+Math.round(p)+NB+'%</div></div>';
        }).join('')+'</div>';
    }
    return '<section class="cb-sec">'+cbHead('food','#FF9F5A','Nutrition','INTAKE.open()')+'<div class="cb-seg" role="tablist">'+tab('today','Aujourd’hui')+tab('15j','15 derniers jours')+'</div>'+body+'</section>';
  }
  // Barres de la semaine : couleur du thème, jours passés à 55 %, le jour J en plein ; nuit sous 7 h en rouge
  function cbBars(L,lab){
    return '<div class="cb-bars" role="img" aria-label="'+lab+'">'+L.map(function(b){ return '<i class="'+(b.h==null?'na':(b.bad?'bad':'')+(b.on?' on':''))+'" style="height:'+(b.h==null?6:Math.max(6,Math.min(100,b.h))).toFixed(0)+'%"></i>'; }).join('')+'</div>'
      +'<div class="cb-days" aria-hidden="true">'+L.map(function(b){ var l=b.l.toUpperCase(); return '<span'+(b.on?' class="on"':'')+(typeof DACD!=='undefined'?DACD.mid(l):'')+'>'+l+'</span>'; }).join('')+'</div>';
  }
  function duoDac(){
    var t=today(), pas='', som='';
    if(typeof STEPS!=='undefined'){
      var W=STEPS.week(rankMonday(t)), v0=STEPS.stepsOf(t), goal=50000;
      var mx=Math.max(10000,Math.max.apply(null,W.days.map(function(x){ return x.v||0; })));
      pas='<div class="cb-half cb-half--pas">'+cbHead('steps','#3FD68A','Pas','STEPS.open()')
        +'<div class="cb-v30"'+edge(v0==null?'—':nf(v0))+'>'+(v0==null?'—':nf(v0))+'</div><div class="cb-sub">moy. <b>'+(W.avg==null?'—':nf(W.avg))+'</b> / jour</div>'
        +'<div class="cb-inset cb-inset--b"><div><b>'+nf(W.sum)+'</b> <span>/ 50'+NB+'000</span></div>'+cbTrk(W.sum/goal*100,'#3FD68A')+'</div>'
        +cbBars(W.days.map(function(x,i){ return {h:x.fut||x.v==null?null:x.v/mx*100,on:x.d===t,l:'LMMJVSD'[i]}; }),'Pas de la semaine, '+nf(W.sum)+' sur 50 000')+'</div>';
    }
    if(typeof SLEEP!=='undefined'){
      var key=SLEEP._night(), log=DB.sleepLog||{}, N7=[];
      for(var i=6;i>=0;i--){ var k=addD(key,-i), e=log[k]||{}; N7.push({k:k,m:SLEEP._duration(e.bed,e.wake),e:e}); }
      var cur=N7[6], ok=N7.filter(function(n){ return n.m!=null; }), avg=ok.length?Math.round(ok.reduce(function(a,n){ return a+n.m; },0)/ok.length):null;
      var top9=Math.max.apply(null,[540].concat(ok.map(function(n){ return n.m; }))); // 9 h = pleine hauteur (plus si une nuit a été plus longue)
      som='<div class="cb-half cb-half--som">'+cbHead('moon','#9B8CFF','Sommeil','SLEEP.open()')
        +'<div class="cb-v30"'+edge(cur.m==null?'—':hm(cur.m))+'>'+(cur.m==null?'—':hm(cur.m))+'</div><div class="cb-sub">moy. <b>'+(avg==null?'—':hm(avg))+'</b></div>'
        +(cur.m==null?'<button type="button" class="cb-inset cb-inset--cta" onclick="BILAN.sheet(\'nuit\')"><span>Noter ma nuit</span>'+ci('plus','s')+'</button>'
          :'<button type="button" class="cb-inset" onclick="BILAN.sheet(\'nuit\')" aria-label="Modifier la nuit"><span>'+esc(cur.e.bed)+' → '+esc(cur.e.wake)+'</span>'+ci('pencil','s')+'</button>')
        +cbBars(N7.map(function(n,i){ return {h:n.m==null?null:n.m/top9*100,bad:n.m!=null&&n.m<420,on:i===6,l:new Date(addD(n.k,1)+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'narrow'})}; }),'Durée des 7 dernières nuits')+'</div>';
    }
    return '<section class="cb-sec cb-duo">'+pas+som+'</section>';
  }
  // Courbe de poids : dégradé menthe → bleu avec halo, aire bleutée, tendance en pointillés gris, dernier point qui pulse
  function chartDac(md,selIdx,lg){
    var sel=selIdx!=null&&md.pts[selIdx]?md.pts[selIdx]:null, c=lg?'psel':'sel', w=md.w, h=md.h, n=md.pts.length;
    var gl=function(y){ return '<line x1="0" x2="'+w+'" y1="'+y+'" y2="'+y+'"/>'; };
    // Libellé d'un objectif posé du côté (gauche ou droite) où la courbe passe le plus loin de lui
    var tag=function(y,t){ var d=function(a,b){ return Math.min.apply(null,[h].concat(md.pts.filter(function(p){ return p.x>=a*w&&p.x<=b*w; }).map(function(p){ return Math.abs(p.y-y+8); }))); }, r=d(.6,1)>d(0,.4);
      return '<span class="bl-chart__tag" style="top:'+(y/h*100).toFixed(1)+'%'+(r?';left:auto;right:0':'')+'">'+t+'</span>'; };
    return '<div class="bl-chart cb-chart'+(lg?' bl-chart--lg':'')+'">'
      +(lg?md.grid.map(function(g){ return '<i class="bl-chart__grid" style="top:'+g[0]+'%"></i><span class="bl-chart__yl" style="top:'+g[0]+'%">'+g[1]+'</span>'; }).join(''):'')
      +'<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true"><defs>'
      +'<linearGradient id="cbL-'+c+'" gradientUnits="userSpaceOnUse" x1="6" y1="0" x2="'+(w-6)+'" y2="0"><stop offset="0" stop-color="#71FFB4"/><stop offset=".5" stop-color="#3FD9FF"/><stop offset="1" stop-color="#5B7CFF"/></linearGradient>'
      +'<linearGradient id="cbF-'+c+'" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3FD9FF" stop-opacity=".2"/><stop offset="1" stop-color="#3FD9FF" stop-opacity="0"/></linearGradient>'
      +'<filter id="cbG-'+c+'" filterUnits="userSpaceOnUse" x="-20" y="-20" width="'+(w+40)+'" height="'+(h+40)+'"><feGaussianBlur stdDeviation="3"/></filter></defs>'
      +(lg?'':'<g class="cb-chart__g">'+gl(8)+gl(52)+gl(96)+'</g>')
      +(lg&&md.y76!=null?'<line class="bl-chart__goal" x1="0" x2="'+w+'" y1="'+md.y76.toFixed(1)+'" y2="'+md.y76.toFixed(1)+'"/>':'')
      +(lg&&md.y68!=null?'<line class="bl-chart__target" x1="0" x2="'+w+'" y1="'+md.y68.toFixed(1)+'" y2="'+md.y68.toFixed(1)+'"/>':'')
      +'<path d="'+md.area+'" fill="url(#cbF-'+c+')"/><path class="cb-chart__t" d="'+md.tline+'"/>'
      +'<path class="cb-chart__h" d="'+md.line+'" stroke="url(#cbL-'+c+')" filter="url(#cbG-'+c+')"/><path class="bl-chart__line cb-chart__l" d="'+md.line+'" pathLength="1" style="stroke:url(#cbL-'+c+')"/></svg>'
      +(lg&&md.y76!=null?tag(md.y76,'objectif masse '+SAISONS[0].cible+' kg'):'')+(lg&&md.y68!=null?tag(md.y68,'objectif sèche '+SAISONS[1].cible+' kg'):'')
      +md.pts.map(function(p,i){ var l=i===n-1; return md.dots||l?'<i class="cb-dot'+(l?' cb-dot--last':'')+'" style="left:'+p.lx+'%;top:'+p.ty+'%"></i>':''; }).join('')
      +(sel?'<i class="bl-chart__v" style="left:'+sel.lx+'%"></i><i class="bl-chart__ring" style="left:'+sel.lx+'%;top:'+sel.ty+'%"></i>':'')
      +'<button type="button" class="bl-chart__hit" data-c="'+c+'" onclick="BILAN.pick(event,this)" aria-label="Lire une pesée sur la courbe"></button></div>';
  }
  // Carte du Bilan — tendance (ou la pesée touchée) : libellé, puis le chiffre dessous, sur le même bord gauche que l'icône et la courbe
  function readDac(md,selIdx){
    var s=selIdx!=null?md.pts[selIdx]:null, R=bwRate(weights()), v=s?fr(s.v,1):md.trend==null?'—':fr(md.trend,1), l=s?dlab(s.d)+' · tendance '+fr(s.tr,1):'Tendance';
    return '<div class="bl-read cb-read"'+(s?' aria-live="polite"':'')+'><div><div class="cb-lab"'+edge(l,5)+'>'+l+'</div><div class="cb-v33"'+edge(v)+'>'+v+(v==='—'?'':'<small>kg'+(s&&s.dl?' · '+s.dl:'')+'</small>')+'</div></div>'
      +(s?'<button type="button" class="cb-ib" onclick="BILAN.unpick(\'sel\')" aria-label="Fermer la lecture">'+ci('x','s')+'</button>':R?'<span class="cb-rate '+rCls(R.rate)+'">'+sgn(R.rate,2)+NB+'kg / sem.</span>':'')+'</div>';
  }
  function axDac(md,lg){ return '<div class="bl-ax bl-ax--abs cb-ax'+(lg?' bl-ax--lg':'')+'">'+md.ax.map(function(a){ return a[0]<14?'<span class="is-l">'+a[1]+'</span>':a[0]>86?'<span class="is-r">'+a[1]+'</span>':'<span style="left:'+a[0]+'%">'+a[1]+'</span>'; }).join('')+'</div>'; }
  var CBW=[354,116], CBP=[290,196]; // taille réelle de la courbe (px) : carte du Bilan, page Poids
  function weightDac(){
    var ws=weights(), inner;
    if(ws.length<2) inner='<div class="cb-empty"><span>'+(ws.length?'Encore une pesée pour tracer la courbe':'Aucune pesée pour l’instant')+'</span></div>';
    else { var md=weightModel('3w',CBW[0],CBW[1],true); inner=readDac(md,S.sel)+chartDac(md,S.sel,false)+axDac(md,false); }
    return '<section class="cb-sec">'+cbHead('scale','#3FD9FF','Poids et corps',"BILAN.go('poids')")+inner
      +'<div class="cb-btns"><button type="button" class="cb-btn cb-btn--g" onclick="BILAN.sheet(\'pesee\')">Pesée<span class="c">'+ci('plus','s')+'</span></button><button type="button" class="cb-btn gh" onclick="BILAN.sheet(\'mensu\')">'+ci('ruler','s')+'Mensurations</button></div></section>';
  }
  function foldDac(k,ctl,ico,col,t,sub){
    return '<button type="button" class="cb-row" aria-expanded="'+!!S[k]+'" aria-controls="'+ctl+'" onclick="BILAN.toggle(\''+k+'\')"><span class="cb-lead">'+chip(ico,col)+'</span><span class="cb-n">'+t+(sub?'<small>'+sub+'</small>':'')+'</span>'+ci('chev','s cb-turn')+'</button>';
  }
  function notesDac(rows,older){
    var f=rows[0], sub=f?(/^Sem\. du/.test(f[0])?f[0].replace(/^Sem\. du/,'semaine du'):f[0].toLowerCase())+' · '+(f[4]?f[1].replace('↻ d’abord','actualise d’abord'):fr(f[2],1)+' / 20'):'';
    var row=function(r){
      if(r[2]==null) return '<div class="cb-nsep">'+r[0]+' · '+r[1]+'</div>';
      return '<button type="button" class="cb-row" onclick="'+r[3]+'"><span class="cb-n">'+r[0].replace(/^Sem\. du/,'Semaine du')+'<small>'+r[1].replace('❄️ ','').replace('↻ d’abord','actualise d’abord')+'</small></span>'+(r[4]?'':'<span class="cb-frac" style="--c:var(--bl-note-'+noteN(r[2])+')">'+fr(r[2],1)+'<small>/20</small></span>')+ci('chev','s')+'</button>';
    };
    return foldDac('notes','blNotes','award','#4D9DFF','Notes',sub)
      +(S.notes?'<div class="cb-kids cb-rows" id="blNotes">'+rows.concat(S.allw?older:[]).map(row).join('')+(older.length?'<button type="button" class="cb-more" onclick="BILAN.toggle(\'allw\')">'+(S.allw?'Moins':'Toutes les semaines')+'</button>':'')+'</div>':'');
  }
  // Feuilles et page Poids : mêmes contenus, boutons et icônes de la maquette (signes → icônes fines, pastille noire sur l'action)
  function dacz(h){
    return h.replace('Poids &amp; corps','Poids et corps').replace(/(<span class="bl-sr">)(?:🛏️|☀️) /g,'$1').replace(/>✕<\/button>/g,'>'+ci('x','s')+'</button>').replace(/>−<\/button>/g,'>'+ci('minus','s')+'</button>').replace(/>\+<\/button>/g,'>'+ci('plus','s')+'</button>').replace(/>‹<\/button>/g,'>'+ci('back','s')+'</button>')
      .replace(/(<button[^>]*bl-btn--primary[^>]*>)(Enregistrer|C’est noté|C’est fait) ✓<\/button>/g,'$1$2<span class="c">'+ci('check','s')+'</span></button>')
      .replace(/(<button[^>]*bl-btn--primary[^>]*>)\+ ([^<]+)<\/button>/g,'$1$2<span class="c">'+ci('plus','s')+'</span></button>')
      .replace(/(<button[^>]*bl-btn--ghost[^>]*>)\+ ([^<]+)<\/button>/g,'$1'+ci('plus','s')+'$2</button>')
      .replace(/<h2 class="bl-sheet__t">(⚖️|📏|💊|✨) /,function(m,e){ return '<h2 class="bl-sheet__t">'+({'⚖️':chip('scale','#3FD9FF'),'📏':chip('ruler','#A3AAB8'),'💊':chip('pill','#3FD9FF')}[e]||''); })
      .replace(/<span aria-hidden="true">📅<\/span>/g,ci('cal','s'))
      .replace('🛏️ Couché',ci('moon','s')+'Couché').replace('☀️ Levé','<svg class="cb-i s" viewBox="0 0 24 24" aria-hidden="true" style="color:#FFC94D"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>Levé')
      .replace(/ [▴▾]<\/button>/g,'</button>');
  }

  /* ══════════ PAGE BILAN ══════════ */
  function alertsHtml(){
    var L=[];
    if(typeof _pushState!=='undefined'&&_pushState&&_pushState.state==='lost'){
      var denied=_pushState.reason==='denied';
      L.push(['🔕','Notifications coupées',denied?'Réglages':'Réactiver',denied?'openSettings()':'enablePushNotifications()']);
    }
    if(typeof SAISON!=='undefined'&&SAISON.previewAt(today())) L.push(['👁','Aperçu Sèche','Quitter','SAISON.setPreview(false)']);
    if(typeof SPORT!=='undefined'&&SPORT.active()) L.push(['🏃','Course en cours','Reprendre','SPORT.resume()']);
    if(seche()){
      // Plateau 2 semaines (cardio salle conditionnel, décision 12/10) : pente des pesées sur 14 jours au-dessus de −0,15 kg/sem
      var R14=null; try{ R14=bwRate(weights(),14); }catch(e){}
      if(R14&&R14.rate>-0.15) L.push(['🫀','Plateau 2 sem.','+ cardio',"BILAN.go('poids')"]);
      // Photo du mois (les 3 premiers jours du mois ; l'app ne stocke pas les photos)
      var dm=parseInt(today().slice(8,10),10), pk='massup_photo_'+today().slice(0,7), seen=false; try{ seen=localStorage.getItem(pk)==='1'; }catch(e){}
      if(dm<=3&&!seen) L.push(['📸','Photo du mois','Faite',"BILAN.photoDone()"]);
    }
    // 13/12 (Adrien : « il faudra que tu me le rappelles, c'est grave important ») : point de départ de la sèche, du 31/12
    // au 10/01 — pesée InBody à jeun, mensurations (cochées d'office dès qu'une mesure existe depuis le 28/12), photos.
    var t0=today();
    if(t0>='2026-12-31'&&t0<='2027-01-10'){
      var ss=(DB.profile&&DB.profile.secheStart)||{}, mOk=Object.keys(DB.bodyMeas||{}).some(function(d){ var e=DB.bodyMeas[d]; return d>='2026-12-28'&&e&&!e.del; });
      if(!ss.inbody) L.push(['⚖️','Départ sèche : pesée InBody à jeun','Faite',"BILAN.startDone('inbody')"]);
      if(!mOk) L.push(['📏','Départ sèche : mensurations','Mesurer',"BILAN.sheet('mensu')"]);
      if(!ss.photo) L.push(['📸','Départ sèche : photos','Faites',"BILAN.startDone('photo')"]);
    }
    var wk=null; try{ wk=wrPendingWeek(); }catch(e){}
    var cp=null; try{ cp=typeof CAP!=='undefined'?CAP.pending():null; }catch(e){ console.warn('[MASSUP] cap :',e); }
    if(cp) L.push(['🎯','Ton cap de la semaine',cp.sub,"CAP.open('"+cp.k+"')"]);
    if(wk) L.push(['📊','Bilan de la semaine prêt',dshort(wk),"wrOpen('"+wk+"')"]);
    else { var ww=null; try{ ww=wrWaitWeek(); }catch(e){} if(ww){ var wi=wrWaitInfo(ww); L.push(['📊','Bilan de la semaine',wi.lbl,wi.act]); } } // 09/11 · 23/11 : nuit du dimanche puis ↻
    // 29/11 : plat de la semaine prévu ce soir (cuisine.js) → ouvre directement sa fiche
    var tp=null; try{ tp=(typeof CUISINE!=='undefined')?CUISINE.todayPlat():null; }catch(e){}
    if(tp){ var tt=String(tp.titre).split(/[,(]/)[0].trim(); L.push(['🍳','À cuisiner ce soir',tt.length>22?tt.slice(0,21)+'…':tt,'CUISINE.openToday()']); }
    var mk=null; try{ mk=mrPendingMonth(); }catch(e){}
    if(mk) L.push(['🗓️','Bilan du mois prêt',mrMonthLabel(mk).split(' ')[0],"mrOpen('"+mk+"')"]);
    if(!L.length) return '';
    if(dac()) return alertsDac(L);
    return '<nav class="bl-alerts" aria-label="Alertes">'+L.map(function(a){
      return '<button type="button" class="bl-alert" onclick="'+a[3]+'"><span aria-hidden="true">'+a[0]+'</span><span class="bl-alert__t">'+a[1]+'</span><span class="bl-meta">'+esc(a[2])+'</span><span class="bl-mut" aria-hidden="true">›</span></button>';
    }).join('')+'</nav>';
  }

  function situationHtml(){
    var p=DB.profile||{}, name=p.name||'Adrien', sa=saison(), prv=typeof SAISON!=='undefined'&&SAISON.previewAt(today()), j=Math.max(0,days(today(),sa.id==='masse'?SAISONS[1].start:sa.end));
    var ws=weights(), last=ws[ws.length-1], prev=ws[ws.length-2];
    var poids=last
      ? '<button type="button" class="bl-hero__it" onclick="BILAN.go(\'poids\')"><div class="bl-lbl">⚖️ Poids</div><div class="bl-num bl-hero__v"><span class="bl-hero-txt">'+fr(parseFloat(last.weight_kg),1)+'</span>'+u('kg')+'</div><div class="bl-hero__s">'
        +(prev?'<span class="'+dCls(last.weight_kg-prev.weight_kg)+'">'+sgn(last.weight_kg-prev.weight_kg,1)+' kg</span> ':'')+'<span class="bl-mut">· '+dshort(last.date)+'</span></div></button>'
      : '<div class="bl-hero__it"><div class="bl-lbl">⚖️ Poids</div><button type="button" class="bl-btn bl-btn--primary bl-btn--sm" style="margin-top:12px" onclick="BILAN.sheet(\'pesee\')">+ 1re pesée</button></div>';
    var kc=null, goal=2700;
    if(typeof INTAKE!=='undefined'){ var w=INTAKE.last15(); kc=INTAKE.avg(w.start,w.end,'kcal').v; goal=INTAKE.NUT[0].goal; }
    var kcal=kc!=null
      ? '<button type="button" class="bl-hero__it" onclick="INTAKE.open()"><div class="bl-lbl">🍽️ kcal · 15 jours</div><div class="bl-num bl-hero__v"><span class="bl-hero-txt">'+nf(kc)+'</span><span class="bl-unit dac-only">kcal</span></div><div class="bl-hero__s bl-mut"><span class="daa-only">sur '+nf(goal)+' · '+Math.round(kc/goal*100)+NB+'%</span><span class="dac-only">moyenne sur 15 jours</span></div></button>'
      : '<div class="bl-hero__it"><div class="bl-lbl">🍽️ kcal · 15 jours</div><div class="bl-num bl-hero__v bl-mut">—</div><div class="bl-hero__s bl-mut">rien de Yazio</div></div>';
    return '<section class="bl-sit"><span class="dac-bord" aria-hidden="true"><i></i></span><div class="bl-sit__top"><h1 class="bl-sit__name">'+esc(name)+'</h1><span class="bl-pill">'+(prv?sa.lbl+' · aperçu':'<span class="daa-only">'+saisonLbl()+' · </span>J-'+j)+'</span></div><div class="bl-hero">'+poids+kcal+'</div></section>';
  }

  // 23/11 (Adrien : « attendre pour collagène et vitamine D3, je n'ai pas encore reçu ») : chaque complément démarre le
  // jour où Adrien touche « Reçu » (date gardée dans DB.profile.suppl[k], synchronisée avec le profil). La semaine de
  // la réception, l'objectif = les jours restants jusqu'au dimanche (reçu jeudi → 4).
  // 27/11 : zinc, huile (oméga 3) et D3 démarrent d'office le lundi 30/11 (SUPPL_FROM / supplStartOf, app-7-bilans.js).
  function supplStart(k){ return supplStartOf(k); }
  function supplGoal(k,mon){ var d=supplStart(k); if(!d||d>addD(mon,6)) return 0; return d<=mon?7:7-days(mon,d); }
  // ── Réservoir de créatine (26/11, demande Adrien). Modèle : CREA / creaSeries / creaWeek (app-7-bilans.js).
  var CREA_CLS={ok:'is-ok',mid:'is-mid',low:'is-low'};
  function creaG(p){ return fr(p*CREA.CAP/100,0); }
  // 27/11 (Adrien) : barre horizontale, % seul à droite. La longueur montre la semaine : la base (départ lundi) dans la
  // couleur de l'état, le GAIN de la semaine en dégradé holo (comme l'hypertrophie), la PERTE en rouge rayé.
  // Le détail (g, total, mode, projection, conseil, graphique, correction) est dans la feuille « Créatine » (toucher la barre).
  function creaHtml(){
    var t=creaNowDay(), p=creaAt(t);
    if(p==null) return '';
    var W=creaWeek(rankMonday(t)), m=W?W.mon:p, c=CREA_CLS[creaColor(p)], pr=Math.round(p), d=Math.round(p-m);
    // 16/12 (Adrien : « moins 3 % par jour, mais des fois tu mets −1 ») : le calcul est juste (−3 par jour, +7 par prise),
    // mais ce chiffre était l'écart depuis LUNDI. En Premium : l'effet d'AUJOURD'HUI (−3 sans prise, +4 à 5 g, +9 à 10 g).
    var day=document.documentElement.classList.contains('da-courant'), hier=day?creaAt(rankAddDays(t,-1)):null;
    if(hier!=null){ m=hier; d=pr-Math.round(hier); }
    var lo=Math.min(p,m), hi=Math.max(p,m);
    var seg=d>0?'<i class="bl-cbar__up" style="left:'+lo.toFixed(1)+'%;width:'+(hi-lo).toFixed(1)+'%"></i>'
      :d<0?'<i class="bl-cbar__down" style="left:'+lo.toFixed(1)+'%;width:'+(hi-lo).toFixed(1)+'%"></i>':'';
    var per=hier!=null?' aujourd’hui':' cette semaine', dl=d>0?'+'+d+per:d<0?'−'+(-d)+per:'stable'+per;
    return '<button type="button" class="bl-cbar '+c+'" onclick="BILAN.sheet(\'crea\')" aria-label="Réserve de créatine : '+pr+' %, '+dl+'. Voir le détail">'
      +'<span class="bl-obj__e" aria-hidden="true">🔋</span>'
      +'<span class="bl-cbar__trk"><i class="bl-cbar__base" style="width:'+Math.max(lo,2).toFixed(1)+'%"></i>'+seg+'<b aria-hidden="true"></b></span>'
      +'<span class="bl-cbar__vv"><span class="bl-num bl-cbar__v">'+pr+u('%')+'</span>'+(d?'<span class="bl-cbar__d '+(d>0?'holo-txt':'is-down')+'">'+(d>0?'+':'−')+Math.abs(d)+'</span>':'')+'</span></button>';
  }
  // 17/12 (Adrien) : le chiffre change de couleur s'il a été touché aujourd'hui — bleu = 1 fois, violet = 2 fois ou plus
  function dayCls(k){ var n=objDayN(k); return n>1?' is-j2':n?' is-j1':''; }
  function dayLbl(k){ var n=objDayN(k); return n?', '+n+' fois aujourd’hui':''; }
  // « − » discret : toucher le chiffre d'un compteur retire 1 (après confirmation)
  function valHtml(k,v,g,lbl,cls){
    var txt=String(v).replace('.',',')+u('/'+g);
    return v>0?'<button type="button" class="bl-num bl-obj__v bl-obj__vb '+cls+dayCls(k)+'" onclick="BILAN.dec(\''+k+'\')" aria-label="'+lbl+' : '+v+' sur '+g+dayLbl(k)+'. Toucher pour retirer 1">'+txt+'</button>'
      :'<span class="bl-num bl-obj__v '+cls+'">'+txt+'</span>';
  }
  // Ligne « Créatine » /7 — 29/11 (Adrien) : en PRISES de 5 g, comme tous les autres compteurs. « + » = 1 prise aujourd'hui
  // (heure gardée) ; 10 g un jour = 2 prises ; toucher le chiffre = retirer la dernière prise ; remise à 0 = lundi.
  function creaRow(mon){
    var t=creaNowDay(); mon=rankMonday(t); // avant 5 h : la veille (et sa semaine)
    var n=creaPrisesWeek(mon), pt=creaPrises(t), full=pt>=CREA_PRISES_MAX_DAY;
    var done=n>=7, cls=done?'is-done':n===0?'is-zero':'';
    var val=n>0?'<button type="button" class="bl-num bl-obj__v bl-obj__vb '+cls+dayCls('crea')+'" onclick="BILAN.creaDec()" aria-label="Créatine : '+n+' prises sur 7 cette semaine'+dayLbl('crea')+'. Toucher pour retirer la dernière">'+n+u('/7')+'</button>'
      :'<span class="bl-num bl-obj__v is-zero">0'+u('/7')+'</span>';
    return '<div class="bl-obj__row"><span class="bl-obj__e" aria-hidden="true">💊</span><div style="min-width:0"><button type="button" class="bl-obj__n bl-obj__nb" onclick="BILAN.sheet(\'crea\')">Créatine'+(pt>0?'<span class="bl-obj__hint"> · '+pt+NB+'×'+NB+'5'+NB+'g auj.</span>':'')+'<span class="bl-sr"> : jour par jour</span></button><div class="bl-trk"><i class="'+(done?'is-done':'')+'" style="width:'+Math.min(100,n/7*100).toFixed(0)+'%"></i></div></div>'
      +val
      +'<button type="button" class="bl-plus'+(S.pop==='crea'?' is-pop':'')+'" onclick="BILAN.crea()" aria-label="Ajouter une prise de 5 g aujourd’hui ('+pt+' aujourd’hui)"'+(full?' disabled':'')+'>+</button></div>';
  }
  // ── Jour par jour (20/12, Adrien : « comme pour la créatine, pour chaque objectif : tel jour 1 fois, tel jour 2 fois ») ──
  // Jours de la semaine en cours, du plus récent au lundi, − / + pour corriger un jour précis (objDayStep, app-7).
  // Les coches faites avant le 17/12 n'avaient pas de jour : affichées « sans jour précis ».
  var OBJ_ICO={maison:'🍲',vitd:'🫒',colla:'🦴',zinc:'🛡️',lait:'🥛',kiwi:'🥝',run:'🏃',skinM:'☀️',skinS:'🌙',taie:'🛏️',dents:'🪥'};
  function objDays(k){ return !!OBJ_ICO[k]; }
  function objGoal(k,mon){ return k==='maison'?objFullAt('maison',nutObjectives(mon).maison||10):k==='run'?1:k==='taie'?1:k==='dents'?14:7; }
  function objDaysHtml(k){
    var t=creaNowDay(), mon=rankMonday(t), skin=k==='skinM'||k==='skinS', per=skin?1:nutPerDay(k), sum=0, list='';
    for(var d=t;d>=mon;d=addD(d,-1)){
      var n=objDayAt(k,d), man=skin?n:objDayMan(k,d); sum+=n;
      var lbl=d===t?'aujourd’hui':dlab(d);
      list+='<div class="bl-cday'+(n?' is-on':'')+'"><div class="bl-cday__l"><div class="bl-cday__d">'+(d===t?'Aujourd’hui':dlab(d))+'</div>'+(k==='run'&&n>man?'<div class="bl-cday__t">course enregistrée</div>':'')+'</div>'
        +'<div class="bl-cday__st" role="group" aria-label="'+(OBJ_LBL[k]||k)+' '+lbl+'">'
        +'<button type="button" class="bl-cday__b" onclick="BILAN.objStep(\''+k+'\',\''+d+'\',-1)" aria-label="Retirer 1 '+lbl+'"'+(man<=0?' disabled':'')+'>−</button>'
        +'<span class="bl-cday__n'+(n?'':' is-zero')+'">'+n+'</span>'
        +'<button type="button" class="bl-cday__b" onclick="BILAN.objStep(\''+k+'\',\''+d+'\',1)" aria-label="Ajouter 1 '+lbl+'"'+(man>=per?' disabled':'')+'>+</button></div></div>';
    }
    var tot=skin?sum:k==='run'?Math.max(nutWeekCount('run',mon),runWeekAuto(mon)):nutWeekCount(k,mon), rest=tot-sum;
    return '<div class="bl-lbl" style="margin-top:20px">Jour par jour <span class="bl-meta">· cette semaine</span></div>'+list
      +(rest>0?'<p class="bl-meta bl-crea-p" style="margin-top:12px">+ '+rest+' noté'+(rest>1?'s':'')+' sans jour précis (avant le 17/12).</p>':'');
  }
  function objSheetHtml(k,head){
    var mon=rankMonday(creaNowDay()), g=objGoal(k,mon), v=k==='run'?Math.max(nutWeekCount('run',mon),runWeekAuto(mon)):nutWeekCount(k,mon);
    return head(OBJ_ICO[k]+' '+(k==='vitd'?'Huile (vitamine D3)':OBJ_LBL[k]||k))
      +'<p class="bl-crea-p"><b>Cette semaine : '+v+' / '+g+'</b></p>'+objDaysHtml(k);
  }
  var OBJ_LBL={maison:'Plats maison',shaker:'Shaker',vitd:'Vitamine D3',colla:'Collagène',zinc:'Zinc',huile:'Huile (oméga 3)',lait:'Lait Alpro',kiwi:'Kiwi',run:'Courir',skinM:'Skincare matin',skinS:'Skincare soir',taie:'Taie d’oreiller',dents:'Brossage de dents'};
  function objSummary(rows){
    var t=creaNowDay(), p=creaAt(t), act=rows.filter(function(r){ return r[5]===true&&r[4]>0; }), ok=act.filter(function(r){ return r[3]>=objFullAt(r[0],r[4]); }).length;
    return (p!=null?'🔋 '+Math.round(p)+NB+'% · ':'')+ok+'/'+act.length+' atteints';
  }
  function waitRow(r){
    var k=r[0], f=SUPPL_FROM[k];
    if(f&&f>creaNowDay()) return '<div class="bl-obj__row bl-obj__row--wait"><span class="bl-obj__e" aria-hidden="true">'+r[1]+'</span><div style="min-width:0"><div class="bl-obj__n">'+r[2]+'</div><div class="bl-obj__s">démarre lundi '+dshort(f)+'</div></div></div>';
    return '<div class="bl-obj__row bl-obj__row--wait"><span class="bl-obj__e" aria-hidden="true">'+r[1]+'</span><div style="min-width:0"><div class="bl-obj__n">'+r[2]+'</div><div class="bl-obj__s">pas encore reçu</div></div>'
      +'<button type="button" class="bl-btn bl-btn--ghost bl-btn--sm bl-obj__got" onclick="BILAN.supplGot(\''+k+'\')" aria-label="'+r[2]+' : démarrer le suivi">Reçu</button></div>';
  }
  // Contenu du shaker (26/11) : chaque élément compte ses jours de la semaine (sur 7). Un « + Shaker » les monte tous ;
  // ici on en monte un seul (ex. un kiwi sans shaker). 27/11 : lait Alpro et collagène « désactivés » jusqu'à « Reçu ».
  function shakerSubHtml(mon,only,skip){
    var t=creaNowDay();
    var items=[['lait','🥛','Lait Alpro','calcium'],['kiwi','🥝','Kiwi','vitamine C'],['colla','🦴','Collagène','']].filter(function(x){ return (!only||x[0]===only)&&x[0]!==skip; }).map(function(x){
      var on=x[0]==='kiwi'||supplOn(x[0],t); return x.concat([on?nutWeekCount(x[0],mon):null]); });
    return '<div class="bl-shk'+(only?' bl-shk--solo':'')+'"'+(only?'':' id="blShk"')+'>'+items.map(function(x){
      var k=x[0], v=x[4], off=v==null, later=off&&supplGot(k)&&supplStartOf(k)>t;
      var lbl=x[2]+(later?' <span class="bl-shk__h">· dès '+supplStartOf(k).slice(8,10)+'/'+supplStartOf(k).slice(5,7)+'</span>':only?'':off?' <span class="bl-shk__h">· off</span>':x[3]?' <span class="bl-shk__h">· '+x[3]+'</span>':'');
      if(only&&!off) lbl='<span>'+lbl+'</span><span class="bl-trk"><i class="'+(v>=objFullAt(k,7)?'is-done':'')+'" style="width:'+Math.min(100,v/7*100).toFixed(0)+'%"></i></span>'; // Premium : même barre que les autres lignes
      var val=off?'':v>0?'<button type="button" class="bl-num bl-shk__v bl-obj__vb'+(v>=objFullAt(k,7)?' is-done':'')+dayCls(k)+'" onclick="BILAN.dec(\''+k+'\')" aria-label="'+x[2]+' : '+v+' sur 7'+dayLbl(k)+'. Toucher pour retirer 1">'+v+u('/7')+'</button>':'<span class="bl-num bl-shk__v is-zero">0'+u('/7')+'</span>';
      var btn=later?'':off?'<button type="button" class="bl-btn bl-btn--ghost bl-btn--sm bl-shk__got" onclick="BILAN.supplGot(\''+k+'\')" aria-label="'+x[2]+' reçu : activer">Reçu</button>'
        :v>=7?'<button type="button" class="bl-plus bl-plus--soft bl-shk__p" onclick="BILAN.reset(\''+k+'\')" aria-label="Remettre à 0 · '+x[2]+'">↺</button>'
        :'<button type="button" class="bl-plus bl-shk__p'+(S.pop===k?' is-pop':'')+'" onclick="BILAN.inc(\''+k+'\')" aria-label="Ajouter 1 · '+x[2]+' ('+v+' sur 7)">+</button>';
      var nmS=only&&!off?'<button type="button" class="bl-shk__n bl-shk__nb" onclick="BILAN.sheet(\'o_'+k+'\')">'+lbl+'<span class="bl-sr"> : jour par jour</span></button>':'<span class="bl-shk__n">'+lbl+'</span>';
      return '<div class="bl-shk__r'+(off?' is-off':'')+(later?' is-later':'')+'"><span aria-hidden="true">'+x[1]+'</span>'+nmS+val+btn+'</div>';
    }).join('')+'</div>';
  }
  // Gels adapalène + Cutacnyl (17/12, remplacent le Curaspot) : éteints jusqu'au jour où Adrien les a ; ensuite ils vivent
  // dans « Skincare soir » et « Skincare matin » (paliers : gelsState, app-7). Crème hydratante et SPF50 : même bouton.
  function skinHas(k){ var p=DB.profile&&DB.profile.suppl; return !!(p&&p[k]); }
  function skinBuyRow(){
    var r=function(k,n,a){ return skinHas(k)?'':'<div class="bl-shk bl-shk--solo"><div class="bl-shk__r is-off"><span aria-hidden="true">🧴</span><span class="bl-shk__n">'+n+' <span class="bl-shk__h">· à acheter</span></span><button type="button" class="bl-btn bl-btn--ghost bl-btn--sm bl-shk__got" onclick="BILAN.skinGot(\''+k+'\')" aria-label="'+a+' : je l’ai, démarrer">Je l’ai</button></div></div>'; };
    return r('gels','Les 2 gels','Gels adapalène et Cutacnyl')+r('hydra','Hydratante','Crème hydratante')+r('spf','SPF50','Crème solaire SPF50');
  }
  // Consignes du jour ; une fois coché, celles du lendemain
  function skinNow(k){ var d=skinDay(k), done=skinOn(k,d); return {done:done,c:gelsState(done?rankAddDays(d,1):d)}; }
  function skinHint(k){
    var x=skinNow(k), c=x.c, m=k==='skinM'; if(!c||(m&&(c.stage<3||c.stage>5))) return '';
    var w=x.done?'demain':m?'ce matin':'ce soir';
    return c.pause?w+' : pause':w+' : '+((m?c.matin:c.soir)?'avec':'sans')+' '+(m?'Cutacnyl':'Différine');
  }
  function skinSheetHtml(k,head){
    var x=skinNow(k), c=x.c, st=[], m=k==='skinM', w=x.done?'demain':'ce', note='', p=c&&c.pause;
    if(m){
      st.push(p?['Eau tiède','Ta peau est irritée : pas de gel sur le visage. Garde-le pour le haut du dos.']:['Gel moussant SVR','Une noisette (une pression) sur les mains mouillées. Sous la douche, visage et haut du dos : masse 30 secondes, puis rince.']);
      if(c&&c.matin) st.push(['Cutacnyl 5 %','Le bout de l’index jusqu’au 1er pli pour tout le bas du visage. Sur peau bien sèche, couche fine, masse jusqu’à ce qu’il pénètre. Ne se rince pas. Lave-toi les mains.']);
      else if(c&&c.stage>2&&c.stage<6&&!p) st.push(['Pas de Cutacnyl '+w+' matin',c.stage===3?'Un matin sur deux, le temps que ta peau s’habitue.':'2 à 3 matins par semaine suffisent maintenant.',1]);
      if(p&&skinHas('hydra')) st.push(['Avène Cleanance Hydra','Une noisette pour tout le visage, en couche fine, le temps que ta peau récupère.']);
      if(skinHas('spf')) st.push(['Avène Cleanance SPF50+','En dernier, avant de sortir. Deux traits sur toute la longueur de l’index et du majeur : visage et cou.']);
      note='Sèche en tamponnant, sans frotter.'+(c&&c.matin?' Le Cutacnyl décolore le tissu : serviette blanche, et laisse-le sécher avant de t’habiller.':'')+(skinHas('spf')?'':c?' Il te manque la crème solaire : elle est importante avec ces gels.':' La crème solaire s’ajoutera en dernier, dès que tu toucheras « Je l’ai ».');
    } else {
      st.push(['Gel moussant SVR','Une noisette (une pression). Masse 30 secondes, rince, puis sèche bien en tamponnant.']);
      if(c) st.push(c.soir?['Différine (adapalène)','Attends que ta peau soit bien sèche. Un petit pois, pas plus : quelques points sur les joues, la mâchoire, le menton et entre le nez et la bouche, puis étale finement. Le même petit pois suffira le jour où tu feras tout le visage. Reste à un doigt des yeux, des narines et des lèvres. Ne se rince pas. Lave-toi les mains.']
        :['Pas de Différine '+w+' soir',p?'Pause jusqu’au '+dshort(p)+' inclus, le temps que ta peau récupère.':'Un soir sur deux, le temps que ta peau s’habitue.',1]);
      if(!c) st.push(['Crème SVR Mat+Pores','Une noisette, en couche fine sur tout le visage, sur peau sèche.']);
      else if(skinHas('hydra')) st.push(['Avène Cleanance Hydra',(c.soir?'Dès que ta peau n’est plus humide (1 à 5 minutes), en tapotant. ':'')+'Une noisette pour tout le visage, en couche fine, même si ta peau ne tire pas : elle évite que la Différine la dessèche.']);
      note=c?'Évite les yeux, les lèvres et les narines. Au début, ça peut picoter, peler, ou faire sortir quelques boutons. Si ça brûle fort ou si ça gonfle, arrête et appelle un médecin.'+(skinHas('hydra')?'':' Il te manque la crème hydratante.')
        :'L’adapalène remplacera le Mat+Pores dès que tu toucheras « Je l’ai ».';
    }
    var sub='';
    if(c){
      var l=c.left, s=l>1?'s':'';
      sub=(x.done?'Fait ✓ Voici '+(m?'demain matin':'demain soir')+'. ':'')+'Étape '+c.stage+' sur 6 · '+({
        1:'encore '+l+' soir'+s+' avec Différine, puis chaque soir',2:'encore '+l+' soir'+s+' avec Différine'+(c.cut?', puis le Cutacnyl arrive le matin':''),
        3:'encore '+l+' matin'+s+' avec Cutacnyl, puis chaque matin',4:'encore '+l+' matin'+s+' avec Cutacnyl, puis 2 à 3 par semaine',
        5:'Cutacnyl jusqu’au '+(c.fin?dshort(c.fin):''),6:'Cutacnyl terminé, la Différine continue'})[c.stage]+'.';
      if(c.stage===2&&c.cut&&l<=7) note='🛒 Achète 2 ou 3 petites serviettes blanches : le Cutacnyl arrive bientôt et il décolore le tissu. '+note;
      if(c.stage===6) note='Garde la Différine jusqu’à l’avis du dermato : elle empêche les boutons de revenir. '+note;
    }
    var pd=skinDay('skinS'), pon=skinOn('skinP',pd);
    return head((m?'☀️':'🌙')+' '+OBJ_LBL[k])+(sub?'<p class="bl-ski__sub">'+sub+'</p>':'')
      +'<ol class="bl-ski">'+st.map(function(y){ return '<li'+(y[2]?' class="is-off"':'')+'><b>'+y[0]+'</b><span>'+y[1]+'</span></li>'; }).join('')+'</ol><p class="bl-ski__note">'+note+'</p>'
      +(x.done?'':'<button type="button" class="bl-btn bl-btn--primary bl-btn--block" style="margin-top:20px;min-height:56px;font-size:16px" onclick="BILAN.skinDone(\''+k+'\')">C’est fait ✓</button>')
      +(c?'<button type="button" class="bl-btn bl-btn--ghost bl-btn--block" style="margin-top:10px;min-height:48px" aria-pressed="'+pon+'" onclick="BILAN.skinPeel()">'+(pon?'Annuler la pause':'Ma peau pèle ou brûle : pause de 3 jours')+'</button>':'');
  }
  function objectivesHtml(B0){
    var t=creaNowDay(), mon=rankMonday(t), o=nutObjectives(mon); // 24/12 : journée ET semaine jusqu'à 5 h
    // 16/12 (Adrien, DA « Courant ») : Plats maison porte D3 + zinc, Shaker porte créatine + son contenu, toujours dépliés
    var DAC=document.documentElement.classList.contains('da-courant');
    var run=Math.max(nutWeekCount('run',mon),runWeekAuto(mon));
    // Ordre (Adrien, 26-27/11) : 🔋 réserve · 💊 créatine /7 · plats maison · shaker (dépliable : lait, kiwi, collagène) ·
    // zinc · D3 · courir. Zinc / D3 : 1 par jour, hors note, d'office dès le 30/11. 29/11 : pas d'« huile oméga 3 »
    // (malentendu : l'huile d'Adrien EST sa vitamine D3) → ligne retirée.
    // 29/11 (Adrien : « la D3, je l'ai reçue aujourd'hui ») : un complément déjà là mais qui ne compte que dès son lundi
    // de départ se coche tout de suite (« early ») — hors objectifs atteints et hors note jusqu'à ce lundi.
    var supRow=function(k,e,l){ var g=supplGoal(k,mon); if(g) return [k,e,l,nutWeekCount(k,mon),g,true];
      return SUPPL_EARLY[k]&&SUPPL_FROM[k]&&SUPPL_FROM[k]>t?[k,e,l,nutWeekCount(k,mon),7,'early']:[k,e,l,0,0,'wait']; };
    var shkOn=shakerOnDay(t);
    var rows=[
      ['maison','🍲','Plats maison',nutWeekCount('maison',mon),objFullAt('maison',o.maison||10),true],
      ['shaker','🥤','Shaker',nutWeekCount('shaker',mon),o.shk||7,shkOn?true:'off'],
      supRow('zinc','🛡️','Zinc'),
      supRow('vitd','☀️','Vitamine D3'),
      ['run','🏃','Courir',run,o.run||1,true]
    ];
    if(seche()&&mon>=(typeof ABDO_REQ_START!=='undefined'?ABDO_REQ_START:'')){ var ab=0; // 13/12 : abdos suivis dès le 15/02
      try{ ab=abdoWeekAuto(mon); }catch(e){} rows.push(['abdos','🔥','Séances avec abdos',ab,SAISON.CFG.seche.abdos,false]); }
    // 26/11 (Adrien) : section repliable, PLIÉE à chaque ouverture de l'app (état en mémoire seulement)
    var head='<button type="button" class="bl-obj__head" aria-expanded="'+S.obj+'" aria-controls="blObj" onclick="BILAN.toggle(\'obj\')"><span class="bl-obj__ht"><span class="bl-sec__t"><span aria-hidden="true">🎯</span>Objectifs de la semaine</span>'+(S.obj?'':'<span class="bl-obj__sum">'+objSummary(rows)+'</span>')+'</span><span class="bl-fold__i" aria-hidden="true">›</span></button>';
    if(!S.obj) return '<section class="bl-obj bl-obj--fold" aria-label="Objectifs de la semaine">'+head+'</section>';
    var one=function(r){
      var k=r[0],v=r[3],g=r[4],done=v>=objFullAt(k,g), cls=done?'is-done':v===0?'is-zero':''; // 13/12 : D3 atteinte dès 5/7
      if(r[5]==='wait') return waitRow(r);
      if(r[5]==='early') return '<div class="bl-obj__row"><span class="bl-obj__e" aria-hidden="true">'+r[1]+'</span><div style="min-width:0"><div class="bl-obj__n">'+r[2]+'</div><div class="bl-obj__s">compte dès lundi '+dshort(SUPPL_FROM[k])+'</div></div>'
        +valHtml(k,v,7,r[2],v===0?'is-zero':'')
        +'<button type="button" class="bl-plus'+(S.pop===k?' is-pop':'')+'" onclick="BILAN.inc(\''+k+'\')" aria-label="Ajouter 1 · '+r[2]+' ('+v+' cette semaine)"'+(v>=7?' disabled':'')+'>+</button></div>';
      var nm=k==='shaker'&&!DAC?'<button type="button" class="bl-obj__n bl-obj__nb" aria-expanded="'+S.shk+'" aria-controls="blShk" onclick="BILAN.toggle(\'shk\')">'+r[2]+'<span class="bl-fold__i" aria-hidden="true">›</span><span class="bl-sr"> : voir lait, kiwi, collagène</span></button>'
        :k==='skinM'||k==='skinS'?'<button type="button" class="bl-obj__n bl-obj__nb" onclick="BILAN.sheet(\''+k+'\')">'+r[2]+'<span class="bl-inf" aria-hidden="true">i</span><span class="bl-sr"> : quoi mettre et dans quel ordre</span></button>'
        :objDays(k)?'<button type="button" class="bl-obj__n bl-obj__nb" onclick="BILAN.sheet(\'o_'+k+'\')">'+r[2]+'<span class="bl-sr"> : jour par jour</span></button>'
        :'<div class="bl-obj__n">'+r[2]+'</div>';
      var hint=k==='skinS'||k==='skinM'?skinHint(k):k==='taie'?(drapsWeek(mon)?'dimanche, avec les draps':'dimanche'):'';
      var sub=k==='shaker'&&S.shk&&!DAC?shakerSubHtml(mon):'';
      // 27/11 (Adrien) : Shaker désactivé tant que lait Alpro + collagène ne sont pas là — ni +, ni note ; le kiwi reste dans le dépliant
      if(r[5]==='off') return '<div class="bl-obj__row bl-obj__row--wait"><span class="bl-obj__e" aria-hidden="true">'+r[1]+'</span><div style="min-width:0">'+nm+'<div class="bl-obj__s">'+(supplGot('lait')&&supplGot('colla')?'compte dès lundi '+dshort(supplStartOf('lait')>supplStartOf('colla')?supplStartOf('lait'):supplStartOf('colla')):'désactivé · en attente')+'</div></div></div>'+sub;
      var cap=r[5]?nutTapMax(k):g;
      // 10/11 (Adrien : « à 7/7 créatine je ne peux plus revenir à 0 », coché sans faire exprès) : au plafond, le + devient ↺
      var full=r[5]&&nutWeekCount(k,mon)>=cap, manual=r[5]===true&&nutWeekCount(k,mon)>0;
      return '<div class="bl-obj__row"><span class="bl-obj__e" aria-hidden="true">'+r[1]+'</span><div style="min-width:0">'+nm+'<div class="bl-trk"><i class="'+(done?'is-done':'')+'" style="width:'+Math.min(100,v/g*100).toFixed(0)+'%"></i></div>'+(hint?'<div class="bl-obj__s bl-obj__hint">'+hint+'</div>':'')+'</div>'
        +(manual?valHtml(k,v,g,r[2],cls):'<span class="bl-num bl-obj__v '+cls+dayCls(k)+'">'+String(v).replace('.',',')+u('/'+g)+'</span>')
        +(full?'<button type="button" class="bl-plus bl-plus--soft" onclick="BILAN.reset(\''+k+'\')" aria-label="Remettre à 0 · '+r[2]+' ('+v+' sur '+g+')">↺</button>'
          :r[5]?'<button type="button" class="bl-plus'+(k==='run'?' bl-plus--soft':'')+(S.pop===k?' is-pop':'')+'" onclick="BILAN.inc(\''+k+'\')" aria-label="Ajouter 1 · '+r[2]+' ('+v+' sur '+g+')"'+(v>=cap?' disabled':'')+'>+</button>'
          :'<span class="bl-obj__auto" aria-label="automatique">'+(done?'✓':'')+'</span>')+'</div>'+sub;
    };
    var list;
    if(DAC){
      // 16/12 (Adrien) : Shaker (créatine, collagène, lait : pas de compteur « shaker ») · Nourriture · Soin · Courir
      var by={}; rows.forEach(function(r){ by[r[0]]=r; });
      var grp=function(ico,n,h){ return '<div class="bl-grp"><span class="bl-obj__e" aria-hidden="true">'+ico+'</span><span class="bl-grp__n">'+n+'</span></div><div class="bl-kids">'+h+'</div>'; };
      var rn=function(k,e,l,n){ var r=by[k]||[k,e,l,nutWeekCount(k,mon),nutTapMax(k),true]; r=r.slice(); if(e) r[1]=e; if(n) r[2]=n; return one(r); };
      list=grp('🥤','Shaker',creaRow(mon)+shakerSubHtml(mon,'colla')+shakerSubHtml(mon,'lait'))
        +grp('🍽️','Nourriture',rn('maison')+shakerSubHtml(mon,'kiwi')+rn('vitd','🫒','Vitamine D3','Huile (vitamine D3)'))
        +grp('🧖','Soin',rn('dents','🪥','Brossage de dents')+rn('skinM','☀️','Skincare matin')+rn('skinS','🌙','Skincare soir')+skinBuyRow()+rn('zinc')+rn('taie','🛏️','Taie d’oreiller')) // ordre d'Adrien (16/12) : la taie en dernier (1 par semaine)
        +rows.filter(function(r){ return ['maison','zinc','vitd','shaker'].indexOf(r[0])<0; }).map(one).join('');
    } else list=creaRow(mon)+rows.map(one).join('');
    return '<section class="bl-obj bl-obj--fold" aria-label="Objectifs de la semaine">'+head+'<div id="blObj">'+creaHtml()+list+'</div></section>';
  }

  // Étiquette d'une macro (règles d'INTAKE : min, cible 70 g / 80 g max pour les lipides, max)
  function macroTag(n,v){
    if(n.kind==='max') return v>n.goal?['au-dessus','bl-warn','is-warn']:['✓ sous le max','bl-pos',''];
    if(n.kind==='target') return v>n.max?['au-dessus','bl-warn','is-warn']:v>n.goal&&n.avgMax==null?['✓ acceptable','bl-pos','']:['✓ cible','bl-pos',''];
    return v>=n.goal?['✓ objectif','bl-pos','']:[Math.round(v/n.goal*100)+NB+'%','',''];
  }
  function macroCell(n,v){
    if(v==null) return '<div class="bl-macro"><div class="bl-macro__n"><i class="bl-dot" style="background:var(--in-'+n.col+')"></i>'+n.lbl+'</div><div class="bl-num bl-macro__v bl-mut">—</div><div class="bl-trk"></div><div class="bl-macro__t">non noté</div></div>';
    var t=macroTag(n,v), ref=n.kind==='target'?n.max:n.goal;
    return '<div class="bl-macro"><div class="bl-macro__n"><i class="bl-dot" style="background:var(--in-'+n.col+')"></i>'+n.lbl+'</div>'
      +'<div class="bl-num bl-macro__v '+(t[1]==='bl-warn'?'bl-warn':'')+'">'+nf(v)+u('/'+n.goal+' g'+(n.kind==='max'?' max':''))+'</div>'
      +'<div class="bl-trk"><i class="'+t[2]+'" style="width:'+Math.min(100,v/ref*100).toFixed(0)+'%;'+(t[2]?'':'background:var(--in-'+n.col+')')+'"></i></div><div class="bl-macro__t '+t[1]+'">'+t[0]+'</div></div>';
  }
  function nutritionHtml(){
    var head='<div class="bl-sec__head"><h2 class="bl-sec__t"><span aria-hidden="true">🍽️</span>Nutrition</h2><button type="button" class="bl-ib" onclick="INTAKE.open()" aria-label="Ouvrir la page Nutrition">›</button></div>';
    var seg='<div class="bl-seg" role="tablist" style="margin-top:10px"><button type="button" role="tab" aria-selected="'+(S.tab==='today')+'" onclick="BILAN.tab(\'today\')">Aujourd’hui</button><button type="button" role="tab" aria-selected="'+(S.tab==='15j')+'" onclick="BILAN.tab(\'15j\')">15 derniers jours</button></div>';
    if(typeof INTAKE==='undefined') return '';
    var N=INTAKE.NUT, BY={}; N.forEach(function(x){ BY[x.k]=INTAKE.goalAt?INTAKE.goalAt(x.k,today(),S.tab==='15j'):x; }); // 15 jours : jugés comme une moyenne
    var body, any=Object.keys(INTAKE.days()).length>0;
    var vals={}, meta='';
    if(S.tab==='15j'){ var w=INTAKE.last15(); ['kcal','glu','prot','lip'].forEach(function(k){ var a=INTAKE.avg(w.start,w.end,k); vals[k]=a.v; if(k==='kcal') meta=a.n+'/15 jours'; }); }
    else { var d=INTAKE.day(today()); ['kcal','glu','prot','lip'].forEach(function(k){ vals[k]=d&&d[k]>0?d[k]:null; }); meta='en cours'; }
    if(dac()) return nutritionDac(BY,vals,any);
    if(!any) body='<div class="bl-empty"><span class="bl-empty__t">Rien reçu de Yazio</span><button type="button" class="bl-btn bl-btn--ghost bl-btn--sm" onclick="BILAN.refresh()">↻ Faire venir mes totaux</button></div>';
    else if(vals.kcal==null) body='<div class="bl-empty"><span class="bl-empty__t">'+(S.tab==='today'?'Aucun repas noté aujourd’hui':'Aucun jour noté sur les 15 derniers jours')+'</span><button type="button" class="bl-btn bl-btn--ghost bl-btn--sm" onclick="BILAN.refresh()">↻ Actualiser</button></div>';
    else body='<div class="bl-kcal"><span class="bl-num bl-kcal__v">'+nf(vals.kcal)+u('/ '+nf(BY.kcal.goal)+' kcal')+'</span><span class="bl-meta">'+meta+'</span></div>'
      +'<div class="bl-trk bl-trk--lg" style="margin-top:12px"><i class="is-kcal" style="width:'+Math.min(100,vals.kcal/BY.kcal.goal*100).toFixed(0)+'%"></i></div>'
      +'<div class="bl-macros">'+macroCell(BY.glu,vals.glu)+macroCell(BY.prot,vals.prot)+macroCell(BY.lip,vals.lip)+'</div>';
    return '<section class="bl-sec">'+head+seg+body+'</section>';
  }

  var TIER={gold:'var(--st-gold)',green:'var(--st-green)',gray:'var(--st-gray)',red:'var(--st-red)',blood:'var(--st-blood)'};
  function sleepZone(m){ return m!=null&&m>=420&&m<=540; }
  function duoHtml(){
    if(dac()) return duoDac();
    var t=today(), mon=rankMonday(t), L='LMMJVSD';
    var pas='';
    if(typeof STEPS!=='undefined'){
      var W=STEPS.week(mon), v0=STEPS.stepsOf(t), goal=50000;
      var mx=Math.max(12000,Math.max.apply(null,W.days.map(function(x){ return x.v||0; })));
      var bars=W.days.map(function(x,i){
        var no=x.fut||x.v==null;
        return '<span class="'+(x.d===t?'is-today':'')+'"><i style="height:'+(no?100:Math.max(6,x.v/mx*100)).toFixed(0)+'%;background:'+(no?'var(--bl-track)':TIER[STEPS.tier(x.v)]||'var(--bl-bar)')+'"></i><em>'+L[i]+'</em></span>';
      }).join('');
      pas='<div><button type="button" class="bl-sec__head" onclick="STEPS.open()"><h2 class="bl-sec__t bl-sec__t--sm"><span aria-hidden="true">👟</span>Pas</h2><span class="bl-mut" aria-hidden="true">›</span></button>'
        +'<div class="bl-num bl-big'+(v0==null?' bl-mut':'')+'">'+(v0==null?'—':nf(v0))+'</div>'
        +'<div class="bl-kv">moy. <b>'+(W.avg==null?'—':nf(W.avg))+'</b> / j</div>'
        +'<div class="bl-kv"><b>'+nf(W.sum)+'</b> / 50'+NB+'000</div>'
        +'<div class="bl-trk" style="margin-top:8px"><i class="'+(W.sum>=goal?'is-done':'')+'" style="width:'+Math.min(100,W.sum/goal*100).toFixed(0)+'%"></i></div>'
        +'<div class="bl-mini bl-mini--tall">'+bars+'</div></div>';
    }
    var som='';
    if(typeof SLEEP!=='undefined'){
      var key=SLEEP._night(), log=DB.sleepLog||{}, nights=[];
      for(var i=6;i>=0;i--){ var k=addD(key,-i), e=log[k]||{}; nights.push({k:k,m:SLEEP._duration(e.bed,e.wake),e:e}); }
      var cur=nights[6], valid=nights.filter(function(n){ return n.m!=null; });
      var avgm=valid.length?Math.round(valid.reduce(function(a,n){ return a+n.m; },0)/valid.length):null;
      var sb=nights.map(function(n,i){
        return '<span class="'+(i===6?'is-today':'')+'"><i style="height:'+(n.m==null?100:Math.min(100,n.m/600*100)).toFixed(0)+'%;background:'+(n.m==null?'var(--bl-track)':sleepZone(n.m)?'var(--bl-sleep-ok)':n.m>540?'var(--bl-sleep-long)':'var(--bl-sleep-ko)')+'"></i><em>'+new Date(addD(n.k,1)+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'narrow'})+'</em></span>';
      }).join('');
      var top=cur.m==null
        ? '<div class="bl-num bl-big bl-mut">—</div>'
        : '<div class="bl-num bl-big">'+hm(cur.m)+(sleepZone(cur.m)?'<span class="bl-zone-ok" aria-label="dans la zone">✓</span>':'')+'</div>';
      som='<div><button type="button" class="bl-sec__head" onclick="SLEEP.open()"><h2 class="bl-sec__t bl-sec__t--sm"><span aria-hidden="true">🌙</span>Sommeil</h2><span class="bl-mut" aria-hidden="true">›</span></button>'+top
        +'<div class="bl-kv">moy. <b>'+(avgm==null?'—':hm(avgm))+'</b></div>'
        +(cur.m==null?'<button type="button" class="bl-edit bl-edit--sm bl-edit--cta" onclick="BILAN.sheet(\'nuit\')">🌙 Noter ma nuit</button>'
          :'<button type="button" class="bl-edit bl-edit--sm" onclick="BILAN.sheet(\'nuit\')" aria-label="Modifier la nuit"><span>'+esc(cur.e.bed)+' → '+esc(cur.e.wake)+'</span><span aria-hidden="true">✎</span></button>')
        +'<div class="bl-mini bl-mini--tall">'+sb+'</div></div>';
    }
    return '<section class="bl-duo">'+pas+som+'</section>';
  }

  /* ── Courbe de poids (SVG + HTML, sans Chart.js — HANDOFF §4) ──
     06/11 (Adrien, pesée quotidienne) : vue « 3 sem. » par défaut ; la ligne pleine PASSE PAR les pesées
     (avant : moyenne glissante → des points au-dessus et en dessous de la ligne) ; la tendance = moyenne des
     5 dernières pesées (bwTrend), en pointillés ; échelle serrée sur les valeurs de la vue ; chaque vue démarre
     à sa 1re pesée, tout à gauche (avant : 3 mois / 6 mois commençaient au milieu). */
  var PERS=[['3w','3 sem.',21],['3m','3 mois',91],['6m','6 mois',182],['all','Saison',0]];
  function niceStep(span){ return span<=2.5?0.5:span<=6?1:span<=12?2:4; }
  function weightModel(per,w,h,noGoal){ // noGoal : carte du Bilan en Courant, la ligne « objectif masse » reste sur la page Poids
    var ws=weights(), end=today(); if(!ws.length) return null;
    var P=PERS.filter(function(x){ return x[0]===per; })[0]||PERS[0];
    var trAll=bwTrend(ws);
    var all=ws.map(function(b,i){ return {d:b.date,v:parseFloat(b.weight_kg),tr:trAll[i].y,t:new Date(b.date+'T12:00:00').getTime()}; });
    var data=P[2]?all.filter(function(p){ return p.d>addD(end,-P[2]); }):all;
    if(data.length<2) data=all.slice(-Math.min(all.length,5)); // vue trop vide : les dernières pesées
    var sa=SAISONS[0], sb=SAISONS[1];
    var vals=[]; data.forEach(function(p){ vals.push(p.v,p.tr); });
    var lo=Math.min.apply(null,vals), hi=Math.max.apply(null,vals);
    var showGoal=!noGoal&&(per==='all'||per==='6m'||sa.cible<=hi+0.6);
    if(showGoal) hi=Math.max(hi,sa.cible);
    var pad=Math.max(0.3,(hi-lo)*0.12), y0=lo-pad, y1=hi+pad;
    if(y1-y0<1.5){ var mid=(y0+y1)/2; y0=mid-0.75; y1=mid+0.75; }
    var st=niceStep(y1-y0); y0=Math.floor(y0/st)*st; y1=Math.ceil(y1/st)*st;
    var t0=data[0].t, T=Math.max(86400000,data[data.length-1].t-t0);
    var xl=dac()?2.5:6, X=function(t){ return xl+(t-t0)/T*(w-6-xl); }, Y=function(v){ return h-(v-y0)/(y1-y0)*h; };
    var pts=data.map(function(p,k){
      var x=X(p.t), y=Y(p.v);
      return {x:x,y:y,v:p.v,tr:p.tr,d:p.d,lx:(x/w*100).toFixed(2),ty:(y/h*100).toFixed(2),dl:k>0?sgn(p.v-data[k-1].v,1):''};
    });
    var path=function(a){ return a.map(function(p,i){ return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1); }).join(' '); };
    var line=path(pts.map(function(p){ return [p.x,p.y]; }));
    var tline=path(data.map(function(p){ return [X(p.t),Y(p.tr)]; }));
    var grid=[]; for(var v=y0;v<=y1+1e-9;v+=st) grid.push([(Y(v)/h*100).toFixed(1),st<1?fr(v,1):String(Math.round(v))]);
    var ax=[];
    if(per==='3w'){ // un repère par semaine, en partant de la dernière pesée
      for(var k=0;k<5;k++){ var tt=data[data.length-1].t-k*7*86400000; if(tt<t0-43200000) break; ax.unshift([(X(tt)/w*100).toFixed(1),dshort(ymd(new Date(tt)))]); }
    } else { // repères de mois (au plus 5), à leur vraie date
      var m=new Date(data[0].d+'T12:00:00'); m.setDate(1); m.setMonth(m.getMonth()+1);
      var months=[]; while(m.getTime()<=data[data.length-1].t){ months.push(ymd(m)); m.setMonth(m.getMonth()+1); }
      var every=Math.max(1,Math.ceil(months.length/5));
      months.forEach(function(ms,i){ if((months.length-1-i)%every===0) ax.push([(X(new Date(ms+'T12:00:00').getTime())/w*100).toFixed(1),mshort(ms)]); });
    }
    var inR=function(v){ return v>=y0&&v<=y1; };
    return {pts:pts,line:line,tline:tline,area:line+' L'+pts[pts.length-1].x.toFixed(1)+' '+h+' L'+pts[0].x.toFixed(1)+' '+h+' Z',
      y76:showGoal&&inR(sa.cible)?Y(sa.cible):null,y68:inR(sb.cible)?Y(sb.cible):null,grid:grid,ax:ax,h:h,w:w,dots:pts.length<=45,
      trend:trAll[trAll.length-1].y};
  }
  function chartHtml(md,selIdx,lg){
    if(dac()) return chartDac(md,selIdx,lg);
    var sel=selIdx!=null&&md.pts[selIdx]?md.pts[selIdx]:null, c=lg?'psel':'sel', last=md.pts[md.pts.length-1];
    return '<div class="bl-chart'+(lg?' bl-chart--lg':'')+'">'
      +(lg?md.grid.map(function(g){ return '<i class="bl-chart__grid" style="top:'+g[0]+'%"></i><span class="bl-chart__yl" style="top:'+g[0]+'%">'+g[1]+'</span>'; }).join(''):'')
      +'<svg viewBox="0 0 '+md.w+' '+md.h+'" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="bl-area-'+c+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--acc);stop-opacity:.22"/><stop offset="1" style="stop-color:var(--acc);stop-opacity:0"/></linearGradient></defs>'
      +(md.y76!=null?'<line class="bl-chart__goal" x1="0" x2="'+md.w+'" y1="'+md.y76.toFixed(1)+'" y2="'+md.y76.toFixed(1)+'"/>':'')
      +(lg&&md.y68!=null?'<line class="bl-chart__target" x1="0" x2="'+md.w+'" y1="'+md.y68.toFixed(1)+'" y2="'+md.y68.toFixed(1)+'"/>':'')
      +'<path class="bl-chart__area" style="fill:url(#bl-area-'+c+')" d="'+md.area+'"/><path class="bl-chart__trend" d="'+md.tline+'"/><path class="bl-chart__line" d="'+md.line+'"/></svg>'
      +(md.y76!=null?'<span class="bl-chart__tag" style="top:'+(md.y76/md.h*100).toFixed(1)+'%">objectif masse '+SAISONS[0].cible+' kg</span>':'')
      +md.pts.map(function(p,i){ return (md.dots||i===md.pts.length-1)?'<i class="bl-chart__dot'+(i===md.pts.length-1?' bl-chart__dot--last':'')+'" style="left:'+p.lx+'%;top:'+p.ty+'%"></i>':''; }).join('')
      +(sel?'<i class="bl-chart__v" style="left:'+sel.lx+'%"></i><i class="bl-chart__ring" style="left:'+sel.lx+'%;top:'+sel.ty+'%"></i>':'')
      +'<button type="button" class="bl-chart__hit" data-c="'+c+'" onclick="BILAN.pick(event,this)" aria-label="Lire une pesée sur la courbe"></button></div>';
  }
  function axHtml(md,lg){ if(dac()) return axDac(md,lg); return '<div class="bl-ax bl-ax--abs'+(lg?' bl-ax--lg':'')+'">'+md.ax.map(function(a){ return '<span style="left:'+a[0]+'%">'+a[1]+'</span>'; }).join('')+'</div>'; }
  function legHtml(md,lg){
    return '<div class="bl-leg"><span><i class="bl-leg__line"></i>pesées</span><span><i class="bl-leg__trend"></i>tendance (5 dernières)</span>'
      +(md.y76!=null?'<span><i style="background:var(--acc);height:2px"></i>masse '+SAISONS[0].cible+' kg</span>':'')
      +(lg&&md.y68!=null?'<span><i style="background:var(--bl-target);height:2px"></i>sèche '+SAISONS[1].cible+' kg</span>':'')+'</div>';
  }
  function rateTxt(){ var R=bwRate(weights()); return R?'<span class="'+rCls(R.rate)+'" style="font-weight:800">'+sgn(R.rate,2)+' kg/sem</span>':''; }
  function readHtml(md,selIdx,withDelta){
    if(dac()) return readDac(md,selIdx);
    var sel=selIdx!=null?md.pts[selIdx]:null;
    if(!sel) return '<div class="bl-read"><span>Tendance <span class="bl-num" style="font-size:18px">'+(md.trend==null?'—':fr(md.trend,1)+' kg')+'</span></span>'+rateTxt()+'</div>';
    return '<div class="bl-read" aria-live="polite"><span class="bl-read__d"><span class="bl-mut">'+dlab(sel.d)+'</span><span class="bl-num" style="font-size:18px">'+fr(sel.v,1)+' kg</span>'+(withDelta&&sel.dl?'<span class="bl-mut" style="font-size:12px">'+sel.dl+'</span>':'')+'<span class="bl-mut" style="font-size:12px">tend. '+fr(sel.tr,1)+'</span></span>'
      +'<button type="button" class="bl-ib" style="margin-right:-10px" onclick="BILAN.unpick(\''+(withDelta?'psel':'sel')+'\')" aria-label="Fermer la lecture">✕</button></div>';
  }
  function weightHtml(){
    if(dac()) return weightDac();
    var ws=weights(), inner;
    if(ws.length<2) inner='<div class="bl-empty"><span class="bl-empty__t">'+(ws.length?'Encore une pesée pour tracer la courbe':'Aucune pesée pour l’instant')+'</span></div>';
    else { var md=weightModel('3w',350,150); inner=readHtml(md,S.sel,false)+chartHtml(md,S.sel,false)+axHtml(md,false)+legHtml(md,false); }
    return '<section class="bl-sec"><button type="button" class="bl-sec__head" onclick="BILAN.go(\'poids\')"><h2 class="bl-sec__t"><span aria-hidden="true">⚖️</span>Poids &amp; corps</h2><span class="bl-mut" style="font-weight:800;font-size:16px;padding-right:12px" aria-hidden="true">›</span></button>'+inner
      +'<div class="bl-actions"><button type="button" class="bl-btn bl-btn--primary" onclick="BILAN.sheet(\'pesee\')">+ Pesée</button><button type="button" class="bl-btn bl-btn--ghost" onclick="BILAN.sheet(\'mensu\')">📏 Mensurations</button></div></section>';
  }

  function notesHtml(B0,curWs){
    var sa=saison(), rows=[];
    function det(B){ return B.salleOff?'❄️ semaine gelée':fmtSeances(B.salle)+'/'+B.goal+' séance'+(B.goal>1?'s':''); }
    // 07/12 (Adrien : « dans mon récap des notes j'ai même pas la semaine ») : une semaine sans séance avait été cachée
    // (avant la v5, elle n'avait pas vraiment de note). Dès la v5 (nutrition, pas, nuits), toute semaine a une note → affichée.
    function shown(B){ return !!(B&&(B.salle||B.v===5)); }
    // 09/11 (Adrien : « pas de spoil ») : plus de « Cette semaine » en tête — elle n'est pas finie. La semaine écoulée
    // reste cachée (🔒) tant que son bilan n'a pas été ouvert : il se découvre dans le bilan du dimanche soir.
    var ws=rankAddDays(curWs,-7), B=bilanNoteWeek(ws);
    if(shown(B)){
      var pend=null; try{ pend=wrPendingWeekRaw(); }catch(e){}
      if(pend===ws){ var rdy=false; try{ rdy=wrDataReady(ws); }catch(e){} var wi=rdy?null:wrWaitInfo(ws); rows.push(['Sem. du '+dshort(ws),rdy?'bilan à découvrir':wi.lbl+', puis ton bilan',0,rdy?"wrOpen('"+ws+"')":wi.act,true]); }
      else rows.push(['Sem. du '+dshort(ws),det(B)+(B.graved?' · gravée':''),B.note,"BILAN.note('"+ws+"')"]);
    }
    var t=today(), pm=new Date(parseInt(t.slice(0,4),10),parseInt(t.slice(5,7),10)-2,1), pmk=pm.getFullYear()+'-'+String(pm.getMonth()+1).padStart(2,'0');
    var M=null; try{ M=bilanNoteMonth(pmk); }catch(e){}
    if(M&&M.salle) rows.push([mrMonthLabel(pmk),'mois · '+M.salle+' séances',M.note,"mrOpen('"+pmk+"',true)"]);
    var older=[], season=rankCurrentSeason();
    for(var j=2;j<=30;j++){ var w2=rankAddDays(curWs,-7*j); if(season&&w2<season.start) break; var B2=bilanNoteWeek(w2); if(shown(B2)&&saison(w2).id!==saison(rankAddDays(w2,7)).id) older.push(['Saison 1 · Prise de masse','archivée, relisible',null,'']); if(shown(B2)) older.push(['Sem. du '+dshort(w2),det(B2)+(B2.graved?' · gravée':''),B2.note,"BILAN.note('"+w2+"')"]); }
    if(dac()) return notesDac(rows,older);
    if(S.allw) rows=rows.concat(older);
    var row=function(r){ if(r[2]==null) return '<div class="bl-nsep">'+r[0]+' <span class="bl-mut">· '+r[1]+'</span></div>'; return '<button type="button" class="bl-nrow" onclick="'+r[3]+'"><div style="min-width:0"><div class="bl-nrow__n">'+r[0]+'</div><div class="bl-nrow__s">'+r[1]+'</div></div><div class="bl-num bl-nrow__v"'+(r[4]?'':' style="color:var(--bl-note-'+noteN(r[2])+')"')+'>'+(r[4]?'<span aria-label="note cachée">🔒</span>':fr(r[2],1)+u('/20'))+'<span class="bl-mut bl-nrow__a" aria-hidden="true">›</span></div></button>'; };
    return '<button type="button" class="bl-fold" aria-expanded="'+S.notes+'" aria-controls="blNotes" onclick="BILAN.toggle(\'notes\')"><span aria-hidden="true" style="font-size:18px">🏆</span><span>Notes</span><span class="bl-fold__i" aria-hidden="true">›</span></button>'
      +(S.notes?'<div class="bl-notes" id="blNotes">'+rows.map(row).join('')+(older.length?'<button type="button" class="bl-more" onclick="BILAN.toggle(\'allw\')">'+(S.allw?'Moins ▴':'Toutes les semaines ▾')+'</button>':'')+'</div>':'');
  }

  // Icônes fines de la carte de Melati à la place de ses emoji (courant.js fait l'échange)
  document.addEventListener('DOMContentLoaded',function(){ if(window.dacAddIcons) dacAddIcons({'💌':['mailheart','#FF8CC8'],'💫':['sparkle','#FF8CC8'],'💃':['note8','#3EDBC9'],'🧪':['zap','#3FD9FF']},{
    mailheart:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M12 15.2 8.9 12.2a1.9 1.9 0 0 1 3.1-2.1 1.9 1.9 0 0 1 3.1 2.1Z"/>',note8:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'}); });
  function melatiHtml(){
    if(typeof PV==='undefined') return '';
    if(dac()) return foldDac('mel','bilanPartner','flower','#FF8CC8','Progression de Melati','')+'<div class="bl-mel" id="bilanPartner"'+(S.mel?'':' hidden')+'></div>';
    return '<button type="button" class="bl-fold" aria-expanded="'+S.mel+'" aria-controls="bilanPartner" onclick="BILAN.toggle(\'mel\')"><span aria-hidden="true" style="font-size:20px">🌸</span><span>Progression de Melati</span><span class="bl-fold__i" aria-hidden="true">›</span></button>'
      +'<div class="bl-mel" id="bilanPartner"'+(S.mel?'':' hidden')+'></div>';
  }

  /* ══════════ ONGLES (16/12, Adrien) : petit encadré tout en bas de la page + feuille « progression » ══════════
     Données : DB.ongles (app-7-bilans.js, ongGet / ongSet). Ton neutre : ni rouge, ni série de jours à ne pas casser. */
  function ongCtl(d){ // Non / Oui, puis doigts et intensité — même bloc dans l'encadré et dans la feuille
    var e=ongGet(d), yes=!!(e&&e.n), b=function(on,act,t){ return '<button type="button" aria-pressed="'+!!on+'" onclick="BILAN.ong(\''+d+'\',\''+act+'\')">'+t+'</button>'; };
    var h='<div class="bl-ong__b" role="group" aria-label="Tu t’es rongé les ongles ?">'+b(e&&!e.n,'non','Non')+b(yes,'oui','Oui')+'</div>';
    if(!yes) return h;
    return h+'<div class="bl-ong__r"><span class="bl-ong__l">Combien de doigts ?</span><span class="bl-ong__st"><button type="button" class="bl-cday__b" onclick="BILAN.ong(\''+d+'\',\'moins\')" aria-label="Un doigt de moins"'+(e.n<=1?' disabled':'')+'>−</button><span class="bl-cday__n" aria-live="polite">'+e.n+'</span><button type="button" class="bl-cday__b" onclick="BILAN.ong(\''+d+'\',\'plus\')" aria-label="Un doigt de plus"'+(e.n>=10?' disabled':'')+'>+</button></span></div>'
      +'<div class="bl-ong__l bl-ong__l--i">Intensité</div><div class="bl-ong__b bl-ong__b--3" role="group" aria-label="Intensité">'+[1,2,3].map(function(i){ return b(e.i===i,'i'+i,ONG_LVL[i]); }).join('')+'</div>'
      +'<p class="bl-ong__h">'+(['Choisis ce qui s’en rapproche le plus.','Juste le bord qui dépassait.','L’ongle est bien raccourci.','Peau touchée, ça fait mal ou ça saigne.'][e.i||0])+'</p>';
  }
  function onglesHtml(){
    var d=creaNowDay(), e=ongGet(d), D=dac(), ttl=(D?chip('hand','#71FFB4'):'<span aria-hidden="true">✋</span>')+'<b>Ongles</b><small>'+(d===today()?'aujourd’hui':'hier soir')+'</small>'+(D?ci('chev','s'):'<span class="bl-fold__i" aria-hidden="true">›</span>');
    return '<section class="bl-ong" aria-label="Ongles"><button type="button" class="bl-ong__t" onclick="BILAN.sheet(\'ongles\')">'+ttl+'<span class="bl-sr"> : voir ma progression</span></button>'
      +'<p class="bl-ong__q">'+(e&&!e.n?'Noté : aucun doigt rongé.':'Tu t’es rongé les ongles ?')+'</p>'+(D?dacz(ongCtl(d)):ongCtl(d))+'</section>';
  }
  function ongSheetHtml(head){
    var now=creaNowDay(), W=ongWeeks(8), h=dac()?head(chip('hand','#71FFB4')+'Ongles'):head('✋ Ongles');
    if(W.length) h+='<table class="bl-ong__w"><thead><tr><th scope="col">Semaine</th><th scope="col">Soirs sans</th><th scope="col">Doigts rongés</th></tr></thead><tbody>'
      +W.map(function(w){ return '<tr><th scope="row">'+(w.ws===rankMonday(now)?'Cette semaine':'Du '+dshort(w.ws))+'</th><td>'+w.sans+'<small> / '+w.rep+'</small>'+'</td><td>'+w.doigts+'</td></tr>'; }).join('')+'</tbody></table>'
      +'<p class="bl-ong__h">Seuls les soirs où tu as répondu comptent.</p>';
    else h+='<p class="bl-ong__h" style="margin-top:14px">Ta progression par semaine s’affichera ici dès ta première réponse.</p>';
    h+='<div class="bl-lbl" style="margin-top:22px">Jour par jour</div>';
    for(var j=0;j<14;j++){
      var d=addD(now,-j); if(d<ONG_FROM) break;
      var e=ongGet(d), on=S.ongD===d;
      h+='<div class="bl-ong__d"><button type="button" class="bl-ong__dr" aria-expanded="'+on+'" onclick="BILAN.ongDay(\''+d+'\')"><span>'+(d===today()?'Aujourd’hui':dlab(d))+'</span><em>'+(!e?'pas noté':e.n?e.n+' doigt'+(e.n>1?'s':'')+(e.i?' · '+ONG_LVL[e.i].toLowerCase():''):'aucun')+'</em></button>'
        +(on?'<div class="bl-ong__e">'+ongCtl(d)+(e?'<button type="button" class="bl-btn bl-btn--ghost bl-btn--sm bl-ong__x" onclick="BILAN.ong(\''+d+'\',\'del\')">Effacer la réponse</button>':'')+'</div>':'')+'</div>';
    }
    return h;
  }

  function render(){
    var host=$('bilanPage'); if(!host) return;
    try{ if(typeof INTAKE!=='undefined'&&INTAKE.syncGoals) INTAKE.syncGoals(); }catch(e){}
    try{ creaFixWeek1123(); }catch(e){}
    var curWs=rankMonday(today()), B0=bilanNoteWeek(curWs);
    var wrp=typeof WRAPPED!=='undefined'?WRAPPED.bilan():'';
    if(dac()) host.innerHTML=wrp+alertsHtml()+'<div class="bl-topcard">'+situationHtml()+'<hr class="bl-hr">'+objectivesHtml(B0)+'</div>'+nutritionHtml()+duoHtml()+weightHtml()+'<section class="cb-sec cb-sec--l cb-rows">'+notesHtml(B0,curWs)+melatiHtml()+'</section>'+onglesHtml();
    else host.innerHTML=wrp+alertsHtml()+'<div class="bl-topcard">'+situationHtml()+'<hr class="bl-hr">'+objectivesHtml(B0)+'</div>'+nutritionHtml()+'<hr class="bl-hr">'+duoHtml()+'<hr class="bl-hr">'+weightHtml()+'<hr class="bl-hr">'+notesHtml(B0,curWs)+'<hr class="bl-hr">'+melatiHtml()+onglesHtml();
    S.pop=null;
    try{ if(typeof PV!=='undefined'&&S.mel) PV.render(); }catch(e){ console.warn('[MASSUP] PV:',e); }
    if(S.screen) renderScreen();
    if(S.sheet) renderSheet();
    if(!(typeof WRAPPED!=='undefined'&&WRAPPED.pending())&&!autoNews()) autoNight();
  }

  /* ══════════ ESPACE POIDS (plein écran) ══════════ */
  function top(t,sub,right){ return '<div class="bl-top"><button type="button" class="bl-ib bl-ib--fill" onclick="BILAN.back()" aria-label="Fermer">✕</button><div style="min-width:0"><h1 class="bl-top__t">'+t+'</h1>'+(sub?'<span class="bl-top__s">'+sub+'</span>':'')+'</div>'+(right||'<span></span>')+'</div>'; }
  function poidsHtml(){
    var ws=weights(), last=ws[ws.length-1], prev=ws[ws.length-2], L=bodyMeasList();
    var measEmpty='<section class="bl-sec"><div class="bl-sec__head"><h2 class="bl-sec__t"><span aria-hidden="true">📏</span>Mensurations</h2></div><div class="bl-empty"><span>Point de départ avant la sèche du 4 janvier.</span><button type="button" class="bl-btn bl-btn--ghost bl-btn--sm" onclick="BILAN.sheet(\'mensu\')">+ Mesurer</button></div></section>';
    if(!last) return top('⚖️ Poids &amp; corps')+'<section class="bl-sec"><div class="bl-empty"><span class="bl-empty__t">Aucune pesée pour l’instant</span><button type="button" class="bl-btn bl-btn--primary" onclick="BILAN.sheet(\'pesee\')">+ Première pesée</button></div></section><hr class="bl-hr">'+(L.length?measHtml(L):measEmpty);
    var cur=parseFloat(last.weight_kg), R=bwRate(ws), tr=bwTrend(ws), t=today();
    var n7=ws.filter(function(b){ return b.date>addD(t,-7); }).length;
    var d30=R?R.rate/7*30:null, first=ws[0], tot=cur-parseFloat(first.weight_kg);
    var stat=function(l,v,s,cls){ return '<div><div class="bl-lbl">'+l+'</div><div class="bl-num bl-stats__v '+(cls||'')+'">'+v+'</div><div class="bl-stats__s">'+s+'</div></div>'; };
    var h=top('⚖️ Poids &amp; corps')
      +'<section class="bl-sec" style="padding-top:26px"><div class="bl-lbl">Dernière pesée · '+dlab(last.date)+'</div>'
      +'<div class="bl-num" style="font-size:68px;margin-top:10px"><span class="bl-hero-txt">'+fr(cur,1)+'</span>'+u('kg')+'</div>'
      +(prev?'<div style="font-size:13px;font-weight:800;margin-top:10px"><span class="'+dCls(cur-prev.weight_kg)+'">'+sgn(cur-prev.weight_kg,1)+' kg</span> <span class="bl-mut">vs '+dlab(prev.date)+'</span></div>':'')
      +'<div class="bl-stats">'
      +stat('Tendance',fr(tr[tr.length-1].y,1)+u('kg'),'moy. 5 pesées')
      +stat('Rythme',R?sgn(R.rate,2):'—',(seche()?'kg/sem · vise −0,35 à −0,55':stab()?'vise stable':'kg/sem · 4 sem.'),R?rCls(R.rate):'')
      +stat('Pesées',n7+u('/7 j'),'objectif 3+'+(n7>=3?' ✓':''))
      +stat('30 jours',d30==null?'—':sgn(d30,1)+u('kg'),d30==null?'pas assez de pesées':'au rythme actuel',d30==null?'':dCls(d30))
      +stat('Saison',sgn(tot,1)+u('kg'),'depuis '+dshort(first.date),tot>=0?'bl-pos':'bl-neg')
      +stat('Sèche',SAISONS[1].gras+u('% gras'),SAISONS[1].cible+' kg · 1 juin')
      +'</div></section><hr class="bl-hr">';
    // Frise masse → sèche (dates des saisons)
    var a=SAISONS[0], b=SAISONS[1], span=days(a.start,b.end), done=Math.max(0,Math.min(days(a.start,a.end),days(a.start,t)));
    var rest=Math.max(0,days(a.start,a.end)-done), sec=days(b.start,b.end), now=Math.max(0,Math.min(100,days(a.start,t)/span*100));
    var trv=tr[tr.length-1].y, reached=trv>=a.cible;
    h+='<section class="bl-sec"><div class="bl-sec__head" style="min-height:0"><h2 class="bl-sec__t bl-sec__t--sm">Prise de masse → sèche</h2><span class="bl-pos" style="font-size:12px;font-weight:800">J-'+Math.max(0,days(t,b.start))+'</span></div>'
      +'<div class="bl-tl" aria-hidden="true" style="grid-template-columns:'+done+'fr '+(rest||0.001)+'fr '+sec+'fr"><span></span><span></span><span></span></div><div class="bl-tl__now"><i style="left:'+now.toFixed(1)+'%"></i></div>'
      +'<div class="bl-tl__l"><div><div>Masse · fin '+dshort(a.end)+'</div><div class="bl-mut" style="margin-top:3px">'+a.cible+' kg '+(reached?'✓ atteint':'visés · encore '+fr(a.cible-trv,1))+'</div></div><div style="text-align:right"><div>Sèche · '+dshort(b.start)+' → '+dshort(b.end)+'</div><div class="bl-mut" style="margin-top:3px">'+b.cible+' kg · '+b.gras+' % de gras</div></div></div></section><hr class="bl-hr">';
    if(ws.length>=2){
      var md=weightModel(S.per,320,220);
      h+='<section class="bl-sec"><div class="bl-sec__head"><h2 class="bl-sec__t"><span aria-hidden="true">📈</span>Courbe</h2></div>'
        +'<div class="bl-seg" role="tablist" style="margin-top:8px">'+PERS.map(function(x){ return '<button type="button" role="tab" aria-selected="'+(S.per===x[0])+'" onclick="BILAN.per(\''+x[0]+'\')">'+x[1]+'</button>'; }).join('')+'</div>'
        +'<div style="margin-top:10px">'+readHtml(md,S.psel,true)+'</div>'+chartHtml(md,S.psel,true)+axHtml(md,true)
        +legHtml(md,true)+'</section><hr class="bl-hr">';
    }
    var all=ws.slice().reverse(), list=all.slice(0,S.pall?all.length:6);
    h+='<section class="bl-sec"><div class="bl-sec__head"><h2 class="bl-sec__t"><span aria-hidden="true">📋</span>Pesées</h2><span class="bl-meta">'+ws.length+' au total</span></div>'
      +list.map(function(b,k){
        var p=all[k+1], dv=p?Math.round((b.weight_kg-p.weight_kg)*10)/10:0;
        if(S.conf===b.date) return '<div class="bl-confirm"><span>Supprimer '+fr(parseFloat(b.weight_kg),1)+' kg ?</span><button type="button" class="bl-btn bl-btn--ghost bl-btn--sm" onclick="BILAN.conf(null)">Annuler</button><button type="button" class="bl-btn bl-btn--danger bl-btn--sm" onclick="BILAN.delW(\''+b.date+'\')">Supprimer</button></div>';
        return '<div class="bl-prow"><span class="bl-prow__d">'+dlab(b.date)+'</span><span class="bl-num" style="font-size:18px">'+fr(parseFloat(b.weight_kg),1)+u('kg')+'</span><span class="bl-prow__dl '+(dv>0?'bl-pos':dv<0?'bl-neg':'bl-mut')+'">'+(p?(dv===0?'=':sgn(dv,1)):'')+'</span><button type="button" class="bl-ib" onclick="BILAN.conf(\''+b.date+'\')" aria-label="Supprimer la pesée du '+dlab(b.date)+'">🗑</button></div>';
      }).join('')
      +(all.length>6?'<button type="button" class="bl-more" onclick="BILAN.toggle(\'pall\')">'+(S.pall?'Moins ▴':'Tout l’historique ▾')+'</button>':'')+'</section><hr class="bl-hr">';
    h+=(L.length?measHtml(L):measEmpty);
    h+='<div class="bl-sticky"><button type="button" class="bl-btn bl-btn--primary bl-btn--block" style="min-height:54px;font-size:16px" onclick="BILAN.sheet(\'pesee\')">+ Nouvelle pesée</button></div>';
    return h;
  }
  /* ── Page Poids et corps, Courant (16/12, Adrien : « tous les éléments, mais pas assez bien hiérarchisé ») : gabarit des pages
     Pas · Sommeil · Nutrition. 1) la tendance et la courbe ; 2) l'objectif de la saison ; 3) trois chiffres ; 4) le reste replié :
     pesées (suppression), mensurations (saisie, historique), saisons. Mêmes données, mêmes actions que poidsHtml. */
  function foldPds(k,ico,col,t,sub,v,html){
    return '<div class="pds-f" data-dcd-b="'+k+'"><button type="button" class="dcd-row" aria-expanded="'+!!S[k]+'" onclick="BILAN.toggle(\''+k+'\')">'+chip(ico,col)+'<span class="dcd-row__n">'+t+(sub?'<small>'+sub+'</small>':'')+'</span>'+(v?'<b class="dcd-row__v">'+v+'</b>':'')+ci('chev','s cb-turn')+'</button>'+(S[k]?'<div class="pds-in" data-dcd-b="'+k+'In">'+html+'</div>':'')+'</div>';
  }
  function confPds(q,no,yes){ return '<div class="pds-conf"><span>'+q+'</span><button type="button" onclick="'+no+'">Annuler</button><button type="button" class="del" onclick="'+yes+'">Supprimer</button></div>'; }
  function pdsHero(ws){
    var D=DACD, last=ws[ws.length-1], R=bwRate(ws), tr=bwTrend(ws), trv=tr[tr.length-1].y, two=ws.length>=2, md=two?weightModel(S.per,CBP[0],CBP[1]):null;
    var s=md&&S.psel!=null?md.pts[S.psel]:null, kg=parseFloat(last.weight_kg), h;
    if(s) h='<div class="dcd-hero__h"><span class="dcd-lab">'+dlab(s.d)+' · tendance '+fr(s.tr,1)+'</span><button type="button" class="dcd-ib dcd-ib--sm" onclick="BILAN.unpick(\'psel\')" aria-label="Revenir à la tendance">'+D.ico('x')+'</button></div>'
      +'<div class="dcd-hero__v" aria-live="polite">'+D.big(fr(s.v,1),s.v,'d1','kg')+(s.dl?'<span class="dcd-delta lab">'+s.dl+' kg</span>':'')+'</div>';
    else h='<div class="dcd-hero__h"><span class="dcd-lab pds-k'+(two?' is-tr':'')+'">'+(two?'Tendance':'Pesée')+'</span><span class="dcd-lab pds-k is-dot">'+dlab(last.date)+(two?' <b>'+fr(kg,1)+'</b>':'')+'</span></div>'
      +'<div class="dcd-hero__v">'+D.big(fr(two?trv:kg,1),two?trv:kg,'d1','kg')+(R?'<span class="dcd-delta '+rCls(R.rate)+'">'+sgn(R.rate,2)+NB+'kg / sem.'+(seche()?'<small>vise −0,35 à −0,55</small>':stab()?'<small>vise stable</small>':'')+'</span>':'')+'</div>';
    return D.hero('<div class="bl-read">'+h+'</div>'+(two?chartDac(md,S.psel,true)+axDac(md,true)
      +'<div class="pds-seg">'+D.seg(PERS.map(function(x){ return [x[0],x[1],S.per===x[0],"BILAN.per('"+x[0]+"')"]; }))+'</div>':'<p class="dcd-sub">Encore une pesée pour tracer la courbe.</p>'));
  }
  // La saison en cours face à son objectif : ce qu'il reste, la jauge depuis le poids de départ, l'échéance
  function pdsGoal(ws){
    var sa=saison(), tr=bwTrend(ws), n=ws.length, trv=tr[n-1].y, up=sa.id==='masse', i0=0, t=today();
    for(var i=0;i<n;i++) if(ws[i].date<=sa.start) i0=i; // départ = la tendance au début de la saison (sinon la 1re pesée)
    var v0=i0||ws[0].date<=sa.start?tr[i0].y:parseFloat(ws[0].weight_kg), left=Math.round((up?sa.cible-trv:trv-sa.cible)*10)/10, span=up?sa.cible-v0:v0-sa.cible;
    if(stab()){ // tenir une zone, pas atteindre un chiffre : où est la tendance entre les deux bornes
      var z=SAISON.STAB.poids, rv=Math.round((WK.stabNow()||trv)*10)/10, inz=rv>=z[0]&&rv<=z[1], p=Math.max(2,Math.min(98,(rv-z[0]+0.5)/(z[1]-z[0]+1)*100));
      return '<div class="dcd-card pds-goal" data-dcd-b="goal"><div class="dcd-ch"><h3>'+SAISON.STAB.lbl+'</h3><small>J-'+days(t,SAISONS[1].start)+'</small></div>'
        +'<div class="pds-goal__v"><b class="'+(inz?'bl-pos':'')+'">'+(inz?'Dans la zone':rv>z[1]?'Au-dessus':'En dessous')+'</b></div>'
        +'<div class="pds-zone" aria-hidden="true"><i></i><u style="left:'+p.toFixed(1)+'%"></u></div>'
        +'<div class="pds-goal__l"><span>moy. 7 jours <b>'+fr(rv,1)+' kg</b></span><span>vise <b>'+zoneTxt()+'</b></span></div></div>';
    }
    var pct=left<=0?100:span>0?Math.max(0,Math.min(100,(1-left/span)*100)):0, j=up?days(t,SAISONS[1].start):days(t,sa.end);
    return '<div class="dcd-card pds-goal" data-dcd-b="goal"><div class="dcd-ch"><h3>'+sa.lbl+'</h3>'+(j>0?'<small>J-'+j+'</small>':'')+'</div>'
      +'<div class="pds-goal__v">'+(left>0?'<b'+edge(fr(left,1))+'>'+DACD.num(fr(left,1),left,'d1','left')+'<small>kg</small></b><span>avant l’objectif</span>':'<b class="bl-pos">Objectif atteint</b>')+'</div>'
      +'<div class="dcd-trk"><i style="width:'+pct.toFixed(0)+'%"></i></div>'
      +'<div class="pds-goal__l"><span>'+fr(v0,1)+' kg</span><span><b>'+sa.cible+' kg</b> le '+dshort(sa.end)+'</span></div></div>';
  }
  function pdsStats(ws){
    var R=bwRate(ws), d30=R?R.rate/7*30:null, first=ws[0], tot=parseFloat(ws[ws.length-1].weight_kg)-parseFloat(first.weight_kg), n7=ws.filter(function(b){ return b.date>addD(today(),-7); }).length;
    var kg=function(v){ return sgn(v,1); };
    return DACD.stats([['Sur 30 jours',d30==null?'—':kg(d30),d30==null?'':'kg',null,'',d30==null?'':dCls(d30)],['Depuis '+mshort(first.date),ws.length<2?'—':kg(tot),ws.length<2?'':'kg',null,'',ws.length<2?'':tot>=0?'bl-pos':'bl-neg'],['Pesées · 7 j',String(n7),'/ 3',n7,'int',n7>=3?'bl-pos':'']]);
  }
  function pdsList(ws){
    var all=ws.slice().reverse(), list=all.slice(0,S.pall?all.length:6);
    return list.map(function(b,k){
        var p=all[k+1], dv=p?Math.round((b.weight_kg-p.weight_kg)*10)/10:0;
        if(S.conf===b.date) return confPds(fr(parseFloat(b.weight_kg),1)+NB+'kg ?','BILAN.conf(null)',"BILAN.delW('"+b.date+"')");
        return '<div class="pds-w"><span>'+dlab(b.date)+'</span><b>'+fr(parseFloat(b.weight_kg),1)+'</b><em class="'+(dv===0?'bl-mut':dCls(dv))+'">'+(p?(dv===0?'=':sgn(dv,1)):'')+'</em><button type="button" class="pds-del" onclick="BILAN.conf(\''+b.date+'\')" aria-label="Supprimer la pesée du '+dlab(b.date)+'">'+ci('trash','s')+'</button></div>';
      }).join('')+(all.length>6?'<button type="button" class="pds-more" onclick="BILAN.toggle(\'pall\')">'+(S.pall?'Moins':'Tout l’historique')+'</button>':'');
  }
  function pdsMeas(L){
    var last=L[L.length-1];
    var h='<div class="pds-m">'+BODY_MEAS.map(function(M){
        var cur=last.v[M.k], first=null; for(var i=0;i<L.length;i++){ if(L[i].v[M.k]!=null){ first=L[i]; break; } }
        var d=(cur!=null&&first&&first.date!==last.date)?Math.round((cur-first.v[M.k])*10)/10:null;
        return '<div><span>'+M.l+'</span><b>'+(cur!=null?fr(cur,1)+'<small>cm</small>':'—')+'</b><em class="'+(d==null||d===0?'bl-mut':(seche()&&M.k==='taille')?(d<0?'bl-pos':'bl-neg'):!M.up?'bl-mut':d>0?'bl-pos':'bl-neg')+'">'+(d==null?'point de départ':sgn(d,1)+' <i>depuis le '+dshort(first.date)+'</i>')+'</em></div>'; }).join('')+'</div>'
      +'<button type="button" class="dcd-btn" onclick="BILAN.sheet(\'mensu\')">Mesurer</button>'
      +'<button type="button" class="pds-more" onclick="BILAN.toggle(\'mOpen\')">'+(S.mOpen?'Masquer les mesures':'Historique des mesures')+'</button>';
    if(S.mOpen) h+='<div class="pds-t"><div class="pds-tr is-h"><span>Date</span><span>Bras</span><span>Poitr.</span><span>Taille</span><span>Cuisse</span><span></span></div>'+L.slice().reverse().map(function(e){
        if(S.mconf===e.date) return confPds(dshort(e.date)+' ?','BILAN.mconf(null)',"BILAN.delM('"+e.date+"')");
        return '<div class="pds-tr"><span>'+dshort(e.date)+'</span>'+BODY_MEAS.map(function(M){ return '<span>'+(e.v[M.k]!=null?fr(e.v[M.k],1):'—')+'</span>'; }).join('')+'<button type="button" class="pds-del" onclick="BILAN.mconf(\''+e.date+'\')" aria-label="Supprimer la mesure du '+dshort(e.date)+'">'+ci('trash','s')+'</button></div>'; }).join('')+'</div>';
    return h;
  }
  function pdsSaisons(){ // frise masse → sèche, à l'échelle des dates
    var a=SAISONS[0], b=SAISONS[1], m=days(a.start,a.end), sp=days(a.start,b.end), now=Math.max(0,Math.min(100,days(a.start,today())/sp*100));
    return '<div class="pds-s"><div class="pds-s__b" aria-hidden="true"><i style="flex:'+m+'"></i><i style="flex:'+(sp-m)+'"></i><u style="left:'+now.toFixed(1)+'%"></u></div>'
      +'<div class="pds-s__l"><div><b>'+a.lbl+'</b><span>'+dshort(a.start)+' → '+dshort(a.end)+'</span><span>objectif '+a.cible+' kg</span></div><div><b>'+b.lbl+'</b><span>'+dshort(b.start)+' → '+dshort(b.end)+'</span><span>objectif '+b.cible+' kg</span><span>'+b.gras+NB+'% de gras</span></div></div></div>';
  }
  function pdsBody(){
    var ws=weights(), n=ws.length, L=bodyMeasList(), lm=L.length?L[L.length-1]:null, h='', rows='', sb=SAISONS[1];
    if(!n) h=DACD.hero('<span class="dcd-lab">Aucune pesée pour l’instant</span><button type="button" class="dcd-cta" onclick="BILAN.sheet(\'pesee\')">Première pesée</button>');
    else {
      h=pdsHero(ws)+pdsGoal(ws)+pdsStats(ws);
      var p=ws[n-2], dv=p?Math.round((ws[n-1].weight_kg-p.weight_kg)*10)/10:null;
      rows+=foldPds('fPes','chart','#3FD9FF','Pesées',dv==null?dlab(ws[0].date):(dv===0?'stable':sgn(dv,1)+' kg')+' depuis '+dlab(p.date),String(n),pdsList(ws));
    }
    if(lm) rows+=foldPds('fMes','ruler','#A3AAB8','Mensurations',['bras','taille'].filter(function(k){ return lm.v[k]!=null; }).map(function(k){ return k+' '+fr(lm.v[k],1); }).join(' · ')||dlab(lm.date),dshort(lm.date),pdsMeas(L));
    else rows+='<div class="pds-f" data-dcd-b="fMes"><button type="button" class="dcd-row" onclick="BILAN.sheet(\'mensu\')">'+chip('ruler','#A3AAB8')+'<span class="dcd-row__n">Mensurations<small>'+(today()<sb.start?'point de départ avant la sèche':'aucune mesure')+'</small></span><span class="cb-act">Mesurer</span></button></div>';
    rows+=foldPds('fSai','flag','#A3AAB8','Saisons',today()<sb.start?'sèche dès le '+dshort(sb.start):'sèche jusqu’au '+dshort(sb.end),'',pdsSaisons());
    return h+'<div class="dcd-card dcd-list" data-dcd-b="plus"><div class="dcd-rows">'+rows+'</div></div>';
  }
  function pdsHtml(){ return '<div class="dcd-npage pds">'+DACD.top('Poids et corps',{close:'BILAN.back()',plus:"BILAN.sheet('pesee')",plusLbl:'Nouvelle pesée'})+'<div class="dcd-h">'+pdsBody()+'</div></div>'; }
  function measHtml(L){
    var last=L[L.length-1];
    var h='<section class="bl-sec"><div class="bl-sec__head"><h2 class="bl-sec__t"><span aria-hidden="true">📏</span>Mensurations</h2><span class="bl-meta">'+dlab(last.date)+'</span></div><div class="bl-mgrid">'
      +BODY_MEAS.map(function(M){
        var cur=last.v[M.k], first=null; for(var i=0;i<L.length;i++){ if(L[i].v[M.k]!=null){ first=L[i]; break; } }
        var d=(cur!=null&&first&&first.date!==last.date)?Math.round((cur-first.v[M.k])*10)/10:null;
        return '<div><div class="bl-lbl">'+M.l+'</div><div class="bl-num" style="font-size:25px;margin-top:6px">'+(cur!=null?fr(cur,1)+u('cm'):'—')+'</div><div style="font-size:12px;font-weight:800;margin-top:4px" class="'+(d==null||d===0?'bl-mut':(seche()&&M.k==='taille')?(d<0?'bl-pos':'bl-neg'):!M.up?'bl-mut':d>0?'bl-pos':'bl-neg')+'">'+(d==null?'point de départ':sgn(d,1)+' <span class="bl-mut">depuis le '+dshort(first.date)+'</span>')+'</div></div>';
      }).join('')+'</div>'
      +'<button type="button" class="bl-btn bl-btn--ghost bl-btn--block" style="margin-top:22px;min-height:48px" onclick="BILAN.sheet(\'mensu\')">+ Mesurer</button>'
      +'<button type="button" class="bl-more" onclick="BILAN.toggle(\'mOpen\')">'+(S.mOpen?'Masquer les mesures ▴':'Historique des mesures ▾')+'</button>';
    if(S.mOpen){
      h+='<table class="bl-mtable"><thead><tr><th>Date</th><th>Bras</th><th>Poitr.</th><th>Taille</th><th>Cuisse</th><th><span class="bl-sr">Supprimer</span></th></tr></thead><tbody>'
        +L.slice().reverse().map(function(e){
          if(S.mconf===e.date) return '<tr><td colspan="6"><div class="bl-confirm" style="border:0"><span>Supprimer le '+dshort(e.date)+' ?</span><button type="button" class="bl-btn bl-btn--ghost bl-btn--sm" onclick="BILAN.mconf(null)">Annuler</button><button type="button" class="bl-btn bl-btn--danger bl-btn--sm" onclick="BILAN.delM(\''+e.date+'\')">Supprimer</button></div></td></tr>';
          return '<tr><td>'+dshort(e.date)+'</td>'+BODY_MEAS.map(function(M){ return '<td>'+(e.v[M.k]!=null?fr(e.v[M.k],1):'—')+'</td>'; }).join('')+'<td style="width:44px"><button type="button" class="bl-ib" onclick="BILAN.mconf(\''+e.date+'\')" aria-label="Supprimer la mesure du '+dshort(e.date)+'">🗑</button></td></tr>';
        }).join('')+'</tbody></table>';
    }
    return h+'</section>';
  }
  function renderScreen(){
    var ov=$('blScreen');
    if(!S.screen){ if(ov) ov.remove(); return; }
    var fresh=!ov;
    if(fresh){ ov=document.createElement('div'); ov.id='blScreen'; ov.className='bl-overlay'; document.body.appendChild(ov); }
    var sc=ov.scrollTop, pds=S.screen==='poids'&&dac()&&typeof DACD!=='undefined', body=pds&&ov.querySelector('.pds>.dcd-h');
    if(body){ DACD.swap(body,pdsBody()); ov.scrollTop=sc; return; } // page déjà là : on n'anime que la différence
    ov.innerHTML='<div class="bl-page'+(fresh?' bl-screen-in':'')+'">'+(S.screen==='note'?noteHtml(S.noteWs):pds?pdsHtml():poidsHtml())+'</div>';
    ov.scrollTop=sc;
  }

  /* ══════════ DÉTAIL DE LA NOTE (« pourquoi j'ai X », notation v5 — 03/11) ══════════ */
  function noteHtml(ws){
    if(typeof DACD!=='undefined'&&DACD.on()) return noteDcd(ws);
    var B=bilanNoteWeek(ws), D=noteWeekDetail(B), tot=B.note, n=noteN(tot), cur=ws===rankMonday(today());
    var sun=rankAddDays(ws,6), mon=rankAddDays(ws,7), foot=(B.graved?'Gravée le '+(B.at?new Date(B.at).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'short'}):dlab(mon))+' · elle ne changera plus.':B.v===5?(Date.now()>=new Date(mon+'T05:00:00').getTime()?'Sera gravée dès ton prochain \u21bb (Yazio + pas).':'Sera gravée lundi '+dshort(mon)+' au matin, après '+(ws>=WR_MORNING_FROM?'ta nuit du dimanche et ton \u21bb (Yazio + pas) du lundi.':'ton \u21bb (Yazio + pas) fait après dimanche 20 h.')):'Gravée avec le barème de l\u2019époque.')+(B.scaled?' Note sur '+(B.maxRaw||19)+' ramenée à 20 : la course compte dès le 4 janvier'+((B.maxRaw||19)<19?', les pas sur 1 point d’ici là':'')+'.':'');
    var mt=D.malus.reduce(function(a,m){ return a+m.p; },0);
    var h=top('\uD83C\uDFC6 Ta note',(cur?'Cette semaine':'Semaine du '+dshort(ws))+(B.v===5?'':' · barème d\u2019époque'))
      +'<section class="bl-sec"><div class="bl-lbl">'+(cur?'En cours':'Semaine du '+dshort(ws)+' \u2192 '+dshort(sun))+'</div>'
      +'<div class="bl-score"><span class="bl-num bl-score__v"><span class="'+(n===5?'bl-gold-txt':'')+'" style="'+(n===5?'':'color:var(--bl-note-'+n+')')+'">'+fr(tot,1)+'</span>'+u('/20')+'</span><span style="font-size:12px;font-weight:800;color:var(--bl-note-'+n+')">'+NOTE_PAL[n]+'</span></div>'
      +'<div class="bl-scale" aria-hidden="true"><i style="background:var(--bl-note-1)"></i><i style="background:var(--bl-note-2)"></i><i style="background:var(--bl-note-3)"></i><i style="background:var(--bl-note-4)"></i><i style="background:var(--bl-note-5)"></i></div>'
      +'<div style="position:relative;height:0"><i style="position:absolute;left:'+Math.min(100,tot/20*100).toFixed(1)+'%;top:-14px;width:4px;height:20px;margin-left:-2px;border-radius:2px;background:var(--txt)"></i></div>'
      +'<div class="bl-scale__l"><span>0</span><span>8</span><span>12</span><span>14</span><span>18</span></div></section><hr class="bl-hr">'
      +'<section class="bl-sec" style="padding-top:6px">'+D.pil.map(function(P){
        if(P.off) return '<div class="bl-pil"><div class="bl-pil__h"><span class="bl-pil__n">'+P.i+' '+P.l+'</span><span class="bl-mut">hors note</span></div></div>';
        return '<div class="bl-pil"><div class="bl-pil__h"><span class="bl-pil__n">'+P.i+' '+P.l+'</span><span class="bl-num" style="font-size:23px">'+fr(P.p,1)+u('/'+P.m)+'</span></div>'
          +'<div class="bl-trk bl-trk--lg" style="margin-top:10px"><i class="'+(P.p>=P.m?'is-done':'')+'" style="width:'+Math.min(100,P.p/P.m*100).toFixed(0)+'%"></i></div>'
          +P.c.map(function(c){ return '<div class="bl-crit"><span>'+c[0]+'</span><span class="bl-mut">'+c[1]+'</span><span class="bl-crit__p">'+fr(c[2],1)+'/'+c[3]+'</span></div>'; }).join('')+'</div>';
      }).join('')+'</section><hr class="bl-hr">'
      +'<section class="bl-sec"><div style="display:flex;align-items:baseline;justify-content:space-between"><span class="bl-pil__n">\uD83E\uDE78 Malus</span><span class="bl-num" style="font-size:20px;color:'+(mt?'var(--bl-note-1)':'var(--acc)')+'">'+(mt?'\u2212'+fr(mt,1):'0')+'</span></div>'
      +(D.malus.length?'<div class="bl-malus">'+D.malus.map(function(m){ return '<div class="bl-malus__r"><span class="bl-num" style="font-size:16px;color:var(--bl-note-1)">\u2212'+fr(m.p,1)+'</span><span>'+esc(m.l)+'</span></div>'; }).join('')+'</div>':'<div class="bl-pos" style="margin-top:10px;font-size:13px;font-weight:800">\u2713 Aucun malus'+(cur?' pour l\u2019instant':'')+'</div>')
      +'<div class="bl-meta" style="font-weight:700;margin-top:20px;white-space:normal">'+foot+'</div>'
      +(noteWeekClosed(ws)?'<button type="button" class="bl-btn bl-btn--ghost bl-btn--block" style="margin-top:18px" onclick="BILAN.back();wrOpen(\''+ws+'\',true)">\uD83D\uDCCA Revoir le bilan de la semaine</button>':'')
      +'</section>';
    return h;
  }

  /* ── DA « Courant » (16/12/2026) : la note sur la maquette v5 (V.note) — carte « Ta note » au halo de sa couleur,
     échelle à 5 paliers, Salle · Nutrition · Activité en cartes, malus. Mêmes chiffres (bilanNoteWeek, noteWeekDetail) :
     rien n'est recalculé ni regravé ; l'écart avec la semaine d'avant n'est lu que si elle est déjà gravée. Sans la
     phrase de gravure (Adrien : pas de légende inutile). */
  function noteDcd(ws){
    var B=bilanNoteWeek(ws), D=noteWeekDetail(B), tot=B.note, n=noteN(tot), cur=ws===rankMonday(today()), sun=rankAddDays(ws,6);
    var mt=D.malus.reduce(function(a,m){ return a+m.p; },0), col='var(--bl-note-'+n+')';
    var gp=typeof noteGravOf==='function'?noteGravOf(rankAddDays(ws,-7)):null, dl=gp&&gp.note!=null?Math.round((tot-gp.note)*10)/10:null;
    var same=ws.slice(0,7)===sun.slice(0,7), lbl=cur?'Cette semaine':'Semaine du '+(same?String(Number(ws.slice(8,10))):dshort(ws))+' au '+dshort(sun);
    var h=DACD.top(lbl,{close:'BILAN.back()',x:true,sub:B.v===5?'':'barème d’époque'})
      +'<div class="dcd-note" style="--nc:'+col+'"><div class="dcd-note__h"><span class="dcd-lab">Ta note'+(cur?' · en cours':'')+'</span>'
      +(dl!=null?'<span class="dcd-delta '+(dl>=0?'up':'dn')+'">'+(dl>0?'+':dl<0?'−':'= ')+fr(Math.abs(dl),1)+' <small>vs la semaine d’avant</small></span>':'')+'</div>'
      +'<div class="dcd-note__v"><span class="'+(n===5?'bl-gold-txt':'')+'" style="'+(n===5?'':'color:'+col)+'" data-dcd-n="'+tot+'" data-dcd-f="d1">'+fr(tot,1)+'</span><small>/20</small></div>'
      +'<div class="dcd-scale" aria-hidden="true"><i style="flex:8;background:var(--bl-note-1)"></i><i style="flex:4;background:var(--bl-note-2)"></i><i style="flex:2;background:var(--bl-note-3)"></i><i style="flex:4;background:var(--bl-note-4)"></i><i style="flex:2;background:var(--bl-note-5)"></i>'
      +'<span class="dcd-mk" style="left:calc('+Math.min(100,tot/20*100).toFixed(1)+'% - 1.5px)"></span></div>'
      +'<div class="dcd-ticks" aria-hidden="true"><span style="left:0;transform:none">0</span><span style="left:40%">8</span><span style="left:60%">12</span><span style="left:70%">14</span><span style="left:90%">18</span><span style="left:auto;right:0;transform:none">20</span></div></div>';
    var GC={salle:'#4D9DFF',nut:'#FF9F5A',soin:'#C792EA',act:'#3FD68A'};
    h+=D.pil.map(function(P,i){
      var c=GC[P.k||['salle','nut','act'][i]]||'#A3AAB8';
      if(P.off) return '<div class="dcd-card dcd-grp" style="--c:#7FD3FF"><div class="dcd-grp__h"><span class="dcd-grp__i">'+P.i+'</span><b>'+P.l+'</b><span class="dcd-lab">hors note</span></div></div>';
      return '<div class="dcd-card dcd-grp" style="--c:'+c+'"><div class="dcd-grp__h"><span class="dcd-grp__i">'+P.i+'</span><b>'+P.l+'</b><span class="dcd-frac">'+fr(P.p,1)+'<small>/'+P.m+'</small></span></div>'
        +'<div class="dcd-trk"><i style="width:'+Math.min(100,P.p/P.m*100).toFixed(0)+'%"></i></div>'
        +P.c.map(function(c){ return '<div class="dcd-crit"><span>'+c[0]+'</span><span class="dcd-crit__m">'+c[1]+'</span><span class="dcd-frac dcd-frac--sm">'+fr(c[2],1)+'<small>/'+c[3]+'</small></span></div>'; }).join('')+'</div>';
    }).join('');
    h+='<div class="dcd-card dcd-grp dcd-malus" style="--c:#FF7B72"><div class="dcd-grp__h"><span class="dcd-grp__i">'+DACD.ico('alert')+'</span><b>Malus</b><span class="dcd-frac '+(mt?'dn':'up dcd-frac--txt')+'">'+(mt?'−'+fr(mt,1):'aucun')+'</span></div>'
      +(D.malus.length?D.malus.map(function(m){ return '<div class="dcd-crit"><span>'+esc(m.l)+'</span><span class="dcd-frac dcd-frac--sm dn">−'+fr(m.p,1)+'</span></div>'; }).join(''):'')+'</div>';
    if(noteWeekClosed(ws)) h+='<button type="button" class="dcd-btn" onclick="BILAN.back();wrOpen(\''+ws+'\',true)">Revoir le bilan de la semaine</button>';
    return '<div class="dcd-npage">'+h+'</div>';
  }

  /* ══════════ FEUILLES DU BAS ══════════ */
  var F={};
  function sheetHtml(){
    var ws=weights(), last=ws[ws.length-1];
    var head=function(t,lbl){ return '<div class="bl-sheet__grab"></div><div class="bl-sheet__h"><h2 class="bl-sheet__t">'+t+'</h2><button type="button" class="bl-ib bl-ib--fill" onclick="BILAN.close()" aria-label="Fermer">✕</button></div>'; };
    var dateField=function(){ return '<label class="bl-field" style="margin-top:18px"><span class="bl-sr">Date</span><input type="date" class="bl-field__in" value="'+F.date+'" max="'+today()+'" onchange="BILAN.set(\'date\',this.value)"><span aria-hidden="true">📅</span></label>'; };
    if(S.sheet==='skinM'||S.sheet==='skinS') return skinSheetHtml(S.sheet,head)+objDaysHtml(S.sheet);
    if(/^o_/.test(S.sheet||'')) return objSheetHtml(S.sheet.slice(2),head);
    if(S.sheet==='ongles') return ongSheetHtml(head);
    if(S.sheet==='pesee'){
      var dv=last?Math.round((F.kg-parseFloat(last.weight_kg))*10)/10:null;
      return head('⚖️ Nouvelle pesée')+dateField()
        +'<div class="bl-wrow"><button type="button" class="bl-step" onclick="BILAN.step(\'kg\',-0.1)" aria-label="Moins 0,1 kg">−</button><div class="bl-num" style="font-size:61px" aria-live="polite">'+fr(F.kg,1)+'<span class="bl-unit">kg</span></div><button type="button" class="bl-step" onclick="BILAN.step(\'kg\',0.1)" aria-label="Plus 0,1 kg">+</button></div>'
        +'<div style="text-align:center;font-size:14px;font-weight:800;margin-top:14px">'+(dv==null?'<span class="bl-mut">Première pesée</span>':'<span class="'+(dv>0?'bl-pos':dv<0?'bl-neg':'bl-mut')+'">'+(dv===0?'= 0,0':sgn(dv,1))+' kg</span> <span class="bl-mut">vs '+dlab(last.date)+'</span>')+'</div>'
        +'<button type="button" class="bl-btn bl-btn--primary bl-btn--block" style="margin-top:28px;min-height:56px;font-size:16px" onclick="BILAN.save()">Enregistrer ✓</button>';
    }
    if(S.sheet==='mensu'){
      return head('📏 Mensurations')+dateField()+'<div style="margin-top:8px">'+BODY_MEAS.map(function(M){
        var v=F.m[M.k], p=F.prev[M.k], dv=(v!=null&&p!=null)?Math.round((v-p)*10)/10:null;
        return '<div class="bl-mens"><div style="min-width:0"><div style="font-size:14px;font-weight:800">'+M.l+'</div><div class="bl-meta" style="font-size:11px;font-weight:700;margin-top:3px;white-space:normal;line-height:1.3">'+M.h+'</div></div>'
          +'<button type="button" class="bl-step" onclick="BILAN.step(\''+M.k+'\',-0.5)" aria-label="'+M.l+' moins 0,5 cm">−</button><div style="text-align:center"><div class="bl-num" style="font-size:25px">'+(v==null?'—':fr(v,1))+'</div>'
          +'<div style="font-size:10px;font-weight:800;margin-top:4px" class="'+(dv==null||dv===0||!M.up?'bl-mut':dv>0?'bl-pos':'bl-neg')+'">'+(p==null?'cm':dv===0||dv==null?'préc. '+fr(p,1):sgn(dv,1)+' cm')+'</div></div>'
          +'<button type="button" class="bl-step" onclick="BILAN.step(\''+M.k+'\',0.5)" aria-label="'+M.l+' plus 0,5 cm">+</button></div>';
      }).join('')+'</div><button type="button" class="bl-btn bl-btn--primary bl-btn--block" style="margin-top:26px;min-height:56px;font-size:16px" onclick="BILAN.save()">Enregistrer ✓</button>';
    }
    if(S.sheet==='crea'){
      // 29/11 (Adrien : « graphe pas beau, pavé inutile, jours pas jolis ») : batterie qui se charge à l'ouverture, 2 lignes
      // d'essentiel, courbe 8 semaines ZOOMÉE sur 80-100 % (là où il vivra), jours groupés par semaine avec l'heure des prises.
      var nd=creaNowDay(), t=nd, CS=creaSeries(), p=CS.e[t], W=creaWeek(rankMonday(t)), st=CS.start;
      if(p==null) return head('💊 Créatine')+'<p class="bl-meta">Point de départ après aujourd’hui : règle-le dans Profil.</p>';
      var cc=creaColor(p), pr=Math.round(p);
      var bat='<div class="bl-cbat is-'+cc+'" role="img" aria-label="Réserve de créatine : '+pr+' %">'
        +'<div class="bl-cbat__body"><i class="bl-cbat__fill" style="width:calc((100% - 8px) * '+(Math.max(3,p)/100).toFixed(3)+')"></i><b class="bl-cbat__tick" aria-hidden="true"></b><span class="bl-cbat__bolt" aria-hidden="true">⚡</span></div>'
        +'<span class="bl-cbat__cap" aria-hidden="true"></span></div>';
      var nW=creaPrisesWeek(rankMonday(nd));
      var l1='Cette semaine : '+nW+' prise'+(nW>1?'s':'')+(W?' · note : ≥ 95 % dimanche soir = 2/2, 90-94 % = 1/2':'')+'.';
      var l2='−3 % par jour, +7 % par prise. Au-dessus de 100 %, le surplus est éliminé.';
      // Courbe : 1 point par semaine (dimanche soir) + aujourd'hui, courbe lissée, axe 80 → 100 % (en dessous : collé en bas).
      // (Au jour le jour, la jauge fait −3 / +7 et dessine des dents de scie illisibles quand elle est pleine.)
      var W0=320, H0=158, T=22, B=128, Y0=80, x0=40, x1=W0-16;
      var yv=function(v){ return B-(Math.max(Y0,Math.min(100,v))-Y0)/(100-Y0)*(B-T); };
      var mon0=rankMonday(t), wk=[];
      for(var k=7;k>=1;k--){ var sun=addD(mon0,-7*(k-1)-1); if(CS.e[sun]!=null) wk.push({d:sun,v:CS.e[sun],l:dshort(addD(sun,-6))}); }
      wk.push({d:t,v:p,l:'auj.'});
      var n=wk.length, pts=wk.map(function(o,k){ return [n>1?x0+k/(n-1)*(x1-x0):(x0+x1)/2,yv(o.v),o]; });
      var line='';
      pts.forEach(function(q,k){ if(!k){ line='M'+q[0].toFixed(1)+' '+q[1].toFixed(1); return; }
        var p0=pts[k-1], cx=(p0[0]+q[0])/2; line+=' C'+cx.toFixed(1)+' '+p0[1].toFixed(1)+' '+cx.toFixed(1)+' '+q[1].toFixed(1)+' '+q[0].toFixed(1)+' '+q[1].toFixed(1); });
      var area=n>1?line+' L'+pts[n-1][0].toFixed(1)+' '+B+' L'+pts[0][0].toFixed(1)+' '+B+' Z':'';
      var gy=function(v,lbl,cls){ return '<line x1="'+x0+'" x2="'+x1+'" y1="'+yv(v).toFixed(1)+'" y2="'+yv(v).toFixed(1)+'" class="'+cls+'"/><text x="2" y="'+(yv(v)+4).toFixed(1)+'">'+lbl+'</text>'; };
      var dots='', xl='';
      pts.forEach(function(q,k){ var last=k===n-1, c=creaColor(q[2].v);
        dots+=(last?'<circle cx="'+q[0].toFixed(1)+'" cy="'+q[1].toFixed(1)+'" r="9" class="bl-cch__pulse"/>':'')
          +'<circle cx="'+q[0].toFixed(1)+'" cy="'+q[1].toFixed(1)+'" r="'+(last?5:3.5)+'" class="bl-cch__dot is-'+c+'"/>'
          +'<text x="'+q[0].toFixed(1)+'" y="'+(q[1]-9).toFixed(1)+'" text-anchor="middle" class="bl-cch__v'+(last?' is-last':'')+'">'+Math.round(q[2].v)+'</text>';
        if((n-1-k)%2===0) xl+='<text x="'+q[0].toFixed(1)+'" y="'+(H0-6)+'" text-anchor="'+(last?'end':'middle')+'">'+q[2].l+'</text>'; });
      var chart='<svg class="bl-cch" viewBox="0 0 '+W0+' '+H0+'" role="img" aria-label="Réserve de créatine chaque dimanche soir sur 8 semaines : '+wk.map(function(o){ return Math.round(o.v)+' %'; }).join(', ')+'">'
        +'<defs><linearGradient id="blCchA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="bl-cch__s1"/><stop offset="1" class="bl-cch__s2"/></linearGradient></defs>'
        +'<rect x="'+x0+'" y="'+yv(100).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(yv(95)-yv(100)).toFixed(1)+'" class="bl-cch__full"/>'
        +gy(100,'100','bl-cch__g')+gy(95,'95','bl-cch__g95')+gy(90,'90','bl-cch__g')+gy(85,'85','bl-cch__g')+gy(80,'≤ 80','bl-cch__g')
        +(area?'<path d="'+area+'" class="bl-cch__area" fill="url(#blCchA)"/>':'')
        +(n>1?'<path d="'+line+'" class="bl-cch__line" pathLength="1"/>':'')
        +dots+xl+'</svg>';
      // Jours : 14 derniers, groupés par semaine ; sous la date, l'heure des prises ; à droite − n +
      var hmT=function(ms){ var dt=new Date(ms); return dt.getHours()+'h'+String(dt.getMinutes()).padStart(2,'0'); };
      var list='', wsPrev=null;
      for(var j=0;j<14;j++){ var dj=addD(nd,-j); if(CS.e[dj]==null&&dj!==nd) break;
        var wsj=rankMonday(dj);
        if(wsj!==wsPrev){ list+='<div class="bl-cday__w">'+(wsj===rankMonday(nd)?'Cette semaine':'Semaine du '+dshort(wsj))+'</div>'; wsPrev=wsj; }
        var pj=creaPrises(dj), tj=creaTimesOf(dj).sort(function(a,b){ return a-b; }), ej=DB.nutrition[dj]||{};
        var sub=tj.length?tj.map(hmT).join(' · '):''; // seulement les heures réellement notées
        list+='<div class="bl-cday'+(pj?' is-on':'')+'"><div class="bl-cday__l"><div class="bl-cday__d">'+(dj===nd?'Aujourd’hui':dlab(dj))+'</div>'+(sub?'<div class="bl-cday__t">'+sub+'</div>':'')+'</div>'
          +'<div class="bl-cday__st" role="group" aria-label="Prises de créatine '+(dj===nd?'aujourd’hui':dlab(dj))+'">'
          +'<button type="button" class="bl-cday__b" onclick="BILAN.creaStep(\''+dj+'\',-1)" aria-label="Retirer une prise"'+(pj<=0?' disabled':'')+'>−</button>'
          +'<span class="bl-cday__n'+(pj?'':' is-zero')+'">'+pj+'</span>'
          +'<button type="button" class="bl-cday__b" onclick="BILAN.creaStep(\''+dj+'\',1)" aria-label="Ajouter une prise"'+(pj>=CREA_PRISES_MAX_DAY?' disabled':'')+'>+</button></div></div>';
      }
      return head('💊 Créatine')
        +'<div class="bl-chero"><div class="bl-chero__v bl-num is-'+cc+'">'+pr+u('%')+'</div>'+bat+'</div>'
        +'<p class="bl-crea-p"><b>'+l1+'</b><br><span class="bl-meta">'+l2+'</span></p>'
        +'<div class="bl-lbl" style="margin-top:20px">8 dernières semaines <span class="bl-meta">· dimanche soir</span></div>'+chart
        +'<div class="bl-lbl" style="margin-top:20px">Jour par jour</div>'+list
        +(st.set?'':'<p class="bl-meta bl-crea-p" style="margin-top:14px">Départ estimé (jauge vide le 1er août) · réglable dans Profil.</p>');
    }
    if(S.sheet==='news'){
      // Toutes les nouveautés pas encore vues sur cet appareil (la plus récente en premier)
      var seenId=newsSeen(), unseen=NEWS.filter(function(x){ return x.id>seenId; }), N={t:(unseen[0]||NEWS[0]).t,items:[].concat.apply([],(unseen.length?unseen:[NEWS[0]]).map(function(x){ return x.items; }))};
      return head('\u2728 Nouveautés')+'<div class="bl-meta" style="margin-top:2px">'+esc(N.t)+'</div>'
        +'<div class="bl-news">'+N.items.map(function(it){ return '<div><span aria-hidden="true">'+it[0]+'</span><p>'+esc(it[1])+'</p></div>'; }).join('')+'</div>'
        +'<button type="button" class="bl-btn bl-btn--primary bl-btn--block" style="margin-top:22px;min-height:54px;font-size:17px" onclick="BILAN.close()">C\u2019est noté \u2713</button>';
    }
    if(S.sheet==='nuit'){
      var d=((F.wake-F.bed)%1440+1440)%1440, inz=sleepZone(d), nk=F.night;
      var lbl=dlab(nk).replace(/\.$/,'')+' → '+dlab(addD(nk,1));
      var hh=function(m){ m=((m%1440)+1440)%1440; return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); };
      return '<div class="bl-sheet__grab"></div><div style="display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px"><button type="button" class="bl-ib" onclick="BILAN.nightNav(-1)" aria-label="Nuit précédente">‹</button><div style="text-align:center;min-width:0"><h2 class="bl-sheet__t" style="font-size:20px">Ta nuit</h2><div class="bl-meta" style="margin-top:2px">'+lbl+'</div></div><button type="button" class="bl-ib bl-ib--fill" onclick="BILAN.close()" aria-label="Fermer">✕</button></div>'
        +'<div style="text-align:center;margin-top:26px"><div class="bl-num bl-hero-txt" style="font-size:65px" aria-live="polite">'+hm(d)+'</div><div style="margin-top:12px"><span class="bl-pill '+(inz?'':'bl-pill--line bl-neg')+'">'+(inz?'✓ dans la zone 7-9 h':d<420?'sous 7 h':'au-dessus de 9 h')+'</span></div></div>'
        +'<div class="bl-time">'+[['bed','🛏️ Couché'],['wake','☀️ Levé']].map(function(x){
          return '<div class="bl-time__c"><div class="bl-lbl">'+x[1]+'</div><label class="bl-time__v"><span class="bl-sr">'+x[1]+'</span><input type="time" value="'+hh(F[x[0]])+'" onchange="BILAN.time(\''+x[0]+'\',this.value)">'+hh(F[x[0]])+'</label>'
            +'<div class="bl-time__s"><button type="button" class="bl-step" style="width:48px;height:48px" onclick="BILAN.step(\''+x[0]+'\',-5)" aria-label="5 minutes plus tôt">−</button><button type="button" class="bl-step" style="width:48px;height:48px" onclick="BILAN.step(\''+x[0]+'\',5)" aria-label="5 minutes plus tard">+</button></div></div>';
        }).join('')+'</div><button type="button" class="bl-btn bl-btn--primary bl-btn--block" style="margin-top:26px;min-height:56px;font-size:16px" onclick="BILAN.save()">Enregistrer ✓</button>';
    }
    return '';
  }
  function renderSheet(){
    var L=$('blSheet');
    if(!S.sheet){ if(L) L.remove(); document.removeEventListener('keydown',onKey); return; }
    var fresh=!L;
    if(fresh){ L=document.createElement('div'); L.id='blSheet'; L.className='bl-layer'; document.body.appendChild(L); document.addEventListener('keydown',onKey); }
    var lbl={pesee:'Nouvelle pesée',mensu:'Mensurations',nuit:'Saisie de la nuit',news:'Nouveautés',crea:'Réserve de créatine',skinM:'Skincare matin',skinS:'Skincare soir',ongles:'Ongles'}[S.sheet]||(/^o_/.test(S.sheet)?(OBJ_LBL[S.sheet.slice(2)]||'')+' jour par jour':'');
    // 29/11 (Adrien) : un bouton dans la feuille ne la remonte plus en haut — on garde le défilement au re-rendu
    var keep=!fresh&&L.getAttribute('data-sheet')===S.sheet&&typeof STEPS!=='undefined'?STEPS.saveScrolls(L):[];
    L.setAttribute('data-sheet',S.sheet);
    L.innerHTML='<div class="bl-scrim'+(fresh?'':' is-still')+'" onclick="BILAN.close()"></div><div class="bl-sheet bl-page-font'+(fresh?'':' is-still')+'" role="dialog" aria-modal="true" aria-label="'+lbl+'">'+(dac()?dacz(sheetHtml()):sheetHtml())+'</div>';
    if(keep.length) STEPS.restoreScrolls(L,keep);
  }
  function onKey(e){ if(e.key==='Escape') close(); }
  function minOf(t){ return /^\d{2}:\d{2}$/.test(t||'')?Number(t.slice(0,2))*60+Number(t.slice(3)):null; }
  function loadNight(k){
    var e=(DB.sleepLog||{})[k]||{}, b=minOf(e.bed), w=minOf(e.wake);
    var p=null; for(var i=1;i<=14&&!p;i++){ var q=(DB.sleepLog||{})[addD(k,-i)]; if(q&&minOf(q.bed)!=null&&minOf(q.wake)!=null) p=q; }
    F={night:k,bed:b!=null?b:(p?minOf(p.bed):23*60),wake:w!=null?w:(SLEEP._wakeGuess&&minOf(SLEEP._wakeGuess(k))!=null?minOf(SLEEP._wakeGuess(k)):(p?minOf(p.wake):7*60+15))}; // 17/12 (Adrien) : lever proposé = maintenant − 15 min
  }
  function openSheet(kind){
    var ws=weights(), last=ws[ws.length-1];
    if(kind==='pesee') F={date:today(),kg:last?Math.round((parseFloat(last.weight_kg)+0.1)*10)/10:70};
    else if(kind==='mensu'){ var L=bodyMeasList(), lv=L.length?L[L.length-1].v:{}; F={date:today(),m:{},prev:{}}; BODY_MEAS.forEach(function(M){ F.prev[M.k]=lv[M.k]!=null?lv[M.k]:null; F.m[M.k]=lv[M.k]!=null?lv[M.k]:null; }); }
    else if(kind==='nuit') loadNight(SLEEP._night());
    else if(kind==='ongles') S.ongD=null;
    else if(['news','crea','skinM','skinS'].indexOf(kind)<0&&!(/^o_/.test(kind)&&objDays(kind.slice(2)))) return;
    S.sheet=kind; renderSheet();
  }
  function close(){ if(S.sheet==='news'){ markNews(); setTimeout(autoNight,400); } S.sheet=null; renderSheet(); }
  function step(k,d){
    if(S.sheet==='pesee') F.kg=Math.max(30,Math.min(200,Math.round((F.kg+d)*10)/10));
    else if(S.sheet==='mensu'){ var v=F.m[k]!=null?F.m[k]:(F.prev[k]!=null?F.prev[k]:{bras:35,poitrine:95,taille:80,cuisse:55}[k]); F.m[k]=Math.max(10,Math.min(200,Math.round((v+d)*10)/10)); }
    else if(S.sheet==='nuit') F[k]=((F[k]+d)%1440+1440)%1440;
    renderSheet();
  }
  function save(){
    if(S.sheet==='pesee'){
      if(!F.date){ showToast('Choisis une date.'); return; }
      if(!(F.kg>=30&&F.kg<=200)){ showToast('Poids invalide (30-200 kg).'); return; }
      if(!DB.bodyWeight) DB.bodyWeight=[];
      var idx=DB.bodyWeight.findIndex(function(b){ return b.date===F.date; });
      if(idx>=0){ DB.bodyWeight[idx].weight_kg=F.kg; DB.bodyWeight[idx].note=''; } else DB.bodyWeight.push({date:F.date,weight_kg:F.kg,note:''}); // à la main : Renpho ne la réécrit plus (09/11)
      if(typeof bwUntomb==='function') bwUntomb(F.date); // re-saisir une date supprimée l'annule
      DB.bodyWeight.sort(function(a,b){ return a.date.localeCompare(b.date); });
      saveDB(); showToast('✓ Pesée enregistrée');
    } else if(S.sheet==='mensu'){
      if(!F.date){ showToast('Choisis une date.'); return; }
      var e={}, n=0; BODY_MEAS.forEach(function(M){ if(F.m[M.k]!=null){ e[M.k]=F.m[M.k]; n++; } });
      if(!n){ showToast('Entre au moins une mesure.'); return; }
      if(!DB.bodyMeas) DB.bodyMeas={};
      e.at=Date.now(); DB.bodyMeas[F.date]=e;
      saveDB(); showToast('✓ Mensurations enregistrées');
    } else if(S.sheet==='nuit'){
      var hh=function(m){ return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); };
      if(!SLEEP._save(F.night,hh(F.bed),hh(F.wake))) return;
      showToast('✓ Nuit enregistrée');
    }
    S.sheet=null; renderSheet(); renderSante();
  }
  function newsSeen(){ try{ return localStorage.getItem('massup_news')||''; }catch(e){ return '9999'; } }
  function autoNews(){
    if(!NEWS.length||S.sheet||S.screen||S.newsShown) return false;
    var v=document.getElementById('view-sante'); if(!v||!v.classList.contains('active')) return false;
    if(NEWS[0].id<=newsSeen()) return false;
    S.newsShown=1; setTimeout(function(){ if(!S.sheet&&!S.screen) openSheet('news'); },300);
    return true;
  }
  function markNews(){ try{ localStorage.setItem('massup_news',NEWS[0].id); }catch(e){} }
  // Comme avant (01/11) : la saisie de la nuit s'ouvre d'office, une fois par jour, si la nuit n'est pas notée
  function autoNight(){
    if(typeof SLEEP==='undefined'||S.sheet||S.screen) return;
    var v=document.getElementById('view-sante'); if(!v||!v.classList.contains('active')) return;
    if(new Date().getHours()<5) return;
    var k=SLEEP._night(), e=(DB.sleepLog||{})[k]||{};
    if(SLEEP._duration(e.bed,e.wake)!=null) return;
    var key='massup_nightAsk', t=today();
    try{ if(localStorage.getItem(key)===t) return; }catch(err){ return; }
    // 29/11 : marqué « demandé » seulement une fois la feuille ouverte (un plantage ne grille plus la demande du jour)
    setTimeout(function(){ if(S.sheet||S.screen) return; openSheet('nuit'); if(S.sheet==='nuit'){ try{ localStorage.setItem(key,t); }catch(err){} } },350);
  }

  /* ── Actions ── */
  function pick(ev,btn){
    var c=btn.getAttribute('data-c'), r=btn.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width;
    var md=c==='psel'?(dac()?weightModel(S.per,CBP[0],CBP[1]):weightModel(S.per,320,220)):dac()?weightModel('3w',CBW[0],CBW[1],true):weightModel('3w',350,150); if(!md) return;
    var best=0,bd=1e9; md.pts.forEach(function(p,i){ var d=Math.abs(p.x/md.w-x); if(d<bd){ bd=d; best=i; } });
    S[c]=S[c]===best?null:best;
    if(c==='psel') renderScreen(); else render();
  }
  function unpick(c){ S[c]=null; if(c==='psel') renderScreen(); else render(); }
  document.addEventListener('click',function(e){
    if(S.sel!=null&&!e.target.closest('.bl-chart')&&!e.target.closest('.bl-read')&&e.target.closest('#bilanPage')){ S.sel=null; render(); }
    else if(S.psel!=null&&!e.target.closest('.bl-chart')&&!e.target.closest('.bl-read')&&e.target.closest('#blScreen')){ S.psel=null; renderScreen(); }
  });
  // App laissée ouverte la nuit : au retour, si la journée a changé (5 h), les couleurs « noté aujourd'hui » repartent à zéro
  var _objDay=null;
  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='hidden'){ _objDay=creaNowDay(); return; }
    if(_objDay&&_objDay!==creaNowDay()&&!S.sheet&&!S.screen){ _objDay=null; render(); }
  });
  function inc(k){
    if(k!=='skinM'&&k!=='skinS'){ S.pop=k; nutTapWeek(k); return; }
    // Skincare : coché à sa vraie date (les consignes en dépendent). Déjà fait aujourd'hui → proposer le jour oublié
    var t=skinDay(k), d=skinFreeDay(k);
    if(!d){ showToast('Déjà noté pour tous les jours de la semaine'); return; }
    if(d!==t&&!confirm('C’est déjà noté pour aujourd’hui.\nAjouter aussi '+dlab(d)+' ?')) return;
    S.pop=k; skinSet(k,d,true);
  }
  // Au plafond (7/7…), nutTapWeek repasse à 0 : on demande d'abord (un tap de travers ne vide pas la semaine)
  function reset(k){
    var lbl=OBJ_LBL[k]||k;
    if(!confirm('Remettre « '+lbl+' » à 0 pour cette semaine ?\nTu pourras ensuite refaire + autant de fois que nécessaire.')) return;
    S.pop=null; nutTapWeek(k);
  }
  function toggle(k){
    S[k]=!S[k];
    if(k==='mel'&&S.mel){ try{ PV.pull(false); }catch(e){} }
    if(k==='pall'||k==='mOpen'||/^f(Pes|Mes|Sai)$/.test(k)){ if(!S[k]) S.conf=S.mconf=null; renderScreen(); } else render();
  }

  return {
    render:render,
    reset:reset,
    supplGot:function(k){
      var lbl={vitd:'la vitamine D3',colla:'le collagène',zinc:'le zinc',huile:'l’huile (oméga 3)',lait:'le lait Alpro'}[k]; if(!lbl) return;
      if(!confirm((k==='zinc'?'Tu commences le zinc ?':'Tu as reçu '+lbl+' ?')+'\nLe suivi démarre aujourd’hui (1 par jour, hors de toute note).')) return;
      if(!DB.profile) DB.profile={}; if(!DB.profile.suppl) DB.profile.suppl={};
      DB.profile.suppl[k]=creaNowDay(); saveDB(); render();
    },
    skinGot:function(k){
      var q={gels:'Tu as les deux gels, adapalène et Cutacnyl ?\nOn commence par l’adapalène seul, un soir sur deux. Le Cutacnyl arrive environ 4 semaines après. Le détail est dans « Skincare soir ».',
        hydra:'Tu as la crème hydratante ?\nElle s’ajoute dans « Skincare matin » et « Skincare soir ».',
        spf:'Tu as la crème solaire ?\nElle s’ajoute dans « Skincare matin », en dernier.'}[k]; if(!q||!confirm(q)) return;
      if(!DB.profile) DB.profile={}; if(!DB.profile.suppl) DB.profile.suppl={};
      var nd=creaNowDay(), s=DB.profile.suppl, w=rankMonday(nd);
      s[k]=nd; if(k==='gels'){ s.gelsS=nutWeekCount('skinS',w); s.gelsM=nutWeekCount('skinM',w); s.gelsD=1; }
      saveDB(); render();
    },
    ong:function(d,a){
      var e=ongGet(d), n=e?e.n:0, i=e&&e.i;
      if(a==='non') n=0; else if(a==='oui') n=n||1; else if(a==='plus') n=Math.min(10,n+1); else if(a==='moins') n=Math.max(1,n-1);
      else if(/^i[123]$/.test(a)) i=+a.slice(1); else if(a==='del') n=null; else return;
      if(ongSet(d,n,i)) render();
    },
    ongDay:function(d){ S.ongD=S.ongD===d?null:d; renderSheet(); },
    skinDone:function(k){ close(); if(!skinOn(k,skinDay(k))) inc(k); var h=skinHint(k); showToast(OBJ_LBL[k]+' : fait'+(h?' · '+h:'')); },
    skinPeel:function(){ var d=skinDay('skinS'), on=!skinOn('skinP',d); skinSet('skinP',d,on); showToast(on?'Pause de 3 jours, puis reprise en douceur':'Pause annulée'); renderSheet(); },
    startDone:function(k){
      if(['inbody','photo'].indexOf(k)<0) return;
      if(!DB.profile) DB.profile={}; if(!DB.profile.secheStart) DB.profile.secheStart={};
      DB.profile.secheStart[k]=today(); saveDB(); render();
    },
    photoDone:function(){ try{ localStorage.setItem('massup_photo_'+today().slice(0,7),'1'); }catch(e){} render(); },
    refresh:function(){ try{ INTAKE.refresh(); }catch(e){ try{ STEPS.refresh(); }catch(e2){} } try{ PV.pull(true); }catch(e){} },
    go:function(s){ S.screen=s; S.psel=null; renderScreen(); document.body.style.overflow='hidden'; },
    note:function(ws){ S.screen='note'; S.noteWs=ws; var ov=$('blScreen'); if(ov) ov.remove(); renderScreen(); document.body.style.overflow='hidden'; if(typeof DACD!=='undefined') DACD.enter($('blScreen')); },
    back:function(){ S.screen=null; S.conf=null; S.mconf=null; if(dac()) S.fPes=S.fMes=S.fSai=false; renderScreen(); document.body.style.overflow=''; },
    sheet:openSheet, close:close, step:step, save:save,
    set:function(k,v){ F[k]=v; renderSheet(); },
    time:function(k,v){ var m=minOf(v); if(m!=null){ F[k]=m; renderSheet(); } },
    nightNav:function(d){ var k=addD(F.night,d); if(k>SLEEP._night()) return; loadNight(k); renderSheet(); },
    tab:function(v){ S.tab=v; render(); },
    per:function(v){ S.per=v; S.psel=null; renderScreen(); },
    pick:pick, unpick:unpick, inc:inc, toggle:toggle,
    // 29/11 : + = 1 prise de 5 g. Un 2e appui en moins d'une seconde est ignoré (double-tap involontaire).
    crea:function(){
      var now=Date.now(); if(now-(S.creaAt||0)<900) return; S.creaAt=now;
      var d=creaNowDay(); S.pop='crea';
      if(creaAddPrise(d)){ var p=creaPrises(d); showToast('💊 +5 g · '+p+' prise'+(p>1?'s':'')+(d===today()?' aujourd’hui':' (compte pour '+dlab(d)+')')); }
    },
    creaDec:function(){
      var d=creaLastPriseDay(rankMonday(creaNowDay())); if(!d) return;
      if(!confirm('Retirer 1 prise de créatine (5 g) — '+(d===today()?'aujourd’hui':dlab(d))+' ?')) return;
      S.pop=null; creaRemovePrise(d);
    },
    objStep:function(k,d,dl){ objDayStep(k,d,dl); renderSheet(); },
    creaStep:function(d,k){ if(k>0) creaAddPrise(d); else creaRemovePrise(d); renderSheet(); },
    dec:function(k){
      var lbl=OBJ_LBL[k]||k;
      if(k==='skinM'||k==='skinS'){
        var sd=skinLastDay(k); if(!sd||!confirm('Retirer « '+lbl+' » de '+(sd===creaNowDay()?'aujourd’hui':dlab(sd))+' ?')) return;
        S.pop=null; skinSet(k,sd,false); return;
      }
      if(!confirm('Retirer 1 à « '+lbl+' » cette semaine ?'+(k==='shaker'?'\nLes 5 g de créatine ajoutés par ce shaker aujourd’hui sont retirés aussi.':''))) return;
      S.pop=null; nutUntapWeek(k);
    },
    creaDay:function(d,g){ creaSetDay(d,g); renderSheet(); },
    conf:function(d){ S.conf=d; renderScreen(); },
    delW:function(d){ S.conf=null; deleteBodyWeightEntry(d); showToast('Pesée supprimée'); },
    mconf:function(d){ S.mconf=d; renderScreen(); },
    delM:function(d){ S.mconf=null; if(!DB.bodyMeas) DB.bodyMeas={}; DB.bodyMeas[d]={del:1,at:Date.now()}; saveDB(); renderSante(); showToast('Mesure supprimée'); },
    noteN:noteN, notePal:function(v){ return NOTE_PAL[noteN(v)]; }, SAISONS:SAISONS,
    _state:S
  };
})();
