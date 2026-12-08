# Audit de fiabilité de l'écosystème Morning Starr — 8 décembre 2026

## Synthèse exécutive

L'écosystème possède des bases solides côté dépôts GitHub et sécurité SQL, mais Austine n'est pas actuellement opérationnel en exécution automatique. Les blocages ne viennent pas d'un défaut de légende ou d'une mauvaise heure de publication : les services Railway n'ont plus de déploiement actif, l'essai Railway est expiré et Instagram n'apparaît pas dans la configuration des réseaux Metricool.

Aucune dépense, aucun changement de compte social et aucune publication supplémentaire n'ont été effectués pendant cet audit.

## 1. Austine — infrastructure et exécution

Projet Railway : `Austine Industry Radar`.

| Service | Rôle | État observé |
|---|---|---|
| `austine-daily-brain` | Analyse quotidienne, idées, contrôle éditorial | Offline |
| `austine-radar` | Veille RSS et signaux de tendance | Offline |
| `austine-media-master` | Assemblage vidéo FFmpeg et stockage des masters | Offline |

Les trois services sont encore définis dans l'environnement, mais aucun n'a de déploiement actif. Il n'existe aucune automation Railway séparée dans ce projet. Les paramètres cron conservés (Daily Brain : 04:05 UTC ; Radar : toutes les six heures) ne suffisent pas à établir qu'un traitement a été exécuté.

La tentative de redéploiement a été refusée par Railway : l'essai du compte a expiré et les derniers déploiements supprimés n'ont plus de build à copier. Il serait trompeur d'annoncer Austine « en ligne » ou « automatisé » tant que ces services ne sont pas réellement rétablis et vérifiés.

### Sécurité avant la remise en ligne

Le code source actuel de Media Master comprend une route `/build` qui accepte des URL de médias externes. Le handler ne montre pas de contrôle d'authentification avant le lancement du traitement FFmpeg. Avant toute réexposition, ajouter :
- un secret d'API transmis dans un en-tête, jamais dans l'URL ;
- une liste blanche de domaines de médias autorisés ;
- des limites de taille téléchargée, de durée, de résolution et de durée de traitement ;
- des timeouts de téléchargement et une limite stricte de jobs simultanés ;
- une clé d'idempotence et un historique de job stable ;
- une journalisation sans exposer les URL signées ni les secrets.

**Décision de sécurité :** ne pas redéployer Media Master tel quel.

## 2. Metricool — connexions et file de publication

Marque observée : `bigmorning_starr`, fuseau `Europe/Paris`.

Réseaux visibles dans la configuration actuelle : Facebook, TikTok et YouTube. Instagram n'apparaît pas dans la liste des réseaux connectés. En conséquence, les programmations Instagram actuellement présentes dans la file ne doivent pas être considérées comme fiables avant reconnexion officielle du compte et vérification du statut Meta.

Sur la période du 8 au 24 décembre, 15 éléments ont été retournés par le planificateur :
- les statuts fournisseurs affichés sont `PENDING` ;
- deux éléments du 10 décembre sont des brouillons, pas des publications prêtes à partir ;
- plusieurs posts réutilisent les mêmes fichiers vidéo Metricool ;
- aucun élément contrôlé ne prouve une diffusion réussie.

Le statut `PENDING` ne doit jamais être présenté comme `PUBLISHED`. Austine doit distinguer brouillon, attente, programmé, publié, erreur et annulé, et ne confirmer une publication qu'après réception d'un statut publié ou d'une URL réelle.

## 3. Punchi Battle — backend réel

Projet Supabase `punchi-battle` : `ACTIVE_HEALTHY`, PostgreSQL 17.12, région `eu-west-3`.

Vérifications effectuées :
- 12 migrations appliquées ;
- 8 tables publiques, RLS activé sur chacune ;
- 22 policies recensées dans `pg_policies` ;
- le rôle `anon` n'a aucun privilège SELECT, INSERT, UPDATE ou DELETE sur ces huit tables ;
- les huit tables sont encore vides ;
- aucune Edge Function Supabase n'est actuellement déployée.

