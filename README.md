# Inscriptions 3x3 Tour – Comité de la Marne de Basketball

Site d'inscription des équipes aux étapes du 3x3 Tour.
Les demandes arrivent automatiquement dans le Google Sheets, avec un statut modifiable pour le suivi.

## Contenu

```
public/            le site (page, style, script, configuration)
  config.js        ← étapes, catégories, tarif et RIB à modifier ici
api/inscription.js fonction Vercel qui vérifie et envoie la demande au Sheets
apps-script/Code.gs script à coller dans le Google Sheets
vercel.json        configuration Vercel
```

## 1. Préparer le Google Sheets (5 min)

1. Ouvrez le Sheets → **Extensions > Apps Script**.
2. Supprimez le code présent et collez tout le contenu de `apps-script/Code.gs`.
3. Ligne `const SECRET = '...'` : remplacez par une phrase secrète de votre choix (gardez-la, elle sert à l'étape 2).
4. Enregistrez, choisissez la fonction **installer** dans la liste puis cliquez sur **Exécuter**. Acceptez les autorisations.
   → crée un onglet par étape (**CBF**, **CSB**, **ERSM**, **RCB**) avec en-têtes, liste déroulante des statuts, couleurs et filtres, plus un onglet **Suivi** qui récapitule toutes les étapes.
5. **Déployer > Nouveau déploiement** → type **Application Web**
   - Exécuter en tant que : **Moi**
   - Qui a accès : **Tout le monde**
   → copiez l'**URL de l'application Web** (elle se termine par `/exec`).

> Optionnel : lancez la fonction `testerAjout` pour vérifier qu'une ligne de test s'ajoute (supprimez-la ensuite).

## 2. Mettre en ligne sur Vercel

1. Mettez ce dossier sur un dépôt GitHub (ou glissez-le dans Vercel avec `vercel deploy`).
2. Sur Vercel : **Add New > Project** → importez le dépôt. Framework : **Other**. Aucun build à configurer.
3. **Settings > Environment Variables** :
   - `APPS_SCRIPT_URL` = l'URL `/exec` copiée à l'étape 1
   - `APPS_SCRIPT_SECRET` = la même phrase secrète que dans `Code.gs`
4. Redéployez. Le site est en ligne 🎉

## 3. Gérer les étapes et les tarifs (dans le Google Sheets)

Tout se fait dans l'onglet **Étapes** du Sheets, **à tout moment, sans redéployer** (le site se met à jour en moins d'une minute) :

| Colonne | Rôle |
|---|---|
| Onglet | nom court de l'étape = nom de son onglet (CBF, CSB, ERSM, RCB…) |
| Nom de l'étape, Date, Lieu | affichés sur le site |
| Catégories | séparées par des virgules (ex. `U15F, U18F`) |
| Tarif par équipe (€) | prix propre à chaque tournoi (vide = « communiqué par le Comité », 0 = gratuit) |
| Inscriptions ouvertes | case à cocher pour ouvrir / fermer l'étape |

Nouvelle étape : ajoutez une ligne. Son onglet est créé automatiquement à la première inscription.

Le **RIB** et l'email de contact se règlent dans `public/config.js` (puis redéployer).

## Joueurs sans licence
Chaque joueur peut cocher **« Pas de licence FFBB »**. Dans le Sheets, sa licence apparaît comme « SANS LICENCE (titre 3x3 à fournir) » et la colonne « Joueurs sans licence » compte les joueurs concernés.
L'équipe voit alors un message lui demandant de prendre une **licence 3x3 pour ce tournoi** sur 3x3ffbb.com, avec le guide PDF à télécharger (`public/docs/titre-participation-3x3.pdf`). Le même rappel et le lien du guide figurent dans l'email de confirmation.

## Suivi des inscriptions dans le Sheets

Chaque demande arrive avec le statut **En attente de paiement** et une **référence** (ex. `3X3-270105-K4ZP`) que l'équipe doit indiquer dans le libellé du virement.

Chaque étape a son onglet. Changez le statut avec la liste déroulante (colonne C) : la ligne change de couleur et la date de modification est notée automatiquement (dernière colonne).

| Statut | Couleur |
|---|---|
| En attente de paiement | jaune |
| Paiement reçu | bleu |
| Validée | vert |
| Liste d'attente | violet |
| Refusée | rouge |
| Annulée | gris |

Emails automatiques (désactivables en haut de `Code.gs`) :
- l'équipe reçoit un récapitulatif avec sa référence ;
- le Comité est prévenu à chaque nouvelle demande.

## Sécurité
- Le formulaire vérifie tous les champs (3 joueurs minimum, licences, email, téléphone) côté navigateur **et** côté serveur.
- Un champ piège invisible bloque les robots.
- La phrase secrète empêche quiconque d'écrire directement dans le Sheets.
- Les valeurs commençant par `=`, `+`, `-` ou `@` sont neutralisées (pas de formule injectée dans le Sheets).
