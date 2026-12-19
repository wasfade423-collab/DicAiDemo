# DIC AI — aperçu interactif

Démo statique de l’assistant du **Digital Innovation Club (DIC)** de l’INSTI Lokossa. Les fichiers du site (`index.html`, `styles.css`, `app.js`, `knowledge.js`, `assistant.js`, `assets/`) restent à la racine du dépôt pour un déploiement Render Static Site ou GitHub Pages.

La branche `master` correspond à la démo actuellement en ligne. Les améliorations de l’assistant se font sur une branche dédiée, sans modifier `master`.

## Lancer en local

Ouvre `index.html` dans un navigateur, ou sers le dossier :

```bash
python3 -m http.server 4173
```

Puis va sur `http://127.0.0.1:4173`.

## Vérifier l’assistant

```bash
node tests/assistant.test.js
```

## Assistant local

DIC AI répond en français, sans clé API et sans serveur. Le moteur local combine :

- une base de connaissances du club (identité officielle, 6 axes, programmes Préparation / Cyber / IA / Robotique / Génie Logiciel, English Tech Lab, règlement, Conseil exécutif, hackathons, projet DIC AI, palmarès, contacts publics) ;
- normalisation des accents, synonymes et correction approximative des fautes ;
- recherche hybride de type BM25 + intentions + mémoire de conversation ;
- réponses structurées, citations et questions de suivi.

Un point d’accroche optionnel existe : si `localStorage.dic-ai-llm-endpoint` contient l’URL d’un service compatible, la démo peut lui transmettre la question. Sans cette valeur, le mode statique reste entièrement local.

## Publier

Les fichiers doivent rester à la racine. Aucune variable d’environnement n’est requise.

## Contenu de démonstration

Les comptes de présentation sont DOSSA Emmanuel (`1234`) et SOSSA Victoire (`4321`). Ces identifiants sont intégrés à l’interface et visibles publiquement ; ils ne protègent aucune donnée. Les comptes, citations de documents, points de conduite, résultats de scoring et cartes d’opportunités de la démo sont des exemples fictifs. Les faits d’identité, d’ateliers, de règles publiques et de palmarès s’appuient sur les informations publiques du DIC. La démo ne se connecte ni au backend, ni au RAG, ni à Supabase, ni au scraper. Ne pas utiliser ce mécanisme pour un véritable compte ou publier de vraies données de membres.
