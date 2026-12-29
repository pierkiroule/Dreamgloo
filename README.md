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
