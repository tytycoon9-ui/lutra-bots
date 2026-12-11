# Bot offert par Lutra Team (lutra-team.com). Libre d'utilisation et de modification.

import os

import discord
from discord.ext import commands
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("DISCORD_TOKEN", "")
WELCOME_CHANNEL_ID = int(os.getenv("WELCOME_CHANNEL_ID") or 0)
AUTO_ROLE_ID = int(os.getenv("AUTO_ROLE_ID") or 0)
WELCOME_MESSAGE = os.getenv("WELCOME_MESSAGE") or "Bienvenue {membre} sur **{serveur}** ! Tu es notre {nombre}e membre."
LEAVE_MESSAGE = os.getenv("LEAVE_MESSAGE") or ""

intents = discord.Intents.default()
intents.members = True
bot = commands.Bot(command_prefix=commands.when_mentioned, intents=intents,
                   activity=discord.CustomActivity(name="Hébergé sur lutra-team.com"))


def render(template, member):
    return (template.replace("{membre}", member.mention)
            .replace("{nom}", member.display_name)
            .replace("{serveur}", member.guild.name)
            .replace("{nombre}", str(member.guild.member_count or 0)))


def welcome_channel(guild):
    channel = guild.get_channel(WELCOME_CHANNEL_ID) if WELCOME_CHANNEL_ID else guild.system_channel
    return channel if isinstance(channel, discord.TextChannel) else None


@bot.event
async def on_ready():
    print(f"Connecté en tant que {bot.user} sur {len(bot.guilds)} serveur(s).")
    try:
        synced = await bot.tree.sync()
        print(f"{len(synced)} commande(s) synchronisée(s).")
    except discord.HTTPException as exc:
        print(f"Synchronisation des commandes impossible : {exc}")


@bot.event
async def on_member_join(member):
    channel = welcome_channel(member.guild)
    if channel:
        embed = discord.Embed(description=render(WELCOME_MESSAGE, member), color=0xE8691C)
        embed.set_thumbnail(url=member.display_avatar.url)
        embed.set_footer(text="Bot hébergé gratuitement sur lutra-team.com")
        try:
            await channel.send(content=member.mention, embed=embed)
        except discord.Forbidden:
            print(f"Je n'ai pas le droit d'écrire dans #{channel.name}.")
    if AUTO_ROLE_ID:
        role = member.guild.get_role(AUTO_ROLE_ID)
        if role:
            try:
                await member.add_roles(role, reason="Rôle automatique à l'arrivée")
            except discord.Forbidden:
                print(f"Impossible de donner le rôle {role.name} : place mon rôle au-dessus de lui.")


@bot.event
async def on_member_remove(member):
    if not LEAVE_MESSAGE:
        return
    channel = welcome_channel(member.guild)
    if channel:
        try:
            await channel.send(render(LEAVE_MESSAGE, member))
        except discord.Forbidden:
            pass


@bot.tree.command(name="bienvenue-test", description="Affiche le message de bienvenue comme si tu venais d'arriver")
@discord.app_commands.default_permissions(manage_guild=True)
@discord.app_commands.guild_only()
async def welcome_test(interaction: discord.Interaction):
    embed = discord.Embed(description=render(WELCOME_MESSAGE, interaction.user), color=0xE8691C)
    embed.set_thumbnail(url=interaction.user.display_avatar.url)
    embed.set_footer(text="Bot hébergé gratuitement sur lutra-team.com")
    await interaction.response.send_message(embed=embed, ephemeral=True)


if not TOKEN:
    raise SystemExit("DISCORD_TOKEN manquant : ajoute-le dans le fichier .env")

try:
    bot.run(TOKEN)
except discord.PrivilegedIntentsRequired:
    raise SystemExit("Active « Server Members Intent » dans le portail développeur Discord (onglet Bot), puis redémarre.")
except discord.LoginFailure:
    raise SystemExit("Token refusé par Discord : vérifie DISCORD_TOKEN dans le fichier .env")
