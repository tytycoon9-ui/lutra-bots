# Bot offert par Lutra Team (lutra-team.com). Libre d'utilisation et de modification.

import os
import time

import discord
from discord import app_commands
from discord.ext import commands
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("DISCORD_TOKEN", "")
COLOR = 0xE8691C
NUMBERS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"]

bot = commands.Bot(command_prefix=commands.when_mentioned, intents=discord.Intents.default(),
                   activity=discord.CustomActivity(name="Hébergé sur lutra-team.com"))
started = time.time()


def footer(embed):
    embed.set_footer(text="Bot hébergé gratuitement sur lutra-team.com")
    return embed


def stamp(dt):
    return f"<t:{int(dt.timestamp())}:D> (<t:{int(dt.timestamp())}:R>)"


@bot.event
async def on_ready():
    print(f"Connecté en tant que {bot.user} sur {len(bot.guilds)} serveur(s).")
    try:
        synced = await bot.tree.sync()
        print(f"{len(synced)} commande(s) synchronisée(s).")
    except discord.HTTPException as exc:
        print(f"Synchronisation des commandes impossible : {exc}")


@bot.tree.command(name="ping", description="Affiche la latence du bot")
async def ping(interaction: discord.Interaction):
    uptime = int(time.time() - started)
    hours, rest = divmod(uptime, 3600)
    await interaction.response.send_message(
        f"Pong ! Latence : **{round(bot.latency * 1000)} ms** · en ligne depuis {hours} h {rest // 60} min")


@bot.tree.command(name="userinfo", description="Affiche les informations d'un membre")
@app_commands.describe(membre="Le membre (toi par défaut)")
@app_commands.guild_only()
async def userinfo(interaction: discord.Interaction, membre: discord.Member | None = None):
    m = membre or interaction.user
    embed = discord.Embed(title=str(m), color=m.color if m.color.value else COLOR)
    embed.set_thumbnail(url=m.display_avatar.url)
    embed.add_field(name="Identifiant", value=str(m.id))
    embed.add_field(name="Compte créé", value=stamp(m.created_at), inline=False)
    if m.joined_at:
        embed.add_field(name="Arrivé sur le serveur", value=stamp(m.joined_at), inline=False)
    roles = [r.mention for r in reversed(m.roles) if r != interaction.guild.default_role]
    embed.add_field(name=f"Rôles ({len(roles)})", value=" ".join(roles[:20]) or "Aucun", inline=False)
    await interaction.response.send_message(embed=footer(embed))


@bot.tree.command(name="serverinfo", description="Affiche les informations du serveur")
@app_commands.guild_only()
async def serverinfo(interaction: discord.Interaction):
    g = interaction.guild
    embed = discord.Embed(title=g.name, color=COLOR)
    if g.icon:
        embed.set_thumbnail(url=g.icon.url)
    embed.add_field(name="Propriétaire", value=f"<@{g.owner_id}>")
    embed.add_field(name="Membres", value=str(g.member_count))
    embed.add_field(name="Salons", value=str(len(g.channels)))
    embed.add_field(name="Rôles", value=str(len(g.roles)))
    embed.add_field(name="Boosts", value=f"{g.premium_subscription_count} (niveau {g.premium_tier})")
    embed.add_field(name="Créé", value=stamp(g.created_at), inline=False)
    await interaction.response.send_message(embed=footer(embed))


@bot.tree.command(name="avatar", description="Affiche l'avatar d'un membre en grand")
@app_commands.describe(membre="Le membre (toi par défaut)")
async def avatar(interaction: discord.Interaction, membre: discord.User | None = None):
    u = membre or interaction.user
    embed = discord.Embed(title=f"Avatar de {u.display_name}", color=COLOR)
    embed.set_image(url=u.display_avatar.with_size(1024).url)
    await interaction.response.send_message(embed=footer(embed))


@bot.tree.command(name="sondage", description="Crée un sondage avec jusqu'à 5 choix")
@app_commands.describe(question="La question", choix1="Premier choix", choix2="Deuxième choix",
                       choix3="Troisième choix", choix4="Quatrième choix", choix5="Cinquième choix")
@app_commands.guild_only()
async def poll(interaction: discord.Interaction, question: str, choix1: str | None = None, choix2: str | None = None,
               choix3: str | None = None, choix4: str | None = None, choix5: str | None = None):
    options = [c for c in (choix1, choix2, choix3, choix4, choix5) if c]
    if len(options) == 1:
        return await interaction.response.send_message("Donne au moins deux choix, ou aucun pour un sondage oui/non.",
                                                       ephemeral=True)
    if options:
        body = "\n".join(f"{NUMBERS[i]} {o}" for i, o in enumerate(options))
        reactions = NUMBERS[:len(options)]
    else:
        body, reactions = "Réponds avec 👍 ou 👎", ["👍", "👎"]
    embed = discord.Embed(title=question[:250], description=body, color=COLOR)
    embed.set_author(name=f"Sondage de {interaction.user.display_name}", icon_url=interaction.user.display_avatar.url)
    await interaction.response.send_message(embed=footer(embed))
    message = await interaction.original_response()
    for emoji in reactions:
        await message.add_reaction(emoji)


if not TOKEN:
    raise SystemExit("DISCORD_TOKEN manquant : ajoute-le dans le fichier .env")

try:
    bot.run(TOKEN)
except discord.LoginFailure:
    raise SystemExit("Token refusé par Discord : vérifie DISCORD_TOKEN dans le fichier .env")
