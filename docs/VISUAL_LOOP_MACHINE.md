# StickyStache — The Visual Loop Machine
Cut. Stick. Loop. Forever.

## Direction produit
Flow Découper → Composer → Animer → Exporter. Fabriquer des automates photographiques récursifs, sans IA et sans serveur. Les définitions réutilisables restent des graphes de fragments avec leurs masques et leur provenance ; leurs instances peuvent porter des mouvements.

## V1 (socle livré)
- Horloge maître unique, 1–60 s (12 s par défaut).
- Durées indépendantes quantifiées automatiquement en master / n (n entier) ; cycles en phase à t = 0 et à la fin du cycle maître.
- REC : sélectionner un objet, choisir la durée, armer le geste, déplacer avec un doigt et relâcher. La trajectoire est enregistrée en coordonnées du parent et normalisée sur un demi-cycle ; retour symétrique sur l'autre demi-cycle. Interpolation Hermite avec vitesse nulle aux extrémités.
- Oscillateurs : balancer, respirer, vibrer, tourner. Addition des offsets et rotations, multiplication des échelles. Superposition, durée, activation et suppression indépendantes.
- Double-tap ou « Entrer » dans une invention, « Remonter » ou sélection par nom. Les animations sur un enfant sont partagées par les instances de sa définition parente. Les animations du parent et de l'enfant se composent via les transformations SVG.
- Project version 1 : champs optionnels `loopDuration` et `Instance.loops`, compatibles avec les anciens fichiers ; pas de changement IndexedDB. Export et import JSON existants incluent les animations.
- Décomposition : les mouvements des enfants sont rebasés dans le repère du parent. Une instance portant elle-même des boucles ne peut pas être aplatie sans les retirer ; l'original reste réutilisable. Les boucles d'un enfant ne sont pas indépendantes par copie de définition à ce stade.

## Suite
V2 : squelette articulé, réglages d'amplitude et édition de trajectoire, contrôles d'imbrication et de composition, vérification visuelle de raccords.
V3 : caméra cyclique (aller-retour symétrique avec ralentissements, horloge interne continue), export rendu déterministe PNG, GIF, WebP animé, MP4/WebM selon codecs locaux disponibles ; projet JSON + médias. Pas de montage vidéo intégré.
V4 : déformation, émetteur de fragments, physique cyclique. Toute nouvelle animation doit respecter l'horloge maître ; pas de dépendance à un état simulation non reproductible.

## Limites de validation
Tests Node du moteur, compilation TS et build Vite. Rendu SVG/tactile réel, performances mobiles et export animé à valider. Uniquement déplacement gestuel mono-doigt dans V1 ; rotation/échelle via oscillateurs simples. Pas de squelette, caméra, physique ni export animé dans cette version. Cohérence visuelle de tous les raccords dépendra aussi du futur moteur de rendu/export.

## V0.8 — édition fractale par points
La même unité peut être un fragment, une invention, un personnage ou un morceau d'une invention. Chaque instance porte son propre `rig` (points locaux) et ses boucles. Les enfants d'une définition réutilisée restent liés par défaut.
- Un seul geste pour animer : sélectionner l'objet, « + Points », toucher pour poser des points mobiles, puis tirer un point. Au relâchement, sa trajectoire est mémorisée comme aller-retour cyclique. Tirer à nouveau remplace sa propre piste, sans affecter les autres.
- Un point mobile déplace la matière ; un point seul translate la totalité. Une ancre fixe retient la matière. Une articulation dépend d'un point antérieur et conserve sa longueur de liaison (commande par déplacement tangentiel).
- Triangulation de Delaunay, affine par triangle via SVG, poids fixes pour les sommets périphériques. Les photos et masques restent originaux ; aucun aplatissement persisté. Les ancêtres et descendants combinent leur animation ; une enveloppe stable couvre les déplacements des descendants.
- Double-tap ou « Entrer », fil d'Ariane et remontée. Grouper plusieurs éléments frères crée une nouvelle définition réutilisable en conservant les rigs et boucles internes. Délier effectue une copie à l'écriture le long du chemin sélectionné, sans dupliquer les images. Retouche du fragment ou du masque de variation via Cutter, puis retour au chemin animé. Une invention simple peut être redécoupée en nouvelle variante dans la collection.
- Les anciens oscillateurs et gestes restent lisibles et désactivables dans une section repliée.
- Limites : 24 points par instance ; pas encore de cinématique inverse multios ni de contrôle anti-repliement des triangles ; la décomposition d'un parent portant des points ou des boucles est protégée. La décomposition d'un enfant d'une variante masquée est également bloquée pour conserver la structure du masque. Les parties de définition sont partagées tant que non déliées.
- Le modèle et l'interpolation sont testés automatiquement ; les jointures visuelles des triangles, la fluidité de maillages imbriqués et le parcours tactile doivent être validés en navigateur sur smartphone avant élargissement.

### V0.8.1 — Manipulation directe
Tirer directement une image sans point crée et enregistre son premier mouvement en un geste. « + Point » autorise un point supplémentaire, posé ou tiré immédiatement. Relâcher démarre la lecture ; « Modifier » ramène au repos. Les poignées sont toujours au-dessus de la scène, indépendantes du rendu et des masques. La matrice du chemin imbriqué relie coordonnées locales et scène au repos, et la matrice écran SVG est figée au début du geste. Seuil tactile en pixels écran. Zoom facultatif, articulation pilotée par la direction du doigt et translation uniforme optimisée. Anciennes données compatibles.

## V0.9 — Motion Stickers
L'interface principale abandonne le maillage au profit des mouvements réutilisables. Un objet porte un pivot local (point de transformation, centre par défaut) et plusieurs clips. Le pivot ne change pas la géométrie au repos ; le calcul compensatoire conserve exactement sa position pendant une rotation ou une mise à l'échelle, y compris sous réflexion et transformation imbriquée. La translation reste dans le repère local de l'objet.
- Six comportements procéduraux cycliques et bibliothèque locale de trajectoires dessinées (aller-retour). Glisser-déposer tactile/souris sur la scène, ou sélectionner puis toucher la carte. Pour les petits écrans, défilement automatique près des bords pendant le drag.
- Clips indépendants : amplitude, durée quantifiée master/n, orientation de trajectoire, activation, suppression. Rotation aller-retour afin qu'une amplitude fractionnaire ne provoque pas de saut à la fermeture du cycle.
- Chaque clip conserve une copie du mouvement, indépendante de la bibliothèque. Pivots et mouvements sérialisables dans les projets version 1 (champs optionnels). Groupement, navigation, déliaison et retouche demeurent sous les outils de structure.
- Ancien maillage accessible lorsqu'un rig existe ; anciens gestes/oscillateurs lisibles et désactivables. Pas de caméra ni export animé dans cette version. Contrôle du drag and drop et de l'ergonomie sur téléphone encore requis.

### V0.9.1 — Épure de l'animation
Seul le rendu rigide (translation, rotation, échelle, masques) subsiste. L'ancien éditeur, le triangulateur et le rendu maillé sont retirés. Les champs historiques restent valides et conservés dans le JSON ; les déformations multipoints ne sont plus jouées. Les anciennes translations à un seul point, sans rotation/échelle concomitante et compatibles avec le format de trajectoire, sont récupérées à l'identique comme clips Motion Stickers. Le bouton « Placer le pivot » met la scène au repos et permet de toucher une position, même en dehors de l'objet, ou de glisser le pivot. Le point est enregistré en coordonnées locales. L'horloge ne relance plus les cartes et contrôles à chaque frame ; le rendu du fragment photo est mémorisé.
