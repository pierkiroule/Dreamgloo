# Architecture V0.1
- src/engine.ts : types versionnés, géométrie des masques, opérations de composition, graphe des symboles acyclique.
- src/storage.ts : IndexedDB, sauvegarde du projet local.
- src/main.tsx : Finder, Cutter SVG, collection, scène SVG, composer.
- scripts/offline.mjs : service worker versionné par hash du build.
- Tests Node natifs. React et Vite seulement pour commencer.
Les photos sont des data URLs raster locales, les découpes des chemins non destructifs. Les instances ont un référentiel local, scale, rotation, opacity et depth (ordre de rendu uniquement actuellement). Les symboles sont des définitions réutilisables et imbriquées. Un moteur Three.js pourra interpréter les mêmes instances en plans texturés ; il faudra ajouter l'export raster des masques, un cache de textures, projection, caméra et timelines. L'édition de la définition et le décrochage d'instance restent à faire.
L'historique stocke les états avant/après des opérations de scène, limité à 150. Annulation scène uniquement. Pas encore de journal gestuel complet ni moteur d'apprentissage.
La sauvegarde stocke un seul projet vivant, exportable et restaurable. Ne pas considérer IndexedDB comme une sauvegarde permanente. Prévoir chiffrement, quotas et séparation des projets avant usage clinique. 
