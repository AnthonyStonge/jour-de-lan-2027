# 🥂 Party du Jour de l'An 2027

Site de la famille pour inscrire les présences et les plats apportés au party du Jour de l'An.
Remplace le tableau Excel « Tableau plats et présences ».

- **Site :** `https://<utilisateur>.github.io/jour-de-lan-2027/`
- **Télécharger les résultats (Excel) :** `https://<utilisateur>.github.io/jour-de-lan-2027/telecharger.html`

## Comment ça marche

- Site statique hébergé sur GitHub Pages (aucun serveur).
- Les réponses sont dans [`data/reponses.json`](data/reponses.json). Chaque réponse enregistrée devient un commit dans ce repo, donc l'historique complet est conservé.
- La page écrit dans le repo avec un jeton GitHub *fine-grained* limité à ce repo (permission **Contents: Read and write** seulement), stocké dans `js/config.js`.
- `telecharger.html` génère un fichier Excel à jour (Récapitulatif, Présences, Plats) directement dans le navigateur.

## Configurer ou remplacer le jeton

1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → *Generate new token*.
2. Repository access : **Only select repositories** → `jour-de-lan-2027`.
3. Permissions → Repository → **Contents : Read and write**. Expiration : après le party (ex. 31 janvier 2027).
4. Dans ce dossier : `.\set-token.ps1` puis coller le jeton.

> ⚠️ Le jeton est caché dans la page mais peut être retrouvé par quelqu'un d'habile. Il ne donne accès qu'aux fichiers de ce repo, et l'historique git permet de restaurer toute modification. Révoquez-le après le party.
