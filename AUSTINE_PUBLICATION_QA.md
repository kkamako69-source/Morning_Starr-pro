# Austine — contrôle qualité de la file de publication

Dernière revue : 4 décembre 2026

## État observé de la marque connectée

La marque Metricool consultée est configurée sur le fuseau `Europe/Paris`, qui correspond à UTC+1 le 4 décembre 2026 (même heure locale que Pointe-Noire à cette date).

- Facebook : compte relié ; trois publications textuelles originales sont en attente aux 4, 7 et 9 décembre 2026 à 10 h.
- TikTok : compte relié. Une publication précédente a échoué car la vidéo ne respectait pas la plage de fréquence d'images annoncée par la plateforme dans la réponse Metricool : 23 à 60 FPS.
- YouTube : chaîne reliée ; des Shorts sont en attente avec des médias déjà présents dans Metricool.
- Instagram : déconnecté dans le compte de planification au moment du contrôle. Ne pas programmer de nouveau contenu Instagram avant reconnexion, vérification du statut du compte et confirmation que la publication est autorisée.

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
