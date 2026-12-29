# Morpho•° Paint — architecture V1
## Modèle
Un projet contient des dessins clés ordonnés, une bibliothèque personnelle et un papier uni. Chaque dessin contient des Morpho : tracés centraux vectoriels, transformation locale et enfants récursifs. L'aplatissement de tous les enfants est calculé pour le rendu et le morphing ; l'arbre reste éditable. Le format est distinct des ombres MetaShado.

## Métamorphose
1. Échantillonnage par longueur d'arc et descripteurs de position, longueur, aspect, fermeture et rectitude.
2. Appariement de coût minimum global avec cases fictives pour les traits sans partenaire (heuristique gloutonne bornée pour grandes scènes).
3. Alignement du sens et décalage circulaire pour les courbes fermées ; 49 à 129 points ; interpolation douce.
4. Appariements guidés prioritaires, point de correspondance et impulsion qui agit seulement en cours de transition ; les autres appariements restent libres.
5. Les traits sans correspondant se rétractent/surgissent en fondu. Le film conserve exactement les dessins clés aux extrémités. Les transitions ouvert/fermé restent des approximations.
6. Retoucher un instant : insertion de la géométrie interpolée en tant que Morpho autonome, préservation de la durée totale, recalcul des deux transitions. Le stop-motion est un échantillonnage temporel (8 images/s), pas un stockage de milliers d'images.

## Interaction
Bibliothèque par catégorie/recherche, 93 figures au trait originales (dont 16 dans le Cabinet poétique). Dessiner au doigt, raccord des extrémités proches, lissage RDP, gomme géométrique, déformation à influence locale, transformations et assemblage. Double-tap ou Entrer sur un groupe ; retour par niveau. Sauvegarder dans Mes Morpho. Une carte = un dessin statique ; les flèches ouvrent l'édition de la transition.
 
## Export et tests
JSON natif, SVG statique, vidéo sans audio via encodage local du Canvas en WebP/VP8 et assemblage WebM à 24 i/s ; repli sur MediaRecorder MP4/WebM. Export ≤ 60 s. PWA hors ligne après chargement, base IndexedDB indépendante. Tests Node, test UI mobile Chromium avec gestes souris. Les tests ne constituent pas une validation clinique.

## Matières et pigments — V1.1
Chaque tracé peut porter trois coefficients de pigment, une intensité de lavis et une épaisseur de plume. Ces données facultatives préservent les anciens projets V1. La géométrie centrale reste éditable. Le moteur interpole les pigments et l'épaisseur des traits appariés. Trois matières (encre sèche, humide, aquarelle) ; sept effets de transition prédéfinis, choisis globalement. Les effets sont procéduraux : rubans d'épaisseur variable, courbes cubiques, lavis superposés, granulation et champs de déplacement contrôlés par la progression. Ce n'est pas une simulation de fluide. Un seul générateur de marques alimente le SVG et le Canvas vidéo ; tous les calculs sont locaux et déterministes.

## V1.2 — Mise en scène
Les Morpho portent un comportement de vie facultatif. Les pivots et influences sont propagés à l’aplatissement et interpolés dans les paires de tracés. Les cycles sont ajustés à la durée du film en mode boucle. Les nuées comportent des tracés indépendants, éditables. Les quatre atmosphères décoratives sont des marques calculées à l’échelle de l’écran ; ce ne sont pas des volumes 3D.
La caméra auto cadre les bornes du dessin ; les cadrages manuels sont mémorisés dans chaque image clé. Interpolation du centre et du logarithme du zoom ; papier navigable avec panoramique et pincement, export carré. Le mode Expert révèle les guides, retouche et réglages fins.
Les pistes voix et musique/son sont stockées dans IndexedDB, identifiées dans le projet ; JSON portable intègre les blobs en données base64. Deux pistes avec départ et volume, mixage hors ligne, réactivité RMS. Enregistrement micro sur permission navigateur, arrêt manuel ou après 60 s. Export WebM VP8 et Opus si AudioEncoder disponible ; le repli MediaRecorder ne produit que les films sans piste. Limites : 60 s de vidéo, 60 Mo/5 min par audio, aucun serveur. Micro réel, iOS et Android physiques à tester.
