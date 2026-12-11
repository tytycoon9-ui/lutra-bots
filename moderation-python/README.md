# Modération (Python)

Les commandes essentielles pour garder ton serveur propre : clear, kick, ban, mute et avertissements.

> **Important : ce dépôt n'est pas mis à jour régulièrement.**
> Les versions les plus récentes de ces bots (corrections, nouvelles commandes) sont publiées sur **[lutra-team.com/bots](https://lutra-team.com/bots/)**, où tu peux aussi les installer en un clic et les héberger gratuitement 24h/24.

Un bot de modération simple en commandes slash. Chaque commande n'est visible que par les membres qui ont la permission Discord correspondante, et le bot refuse d'agir sur quelqu'un dont le rôle est au-dessus du tien.

Les avertissements sont gardés dans un fichier avertissements.json sur ton serveur, et toutes les actions peuvent être notées dans un salon de logs.

## Commandes

| Commande | Rôle |
|---|---|
| `/clear` | Supprime jusqu'à 100 messages du salon |
| `/kick` | Expulse un membre |
| `/ban` | Bannit un membre |
| `/unban` | Lève un bannissement |
| `/mute` | Rend un membre muet (10m, 2h, 1j…) |
| `/unmute` | Rend la parole |
| `/avertir` | Donne un avertissement, envoyé aussi en message privé |
| `/avertissements` | Liste les avertissements d'un membre |

## Installation

- Copie `env.example` en `.env` et remplis au moins `DISCORD_TOKEN`.
- Lance le bot :

```
pip install -r requirements.txt
python main.py
```

Pas envie de laisser ton PC allumé ? Héberge-le gratuitement sur [lutra-team.com](https://lutra-team.com/bots/moderation-python/).
