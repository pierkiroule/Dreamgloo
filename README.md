# DreamGloo•°
Le studio de l'imaginaire vivant. Découpe. Assemble. Anime. Voyage. Rêve.

## Prototype V0.1
Trouver des photos via Openverse (CC0/PDM) ou importer les siennes, découper manuellement, constituer une bibliothèque locale, composer et ranger des inventions imbriquées. Le rendu SVG 2D préserve les masques et les définitions de symboles. Aucun serveur ni IA pour la création.
```sh
npm ci
npm test
npm run build
npm run dev
```
Node 22.18+ (tests TypeScript natifs), navigateur moderne. Pour tester la PWA hors ligne : npm run build puis npm run preview, charger une fois en ligne et attendre l'installation du service worker. Import/export JSON contient les photos : conserver le fichier en lieu sûr. Vérifier les droits à la source. La recherche nécessite Internet ; certains hôtes bloquent le téléchargement direct.
Prototype non validé pour données cliniques. Voir STATUS.md.
