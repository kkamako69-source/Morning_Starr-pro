# Austine Control Tower — spécification produit et opérationnelle

Dernière mise à jour : 8 décembre 2026

## Mission

Austine devient le poste de pilotage de l'écosystème Morning Starr : préparer, contrôler, planifier, mesurer et apprendre. Il ne doit jamais confondre une publication en attente avec une publication réellement diffusée.

La cible d'un million d'abonnés est un cap stratégique, pas une promesse. La priorité est une audience authentique, internationale et engagée, construite à partir de contenus originaux et d'une identité cohérente.

## Périmètre initial

Sources déjà reliées ou vérifiées :
- Metricool — marque `bigmorning_starr`, avec Facebook, TikTok et YouTube reliés lors du dernier contrôle.
- Instagram — non relié à la marque Metricool et compte d'origine signalé comme désactivé ; ne pas publier dessus avant résolution officielle et reconnexion autorisée.
- GitHub Actions — contrôles des sites Morning Starr et Punchi Battle ajoutés dans les workflows séparés.
- Supabase — base Punchi Battle active ; elle reste réservée aux données de Punchi Battle, pas aux identifiants sociaux ni à une future base Austine.

## Les 7 modules

### 1. Santé des plateformes
Afficher par réseau : connecté / déconnecté / autorisation expirée / publication bloquée / vérification requise. Conserver l'heure de dernière vérification et la preuve de l'erreur.

Règle : une connexion perdue met en pause les publications du réseau concerné. Ne pas essayer de contourner les restrictions d'un compte.

### 2. Bibliothèque des contenus
Chaque média a une fiche :
- identifiant, nom de fichier et empreinte SHA-256 ;
- projet et campagne associés ;
- durée, dimensions, orientation, fréquence d'images, codec et taille ;
- version du montage et lien vers le fichier source ;
- droits musicaux, accord des personnes filmées et autorisation d'utilisation ;
- statut : idée, à tourner, montage, contrôle, prêt, planifié, publié, rejeté ou archivé.

Ne jamais modifier le visage ou l'identité d'une personne. Une demande de montage ne vaut pas autorisation d'utiliser une musique, une image ou une personne.

### 3. Contrôle qualité avant diffusion
Bloquer automatiquement la programmation si :
- le média ne se lit pas intégralement ou n'a pas de piste audio attendue ;
- la cadence est variable ou incompatible avec la plateforme cible ;
- la vidéo est dans une mauvaise orientation ou dépasse la durée limite connue ;
- le fichier ou la légende est un doublon probable ;
- le média ne correspond pas à la description ;
- les droits ou autorisations nécessaires ne sont pas renseignés ;
- la plateforme n'est pas connectée.

Paramètres de départ pour les vidéos courtes : vertical 9:16, MP4/H.264, audio AAC, 1080 × 1920 et 30 FPS constant. Ces valeurs sont une cible d'export, pas une garantie d'acceptation universelle. Le contrôle doit lire les métadonnées du fichier exporté.

### 4. Calendrier et état réel des publications
Un seul registre réconcilie l'identifiant Metricool, le réseau, la date locale, le média, la légende et le statut.

États canoniques :
- Brouillon
- À valider
- Programmé
- En cours
- Publié (preuve ou URL demandée)
- Échec
- Annulé

Ne jamais convertir automatiquement `PENDING` en `Publié`. Un échec ne doit pas être relancé à l'identique : corriger la cause, vérifier la date et éviter les doubles envois.

### 5. Assistant de commentaires
Première version en lecture / proposition :
- classer les commentaires : question, compliment, critique, spam, demande professionnelle, demande sensible ;
- proposer une réponse qui reprend le contexte réel du contenu ;
- signaler les insultes, menaces, demandes de données personnelles et sujets sensibles ;
- conserver un brouillon et demander l'approbation humaine avant publication.

Interdictions : achat d'engagement, abonnements/likes automatisés, réponses en masse, spam, messages privés non sollicités, collecte de données privées. Utiliser seulement les API officielles et les autorisations effectivement accordées par chaque plateforme.

