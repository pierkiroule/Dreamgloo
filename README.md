# Morpho•° Paint — L’encre vivante
**L’art de raconter en métamorphoses.** Atelier vectoriel de création poétique, local-first, React/Vite/TypeScript. Aucun compte, IA, backend ni dépendance graphique.

## Créer · Raconter · Jouer
- Créer : 93 Morpho originaux au trait d'encre, dont 16 compositions du Cabinet poétique et 6 nuées, dessin tactile, gomme géométrique, déformation locale, déplacement, taille, rotation, copie, composition récursive, bibliothèque personnelle.
- Raconter : une suite de dessins SVG, réorganisation, duplication, durée par transition, boucle facultative. Le moteur apparie automatiquement les traits, oriente les courbes et fait apparaître/disparaître les traits sans partenaire.
- En mode Expert, toucher une flèche entre deux dessins : afficher les associations calculées, sélectionner deux points, verrouiller ou tracer une impulsion sur le second dessin. Les autres traits restent automatiques.
- Jouer : film fluide ou à 8 images/seconde, pause et lecture. Retoucher cet instant crée un vrai dessin vectoriel intermédiaire qui peut être redessiné et réutilisé. Seules les images clés sont sauvegardées.
- Six papiers unis, trois pigments aquarelle (ocre, bleu minéral, terre cuite), trait à épaisseur variable et trois matières. Sept effets de transition : encre liquide, capillarité, délavé, confluence, efflorescence, filament, respiration. Export JSON, SVG et vidéo locale (WebM VP8 image par image si disponible, sinon MP4/WebM selon MediaRecorder, 60 s max ; son mixé en Opus si WebCodecs compatible). 

## Simple / Expert
- Accueil animé : chenille → papillon → bulle, avec animation réduite si préférence système.
- Mode Simple : trois actions, insertion immédiate, figures vivantes, magie instantanée, atmosphères et son. Mode Expert : guide des tracés, retouche d'un instant, réglages d'intensité et de vitesse, cadrage manuel par dessin.
- Papier navigable : déplacer le fond, pincer ou utiliser les commandes de zoom, recentrer. Le monde n'est plus limité au cadre d'export carré. La caméra relie les cadrages associés aux dessins clés, automatiquement ou manuellement.
- Son : piste importée et voix micro, volume et départ réglables, stockage local. Réactivité par enveloppe RMS pré-calculée. La vidéo WebM peut contenir le mix des deux pistes avec WebCodecs Opus ; aucun export silencieux implicite si le son est demandé. JSON avec médias audio incorporés, fichier potentiellement volumineux.
- Le logo, les nuées et les effets sont originaux ; pas de serveur ni média distant.

## Développement
```sh
npm ci
npm test
npm run build
npm run dev
```
Tests UI optionnels : `tests/cinema-smoke.cjs` (micro simulé et export son), `tests/art-smoke.cjs` et `tests/ui-smoke.cjs`. servir Vite au port 4173, puis `node tests/ui-smoke.cjs` avec playwright-core et Chromium installés. Possibilité de fournir `PLAYWRIGHT_CORE_PATH`, `CHROMIUM_EXECUTABLE` ou `CHROMIUM_MODULE`. 

## Architecture
`src/metamorpho/` est le produit actif. `engine.ts` : géométrie pure, interpolation, appariement global de coût minimal, déformation, chronologie et données exportables. `library.ts` : dessins centre-ligne originaux. `art.ts` : rendu vectoriel partagé entre aperçu, SVG et vidéo. `cinema.ts` : mouvements, caméra et atmosphères. `sound.ts` : lecture, capture et analyse audio locales. `webm.ts` : VP8/Opus. `App.tsx` : interface tactile. Base IndexedDB `metamorpho-studio`, distincte de MetaShado et StickyStache. Aucune migration destructive. L'ancien code MetaShado est conservé dans le dépôt et l'historique Git ; il n'est pas chargé par l'application actuelle.

## Limites
Métamorphose heuristique, pas de compréhension sémantique ou de garantie de beau résultat entre topologies arbitraires. Un guide par paire de traits, plusieurs paires possibles ; les guides sont conservés pour une transformation spatiale mais réinitialisés autour d'une édition qui modifie les traits. Le moteur recalcule chaque côté d'une image clé nouvellement créée. Le rendu utilise des courbes et rubans vectoriels ; la diffusion des pigments est une approximation procédurale, pas une simulation physique ; mouvements procéduraux (pas de squelette articulé), pas d'import SVG externe. La gomme découpe en segments, sans raster. Film carré, jusqu'à 100 images clés, export 60 s max.

**Médiation thérapeutique :** outil créatif expérimental ; aucun diagnostic ni interprétation automatisée. Valider fluidité, pertinence et confidentialité avant usage clinique. Ne pas stocker de données patients identifiantes dans des projets ou exemples partagés.
