# MetaShado•° — Le théâtre des ombres qui se métamorphosent

Atelier d'ombres métaphoriques animées, mobile-first, sans IA et sans serveur. Le dépôt GitHub conserve son nom historique Dreamgloo. MetaShado remplace StickyStache dans cette branche ; les anciennes versions restent dans l'historique Git et les anciennes bases locales restent intactes.

- Shado : silhouette vectorielle pleine ou ajourée, 100 illustrations originales incluses.
- MetaShado : groupe spatial récursif, éditable à chaque niveau.
- ShadoStory : enchaînement temporel de composants, avec lecture linéaire ou cyclique.
- Tampons positifs/négatifs non destructifs, pinceau/gomme libres, ajours animables.
- Trois plans 2,5D, parallaxe SVG, toile navigable, cinq éclairages et caméra par cadrages.
- Boucles locales synchronisées par une horloge globale, modes boucle, aller-retour, une fois, répétitions.
- Sauvegarde IndexedDB dans `metashado-studio`, projets JSON rééditables, export image SVG.

Le morphing initial interpole les contours fermés simples ; les composites/ajours complexes utilisent un fondu. Le rendu actuel est SVG, sans Three.js ni encodage vidéo/audio (prochaines phases). Le code de scène est indépendant de l'interface et déterministe.

## Développement

```sh
npm ci
npm run dev
npm test
npm run build
```

Les silhouettes sont dans `src/shados.ts`, les données et le graphe dans `src/model.ts`, l'horloge dans `src/clock.ts`, le moteur dans `src/render.ts`. Aucun média tiers, aucune requête de recherche, aucun traitement IA. Les images de marque PNG dérivent de `public/icon.svg`.

**Usage clinique :** outil créatif expérimental ; aucune interprétation automatisée, aucun diagnostic. Valider confidentialité, ergonomie et pertinence clinique avant usage auprès de patients.

### Métamorphoses, groupes et caméra (V1.1)
Choisir → sélectionner deux ombres (ou groupes) → Métamorphoser → choisir la transition et la lecture. Le résultat est un composant autonome. Le mode statique/animé de la bibliothèque s'applique aux 108 ressources, dont huit nuées (oiseaux, feuilles, pluie, poussière, papillons, poissons, étoiles, pétales). Entrer dans un groupe pour modifier ses membres, ou le délier. Caméra : mémoriser les cadrages, les réordonner puis jouer le voyage. Le morphing de contours est une approximation à partir de masques locaux ; les formes très fines demandent validation visuelle.

### V1.2 — gestes créatifs
- Sélectionner une ombre, bouton Animer : aperçu, mouvement naturel, articuler en deux postures, essaimer ; pour un groupe, onduler les membres. Les fonctionnalités sont contextuelles.
- Choisir plusieurs ombres : grouper, métamorphoser, puis Plus pour multiplier ou intersecter. Dans un groupe : Local (copie à l'écriture) ou Liées (modifie la source partagée).
- Le bouton ↻ en haut active le magnétisme 12/30/60 s : les cycles périodiques adoptent automatiquement un diviseur, les histoires finies ne sont pas forcées à boucler.
- Algorithmes natifs inspirés des principes décrits par Paper.js, Flubber, Lottie, Anime.js, Theatre.js et Mo.js ; aucune dépendance nouvelle et aucun code tiers repris. L'articulation est une hiérarchie de composants rigides, sans IK.

### V1.3 — théâtre magique
Quatre commandes : **Poser · Enchanter · Assembler · Jouer**. Enchanter propose des mouvements cochables, superposables et un bouton Magie instantanée (mouvement naturel ou oscillation + effet secondaire, décalage entre ombres). On peut appliquer la magie à toute la scène. Les réglages de durée et de lecture sont dans Plus de possibilités.
Créer mes poses : déplacer, pincer ou tourner l'ombre, mémoriser plusieurs poses, puis Jouer. Un fantôme indique la pose précédente. Les positions mémorisées sont relatives au composant ; elles se combinent avec ses effets, avec les animations de ses enfants et avec la caméra. Boucle, aller-retour ou une fois. Le pincement commencé sur le fond cadre la scène ; commencé sur une ombre, il transforme l'ombre. Lumière et Caméra restent accessibles dans le menu ⋯.
