# Bot offert par Lutra Team (lutra-team.com). Libre d'utilisation et de modification.

import datetime
import json
import os
from pathlib import Path

import discord
from discord import app_commands
from discord.ext import commands
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("DISCORD_TOKEN", "")
LOG_CHANNEL_ID = int(os.getenv("LOG_CHANNEL_ID") or 0)
WARNINGS_FILE = Path("avertissements.json")

bot = commands.Bot(command_prefix=commands.when_mentioned, intents=discord.Intents.default(),
                   activity=discord.CustomActivity(name="Hébergé sur lutra-team.com"))

DURATIONS = {"m": 60, "h": 3600, "j": 86400, "d": 86400}


def load_warnings():
    try:
        return json.loads(WARNINGS_FILE.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        return {}


def save_warnings(data):
    WARNINGS_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def parse_duration(text):
    text = text.strip().lower()
    if len(text) < 2 or text[-1] not in DURATIONS or not text[:-1].isdigit():
        return None
    seconds = int(text[:-1]) * DURATIONS[text[-1]]
    return datetime.timedelta(seconds=seconds) if 0 < seconds <= 28 * 86400 else None


async def log(guild, title, moderator, target=None, reason=None, color=0xE8691C):
    channel = guild.get_channel(LOG_CHANNEL_ID) if LOG_CHANNEL_ID else None
    if not isinstance(channel, discord.TextChannel):
        return
    embed = discord.Embed(title=title, color=color, timestamp=discord.utils.utcnow())
    if target:
        embed.add_field(name="Membre", value=f"{target} ({target.id})", inline=False)
    embed.add_field(name="Par", value=str(moderator), inline=False)
    if reason:
        embed.add_field(name="Raison", value=reason[:1000], inline=False)
    embed.set_footer(text="Bot hébergé gratuitement sur lutra-team.com")
    try:
        await channel.send(embed=embed)
    except discord.Forbidden:
        pass


def can_act(interaction, member):
    if member == interaction.guild.owner or member.id == interaction.user.id:
        return False
    if interaction.user != interaction.guild.owner and member.top_role >= interaction.user.top_role:
        return False
    return member.top_role < interaction.guild.me.top_role


async def deny(interaction, text):
    await interaction.response.send_message(text, ephemeral=True)


@bot.event
async def on_ready():
    print(f"Connecté en tant que {bot.user} sur {len(bot.guilds)} serveur(s).")
    try:
        synced = await bot.tree.sync()
        print(f"{len(synced)} commande(s) synchronisée(s).")
    except discord.HTTPException as exc:
        print(f"Synchronisation des commandes impossible : {exc}")


@bot.tree.command(name="clear", description="Supprime les derniers messages du salon")
@app_commands.describe(nombre="Nombre de messages à supprimer (1 à 100)")
@app_commands.default_permissions(manage_messages=True)
@app_commands.guild_only()
async def clear(interaction: discord.Interaction, nombre: app_commands.Range[int, 1, 100]):
    await interaction.response.defer(ephemeral=True)
    deleted = await interaction.channel.purge(limit=nombre)
    await interaction.followup.send(f"{len(deleted)} message(s) supprimé(s).", ephemeral=True)
    await log(interaction.guild, f"{len(deleted)} messages supprimés dans #{interaction.channel.name}", interaction.user)


@bot.tree.command(name="kick", description="Expulse un membre du serveur")
@app_commands.describe(membre="Le membre à expulser", raison="La raison de l'expulsion")
@app_commands.default_permissions(kick_members=True)
@app_commands.guild_only()
async def kick(interaction: discord.Interaction, membre: discord.Member, raison: str = "Aucune raison donnée"):
    if not can_act(interaction, membre):
        return await deny(interaction, "Tu ne peux pas expulser ce membre (rôle trop haut, ou toi-même).")
    await membre.kick(reason=f"{interaction.user} : {raison}")
    await interaction.response.send_message(f"{membre} a été expulsé. Raison : {raison}")
    await log(interaction.guild, "Expulsion", interaction.user, membre, raison)


@bot.tree.command(name="ban", description="Bannit un membre du serveur")
@app_commands.describe(membre="Le membre à bannir", raison="La raison du bannissement")
@app_commands.default_permissions(ban_members=True)
@app_commands.guild_only()
async def ban(interaction: discord.Interaction, membre: discord.Member, raison: str = "Aucune raison donnée"):
    if not can_act(interaction, membre):
        return await deny(interaction, "Tu ne peux pas bannir ce membre (rôle trop haut, ou toi-même).")
    await membre.ban(reason=f"{interaction.user} : {raison}", delete_message_seconds=0)
    await interaction.response.send_message(f"{membre} a été banni. Raison : {raison}")
    await log(interaction.guild, "Bannissement", interaction.user, membre, raison, 0xC4382F)


@bot.tree.command(name="unban", description="Lève le bannissement d'un utilisateur")
@app_commands.describe(identifiant="L'identifiant Discord de l'utilisateur")
@app_commands.default_permissions(ban_members=True)
@app_commands.guild_only()
async def unban(interaction: discord.Interaction, identifiant: str):
    if not identifiant.isdigit():
        return await deny(interaction, "Donne l'identifiant numérique de l'utilisateur.")
    try:
        user = await bot.fetch_user(int(identifiant))
        await interaction.guild.unban(user, reason=f"Par {interaction.user}")
    except discord.NotFound:
        return await deny(interaction, "Cet utilisateur n'est pas banni.")
    await interaction.response.send_message(f"{user} n'est plus banni.")
    await log(interaction.guild, "Débannissement", interaction.user, user)


@bot.tree.command(name="mute", description="Rend un membre muet pendant un temps donné")
@app_commands.describe(membre="Le membre à rendre muet", duree="Durée : 10m, 2h, 1j (28j maximum)", raison="La raison")
@app_commands.default_permissions(moderate_members=True)
@app_commands.guild_only()
async def mute(interaction: discord.Interaction, membre: discord.Member, duree: str, raison: str = "Aucune raison donnée"):
    delta = parse_duration(duree)
    if not delta:
        return await deny(interaction, "Durée invalide. Exemples : 10m, 2h, 1j (28j maximum).")
    if not can_act(interaction, membre):
        return await deny(interaction, "Tu ne peux pas rendre ce membre muet.")
    await membre.timeout(delta, reason=f"{interaction.user} : {raison}")
    await interaction.response.send_message(f"{membre.mention} est muet pendant {duree}. Raison : {raison}")
    await log(interaction.guild, f"Mute ({duree})", interaction.user, membre, raison)


@bot.tree.command(name="unmute", description="Rend la parole à un membre")
@app_commands.describe(membre="Le membre concerné")
@app_commands.default_permissions(moderate_members=True)
@app_commands.guild_only()
async def unmute(interaction: discord.Interaction, membre: discord.Member):
    await membre.timeout(None, reason=f"Par {interaction.user}")
    await interaction.response.send_message(f"{membre.mention} peut de nouveau parler.")
    await log(interaction.guild, "Fin du mute", interaction.user, membre)


@bot.tree.command(name="avertir", description="Donne un avertissement à un membre")
@app_commands.describe(membre="Le membre à avertir", raison="La raison de l'avertissement")
@app_commands.default_permissions(moderate_members=True)
@app_commands.guild_only()
async def warn(interaction: discord.Interaction, membre: discord.Member, raison: str):
    data = load_warnings()
    key = f"{interaction.guild.id}:{membre.id}"
    data.setdefault(key, []).append({"raison": raison[:300], "par": str(interaction.user),
                                     "date": discord.utils.utcnow().strftime("%d/%m/%Y %H:%M")})
    save_warnings(data)
    count = len(data[key])
    await interaction.response.send_message(f"{membre.mention} a reçu un avertissement ({count} au total). Raison : {raison}")
    await log(interaction.guild, f"Avertissement n°{count}", interaction.user, membre, raison)
    try:
        await membre.send(f"Tu as reçu un avertissement sur **{interaction.guild.name}** : {raison}")
    except discord.HTTPException:
        pass


@bot.tree.command(name="avertissements", description="Affiche les avertissements d'un membre")
@app_commands.describe(membre="Le membre concerné")
@app_commands.default_permissions(moderate_members=True)
@app_commands.guild_only()
async def warnings(interaction: discord.Interaction, membre: discord.Member):
    items = load_warnings().get(f"{interaction.guild.id}:{membre.id}", [])
    if not items:
        return await interaction.response.send_message(f"{membre} n'a aucun avertissement.", ephemeral=True)
    lines = [f"**{i}.** {w['raison']} · {w['par']} · {w['date']}" for i, w in enumerate(items[-15:], 1)]
    embed = discord.Embed(title=f"Avertissements de {membre}", description="\n".join(lines), color=0xE8691C)
    await interaction.response.send_message(embed=embed, ephemeral=True)


@bot.tree.error
async def on_app_command_error(interaction, error):
    original = getattr(error, "original", error)
    text = ("Il me manque une permission pour faire ça (ou mon rôle est trop bas)."
            if isinstance(original, discord.Forbidden) else "Une erreur est survenue.")
    print(f"Erreur sur /{interaction.command.name if interaction.command else '?'} : {original}")
    if interaction.response.is_done():
        await interaction.followup.send(text, ephemeral=True)
    else:
        await interaction.response.send_message(text, ephemeral=True)


if not TOKEN:
    raise SystemExit("DISCORD_TOKEN manquant : ajoute-le dans le fichier .env")

try:
    bot.run(TOKEN)
except discord.LoginFailure:
    raise SystemExit("Token refusé par Discord : vérifie DISCORD_TOKEN dans le fichier .env")
