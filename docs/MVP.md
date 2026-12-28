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
Priorité actuelle : stickers SVG originaux, Vectorizer local, composition récursive, mouvements cycliques et recoloration. La bibliothèque de fragments photographiques n'est plus distribuée. L'import d'une image raster dans le Vectorizer sert uniquement de source temporaire pour obtenir des formes vectorielles colorées, et n'est pas conservé dans le projet. Les régions sont séparées par couleur et connexité, non par reconnaissance sémantique. Le moteur historique accepte les anciens projets ; le Cutter n'est plus un écran principal. Export JSON local conservé ; export vidéo et vectorisation lissée avancée hors périmètre.
