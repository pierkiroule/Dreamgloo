# Metamorpho•° — L’encre vivante
**L’art de raconter en métamorphoses.** Atelier vectoriel de création poétique, local-first, React/Vite/TypeScript. Aucun compte, IA, backend ni dépendance graphique.

## Créer · Raconter · Jouer
- Créer : 87 Morpho originaux au trait d'encre, dont 16 compositions du Cabinet poétique, dessin tactile, gomme géométrique, déformation locale, déplacement, taille, rotation, copie, composition récursive, bibliothèque personnelle.
- Raconter : une suite de dessins SVG, réorganisation, duplication, durée par transition, boucle facultative. Le moteur apparie automatiquement les traits, oriente les courbes et fait apparaître/disparaître les traits sans partenaire.
- Toucher une flèche entre deux dessins : afficher les associations calculées, sélectionner deux points, verrouiller ou tracer une impulsion sur le second dessin. Les autres traits restent automatiques.
- Jouer : film fluide ou à 8 images/seconde, pause et lecture. Retoucher cet instant crée un vrai dessin vectoriel intermédiaire qui peut être redessiné et réutilisé. Seules les images clés sont sauvegardées.
- Six papiers unis, trois pigments aquarelle (ocre, bleu minéral, terre cuite), trait à épaisseur variable et trois matières. Sept effets de transition : encre liquide, capillarité, délavé, confluence, efflorescence, filament, respiration. Export JSON, SVG et vidéo locale (WebM VP8 image par image si disponible, sinon MP4/WebM selon MediaRecorder, 60 s max, sans audio). 

## Développement
```sh
npm ci
npm test
npm run build
npm run dev
```
Test UI optionnel : servir Vite au port 4173, puis `node tests/ui-smoke.cjs` avec playwright-core et Chromium installés. Possibilité de fournir `PLAYWRIGHT_CORE_PATH`, `CHROMIUM_EXECUTABLE` ou `CHROMIUM_MODULE`. 

## Architecture
`src/metamorpho/` est le produit actif. `engine.ts` : géométrie pure, interpolation, appariement global de coût minimal, déformation, chronologie et données exportables. `library.ts` : dessins centre-ligne originaux. `art.ts` : rendu vectoriel partagé entre aperçu, SVG et vidéo. `App.tsx` : interface tactile. Base IndexedDB `metamorpho-studio`, distincte de MetaShado et StickyStache. Aucune migration destructive. L'ancien code MetaShado est conservé dans le dépôt et l'historique Git ; il n'est pas chargé par l'application actuelle.

## Limites
Métamorphose heuristique, pas de compréhension sémantique ou de garantie de beau résultat entre topologies arbitraires. Un guide par paire de traits, plusieurs paires possibles ; les guides sont conservés pour une transformation spatiale mais réinitialisés autour d'une édition qui modifie les traits. Le moteur recalcule chaque côté d'une image clé nouvellement créée. Le rendu utilise des courbes et rubans vectoriels ; la diffusion des pigments est une approximation procédurale, pas une simulation physique ; pas d'animation autonome de chaque Morpho ni import SVG externe dans cette V1. La gomme découpe en segments, sans raster. Film carré, jusqu'à 100 images clés, export 60 s max.

**Médiation thérapeutique :** outil créatif expérimental ; aucun diagnostic ni interprétation automatisée. Valider fluidité, pertinence et confidentialité avant usage clinique. Ne pas stocker de données patients identifiantes dans des projets ou exemples partagés.
