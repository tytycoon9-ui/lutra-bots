# Utilitaire (Python)

Les petites commandes pratiques : ping, infos membre et serveur, avatar en grand et sondages.

> **Important : ce dépôt n'est pas mis à jour régulièrement.**
> Les versions les plus récentes de ces bots (corrections, nouvelles commandes) sont publiées sur **[lutra-team.com/bots](https://lutra-team.com/bots/)**, où tu peux aussi les installer en un clic et les héberger gratuitement 24h/24.

Le bot parfait pour débuter : il ne demande que son token. Il répond en jolis messages (embeds) et crée des sondages avec réactions en une commande.

## Commandes

| Commande | Rôle |
|---|---|
| `/ping` | Latence et temps de fonctionnement du bot |
| `/userinfo` | Infos d'un membre : création du compte, arrivée, rôles |
| `/serverinfo` | Infos du serveur : membres, salons, boosts |
| `/avatar` | Avatar d'un membre en grand |
| `/sondage` | Sondage oui/non ou jusqu'à 5 choix |

## Installation

- Copie `env.example` en `.env` et remplis au moins `DISCORD_TOKEN`.
- Lance le bot :

```
pip install -r requirements.txt
python main.py
```

Pas envie de laisser ton PC allumé ? Héberge-le gratuitement sur [lutra-team.com](https://lutra-team.com/bots/utilitaire-python/).
