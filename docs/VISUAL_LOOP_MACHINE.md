# StickyStache — The Visual Loop Machine
Cut. Stick. Loop. Forever.

## Direction produit
Flow Découper → Composer → Animer → Exporter. Fabriquer des automates photographiques récursifs, sans IA et sans serveur. Les définitions réutilisables restent des graphes de fragments avec leurs masques et leur provenance ; leurs instances peuvent porter des mouvements.

## V1 (socle livré)
- Horloge maître unique, 1–60 s (12 s par défaut).
- Durées indépendantes quantifiées automatiquement en master / n (n entier) ; cycles en phase à t = 0 et à la fin du cycle maître.
- REC : sélectionner un objet, choisir la durée, armer le geste, déplacer avec un doigt et relâcher. La trajectoire est enregistrée en coordonnées du parent et normalisée sur un demi-cycle ; retour symétrique sur l'autre demi-cycle. Interpolation Hermite avec vitesse nulle aux extrémités.
- Oscillateurs : balancer, respirer, vibrer, tourner. Addition des offsets et rotations, multiplication des échelles. Superposition, durée, activation et suppression indépendantes.
- Double-tap ou « Entrer » dans une invention, « Remonter » ou sélection par nom. Les animations sur un enfant sont partagées par les instances de sa définition parente. Les animations du parent et de l'enfant se composent via les transformations SVG.
- Project version 1 : champs optionnels `loopDuration` et `Instance.loops`, compatibles avec les anciens fichiers ; pas de changement IndexedDB. Export et import JSON existants incluent les animations.
- Décomposition : les mouvements des enfants sont rebasés dans le repère du parent. Une instance portant elle-même des boucles ne peut pas être aplatie sans les retirer ; l'original reste réutilisable. Les boucles d'un enfant ne sont pas indépendantes par copie de définition à ce stade.

## Suite
V2 : squelette articulé, réglages d'amplitude et édition de trajectoire, contrôles d'imbrication et de composition, vérification visuelle de raccords.
V3 : caméra cyclique (aller-retour symétrique avec ralentissements, horloge interne continue), export rendu déterministe PNG, GIF, WebP animé, MP4/WebM selon codecs locaux disponibles ; projet JSON + médias. Pas de montage vidéo intégré.
V4 : déformation, émetteur de fragments, physique cyclique. Toute nouvelle animation doit respecter l'horloge maître ; pas de dépendance à un état simulation non reproductible.

## Limites de validation
Tests Node du moteur, compilation TS et build Vite. Rendu SVG/tactile réel, performances mobiles et export animé à valider. Uniquement déplacement gestuel mono-doigt dans V1 ; rotation/échelle via oscillateurs simples. Pas de squelette, caméra, physique ni export animé dans cette version. Cohérence visuelle de tous les raccords dépendra aussi du futur moteur de rendu/export.
