# Austine — contrôle qualité de la file de publication

Dernière revue : 8 décembre 2026

## État observé de la marque connectée

La marque Metricool utilise le fuseau `Europe/Paris` (UTC+1 en décembre, même heure que Pointe-Noire).

- La configuration de la marque expose Facebook, TikTok et YouTube. Aucune entrée Instagram n'apparaît dans les réseaux connectés au moment du contrôle ; Instagram doit donc être considéré comme non connecté/non confirmé.
- La file du 8 au 24 décembre retourne 15 éléments. Les statuts des fournisseurs sont tous `PENDING` ; cela signifie « en attente », pas « publié ».
- Deux éléments datés du 10 décembre sont des brouillons (`draft=true`) : ils ne doivent pas être comptés comme des publications programmées prêtes à partir.
- Plusieurs posts réutilisent les mêmes fichiers vidéo Metricool. Avant la prochaine vague, comparer le contenu réel des fichiers, les accroches et les objectifs éditoriaux pour éviter les répétitions.
- Aucune publication de cette extraction n'apporte une preuve de diffusion réussie (statut publié ou URL de publication).

**Règle immédiate :** ne programme pas de nouveau contenu Instagram tant que le compte n'apparaît pas comme connecté dans Metricool et que son statut n'est pas vérifié dans le parcours officiel Meta.

## État de l'infrastructure Austine

- Les services `austine-daily-brain`, `austine-radar` et `austine-media-master` sont déclarés dans Railway, mais leur état observé est `offline` et aucun déploiement actif n'est attaché.
- Le projet ne possède aucune automation Railway enregistrée. Les horaires cron configurés dans les services ne prouvent donc pas qu'un traitement s'exécute.
- Railway a refusé la tentative de redéploiement parce que l'essai du compte est expiré et qu'aucun build réutilisable n'est disponible pour les derniers déploiements supprimés.
- Le code actuel de Media Master expose une route de construction vidéo qui accepte des URL sources sans authentification visible dans le handler. Ne pas remettre ce service en ligne avant d'ajouter une authentification, une liste de domaines autorisés, des limites de taille/durée, des délais d'attente et une limite de concurrence.

## Contrôles GitHub

Les derniers workflows consultés sont terminés avec succès pour `punchi-battle`, `Morning_Starr-pro` et l'archive `bigkama` : contrôles statiques/qualité et CodeQL. Ces réussites valident les contrôles automatisés sur le code du dépôt ; elles ne prouvent ni la disponibilité actuelle de Railway, ni la connexion des comptes sociaux, ni la publication effective des posts.



## Anomalies de la file observées

1. Plusieurs publications reprennent des légendes de mode similaires.
2. Des brouillons coexistent avec des publications planifiées, parfois pour les mêmes vidéos.
3. Plusieurs plateformes partagent des fichiers médias identiques sans preuve qu'ils ont été réexportés avec une cadence conforme.
4. Une publication Instagram précédente a échoué avec le détail `Instagram was disconnected`.

Ne pas supprimer, remplacer ou reprogrammer ces contenus sans examiner le média original et préserver les mentions, tags et paramètres propres à chaque publication.

## Règles opérationnelles d'Austine

### Avant mise en file
- Vérifier que la légende décrit le contenu réellement visible.
- Vérifier le compte cible et l'état de connexion de la plateforme.
- Vérifier que le média est un fichier lisible, dans le format et la durée acceptés.
- Pour les vidéos, vérifier la cadence d'images ; viser une cadence constante de 30 FPS et confirmer qu'elle se situe dans les limites de la plateforme cible.
- Vérifier la synchronisation audio/vidéo et écouter le fichier jusqu'au bout.
- Vérifier les droits de musique, d'image et les autorisations des personnes filmées.
- Vérifier que le média n'altère pas le visage ou l'identité d'une personne.
- Prévisualiser chaque publication avec son texte et sa miniature avant programmation.

### Détection des doublons
- Empêcher deux publications identiques (même média et même objectif éditorial) sur la même plateforme dans une courte fenêtre.
- Détecter les légendes quasi-identiques et proposer une réécriture contextualisée plutôt que publier en double.
- Distinguer clairement brouillon, attente de validation, programmé, publié, erreur et annulé.
- Ne jamais considérer le statut `PENDING` comme une preuve de publication réussie.

### Exécution
- Utiliser OAuth et les API officielles ; ne jamais demander ni stocker les mots de passe des réseaux.
- Si une plateforme est déconnectée, mettre sa publication en pause et prévenir l'administrateur.
- En cas d'erreur de média, conserver le contenu en échec, préciser le diagnostic et demander un nouveau fichier conforme.
- Ne pas réessayer automatiquement la même publication en erreur sans correction.
- Exiger une validation humaine pour les premières campagnes, les annonces payantes et les contenus sensibles.

## Flux de reprise des vidéos

1. Récupérer le fichier source du tournage.
2. Réexporter une copie en MP4/H.264, 1080 × 1920, 30 FPS constant et AAC.
3. Contrôler le fichier exporté avec un lecteur ou un outil de métadonnées.
4. Prévisualiser image, audio, sous-titres et première/dernière seconde.
5. Remplacer le média dans la file uniquement après validation.
6. Vérifier séparément TikTok et YouTube ; ne pas supposer qu'un fichier accepté par une plateforme sera accepté par toutes.

