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

## Revue approfondie du 8 décembre 2026 — Metricool et Railway

### File Metricool du 8 au 24 décembre

- La marque `bigmorning_starr` est configurée sur `Europe/Paris` (UTC+1 en décembre, même heure que Pointe-Noire).
- Les réseaux déclarés dans la configuration sont Facebook, TikTok et YouTube. Instagram n'apparaît pas comme réseau connecté.
- La file retourne 15 éléments ; les cibles fournisseurs observées sont 5 Facebook, 5 TikTok, 5 YouTube et 5 Instagram. Tous les statuts fournisseurs de l'extraction sont `PENDING`, jamais une preuve de diffusion.
- Deux brouillons « Black Friday » restent présents pour le 10 décembre 2026 : Instagram/TikTok à 10 h et YouTube à 16 h. Black Friday 2026 étant passé le 27 novembre, ces brouillons doivent être réécrits ou retirés après revue humaine.
- Deux fichiers vidéo se répètent fortement dans la file (l'un est référencé 8 fois, l'autre 2 fois). Le contenu réel des fichiers doit être prévisualisé avant toute nouvelle programmation.
- Les métriques TikTok interrogées pour la période n'ont retourné aucune ligne. Facebook contient de nombreux champs nuls ou à zéro ; YouTube renvoie quelques vues, mais l'échantillon reste trop faible pour optimiser les horaires de manière fiable. Ne pas convertir les champs nuls en zéro ni prétendre disposer d'un meilleur créneau établi.

**Action sûre :** ne pas toucher aux posts déjà en file ; aucun média ou brouillon n'a été supprimé, modifié ou reprogrammé durant cet audit.

### État Railway vérifié en direct

- Projet `Austine Industry Radar`, environnement `production`.
- Les trois services existent, mais sont tous `offline` et n'ont aucun déploiement actif : `austine-radar`, `austine-daily-brain`, `austine-media-master`.
- Les cron déclarés pour le Radar et le Daily Brain ne prouvent aucune exécution tant qu'un déploiement n'est pas actif.
- Le bucket `austine-media` existe ; aucune automation Railway n'est enregistrée.
- Le code précédemment déployé exposait les routes HTTP sensibles de Daily Brain et acceptait des URL sources non authentifiées dans Media Master.

### Correctifs préparés — non déployés

Un seul patch Railway est en attente de revue, avec quatre changements : un jeton privé partagé `AUSTINE_ADMIN_API_TOKEN` et le code durci des trois services. Les sources mises à jour sont également versionnées dans le dossier `austine/` de ce dépôt.

- Daily Brain : authentification obligatoire sur les routes HTTP, sauf `/health`.
- Media Master : authentification, liste exacte d'hôtes autorisés, validation des redirections, timeout, limite de 30 MiB par source, un montage simultané et nouveaux fichiers S3 privés.
- Research Radar : timeout de 12 secondes et plafond de 1 MiB par flux RSS.

Le code **n'est pas déployé**. La liste d'hôtes ne suffit pas à elle seule à neutraliser le DNS rebinding ; une politique réseau qui bloque les IP privées au moment de la connexion reste nécessaire. Les anciens objets S3 ayant éventuellement été écrits en `public-read` doivent aussi être audités séparément.

### Vérifications de mise en production obligatoires

Tester l'absence et l'invalidité du jeton, les hôtes non autorisés, les redirections, les téléchargements trop volumineux, les délais d'attente, les montages concurrents, la confidentialité S3 et les téléchargements authentifiés. Déployer service par service et exiger un statut Railway terminal `SUCCESS`.
