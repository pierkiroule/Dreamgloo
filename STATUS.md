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
