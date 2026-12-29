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
