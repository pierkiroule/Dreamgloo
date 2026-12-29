# État — MetaShado•°
2026-12-29 — Refonte de Dreamgloo/StickyStache vers MetaShado, nouveau soleil blanc et papillon ajouré, nouvelle interface mobile, nouvelle base IndexedDB. Ancien produit retiré du code actif, historique Git et base locale historique préservés.
- 100 silhouettes vectorielles originales.
- Groupes spatiaux récursifs, séquences narratives réutilisables, modes de lecture.
- Dessin/effacement et tampons positifs/négatifs éditables non destructivement ; animation des tampons.
- Métamorphose de contours simples, fondu de secours pour les formes complexes, révélation, coupe.
- Scène SVG 2,5D, profondeur trois plans et parallaxe, navigation tactile, caméra à cadrages, lumière prédéfinie.
- Sauvegarde JSON et image SVG ; hors ligne par service worker.
- Le MVP n'intègre pas Three.js, vraie lumière volumétrique, export vidéo MP4/audio, capture de gestes ou morphing des ajours complexes. Ce sont les phases suivantes.
- Les interactions tactiles physiques, la performance sur smartphone et la pertinence clinique restent à valider.

- Validation locale : 14/14 tests, compilation TypeScript et build Vite réussis ; 100 silhouettes et scène de démonstration vérifiées par rendu SVG en image.

## MetaShado V1.1 — Métamorphoses et scénario caméra
- Sélection de deux composants, transition de contours, fondu, révélation ou apparition ; durée et lecture autonome ; le résultat est réutilisable dans les groupes. Les contours sont échantillonnés à partir du masque SVG local (192 × 192), puis appariés par anneaux, y compris les ajours et fragments disjoints. Les contours complexes restent approximatifs ; un fondu est explicite si une silhouette ne peut être échantillonnée.
- Groupes récursifs sélectionnables, navigation par niveau, déliaison statique avec transformation conservée ; les histoires peuvent être séparées puis recomposées. Les groupes partagent le plan de leur conteneur.
- Caméra : cartes de cadrage, remplacement, réorganisation, durée des trajets, lecture finie, boucle ou aller-retour.
- 108 ressources : 100 ombres et 8 ensembles de particules. Chaque entrée prédéfinie est disponible statique ou animée avec une animation déterministe locale.
- Les animations internes sont figées pendant le morphing de contours (géométrie instantanée) ; le fondu conserve les mouvements. Pas de garantie de trajectoire parfaite pour des topologies complexes.
- Tests Node : 19/19 ; TypeScript et Vite OK. Le test navigateur dédié est fourni mais Chromium local n'a pas son binaire installé ; à vérifier dans le navigateur publié et sur téléphone.

## MetaShado V1.2 — automatismes créatifs
- Ajourer/assembler avec les masques natifs ; intersection reversible de deux objets, tracés simplifiés à la validation au doigt.
- Morphing : contour vectoriel échantillonné directement si compatible ; traitement multi-anneaux sinon. Courbes douce, pulsée et élastique. Aucun code externe copié.
- Articuler : placer une attache, tourner au doigt/déplacer, valider la posture B ; animation interpolée avec pivot cohérent. Les groupes imbriqués constituent la hiérarchie. Pas de découpe automatique en membres ni d'IK.
- Multiplier : même référence de composant, espacement et décalage temporel. Dans un groupe, mode Local/Liées pour éditer l'instance ou le groupe source ; invalide les contours pré-calculés des métamorphoses dépendantes, à recalculer. Ondulation collective par cascade.
- Essaimer : un élément, groupe ou histoire devient un émetteur déterministe (2 à 32 instances, quatre trajectoires, quantité, dispersion, taille, durée, décalage). Rendu limité pour contenir les graphes fortement imbriqués.
- Magnétisme optionnel : horizons 12, 30, 60 s ; périodes cycliques ramenées aux diviseurs. Inclut mouvements, particules, groupes, histoires cycliques et voyages caméra cycliques ; garde les histoires/gestes finis. Pas de promesse universelle de raccord invisible.
- Aperçus animés dans les panneaux, aucun nouvel onglet permanent ni dépendance.
- 27 tests Node dont cycle visuellement identique (chaîne SVG) sur scène cyclique, deux postures, intersection, instances liées, multiplication et magnétisme ; build Vite et TypeScript réussis. L'ergonomie tactile et le morphing multi-anneaux réel restent à essayer sur smartphone.