### 6. Mesure et apprentissage
Rapport hebdomadaire avec :
- vues, portée, durée moyenne de visionnage et taux de complétion lorsque disponibles ;
- likes, commentaires, partages et enregistrements lorsque disponibles ;
- abonnés gagnés/perdus, visites de profil, clics vers le site ;
- taux de publication réussie et taux d'erreur par réseau ;
- performance par série éditoriale, durée, accroche, heure et type d'appel à l'action.

Ne jamais comparer des métriques de plateformes différentes comme si elles avaient exactement la même définition. Signaler les champs manquants plutôt que les transformer en zéro.

Chaque semaine : choisir les trois meilleurs contenus, trois contenus les plus faibles, formuler une hypothèse et lancer une expérience. Changer une variable majeure à la fois (accroche, durée, rythme ou sujet).

### 7. Incidents et journal d'audit
Pour chaque action automatisée, conserver : horodatage, réseau, action, résultat, identifiant distant, raison de blocage et approbateur lorsqu'il existe. Masquer les tokens et ne jamais écrire de mots de passe ou de clés secrètes dans les journaux.

Les surveillances GitHub des sites sont indépendantes du planificateur social. Elles ne prouvent pas qu'une publication sociale a été diffusée.

## Organisation éditoriale recommandée

Trois canaux actifs prioritaires : TikTok pour la découverte, YouTube Shorts pour installer la chaîne musicale et vidéo, Facebook pour la conversation communautaire et les annonces. Adapter le même sujet à chaque plateforme ; éviter les copier-coller systématiques.

Instagram est un canal en récupération : reprendre la publication seulement lorsque le compte original est rétabli, autorisé et reconnecté.

Piliers de contenu :
1. Rap, freestyles et extraits de morceaux originaux.
2. Punchlines, défis et participation communautaire.
3. Coulisses studio, répétitions et tournages.
4. Identité artistique et culture congolaise / africaine.
5. Construction de Punchi Battle et innovations.
6. Smoke Party et projets artistiques, avec informations pratiques validées.

Cadence de départ à tester : cinq vidéos originales par semaine, réutilisées en versions adaptées, avec au moins une journée d'analyse et de préparation. La qualité, la cohérence et les réponses sincères priment sur le nombre de posts.

## Architecture par étapes

### Étape A — immédiatement, sans nouveau service payant
- Utiliser Metricool comme source de programmation existante.
- Garder les contrôles GitHub actuels pour la disponibilité des sites.
- Maintenir un manifeste éditorial versionné dans ce dépôt.
- Faire la vérification humaine des médias, des droits et des publications.
- Produire un rapport hebdomadaire à partir des métriques disponibles.

### Étape B — première interface privée
Construire un tableau de bord privé avec authentification et rôles : administrateur, éditeur et lecteur. Aucun tableau de bord privé ne doit être publié sur GitHub Pages sans authentification serveur réelle.

Écrans : Vue générale, Santé des réseaux, Bibliothèque média, Calendrier, Validation, Commentaires, Statistiques, Incidents et Paramètres.

### Étape C — automatisations contrôlées
Ajouter progressivement : empreinte anti-doublon, analyse technique des vidéos, alertes de connexion, rapports hebdomadaires et brouillons de réponses. Une publication automatique ne s'active que pour un réseau stable et une catégorie de contenu déjà testée.

### Étape D — intelligence éditoriale
Austine analyse les performances réelles et recommande le prochain test de contenu. Il explique pourquoi il recommande une heure ou un format avec les données disponibles, et indique quand les données sont trop faibles.

## Règles de sécurité et de confiance

- OAuth et autorisations minimales ; aucun mot de passe de réseau social enregistré.
- Aucun secret dans le dépôt GitHub ou le front-end.
- Séparer les données Austine des données membres de Punchi Battle.
- Ne pas créer un nouveau compte Instagram pour contourner une désactivation.
- Ne pas prétendre qu'une publication a réussi sans preuve fournie par la plateforme.
- Toute suppression de média, modification d'une publication déjà planifiée ou diffusion sensible demande une validation explicite.
- Limiter la collecte de données aux informations nécessaires et communiquer clairement sur leur utilisation.

