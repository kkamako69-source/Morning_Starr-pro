# Audit Railway Austine — 8 décembre 2026

## Conclusion

Austine n'est pas opérationnel en production aujourd'hui. Les trois ressources Railway existent, mais aucun déploiement n'est actif. Les deux services cron ne peuvent pas exécuter leurs cycles et l'URL enregistrée pour Media Master ne dessert pas l'application : son appel public `/health` renvoie la page Railway `404 Not Found — domain not provisioned`.

Un changement Railway était déjà **STAGED** dans l'environnement production au moment du contrôle. Il met à jour les sources des trois services et ajoute une variable secrète partagée. Ce changement n'est pas déployé. Aucun commit de ce changement n'a été effectué pendant cet audit.

## État observé dans Railway

Projet : `Austine Industry Radar`, environnement : `production`.

| Service | Configuration | Déploiement actif | Domaine / accès |
|---|---|---:|---|
| `austine-radar` | Cron `0 */6 * * *`, redémarrage `NEVER` | Non | Aucun domaine |
| `austine-daily-brain` | Cron `5 4 * * *` (04:05 UTC), redémarrage `NEVER` | Non | Aucun domaine |
| `austine-media-master` | Service HTTP Bun | Non | Domaine Railway enregistré, mais /health renvoie 404 Railway « domain not provisioned » |

Les derniers déploiements répertoriés pour ces services portent le statut `REMOVED` (Radar : 24 octobre, Daily Brain : 27 octobre, Media Master : 27 octobre 2026). Les trois services signalent `latestDeployment: null`. Le projet ne contient aucune automation Railway distincte. Les cron enregistrés ne prouvent donc pas qu'un cycle s'est exécuté.

Le dernier audit du dépôt indiquait que la tentative précédente de redéploiement avait été refusée après expiration de l'essai Railway. L'API consultée pour ce contrôle ne fournit pas le statut de facturation ; elle confirme en revanche l'absence de déploiement actif.

## Changements de code déjà préparés dans le patch STAGED

Le patch existant a été créé le 8 décembre à 13:33 UTC environ. Il comprend quatre changements : trois sources de fonctions et une variable partagée nommée `AUSTINE_ADMIN_API_TOKEN`. Sa valeur secrète n'a pas été lue, copiée ou affichée.

### Research Radar

Le code staged ajoute :
- un délai d'attente réseau de 12 secondes par flux RSS ;
- un plafond de lecture de 1 Mo par flux ;
- une collecte de santé de chaque source, avec statut et nombre d'éléments parsés.

Le traitement lit encore les flux séquentiellement ; il n'existe pas de preuve d'exécution ou de données récentes dans le stockage tant que le service n'est pas déployé.

### Daily Brain

Le code staged ajoute une vérification Bearer basée sur la variable Railway `AUSTINE_ADMIN_API_TOKEN` pour toutes les routes HTTP sauf `/health`. La comparaison du jeton est effectuée en temps constant sur les octets et l'absence de variable fait échouer la requête avec un statut 503.

Les routes d'ingestion utilisent encore `req.json()` sans plafond explicite de taille du corps ni schéma de validation strict. La route `/community/reply` parse aussi un commentaire JSON depuis une query string. Il faut ajouter des limites de corps, de champs, de nombre de commentaires et de fréquence avant d'exposer le service. Les réponses générées doivent rester des brouillons soumis à approbation humaine ; le code ne prouve pas qu'un commentaire a été envoyé sur un réseau.

### Media Master

Le code staged ajoute :
- l'authentification Bearer sur toutes les routes sauf `/health` ;
- un contrôle du protocole HTTPS et une liste d'hôtes autorisés ;
- le rejet des identifiants URL, ports non standards, hôtes locaux et adresses IP littérales ;
- la validation de chaque redirection, limitée à trois ;
- un délai d'attente de 20 secondes pour chaque téléchargement ;
- une limite de 30 Mo par média (et 1,5 Mo pour la page Pixabay) ;
- une limite d'un seul assemblage vidéo simultané dans l'instance.

C'est une amélioration importante par rapport au code précédent, mais ce n'est pas encore un feu vert de production.

## Points à corriger avant tout déploiement

