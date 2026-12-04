# Austine Control Tower — spécification produit et opérationnelle

Dernière mise à jour : 4 décembre 2026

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
