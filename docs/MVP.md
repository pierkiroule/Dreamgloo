# Metamorpho•° V1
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
Bibliothèque par catégorie/recherche, 71 figures au trait originales. Dessiner au doigt, raccord des extrémités proches, lissage RDP, gomme géométrique, déformation à influence locale, transformations et assemblage. Double-tap ou Entrer sur un groupe ; retour par niveau. Sauvegarder dans Mes Morpho. Une carte = un dessin statique ; les flèches ouvrent l'édition de la transition.
 
## Export et tests
JSON natif, SVG statique, vidéo sans audio via capture canvas et MediaRecorder (MP4 si disponible, sinon WebM). Export vidéo temps réel ≤ 60 s. PWA hors ligne après chargement, base IndexedDB indépendante. Tests Node, test UI mobile Chromium avec gestes souris. Les tests ne constituent pas une validation clinique.
