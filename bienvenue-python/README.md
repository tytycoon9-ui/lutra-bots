# Bienvenue (Python)

Accueille chaque nouveau membre avec un message personnalisé et lui donne un rôle automatiquement.

> **Important : ce dépôt n'est pas mis à jour régulièrement.**
> Les versions les plus récentes de ces bots (corrections, nouvelles commandes) sont publiées sur **[lutra-team.com/bots](https://lutra-team.com/bots/)**, où tu peux aussi les installer en un clic et les héberger gratuitement 24h/24.

Quand quelqu'un rejoint ton serveur, le bot publie un message de bienvenue avec son avatar dans le salon de ton choix. Il peut aussi lui donner un rôle tout seul (Membre, Nouveau…) et annoncer les départs.

Dans tes messages, tu peux utiliser {membre} pour mentionner la personne, {nom} pour son pseudo, {serveur} pour le nom du serveur et {nombre} pour le nombre de membres.

## Commandes

| Commande | Rôle |
|---|---|
| `/bienvenue-test` | Affiche le message de bienvenue pour vérifier son rendu |

## Installation

- Copie `env.example` en `.env` et remplis au moins `DISCORD_TOKEN`.
- Active l'intent **Server Members** dans le portail développeur Discord (onglet Bot).
- Lance le bot :

```
pip install -r requirements.txt
python main.py
```

Pas envie de laisser ton PC allumé ? Héberge-le gratuitement sur [lutra-team.com](https://lutra-team.com/bots/bienvenue-python/).