## Critères d'acceptation du premier MVP

- Un écran affiche le statut de chaque réseau et la date du dernier contrôle.
- Toute erreur est visible avec son motif et un lien vers la publication ou l'incident.
- Une publication `PENDING` n'apparaît jamais dans le compteur des publications réussies.
- Un même média ne peut être programmé deux fois par erreur sur le même réseau et la même campagne.
- Le contrôle vidéo lit les métadonnées du fichier exporté et refuse les fichiers non conformes.
- Les réponses aux commentaires restent des brouillons tant qu'un humain ne les approuve pas.
- Un rapport hebdomadaire présente les métriques disponibles, les limites et trois recommandations testables.

## Indicateurs de résultat

- Taux de publication réussie par réseau.
- Nombre d'erreurs de média évitées avant programmation.
- Part des contenus originaux et diversité des piliers.
- Durée moyenne et taux de complétion quand disponibles.
- Partages, commentaires de qualité, clics et abonnés gagnés.
- Temps passé à corriger les erreurs et à traiter les commentaires.
- Nombre de publications doublonnées ou diffusées sans preuve : objectif zéro.


## Audit opérationnel et conditions de remise en production — 8 décembre 2026

Cette section décrit l'état réellement observé dans Railway et Metricool. Une spécification, un cron configuré ou un statut GitHub vert ne constitue pas une preuve qu'un service est en ligne ou qu'une publication a été diffusée.

### État vérifié de l'infrastructure

- Projet Railway : `Austine Industry Radar`, environnement `production`.
- Les trois services `austine-radar`, `austine-daily-brain` et `austine-media-master` existent comme ressources, mais aucun ne possède de déploiement actif ; l'état d'exécution observé est `Offline`.
- Les horaires cron du Radar et du Daily Brain sont enregistrés dans la configuration, mais ils ne peuvent pas exécuter de traitement sans déploiement actif.
- Aucune automation Railway n'est enregistrée pour cet environnement.
- Le stockage S3 `austine-media` existe ; aucune politique de reprise automatique ne doit être supposée à partir de sa seule présence.
- La marque Metricool expose Facebook, TikTok et YouTube ; Instagram n'est pas connecté/non confirmé. Les quinze entrées observées dans la file du 8 au 22 décembre ont un statut fournisseur `PENDING`, pas `PUBLISHED`. Deux brouillons Black Friday sont encore datés du 10 décembre et doivent rester en brouillon jusqu'à revue éditoriale.

### Blocages de sécurité avant toute remise en ligne

**Media Master — priorité critique.** Le handler HTTP expose `/build` sans contrôle d'identité visible. Il accepte des URL de sources transmises en paramètres, télécharge leur contenu sans limite de taille explicite ni délai d'attente explicite, puis lance FFmpeg. Avant de le rendre accessible, ajouter :
- authentification serveur vérifiée côté fonction, avec secret conservé uniquement dans les variables Railway ;
- liste d'hôtes sources autorisés, validation stricte des protocoles, contrôle des redirections et protections SSRF ;
- limites sur la taille téléchargée, le type MIME, la durée, le nombre de sources, la fréquence et le nombre de traitements simultanés ;
- délais d'attente réseau et FFmpeg, arrêt propre des processus, nettoyage systématique et contrôle des erreurs ;
- fichiers et manifestes privés par défaut, liens signés à durée courte, journal d'audit et clés de job non prédictibles.

**Daily Brain — priorité critique si le mode HTTP est activé.** Le handler contient des routes de lecture, de génération et d'ingestion. Les routes `/ingest` et `/community/ingest` peuvent enregistrer des données dans le stockage ; aucune vérification d'authentification n'apparaît dans le handler inspecté. Ne pas exposer le mode HTTP avant d'ajouter authentification, autorisation par rôle, validation stricte des schémas et tailles JSON, limitation de débit, protection contre les rejeux et journalisation. Le moteur prépare des décisions de réponse, mais annonce lui-même qu'un adaptateur social doit encore être connecté pour exécuter les réponses : ne jamais présenter une réponse préparée comme un commentaire envoyé.

