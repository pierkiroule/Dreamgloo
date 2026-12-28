# État
2026-12-28 — V0.1 socle React/Vite/TS.
Finder Openverse, import raster et repli CORS, quatre outils de découpe manuelle non destructive, bibliothèque IndexedDB, scène 2D SVG manipulable, symboles imbriqués, undo/redo scène, export/import JSON, cache PWA.
Tests unitaires Node : 5 réussis ; build TypeScript/Vite réussi. 
À poursuivre : gestes multipoints, masques avancés, édition de définitions, scène Three.js véritable 2,5D, animation, caméra et export vidéo. Aucun usage clinique réel avant audit.
Test E2E Chromium tenté : environnement sans binaire Chromium utilisable (wrapper installé, exécutable absent). Parcours navigateur, Openverse réel, fluidité tactile et rechargement hors ligne restent à valider sur appareil. Aucun résultat de test navigateur revendiqué.
2026-12-28 — Correctif V0.1.1 : conversion SVGPoint/DOMPoint en objets {x,y} natifs, protection de la sauvegarde et de l'export, service worker avec activation de la mise à jour. 6 tests unitaires (dont régression clone/JSON) et build réussis ; validation tactile réelle à poursuivre.
2026-12-28 — V0.2 : pack local de 10 photographies Smithsonian (CC0 vérifié sur les médias), familles, mots-clés modifiables, recherche locale, fiches de provenance et liens vers fragments et symboles imbriqués. Explorateur Openverse CC0 strict, raccourcis thématiques, pagination, repli manuel. Cache PWA des dix JPEG. Tests unitaires et build réussis ; recherche en ligne et parcours tactile à vérifier sur appareil (API Openverse inaccessible depuis l'environnement de test).
