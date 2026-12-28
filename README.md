# StickyStache
Ancien nom : DreamGloo. Le dépôt et la base IndexedDB historiques sont conservés pour préserver les créations.
Le collage photo à moustaches surréalistes !

Cut. Stick. Loop. Forever.

## Prototype V0.1
Trouver des photos via Openverse (CC0 exclusivement) ou importer les siennes, découper manuellement, constituer une bibliothèque locale, composer et ranger des inventions imbriquées. Le rendu SVG 2D préserve les masques et les définitions de symboles. Aucun serveur ni IA pour la création.
```sh
npm ci
npm test
npm run build
npm run dev
```
Node 22.18+ (tests TypeScript natifs), navigateur moderne. Pour tester la PWA hors ligne : npm run build puis npm run preview, charger une fois en ligne et attendre l'installation du service worker. Import/export JSON contient les photos : conserver le fichier en lieu sûr. Vérifier les droits à la source. La recherche nécessite Internet ; certains hôtes bloquent le téléchargement direct.
Prototype non validé pour données cliniques. Voir STATUS.md.

## Photothèque V0.2
Dix photographies Smithsonian Open Access CC0 intégrées au pack local, avec provenance, familles et mots-clés. Les fiches relient chaque photo à ses fragments et inventions, y compris les symboles imbriqués. Le catalogue est dans `src/starter.json`. Les fichiers sont inclus dans le cache hors connexion. La recherche Web est filtrée sur CC0 ; télécharger manuellement si CORS bloque. Les métadonnées de licence ont été vérifiées sur les médias Smithsonian le 28 décembre 2026. Ne pas saisir de données patient dans une recherche Web.

## Composer V0.3
Glisser avec un doigt ; pincer et tourner avec deux doigts. Pour un réglage à la souris ou avec un doigt, les poignées Moveable entourent la sélection. Le mode sélection multiple permet d'ajouter ou retirer des éléments, puis de manipuler, dupliquer ou refléter le groupe. Les références aux images et symboles restent inchangées ; les nouvelles propriétés miroir sont facultatives dans les anciens projets. L'original et les masques sont conservés.

## Explorateur CC0 sans clé
Openverse (20 résultats maximum par page anonyme), iNaturalist (photos du vivant CC0, vérifiées individuellement) et Cleveland Museum of Art (objets et œuvres dont les images sont explicitement CC0). Le mode Auto tente les sources en cascade. Aucun compte requis, aucun proxy ni serveur DreamGloo. La recherche Web n'est pas confidentielle : utiliser uniquement des termes génériques. Certains hôtes peuvent refuser l'import direct (repli fichier local avec provenance).

## Smart Cutter V0.4
Le Cutter ajoute pinceau/gomme, sélection de couleurs contiguës, contour assisté par contraste (tracer près du bord), formes régulières, inversion et lissage. Les masques vectoriels ont désormais plusieurs contours et des trous, sans altération de la photo. Perfect Freehand, Polygon Clipping et Magic Wand JS sont chargés à la demande et fonctionnent sans connexion. Loupe, zoom/panoramique à deux doigts, aperçu transparent, annuler/rétablir et retouche d'un fragment existant. Mettre à jour un fragment modifie les occurrences liées ; enregistrer une nouvelle découpe conserve l'ancien fragment. La baguette n'est pas une reconnaissance de sujet par IA et les contours complexes demandent des corrections manuelles.

## Métamorphoses récursives V0.6
Une invention de la collection peut être redécoupée, comme une photo : le Smart Cutter utilise un aperçu PNG temporaire local rendu à partir du SVG existant. Une variation conserve uniquement un masque vectoriel en coordonnées de sa source et une référence à l'invention originale ; aucun PNG de composition n'est enregistré. Les outils de gomme, pinceau, baguette et contours restent utilisables. Une variation peut redevenir la source d'une autre variation. « Retoucher le masque » permet une modification explicite des occurrences liées ; « Redécouper » crée une nouvelle variation. « Décomposer » déploie une copie des éléments dans la scène (transformations conservées, l'opacité de groupe est distribuée aux éléments) ; « Restaurer la source » retire le masque uniquement de cette copie. L'original reste dans la collection. Les anciennes sauvegardes restent compatibles.

### Visual Loop Machine
Dans **Animer**, choisis une invention, fixe son cycle et enregistre un déplacement avec REC, ou ajoute un oscillateur. Entre dans une invention par double-tap pour animer ses éléments. Les durées s'alignent sur le cycle maître (60 s maximum) et les boucles restent dans les projets JSON et la bibliothèque locale. Voir [le plan Visual Loop Machine](docs/VISUAL_LOOP_MACHINE.md).

### Édition fractale
Dans Animer, entre dans une invention, groupe plusieurs éléments, ou délie une branche pour la rendre indépendante. Pose des points et tire-les pour enregistrer des boucles ; ancre ou articule un point si nécessaire. Chaque niveau possède son propre maillage d'animation.

### Motion Stickers
Dans Animer, glisse un mouvement sur une invention ou sélectionne-la puis touche une carte. Dessine tes propres mouvements pour les retrouver dans la bibliothèque. Déplace le pivot orange au repos et règle l'amplitude, la direction et la durée de chaque clip.
