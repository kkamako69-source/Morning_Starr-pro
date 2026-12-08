# Morning Starr Morgan — site officiel

Site artistique personnel de **Morning Starr Morgan**.

**Site publié :** https://kkamako69-source.github.io/Morning_Starr-pro/

## Contenu
- `index.html` : page principale avec l’identité artistique, les liens sociaux et des éléments interactifs.
- `hub/index.html` : Centre officiel de liens vers les plateformes connectées, Punchi Battle et les projets en cours.
- `GROWTH_ENGINE_2027.md` : stratégie de découverte, fidélisation, expériences et mesures.
- Le fichier principal charge la bibliothèque QR Code depuis jsDelivr ; l’accès à cette fonctionnalité dépend donc de la disponibilité de cette ressource externe.

## Modifier le site
1. Vérifie le rendu sur ordinateur et téléphone.
2. Modifie `index.html` en conservant une copie de la version précédente.
3. Contrôle les liens, les textes, les médias et les interactions avant de publier.
4. Après validation, enregistre les changements sur la branche `main`, utilisée par ce dépôt.

## Maintenance recommandée
- Garder les informations de contact et les liens sociaux à jour.
- Ajouter des descriptions accessibles aux images et vérifier le contraste des textes.
- Éviter les scripts ou clés secrètes dans le code public.
- Tester le site après chaque changement pour éviter une régression de la page publiée.

> Ce dépôt contient une page HTML principale ; ce README ne prétend pas qu’un test automatisé ou une vérification complète des navigateurs a déjà été réalisé.

## Contrôle automatique

Le contrôle de structure HTML peut être lancé localement avec :

```sh
python tools/check_site.py
```

GitHub Actions lance aussi ce contrôle à chaque modification de la branche `main` et pour chaque pull request. Les avertissements (par exemple un fragment HTML ou une ressource locale introuvable) doivent être examinés ; un passage réussi ne remplace pas les tests dans un vrai navigateur.

## Centre officiel et croissance

- [Centre officiel de liens](hub/) — URL unique à partager dans les bios et les descriptions.
- [Growth Engine 2027](GROWTH_ENGINE_2027.md) — campagnes, parcours de découverte et indicateurs.

La page Instagram renvoie vers une information de statut, pas vers un compte de remplacement : le compte d'origine reste en cours de réexamen.

## Événement en vedette

La page d'accueil met en avant [Smoke Party — Nouvelle l'an](smoke-party/), collaboration Morning Starr × Nandiro prévue du 31 décembre 2026 au 1er janvier 2027. Les demandes de pass restent soumises à confirmation par l'organisation et vérification du paiement ; le site ne délivre pas automatiquement un billet.
## Pilotage éditorial et visibilité

- [Feuille de route de l'écosystème](ROADMAP_ECOSYSTEME_2027.md)
- [Calendrier éditorial de 14 jours](CALENDRIER_CONTENU_14_JOURS.md)
- [Standard éditorial d'Austine](AUSTINE_STANDARD_EDITORIAL.md)
- [Contrôle qualité et santé des publications](AUSTINE_PUBLICATION_QA.md)
- [Audit de fiabilité de l'écosystème — 8 décembre 2026](AUSTINE_SYSTEM_AUDIT_2026-12-08.md)
- [Sitemap](sitemap.xml) et [robots.txt](robots.txt)

Les créneaux de publication documentés sont des hypothèses de test tirées des statistiques disponibles dans Metricool. Ils doivent être réévalués à partir des performances réelles. Instagram reste exclu de la programmation tant que le compte n'est pas restauré et reconnecté.

## Recherche et sources de données
Voir [RESEARCH_SOURCES.md](RESEARCH_SOURCES.md) pour les catalogues OpenAlex, Wikidata, BantuLanguages Initiative, OpenStreetMap, Wikimedia Commons et Openverse, avec leurs licences et conditions de réutilisation.

## Contrôles sécurité et qualité

Les dépôts actifs exécutent des contrôles HTML/JavaScript sur les commits et pull requests. CodeQL est activé pour les analyses de sécurité du code ; Dependabot vérifie chaque semaine les versions des GitHub Actions. Ces contrôles ne remplacent pas une validation visuelle sur mobile et ordinateur.

La rubrique « Veille & découvertes » est un contenu éditorial statique, pas un fil d'actualité en direct. Les annonces et dates scientifiques doivent être vérifiées auprès des sources d'origine avant publication. Voir `RESEARCH_SOURCES.md` pour les bases et restrictions de licences.

## Programme de revue qualité

Le dépôt possède maintenant un contrôle statique commun, exécuté à chaque pull request, sur les commits de `main` et chaque semaine. Lance `python tools/review_errors.py --json quality-report.json` pour produire un rapport. Voir [QUALITY_REVIEW.md](QUALITY_REVIEW.md) pour les contrôles et leurs limites.
## Code source Austine

Les sources des services Railway et leurs contrôles statiques sont conservés dans [`austine/`](austine/). Voir aussi [l'audit de sécurité Railway](AUSTINE_RAILWAY_SECURITY_REVIEW_2026-12-08.md). Ces sources sont versionnées pour revue ; elles ne sont pas encore reliées à un déploiement GitHub automatique.