Avertissement à corriger : la protection Supabase contre les mots de passe compromis est désactivée. Six index sont listés comme inutilisés ; avec une base encore vide, ne pas les supprimer avant d'avoir des mesures réelles de charge.

Punchi Battle n'est pas encore prêt pour une ouverture publique. Les étapes restantes sont documentées : SMTP personnalisé, fournisseur SMS/OTP testé sur les réseaux congolais, CAPTCHA et limites anti-abus, notice de confidentialité complétée et revue juridique, interface de modération protégée. Les six thèmes doivent rester fermés jusqu'à ce que la modération soit opérationnelle.

## 4. GitHub — qualité de code

Les derniers workflows consultés pour `punchi-battle`, `Morning_Starr-pro` et l'archive `bigkama` sont terminés avec succès :
- Static site checks ;
- Professional quality review ;
- CodeQL security analysis.

Les vérifications Punchi incluent un test navigateur mobile qui contrôle l'écran d'accès, les onglets connexion/inscription, le parcours OTP e-mail et les débordements horizontaux. Les vérifications Morning Starr couvrent l'accueil mobile, le centre de liens, l'interface Lingala et la navigation Smoke Party.

Ces résultats couvrent les contrôles exécutés dans GitHub Actions ; ils ne remplacent pas un test manuel après reconnexion des comptes sociaux ni une observation des publications en production.

## 5. Plan d'action priorisé

1. **Rétablir une exécution Austine sans annoncer de succès prématuré.** Vu le budget limité, étudier d'abord une exécution contrôlée sur un ordinateur personnel ou un runner disponible sans coût additionnel ; ne migrer qu'après avoir copié les jobs, secrets et tests.
2. **Sécuriser Media Master** avant toute exposition publique : authentification, allowlist, limites de ressources, anti-doublon et tests.
3. **Reconnecter Instagram** par le parcours officiel Meta, puis vérifier que le réseau apparaît dans Metricool. Ne pas programmer Instagram avant ce contrôle.
4. **Renforcer Punchi Auth** en activant la protection contre les mots de passe compromis, puis refaire l'audit sécurité.
5. **Finaliser les dépendances de lancement Punchi** : SMTP, SMS OTP + CAPTCHA + quotas, notice légale et modération protégée. Vérifier les tarifs SMS avant activation.
6. **Maintenir le montage vidéo économique** : assembler les rushes existants avec FFmpeg, exporter en MP4 H.264, 9:16, 30 FPS constants et audio AAC. Contrôler le média final et les droits avant programmation.
7. **Garder une validation humaine** tant que les tests d'intégration et les états de connexion ne sont pas fiables.

## 6. Garde-fous permanents

- Ne jamais modifier le visage ou l'identité d'une personne dans une photo ou une vidéo.
- Ne pas générer de vidéos IA payantes sans budget explicite.
- Ne pas stocker de mot de passe social ; utiliser OAuth et les permissions minimales.
- Ne pas supprimer des brouillons ou publications en erreur sans vérifier leur média et leurs paramètres.
- Ne pas considérer `PENDING` comme une publication réussie.
- Ne jamais publier des faits, chiffres, partenariats ou résultats non vérifiés.
- Ne pas ouvrir les thèmes Punchi Battle avant la mise en place de la modération.

## Portée et limites

Cet audit s'appuie sur les états des connecteurs Railway, Metricool, GitHub et Supabase consultés le 8 décembre 2026, ainsi que sur le code des fonctions Austine et les documents des dépôts. Il n'a pas modifié les comptes sociaux, les programmations Metricool, les données membres, les paramètres Auth ni les services Railway. Les services Railway n'ont pas pu être redéployés parce que l'essai est expiré. Les améliorations documentaires de cet audit sont proposées dans une pull request séparée et ne sont pas encore fusionnées.