## Priorités de résolution

1. Rétablir Instagram par le parcours officiel de Meta, puis reconnecter le compte dans Metricool ; ne pas créer de compte pour contourner une désactivation.
2. Réexporter la vidéo refusée pour TikTok et vérifier les autres vidéos de la file.
3. Examiner les brouillons et doublons de la période 4–18 décembre ; ne rien supprimer sans comparaison des médias.
4. Ajouter dans Austine un écran « Santé des connexions » et un tableau d'état des publications.
5. Ajouter un contrôle automatique des métadonnées vidéo et un verrou anti-doublon avant tout envoi.

## Règle de confiance

Une publication n'est considérée comme réussie que si la plateforme retourne un état publié ou un lien réel de publication. Une publication en attente, une tâche planifiée ou un export créé ne doit jamais être présentée comme déjà diffusée.


## Mise à jour Railway — 8 décembre 2026

Les trois services sont toujours hors ligne et sans déploiement actif. Un patch Railway existant est actuellement staged mais non déployé : il introduit l'authentification Bearer pour Daily Brain et Media Master, un contrôle de domaines et des plafonds de téléchargement pour Media Master, ainsi que des timeouts et limites RSS pour le Radar. Le domaine Media Master renvoie actuellement la page Railway « domain not provisioned » sur `/health`.

Ne pas considérer ce patch comme une protection active tant que le déploiement n'a pas réussi. Avant validation, ajouter les protections FFmpeg (durée maximale, gestion de stderr, transitions autorisées), passer `/build` à une requête POST JSON limitée, valider les corps JSON de Daily Brain et vérifier les résolutions DNS contre les IP privées. Voir [AUSTINE_RAILWAY_SECURITY_REVIEW_2026-12-08.md](AUSTINE_RAILWAY_SECURITY_REVIEW_2026-12-08.md).


## Revue de suivi — 11 décembre 2026

La configuration Metricool vérifiée pour la marque expose Facebook, TikTok, YouTube et Bluesky. Instagram n'apparaît pas parmi les réseaux actuellement reliés. La file consultée comporte des références médias répétées ; aucun post, média ou statut de publication n'a été modifié pendant ce contrôle.

Pour la prochaine vague, chaque publication doit disposer d'un export adapté à son réseau. Un tournage original peut servir de source à plusieurs versions, mais il faut créer des montages distincts (accroche, rythme, durée, sous-titres et conclusion) et vérifier chaque fichier final avant programmation. Ne pas considérer `PENDING` comme une publication confirmée.

Les sources Austine de cette branche ont reçu, le 11 décembre, des contrôles de signature de fichiers, une liste blanche de transitions FFmpeg, un délai maximal de traitement et une politique de cache privée. Ces changements restent non déployés. Le contrôle réseau contre le DNS rebinding, l'audit des anciens objets S3 et les tests d'intégration de bout en bout restent obligatoires.


## Revue opérationnelle actualisée — 15 décembre 2026

### Connexions confirmées dans Metricool
- Facebook : connecté.
- TikTok : connecté (bigmorning_starr).
- YouTube : connecté.
- Bluesky : connecté (morganmorgunshted.bsky.social).
- Instagram : absent des connexions actuelles.

Une publication Instagram datée du 15 décembre est en erreur avec le détail exact "Instagram was disconnected". Ne pas réessayer automatiquement, ne pas dupliquer le contenu et ne pas créer un compte de remplacement pour contourner une restriction. Reconnecter Instagram par le parcours officiel Meta/Metricool, avec le même type de connexion qu'auparavant, puis confirmer le statut avant toute nouvelle programmation.

### File du 15 au 31 décembre
La file extraite retourne des publications PENDING et une publication Instagram ERROR. PENDING signifie attente, pas diffusion confirmée. Aucun élément de cette extraction ne fournit une preuve de publication (statut publié et URL réelle).

Plusieurs contenus YouTube et TikTok réutilisent le même fichier source Metricool :
7221344-file-9081899766047541058.mp4
- YouTube : 16, 23 et 30 décembre.
- TikTok : 18, 22 et 28 décembre.
- Instagram : 15 décembre, en erreur.

Cette répétition doit déclencher une revue média. Ne pas supprimer, remplacer, décaler ou réécrire les posts déjà programmés pendant cette revue. Comparer les vidéos, créer de vrais exports spécifiques par plateforme, puis soumettre les changements à validation.

### Mesure
Les statistiques récentes sont très faibles et incomplètes. Les vues YouTube et TikTok observées sur la période sont de l'ordre de 0 à 2 par jour ; les métriques Facebook sont souvent nulles ou indisponibles. Il n'existe donc pas de signal assez robuste pour optimiser une stratégie sur un seul post. Ne pas interpréter une métrique nulle ou "null" comme un résultat confirmé quand le connecteur ne rapporte pas la donnée.

### État réel d'Austine
- Les trois fonctions Railway restent hors ligne et sans déploiement actif.
- Aucune automation Railway n'est enregistrée.
- La PR de hardening versionne des sources et des contrôles, mais ne les déploie pas.
- Le tableau de contrôle décrit dans ce document est un cahier des charges, pas encore une interface opérationnelle.
