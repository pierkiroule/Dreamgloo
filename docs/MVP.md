# MVP MetaShado•°
Un écran, bibliothèque et menus contextuels. Toucher une ombre, glisser pour déplacer ; glisser le fond, pincer pour zoomer ; boutons +/− et Tout voir. Sélection multiple via Choisir, puis Grouper (espace) ou Enchaîner (temps). Entrer dans un groupe par double-tap/bouton Entrer, Retour remonte le niveau. Les composants sont copiés à l'écriture : modifier une instance ne change pas les autres.
Tampon + est un composant d'ajout, tampon − crée un masque SVG mobile. Pinceau/gomme mémorisent les traces dans l'ordre. Animer règle la durée, le mouvement, le mode de lecture ; les ajours et tampons ont aussi leur mouvement. Le morphing interpole 128 points alignés de deux contours fermés simples, et utilise un fondu sinon.
Le théâtre a trois plans Loin/Milieu/Près, une projection 2,5D déterministe par facteur de profondeur, cinq lumières et des cadrages caméra interpolés. Les groupes conservent leurs sous-plans comme ordre interne. La lecture utilise une horloge en secondes, chaque histoire possède un temps local ; une histoire linéaire conserve sa dernière étape animée. Une caméra linéaire reste sur son dernier cadrage.
L'export statique SVG utilise le cadre mémorisé, le JSON restaure un projet complet. Le média vidéo et l'audio ne sont pas encore disponibles. Aucune donnée ancienne n'est effacée ou migrée automatiquement.

### V1.1
- Métamorphose directe A→B : extraction de contours complexes par masque alpha, anneaux et appariement déterministe, 4 transitions et modes de lecture.
- Groupes imbriqués, déliaison, séparation des histoires ; réutilisation des composants.
- Scénario caméra à cartes, cadrage/zoom, ordre, durée et lecture.
- 108 silhouettes (dont 8 particules), statiques ou animées.
- Test browser de contours : lancer Vite et ouvrir `/tests/browser-test.html` ; le résultat attendu est PASS.

### V1.2 — simplification
- Les masques SVG font office d'opérations visuelles non destructives : ajouter, soustraire, intersecter. Le trait est simplifié à sa validation.
- Métamorphoses : contour natif pour les paths simples ; masque alpha et anneaux pour les autres ; douceur, pulsation ou élasticité. Plusieurs composants peuvent être des sources.
- Poses A/B avec pivot tactile, transformations relatives, interpolation douce. Le groupe joue ses mouvements indépendamment des membres.
- Copies liées opt-in lors de l'édition d'un groupe, instances à phases décalées, ondulation et émetteurs d'instances. La modification liée préserve l'identifiant source et invalide les morphings mis en cache s'ils en dépendent.
- Magnétisme temporel (12/30/60 secondes), opt-in, sans modifier les réglages nominaux ; les périodes cycliques sont ajustées lors du rendu.