**Research Radar — priorité élevée.** Les flux RSS sont interrogés séquentiellement sans délai d'attente explicite ni limite de taille de réponse dans le code inspecté. Ajouter des timeouts, un plafond de taille, une stratégie de reprise bornée, un cache par flux, un score de fraîcheur/fiabilité et une traçabilité de la provenance. Les données d'une source en panne doivent rester distinguées d'une absence de tendance.

### Plan d'amélioration et critères de sortie

1. **Source de vérité Git.** Versionner les sources des trois fonctions dans un dépôt privé relié à GitHub ; garder les secrets uniquement dans Railway Variables ; ajouter tests unitaires, tests d'intégration et analyse de dépendances. Les sources actuelles sont enregistrées comme fonctions Railway et ne sont pas encore gérées comme un déploiement depuis un dépôt GitHub.
2. **Sécuriser avant d'exposer.** Ajouter authentification/autorisation, validation, limites de ressources, anti-SSRF, idempotence, journal d'audit et stockage privé. Écrire des tests qui prouvent qu'une requête sans jeton est refusée et qu'une URL, un fichier ou un traitement hors limite est rejeté.
3. **Rétablir par étapes.** Quand l'environnement et la facturation autorisent un déploiement, remettre d'abord le Radar en ligne, vérifier la santé de chaque flux et l'écriture S3, puis remettre le Daily Brain en service avec des traitements bornés. Ne pas tenter de redéployer les trois services d'un seul coup.
4. **Media Master en dernier.** Ne le rendre accessible qu'après réussite des tests d'authentification, de liste d'hôtes, de taille, de durée, de timeout, de concurrence et de confidentialité des fichiers.
5. **Vrai poste de pilotage.** Construire une interface authentifiée qui affiche les connexions, la file, les statuts réels, les erreurs, les validations en attente, les performances et l'historique. Les données doivent distinguer explicitement `draft`, `pending`, `scheduled`, `published`, `failed` et `cancelled`.
6. **Réseaux sociaux.** Conserver Instagram en pause tant que la connexion officielle n'est pas rétablie. Ne publier que sur les comptes connectés et après contrôle du média, de la légende, des droits et de l'aperçu. Les réponses aux commentaires restent des brouillons soumis à validation humaine tant que l'adaptateur officiel, les autorisations et les garde-fous ne sont pas testés.
7. **Mesure et apprentissage.** Importer les statistiques par réseau avec leurs dates et leur provenance ; conserver `null` comme donnée indisponible et ne jamais la convertir artificiellement en zéro. Mesurer portée, vues, rétention, partages, commentaires et abonnements acquis avant de modifier automatiquement la stratégie.

**Définition de prêt pour la production :** déploiement terminal `SUCCESS`, endpoint de santé vérifié, alertes actives, tests d'accès anonyme et authentifié, tests de limites/SSRF réussis, aucun secret dans le dépôt, file de publications réconciliée avec les statuts des plateformes et procédure de retour arrière documentée. Un déploiement `QUEUED`, un cron configuré, une tâche `PENDING` ou une réponse générée ne vaut jamais preuve d'exécution ou de diffusion.


### Mise à jour de l'audit — patch Railway staged, non déployé

Le contrôle Railway du 8 décembre a identifié un patch déjà en attente dans l'environnement `production` (trois sources de fonctions + une variable partagée `AUSTINE_ADMIN_API_TOKEN`). Ce patch n'a pas été créé ni déployé par cette revue. La valeur secrète de la variable n'a pas été lue. Les services restent sans déploiement actif et les URL du Radar/Daily Brain ne sont pas configurées. Le domaine Media Master, bien qu'inscrit dans Railway, renvoie une page Railway `404 Not Found — domain not provisioned` sur `/health`.