## MetaShado V1.3 — théâtre magique
- Bandeau Poser, Enchanter, Assembler, Jouer. Magie instantanée, choix cumulables, aperçu, édition des poses, réglages avancés repliés.
- Poses relatives multiples, aperçu fantôme, pincement tactile des objets, mouvements superposables, sélection collective et synchronisation.
- Compatibilité JSON et sauvegarde locale conservées. Pas de dépendance ajoutée.
- Tests Node : 32/32, TypeScript et Vite OK. Test Chromium (390 × 844, interactions souris) : poses, cases cumulées, magie globale, mode Assembler et menu Lumière, sans erreur JavaScript. La fluidité et l'accessibilité sur appareil physique restent à vérifier.

## 2026-12-29 — Metamorpho•° V1 (produit actif)
- Nouveau logo et palette papier, interface Créer/Raconter/Jouer, film carré. 71 Morpho tracés originaux (6 familles).
- Éditeur de tracés et groupes récursifs, gomme, déformation, bibliothèque personnelle, dessin libre. Récit par cartes de dessins clés et métamorphoses calculées, guide de correspondance et impulsion directionnelle, retouche d'un instant en dessin éditable, lecture fluide/stop-motion.
- Sauvegarde IndexedDB distincte, JSON/SVG, export vidéo local conditionnel. L'ancien code reste dans l'historique et ses bases sont intactes.
- Tests Node : 42/42 (32 anciens + 10 nouveaux), TypeScript et Vite OK. Test Chromium mobile 390×844 : exemple, guide, retouche instant, dessin, groupe imbriqué, export JSON, restauration IndexedDB réussis, aucune erreur JS. Qualité artistique et gestes physiques à évaluer ; Export WebM testé dans Chromium : 52 623 octets pour trois transitions courtes ; l’encodage MP4 annoncé par Chromium n’a pas donné de fichier, repli WebM réussi. Lecture du fichier et export sur smartphones restent à vérifier.

## 2026-12-29 — Metamorpho•° V1.1 : l'encre vivante
- 87 dessins originaux dont 16 nouvelles compositions du Cabinet poétique, ancienne collection conservée et enrichie de lavis.
- Trois pigments (ocre, bleu minéral, terre cuite), dessin en couleur, encre sèche/humide/aquarelle, papier et grain discret. Épaisseur variable, bords organiques, pigments interpolés pendant les métamorphoses.
- Sept effets procéduraux de transition, option globale. Pas de simulation hydrodynamique ni nouvelle dépendance.
- Même moteur de marques pour SVG et Canvas, champs de peinture optionnels et anciens projets acceptés.
- Tests Node : 47/47 ; build TypeScript/Vite réussi. Chromium 390×844 : choix des matières et effets, lecture, guide, retouche, dessin, groupes, JSON, sauvegarde IndexedDB. Rendu artistique et performances sur téléphone réel restent à évaluer.
- Export vidéo : MediaRecorder seul n’a pas donné de média lors du test du nouveau rendu. Nouveau chemin déterministe WebM VP8 image par image ; fichier de 261 250 octets, 800×800, 24 i/s, 0,75 s vérifié par ffprobe et décodé par ffmpeg. MP4 reste conditionnel et non validé, même chose pour les longues vidéos et les téléphones.

## 2026-12-29 — Morpho•° Paint V1.2
- Nouvelle identité et accueil animé chenille → papillon → bulle, logo et icônes PWA originaux. Préférence de mouvement réduit respectée à l'accueil et dans les miniatures.
- 93 ressources originales, dont 6 nuées vectorielles assemblables et 16 figures du Cabinet poétique. Chaque entrée possède un mouvement prédéfini ; insertion statique ou vivante, action Vie par objet et aperçu. Quatre atmosphères (poussière, pétales, étoiles, brume), sept mouvements.
- Mode Simple/Expert, scène centrale, navigation par glissement du papier, zoom, pincement à deux doigts et recentrage. Caméra fixe, voyage automatique ou cadrage mémorisé par dessin. Une seule horloge, mouvements et atmosphères ajustés aux cycles de boucle. Les effets ne sont pas un moteur 3D ni une simulation physique.
- Deux pistes locales, son importé et voix enregistrée (permission micro), réglage gain/départ, enveloppe RMS pour les matières et déplacements. Export de projet JSON avec médias intégrés. Les anciens projets restent compatibles ; audio non chiffré par l'application.
- Export vidéo WebM déterministe VP8 à 24 i/s et mix Opus lorsque AudioEncoder est disponible. Pas de repli silencieux si l'export inclut des pistes. MP4 conditionnel pour les films sans son.
- 53/53 tests unitaires, compilation TypeScript et Vite OK. Chromium 390×844 : accueil, mode expert, zoom et glissement, capture caméra, atmosphères, import WAV de test, enregistrement micro simulé, export WebM. Fichier VP8 + Opus stéréo : 279 664 octets, 800×800, 24 i/s, son 48 kHz, 0,75 s ; FFmpeg décode sans erreur. Aucune validation clinique ; micro réel, gestes physiques et performances des films longs sur appareils mobiles restent à tester.