1. **Encadrer FFmpeg.** Le processus n'a pas de durée maximale dans le code staged. Sa sortie d'erreur est configurée en pipe sans lecture explicite. Ajouter un timeout dur, une terminaison propre puis forcée, et une lecture/limite du journal FFmpeg.
2. **Valider la transition vidéo.** Le paramètre `transition` est inséré dans une expression FFmpeg sans liste blanche. N'accepter qu'un ensemble fermé de transitions prédéfinies, ou seulement `fade`.
3. **Remplacer GET /build.** Les URL des vidéos et de la musique sont transmises en query string. Utiliser `POST application/json`, plafonner le corps, vérifier les champs et éviter que les URL sources se retrouvent dans l'historique navigateur ou les journaux de requêtes.
4. **Renforcer les contrôles réseau.** La liste d'hôtes et les contrôles de redirection sont utiles ; ils ne démontrent pas à eux seuls que le DNS ne peut pas résoudre un hôte autorisé vers une plage IP privée. Vérifier les adresses résolues et bloquer les plages loopback, privées, link-local et métadonnées, ou utiliser un proxy de téléchargement contrôlé.
5. **Valider les fichiers.** Vérifier le type MIME et la signature réelle des médias, limiter la durée/dimensions avant conversion, et imposer des plafonds sur la taille finale.
6. **Protéger les objets.** Vérifier la politique d'accès du bucket. Le code staged écrit actuellement les masters et manifestes avec `cacheControl: public` et génère des URL signées valides sept jours. Pour les fichiers privés, préférer un accès privé et des liens à durée courte, avec une décision explicite sur les besoins de partage.
7. **Valider les ingestions Daily Brain.** Ajouter une limite de taille JSON, validation stricte, listes de réseaux autorisés, limites de longueur et de quantité, protection contre les doublons/rejeux et rate limiting. Restreindre les méthodes HTTP par route.
8. **Ajouter les tests.** Tester jeton absent/invalide/valide, hôte refusé, redirection vers un hôte interdit, IP privée, réponse trop volumineuse, timeout, transition non reconnue, JSON trop gros, contenu invalide et concurrence maximale.
9. **Source de vérité Git.** Les fonctions sont encore gérées comme du code Railway et ne sont pas déployées depuis un dépôt Git. Versionner les trois sources dans un dépôt privé avec tests et CI, sans copier aucune variable ou clé dans Git.
10. **Vérifier l'accès public.** Le domaine Media Master renvoie actuellement la page Railway de domaine non provisionné. Réparer et tester le domaine après le premier déploiement ; ne pas considérer une URL inscrite dans la configuration comme une preuve d'accès.

## Déploiement — procédure recommandée

Ne pas committer le patch STAGED tel quel et ne pas lancer un déploiement global. Corriger et tester d'abord les fonctions en environnement de développement ou sur une branche/projet isolé. Quand la facturation permet à nouveau l'exécution :
1. déployer le Radar seul et vérifier les flux RSS, les timeouts et l'écriture S3 ;
2. déployer le Daily Brain et prouver que les routes privées refusent les appels sans jeton ;
3. remettre Media Master en ligne en dernier, après tests de sécurité et de ressources ;
4. vérifier les déploiements terminaux `SUCCESS`, les endpoints, les journaux, l'accès S3 et les alertes.

Aucune clé d'API, valeur de variable, mot de passe social ou contenu personnel ne doit apparaître dans GitHub ou les logs.

## Conclusion de disponibilité

À la fin de cet audit :
- les trois fonctions restent sans déploiement actif ;
- les deux cron ne s'exécutent pas ;
- aucun post social ou commentaire ne peut être annoncé comme publié par Austine ;
- le patch de code amélioré reste en attente, non déployé ;
- aucun déploiement, achat, changement de facturation ou modification de compte social n'a été effectué par cet audit.
## Sources versionnées dans GitHub

Les versions préparées des trois fonctions se trouvent dans `austine/services/` sur la branche de revue dédiée. Le workflow du dépôt exécute `tools/check_austine_source.cjs` pour contrôler les garde-fous de code. Ce contrôle est statique : il ne prouve pas les tests réseau/DNS, FFmpeg, S3, ni un déploiement réussi.
