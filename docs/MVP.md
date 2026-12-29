# MVP refondu
P0 : Finder CC0 multisource (Openverse, iNaturalist, Cleveland) et import local, découpe manuelle et assistance locale sur demande (lasso, polygone, rectangle, ellipse, baguette, contour), bibliothèque IndexedDB et export/import JSON, composer tactile, symboles récursifs, historique d'opérations, PWA.
P1 : Cutter avancé (Bézier, pinceau, gomme, contour), gestes multipoints (V0.3 réalisés, validation tactile à poursuivre), variation récursive, retouche de masque et décomposition (V0.6), miniatures cadrées, export image/planche.
P2 : Stage Three.js véritable 2,5D, portails, animation par démonstration, timelines locales et pouvoirs.
P3 : caméra, audioréactivité, export vidéo Mediabunny, moteur procédural fondé sur la collection locale.
Aucun détourage automatique en lot ni IA, aucun corpus massif, aucun LLM Wiki obligatoire. Interface accessible aux enfants : validation utilisateur nécessaire.

V0.7 : premier looper visuel (voir [Visual Loop Machine](VISUAL_LOOP_MACHINE.md)) : gestes de déplacement, oscillateurs, horloge maître, cycles imbriqués et synchronisés, stockage local. Caméra et exports animés restent à construire.

V0.8 : édition fractale dans Animer, points locaux (mobile/ancre/articulation), triangulation et geste cyclique, groupement/déliaison/retouche à chaque niveau, compatibilité anciens projets. Voir le chapitre V0.8 de [Visual Loop Machine](VISUAL_LOOP_MACHINE.md).

V0.9 : bibliothèque de mouvements réutilisables, dessin de trajectoire, glisser-déposer et pivot local par instance. Le maillage devient avancé/compatibilité. Voir [Visual Loop Machine](VISUAL_LOOP_MACHINE.md).

V0.9.1 : clarification du pivot, retrait du maillage actif (ancien format importable), horloge séparée du reste de l'interface et mouvements contextuels.

### StickyLibrary (pack éditorial)
Catalogue JSON par fragment (identité stable, nom bilingue, catégorie, provenance, licence CC0, image/miniature, dimensions, pivot normalisé et ancres extensibles). Pipeline hors runtime, validation éditoriale explicite. Import en Photo + Fragment natifs, instance réutilisable ; les médias importés vivent dans le projet IndexedDB. Le service worker précache seulement le catalogue et les ressources core existantes, puis met en cache les images effectivement consultées. Aucun moteur de segmentation automatique livré côté utilisateur.

## Pivot produit — StickyStache Vector Studio
Priorité actuelle : stickers SVG originaux, composition récursive, mouvements cycliques et recoloration. Le Vectorizer est retiré pour simplifier le parcours ; aucun import raster dans le parcours principal. Les projets SVG historiques restent lisibles. La bibliothèque photographique n'est plus distribuée. Export JSON local conservé.

### Diorama vivant
Bibliothèque éditoriale de stickers préanimés, manipulation indivisible, tempo par sticker, export SVG autonome animé ou fixe. Pas de Finder, import de médias, Cutter, vectorisation ou édition des pièces internes en interface. Les parties restent un détail du moteur.

### Groupes et plans
Niveau 0 = scène. Niveau 1+ = groupes de stickers indivisibles ou de groupes. Entrée par double-tap ou bouton, navigation par retour. Les groupes créés par l'utilisateur sont dégroupables ; si leur mouvement parent est actif, il doit être retiré avant de dégrouper pour ne pas perdre l'animation. Chaque niveau a son ordre Dessus/Dessous et ses pivots. Le moteur conserve une limite de profondeur de 32, y compris les parties internes.

### Atelier à écran unique
Le diorama est le centre de l'interface : barre basse fixe (Stickers, Jouer/Stop, Grouper, Annuler), retour de groupe et liste des objets en haut. Un tap sur un sticker ouvre ses commandes ; un double-tap sur un groupe entre dans son niveau. Les panneaux Stickers, Objets, Anime, Plus et Projet se ferment pour libérer la scène. Les commandes contextuelles ne redimensionnent pas la scène afin de garder les gestes précis. Lecture sans outils de sélection. Les exports restent SVG animé, SVG fixe et JSON.

### Collection Rêveries 70–80
Signature artistique unique : palette d'impression douce, dégradés vectoriels, grain géométrique léger, contours affinés et mouvements contemplatifs. 53 illustrations originales (dont 8 curiosités composites) ; motifs et références de peinture SVG strictement locaux. Pas de banque externe intégrée : les futures acquisitions ne sont admissibles qu'après vérification de leur provenance, conversion en formes sûres et validation visuelle. Les anciens projets ne sont pas recolorés automatiquement. Régénérer avec `node scripts/build-stickers.mjs`, puis `npm run build`. Régénérer le visage avec `node scripts/build-brand.mjs`, puis exporter public/icon.svg en PNG 192 et 512 avec Inkscape. L'interface utilise le visage animé sauf si l'utilisateur préfère les mouvements réduits.

### Toile étendue et cadre d'export
Sur le fond : glisser pour naviguer, pincer pour zoomer autour des doigts ; sur ordinateur, la molette zoome autour du pointeur. Le geste commencé sur un sticker conserve le déplacement et la transformation de l'objet. La scène n'a plus de bord d'édition ; le cadre clair est indépendant de la navigation. Les commandes +, − et Tout voir restent accessibles. Chaque niveau retrouve sa vue lors d'une navigation dans la session. Le menu Exporter permet de définir le cadre à partir de la vue de niveau 0, de cadrer les objets au repos avec une marge, ou de revenir au cadre existant. Le cadre est sauvegardé (optionnel dans Project v1), l'export SVG reste en 800 × 520 avec découpe au cadre. Les mouvements très amples peuvent nécessiter une marge supplémentaire. La caméra n'est pas animée et ne fait pas partie de l'historique des objets.