Le patch staged améliore :
- Radar : timeout de 12 secondes et plafond RSS de 1 Mo par source ;
- Daily Brain : authentification Bearer sur toutes les routes HTTP sauf `/health` ;
- Media Master : authentification Bearer, liste d'hôtes HTTPS, contrôle des redirections, limite 30 Mo par média, timeout 20 secondes et un assemblage simultané.

**Ces contrôles ne sont pas actifs dans un runtime de production tant que le patch n'est pas déployé.** Les corrections restantes avant déploiement sont documentées dans [AUSTINE_RAILWAY_SECURITY_REVIEW_2026-12-08.md](AUSTINE_RAILWAY_SECURITY_REVIEW_2026-12-08.md). En particulier : timeout dur FFmpeg et gestion de stderr, liste blanche des transitions FFmpeg, passage de `GET /build` à `POST` JSON limité, validation stricte des ingestions Daily Brain et protection contre les résolutions DNS vers IP privées.

Le dépôt contient aussi le fichier [audit Railway détaillé](AUSTINE_RAILWAY_SECURITY_REVIEW_2026-12-08.md). Ne pas committer ni déployer le patch staged sans revue de ces points et sans environnement/facturation actifs.


## État des sources Austine — vérification du 11 décembre 2026

La branche de cette pull request contient maintenant des protections supplémentaires dans les sources versionnées :

- transitions `xfade` limitées à une liste blanche de valeurs acceptées ;
- exécution FFmpeg bornée à 180 secondes, arrêt forcé en cas de dépassement et lecture du flux stderr pour éviter son blocage ;
- vérification des signatures réelles des fichiers PNG, JPEG, WEBP et MP4 avant leur écriture temporaire ;
- vérification des signatures des fichiers MP3, WAV, FLAC et M4A avant leur écriture temporaire ;
- masters et manifests non marqués comme publiquement cacheables ;
- décodage des entités XML du Radar en un seul passage.

Ces protections sont **dans le code de la branche de revue seulement**. Elles ne sont pas déployées sur Railway et n'ont pas encore une preuve de test d'intégration sur le runtime.

Les verrous de production restent : filtrage réseau/egress contre les résolutions DNS vers des IP privées, inventaire et correction des anciens objets S3 éventuellement publics, migration de `GET /build` vers `POST` JSON avec schéma et taille bornés, autorisations par rôle, idempotence et file durable. Ne pas remettre les services en ligne avant les tests et une validation séparée.


## État d'implémentation vérifié — 15 décembre 2026

Le Control Tower reste une spécification opérationnelle et éditoriale ; ce dépôt ne contient pas encore un tableau de bord web Austine connecté aux réseaux ou à Railway.

### État des capacités
- Veille Radar : fonction source versionnée, non déployée.
- Daily Brain : moteur de propositions et d'analyse versionné, non déployé.
- Media Master : assemblage FFmpeg versionné et en cours de hardening, non déployé.
- Calendrier Metricool : lisible par le connecteur ; les mises à jour de la file ne sont pas autorisées pendant la revue.
- Statistiques : disponibles de façon partielle ; les champs absents restent inconnus.
- Publication et réponses : validation humaine obligatoire. Aucun adaptateur de publication autonome n'est actif.

### Conditions minimales du vrai Control Tower
1. Santé de chaque connexion et date de dernière synchronisation.
2. Calendrier avec les statuts distincts : idée, montage, à valider, programmé, publié, échec, annulé.
3. Coffre média avec empreinte du fichier, droits, versions par réseau et historique.
4. Contrôle avant programmation : format, lecture complète, audio, sous-titres, légende, droits et répétition.
5. File de réponses communautaires avec décision, raison, risque et approbation humaine.
6. Mesure par réseau avec source, période, fraîcheur, indicateurs indisponibles et provenance.
7. Journal d'audit et retour arrière.
8. Aucune action de publication automatique tant que l'autorisation et les tests d'intégration ne sont pas confirmés.
